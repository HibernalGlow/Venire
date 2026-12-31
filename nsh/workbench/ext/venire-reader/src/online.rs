//! Session-scoped resolution shared by the viewport, filmstrip and enhancement.
//! Keep downloads in their provider's cache. Only published file handles live here.
use crate::session;
use serde::Deserialize;
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct Page {
    pub src: String,
    pub thumbnail_url: Option<String>,
    pub original_name: Option<String>,
    #[serde(default)]
    pub standalone: bool,
    #[serde(default)]
    pub headers: std::collections::BTreeMap<String, String>,
}

use anyhow::{Context, Result, ensure};
use rossi_reader_engine::BookHandle;
use std::{
    collections::VecDeque,
    io::Read,
    path::{Path, PathBuf},
    sync::{Arc, Mutex, OnceLock},
};

type Lookup = Arc<OnceLock<Result<Arc<Asset>, String>>>;
type Task = Box<dyn FnOnce() + Send>;

#[derive(Default)]
struct Ahead {
    active: bool,
    next: Option<Task>,
}

pub(crate) struct Files {
    pub pages: Arc<Vec<Page>>,
    source: String,
    entries: Mutex<VecDeque<((usize, bool), Lookup)>>,
    ahead: Mutex<Ahead>,
}

impl Files {
    pub fn new(pages: Arc<Vec<Page>>, source: String) -> Arc<Self> {
        Arc::new(Self {
            pages,
            source,
            entries: Mutex::default(),
            ahead: Mutex::default(),
        })
    }

    pub fn get(&self, index: usize, thumbnail: bool) -> Result<Arc<Asset>> {
        let page = self.pages.get(index).context("unknown page")?;
        let src = if thumbnail {
            page.thumbnail_url.as_ref().context("missing thumbnail")?
        } else {
            &page.src
        };
        let key = (index, thumbnail && src != &page.src);
        self.lookup(key, || {
            let path = session::resolve(src, &self.source, page, key.1)?;
            Asset::new(path)
        })
    }

    fn lookup(&self, key: (usize, bool), load: impl Fn() -> Result<Asset>) -> Result<Arc<Asset>> {
        for _ in 0..2 {
            let slot = {
                let mut entries = self.entries.lock().unwrap();
                let old = entries
                    .iter()
                    .position(|v| v.0 == key)
                    .and_then(|i| entries.remove(i));
                let slot = old.map(|v| v.1).unwrap_or_default();
                if entries.len() >= 24
                    && let Some(i) = entries.iter().position(|v| v.1.get().is_some())
                {
                    entries.remove(i);
                }
                entries.push_back((key, slot.clone()));
                slot
            };
            // Never hold the metadata lock during filesystem, plugin or network I/O.
            let existing = slot.get().is_some();
            let value = slot.get_or_init(|| load().map(Arc::new).map_err(|e| e.to_string()));
            if let Ok(asset) = value
                && asset.path.is_file()
            {
                return Ok(asset.clone());
            }
            self.entries
                .lock()
                .unwrap()
                .retain(|(_, v)| !Arc::ptr_eq(v, &slot));
            if !existing || value.is_err() {
                anyhow::bail!(
                    "{}",
                    value
                        .as_ref()
                        .err()
                        .map(String::as_str)
                        .unwrap_or("evicted image")
                )
            }
        }
        anyhow::bail!("evicted image")
    }

    // Only one speculative network request at a time. Jumps replace queued work.
    // A visible page can resolve independently or join the exact in-flight request.
    pub fn schedule(self: &Arc<Self>, task: impl FnOnce() + Send + 'static) {
        let mut state = self.ahead.lock().unwrap();
        state.next = Some(Box::new(task));
        if state.active {
            return;
        }
        state.active = true;
        let files = self.clone();
        if std::thread::Builder::new()
            .name("reader-download".into())
            .spawn(move || {
                loop {
                    let job = {
                        let mut state = files.ahead.lock().unwrap();
                        let Some(next) = state.next.take() else {
                            state.active = false;
                            return;
                        };
                        next
                    };
                    let _ = std::panic::catch_unwind(std::panic::AssertUnwindSafe(job));
                }
            })
            .is_err()
        {
            state.active = false;
            state.next = None;
        }
    }

