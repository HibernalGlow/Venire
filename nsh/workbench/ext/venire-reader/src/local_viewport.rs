//! GPUI does not mount GpuView. Index once and materialize only the visible
//! images on the blocking pool. Never expose archive contents or names as paths.
use super::{Open, Source, core_lock, session};
use anyhow::{Result, ensure};
use std::{
    collections::VecDeque,
    path::PathBuf,
    sync::{Arc, Mutex},
};
use tempfile::TempDir;
use wulfperl::{LocalSource, Locator};

struct Book {
    source: LocalSource,
    cache: Mutex<Option<(TempDir, VecDeque<PathBuf>)>>,
}

enum State {
    Opening(u32, Open),
    Indexing(u32),
    Ready(u32, Arc<Book>),
}
static ACTIVE: Mutex<Option<State>> = Mutex::new(None);

pub(super) fn clear() {
    ACTIVE.lock().unwrap_or_else(|e| e.into_inner()).take();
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

pub(super) fn prepare(id: u32) -> bool {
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

pub(super) fn uri(id: u32, index: usize) -> String {
    let book = match ACTIVE.lock().unwrap_or_else(|e| e.into_inner()).as_ref() {
        Some(State::Ready(n, book)) if *n == id => book.clone(),
        _ => return String::new(),
    };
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

pub(super) fn input(id: u32, page: usize) -> Result<rossi_reader_engine::super_resolution::Input> {
    let book = match ACTIVE.lock().unwrap_or_else(|e| e.into_inner()).as_ref() {
        Some(State::Ready(n, book)) if *n == id => book.clone(),
        _ => anyhow::bail!("stale local reader"),
    };
    Ok(rossi_reader_engine::super_resolution::Input::Encoded(
        book.source.page_bytes(page)?,
    ))
}
