//! GPUI local pages. Return session handles for native still-image rendering,
//! otherwise materialize only the requested files on the blocking pool.
#[path = "archive_frames.rs"]
mod frames;
use super::{Open, Source, core_lock, session};
use anyhow::{Result, ensure};
pub use frames::{Frame, enable_frames, request_frame};
use std::{
    collections::VecDeque,
    path::PathBuf,
    sync::{Arc, Mutex},
};
use tempfile::TempDir;
use wulfperl::{LocalSource, Locator};

pub(super) struct Book {
    pub(super) source: LocalSource,
    frames: Option<frames::Frames>,
    cache: Mutex<Option<(TempDir, VecDeque<PathBuf>)>>,
}

enum State {
    Opening(u32, Open),
    Indexing(u32),
    Ready(u32, Arc<Book>),
    Remote(u32, Arc<frames::Frames>),
}
static ACTIVE: Mutex<Option<State>> = Mutex::new(None);

pub(super) fn clear() {
    ACTIVE.lock().unwrap_or_else(|e| e.into_inner()).take();
}

pub(super) fn begin_online(id: u32, files: Arc<crate::online::Files>) {
    if let Some(frames) = frames::Frames::online(id, files) {
        *ACTIVE.lock().unwrap() = Some(State::Remote(id, Arc::new(frames)));
    }
}

pub(super) fn online(id: u32) -> Option<Arc<frames::Frames>> {
    match ACTIVE.lock().unwrap().as_ref() {
        Some(State::Remote(key, frames)) if *key == id => Some(frames.clone()),
        _ => None,
    }
}

pub(super) fn begin(id: u32, input: Open) {
    *ACTIVE.lock().unwrap_or_else(|e| e.into_inner()) = Some(State::Opening(id, input));
}

fn open(input: Open) -> Result<(LocalSource, usize)> {
    let Source::Local { path } = input.source else {
        anyhow::bail!("invalid local source")
    };
    let book = LocalSource::open(session::path(&path)?)?;
    ensure!(!book.is_empty(), "no readable pages");
    let requested = input
        .initial_page_name
        .as_deref()
        .and_then(|name| book.pages().iter().position(|p| p.name == name))
        .or(input.page)
        .unwrap_or_default();
    Ok((book, requested))
}

pub fn prepare(id: u32) -> bool {
    let input = {
        let mut slot = ACTIVE.lock().unwrap_or_else(|e| e.into_inner());
        if !matches!(slot.as_ref(), Some(State::Opening(n, _)) if *n == id) {
            return matches!(slot.as_ref(), Some(State::Ready(n, _)) if *n == id);
        }
        let Some(State::Opening(_, input)) = slot.replace(State::Indexing(id)) else {
            return false;
        };
        input
    };
    let (source, page) = match open(input) {
        Ok(book) => book,
        Err(err) => {
            core_lock()
                .lock()
                .unwrap_or_else(|e| e.into_inner())
                .on_viewport_error(id, err.to_string());
            return false;
        }
    };
    let frames = frames::Frames::open(id, &source);
    let names = source.pages().iter().map(|p| p.name.clone()).collect();
    let mut slot = ACTIVE.lock().unwrap_or_else(|e| e.into_inner());
    if !matches!(slot.as_ref(), Some(State::Indexing(n)) if *n == id)
        || !core_lock()
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .local_pages(id, names, page)
    {
        return false;
    }
    *slot = Some(State::Ready(
        id,
        Arc::new(Book {
            source,
            frames,
            cache: Mutex::new(None),
        }),
    ));
    true
}

impl Book {
    fn file(&self, index: usize) -> Result<PathBuf> {
        let page = self
            .source
            .pages()
            .get(index)
            .ok_or_else(|| anyhow::anyhow!("invalid page"))?;
        match &page.locator {
            Locator::MediaFile => return Ok(self.source.root().to_owned()),
            Locator::FolderPath(path) => return Ok(self.source.root().join(path)),
            _ => {}
        }
        let mut cache = self.cache.lock().unwrap_or_else(|e| e.into_inner());
        if cache.is_none() {
            *cache = Some((tempfile::tempdir()?, VecDeque::new()));
        }
        let (dir, recent) = cache.as_mut().unwrap();
        let ext = page
            .name
            .rsplit_once('.')
            .map(|(_, s)| s)
            .filter(|s| s.len() <= 8 && s.bytes().all(|b| b.is_ascii_alphanumeric()))
            .unwrap_or("img");
        let path = dir.path().join(format!("{index}.{ext}"));
        if let Some(pos) = recent.iter().position(|p| p == &path) {
            recent.remove(pos);
        } else {
            std::fs::write(&path, self.source.page_bytes(index)?)?;
        }
        recent.push_back(path.clone());
        if recent.len() > 6
            && let Some(old) = recent.pop_front()
        {
            let _ = std::fs::remove_file(old);
        }
        Ok(path)
    }
}

pub fn uri(id: u32, index: usize) -> String {
    let Some(book) = source(id) else {
        return String::new();
    };
    if book.frames.is_some()
        && let Some(page)=book.source.pages().get(index)
        && frames::is_still(&page.name)
        // GPUI's animated WebP decoder owns timing and compositing.
        && (!page.name.to_ascii_lowercase().ends_with(".webp")
            || book.file(index).and_then(crate::online::Asset::new).is_ok_and(|p|p.still))
    {
        return format!("venire-page://{id}/{index}");
    }
    let Ok(path) = book.file(index) else {
        return String::new();
    };
    if core_lock()
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .session()
        != id
    {
        return String::new();
    }
    url::Url::from_file_path(path)
        .map(String::from)
        .unwrap_or_default()
}

pub(super) fn source(id: u32) -> Option<Arc<Book>> {
    match ACTIVE.lock().unwrap_or_else(|e| e.into_inner()).as_ref() {
        Some(State::Ready(n, book)) if *n == id => Some(book.clone()),
        _ => None,
    }
}

pub(super) fn input(id: u32, page: usize) -> Result<rossi_reader_engine::super_resolution::Input> {
    let book = source(id).ok_or_else(|| anyhow::anyhow!("stale local reader"))?;
    Ok(rossi_reader_engine::super_resolution::Input::Encoded(
        book.source.page_bytes(page)?,
    ))
}

pub(super) fn trim() {
    let id = core_lock().lock().unwrap().session();
    if let Some(frames) = online(id) {
        frames.trim();
    }
    if let Some(book) = source(id)
        && let Some(frames) = &book.frames
    {
        frames.trim();
    }
}

#[cfg(test)]
pub(crate) fn is_warm(id: u32, page: usize) -> bool {
    online(id).is_some_and(|f| f.is_warm(page))
}