    pub fn trim(&self) {
        self.ahead.lock().unwrap().next = None;
        self.entries
            .lock()
            .unwrap()
            .retain(|(_, value)| value.get().is_none());
    }
}

pub(crate) struct Asset {
    pub path: PathBuf,
    pub still: bool,
    pub(super) suffix: Option<&'static str>,
}

impl Asset {
    pub(crate) fn new(path: PathBuf) -> Result<Self> {
        let mut file = std::fs::File::open(&path)?;
        let mut prefix = [0; 512];
        let n = file.read(&mut prefix)?;
        ensure!(n > 0, "empty image");
        let data = &prefix[..n];
        let has = |tag: &[u8]| data.windows(tag.len()).any(|v| v == tag);
        use image::ImageFormat::*;
        let (suffix, still) = match image::guess_format(data).ok() {
            Some(Jpeg) => (Some("jpg"), true),
            Some(Png) => (Some("png"), !has(b"acTL")),
            Some(WebP) => (
                Some("webp"),
                !has(b"ANIM")
                    && !has(b"ANMF")
                    && !(data.get(12..16) == Some(b"VP8X")
                        && data.get(20).is_some_and(|b| b & 2 != 0)),
            ),
            Some(Gif) => (Some("gif"), false),
            Some(Avif) => (Some("avif"), !has(b"avis")),
            Some(Bmp) => (Some("bmp"), true),
            Some(Tiff) => (Some("tiff"), true),
            _ if data.get(4..12) == Some(b"ftypavif") => (Some("avif"), !has(b"avis")),
            _ if data.starts_with(&[0xff, 0x0a]) || data.get(4..8) == Some(b"JXL ") => {
                (Some("jxl"), true)
            }
            _ => (None, false),
        };
        Ok(Self {
            path,
            still,
            suffix,
        })
    }

    // Breeze's canonical hashed files have no extension. Give Rosier a typed
    // private alias. Rosier canonicalizes symlinks, so link the inode where possible.
    pub fn open(&self) -> Result<Opened> {
        let Some(ext) = self.suffix else {
            return Opened::direct(&self.path);
        };
        if self.path.extension().is_some_and(|v| {
            v.eq_ignore_ascii_case(ext) || (ext == "jpg" && v.eq_ignore_ascii_case("jpeg"))
        }) {
            return Opened::direct(&self.path);
        }
        let dir = tempfile::tempdir()?;
        let alias = dir.path().join(format!("page.{ext}"));
        std::fs::hard_link(self.path.canonicalize()?, &alias)
            .or_else(|_| std::fs::copy(&self.path, &alias).map(|_| ()))?;
        Ok(Opened {
            book: BookHandle::open(alias)?,
            _dir: Some(dir),
        })
    }
}

pub(crate) struct Opened {
    pub book: BookHandle,
    _dir: Option<tempfile::TempDir>,
}
impl Opened {
    fn direct(path: &Path) -> Result<Self> {
        Ok(Self {
            book: BookHandle::open(path)?,
            _dir: None,
        })
    }
}

pub(crate) fn visible(id: u32, page: usize) -> Result<String> {
    let Some(crate::pipeline::Inputs::Remote(_, files, _)) = crate::sr_images::inputs(id) else {
        anyhow::bail!("closed");
    };
    let current = || {
        let core = crate::core_lock().lock().unwrap();
        let model = core.projection();
        model.session == id && model.image_pages.contains(&page)
    };
    ensure!(current(), "superseded");
    let asset = files.get(page, false)?;
    ensure!(current(), "superseded");
    #[cfg(feature = "image-viewport")]
    if asset.still && !files.pages[page].standalone && crate::local_viewport::online(id).is_some() {
        return Ok(format!("venire-page://{id}/{page}"));
    }
    url::Url::from_file_path(&asset.path)
        .map(String::from)
        .map_err(|_| anyhow::anyhow!("invalid path"))
}

#[cfg(test)]
#[path = "online_tests.rs"]
mod tests;
