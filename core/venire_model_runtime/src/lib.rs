//! Shared model store for Freya apps under `.freya/shared/models`.
//!
//! The host resolves the models dir through `freya_core::FreyaLayout::shared_models_dir()`
//! and injects it (same pattern as Rossi's `manga_models_dir`); this crate never derives
//! platform paths. Layout:
//!   <models_dir>/manifest.json            registry readable by every Freya app
//!   <models_dir>/<engine>/<id>/<file>     e.g. gguf/hy-mt-1.8b/model.gguf

use std::{
    collections::BTreeMap,
    fs,
    io::{Read, Write},
    path::{Path, PathBuf},
    sync::Mutex,
    time::{Duration, Instant},
};

use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};

#[cfg(feature = "llama")]
pub mod llama;

#[cfg(feature = "colorization")]
pub mod colorization;

pub const MANIFEST_FILE: &str = "manifest.json";
pub const MANIFEST_VERSION: u32 = 1;

#[derive(Debug, thiserror::Error)]
pub enum Error {
    #[error("invalid argument: {0}")]
    Invalid(&'static str),
    #[error("model {0} is not installed")]
    NotInstalled(String),
    #[error("checksum mismatch for {0}")]
    Checksum(String),
    #[error("io: {0}")]
    Io(#[from] std::io::Error),
    #[error("manifest: {0}")]
    Manifest(#[from] serde_json::Error),
    #[error("model load failed: {0}")]
    Load(String),
}

pub type Result<T> = std::result::Result<T, Error>;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Engine {
    Gguf,
    Onnx,
}

impl Engine {
    fn dir(self) -> &'static str {
        match self {
            Engine::Gguf => "gguf",
            Engine::Onnx => "onnx",
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ModelEntry {
    pub id: String,
    pub engine: Engine,
    /// Path relative to the models dir, always `<engine>/<id>/<file>`.
    pub file: String,
    pub size_bytes: u64,
    pub sha256: String,
    /// Capability tags, e.g. `translation`, `ja-zh`.
    #[serde(default)]
    pub tags: Vec<String>,
    /// App that installed it (`ptilo`, `rossi`, ...); informational only.
    #[serde(default)]
    pub installed_by: Option<String>,
}

#[derive(Debug, Default, Serialize, Deserialize)]
struct Manifest {
    version: u32,
    models: BTreeMap<String, ModelEntry>,
}

pub struct ModelStore {
    root: PathBuf,
    lock: Mutex<()>,
}

fn valid_id(id: &str) -> bool {
    !id.is_empty()
        && id.len() <= 64
        && id
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || matches!(b, b'-' | b'_' | b'.'))
        && !id.starts_with('.')
}

impl ModelStore {
    /// `models_dir` must be the host-resolved `.freya/shared/models`.
    pub fn open(models_dir: impl Into<PathBuf>) -> Result<Self> {
        let root = models_dir.into();
        if !root.is_absolute() {
            return Err(Error::Invalid("models dir must be absolute"));
        }
        fs::create_dir_all(&root)?;
        Ok(Self {
            root,
            lock: Mutex::new(()),
        })
    }

    pub fn root(&self) -> &Path {
        &self.root
    }

    fn read_manifest(&self) -> Result<Manifest> {
        match fs::read(self.root.join(MANIFEST_FILE)) {
            Ok(bytes) => Ok(serde_json::from_slice(&bytes)?),
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(Manifest {
                version: MANIFEST_VERSION,
                ..Default::default()
            }),
            Err(e) => Err(e.into()),
        }
    }

    /// Atomic write (tmp + rename) so other Freya apps never read a torn manifest.
    fn write_manifest(&self, manifest: &Manifest) -> Result<()> {
        let tmp = self.root.join(format!("{MANIFEST_FILE}.tmp"));
        fs::write(&tmp, serde_json::to_vec_pretty(manifest)?)?;
        fs::rename(tmp, self.root.join(MANIFEST_FILE))?;
        Ok(())
    }

    pub fn list(&self) -> Result<Vec<ModelEntry>> {
        let _g = self.lock.lock().unwrap();
        Ok(self
            .read_manifest()?
            .models
            .into_values()
            .filter(|m| self.root.join(&m.file).is_file())
            .collect())
    }

    pub fn path_of(&self, id: &str) -> Result<PathBuf> {
        let _g = self.lock.lock().unwrap();
        let manifest = self.read_manifest()?;
        let entry = manifest
            .models
            .get(id)
            .ok_or_else(|| Error::NotInstalled(id.to_owned()))?;
        let path = self.root.join(&entry.file);
        if path.is_file() {
            Ok(path)
        } else {
            Err(Error::NotInstalled(id.to_owned()))
        }
    }

    /// Copies (import) or streams (download, via any `Read`) a model into the store,
    /// verifying `expected_sha256` when given. Partial files never become visible.
    pub fn install(
        &self,
        id: &str,
        engine: Engine,
        file_name: &str,
        mut source: impl Read,
        expected_sha256: Option<&str>,
        tags: Vec<String>,
        installed_by: Option<String>,
    ) -> Result<ModelEntry> {
        if !valid_id(id) || !valid_id(file_name) {
            return Err(Error::Invalid("invalid model id or file name"));
        }
        let dir = self.root.join(engine.dir()).join(id);
        fs::create_dir_all(&dir)?;
        let part = dir.join(format!("{file_name}.part"));
        let mut out = fs::File::create(&part)?;
        let mut hasher = Sha256::new();
        let mut buf = vec![0u8; 1 << 20];
        let mut size = 0u64;
        loop {
            let n = source.read(&mut buf)?;
            if n == 0 {
                break;
            }
            hasher.update(&buf[..n]);
            out.write_all(&buf[..n])?;
            size += n as u64;
        }
        out.sync_all()?;
        drop(out);
        let digest: String = hasher
            .finalize()
            .iter()
            .map(|b| format!("{b:02x}"))
            .collect();
        if let Some(expected) = expected_sha256
            && !expected.eq_ignore_ascii_case(&digest)
        {
            let _ = fs::remove_file(&part);
            return Err(Error::Checksum(id.to_owned()));
        }
        fs::rename(&part, dir.join(file_name))?;
        let entry = ModelEntry {
            id: id.to_owned(),
            engine,
            file: format!("{}/{id}/{file_name}", engine.dir()),
            size_bytes: size,
            sha256: digest,
            tags,
            installed_by,
        };
        let _g = self.lock.lock().unwrap();
        let mut manifest = self.read_manifest()?;
        manifest.version = MANIFEST_VERSION;
        manifest.models.insert(id.to_owned(), entry.clone());
        self.write_manifest(&manifest)?;
        Ok(entry)
    }

    /// Verify a file already in its final location, including preloaded weights.
    /// Never copy a large model just to add it to the shared manifest.
    pub fn register_existing(
        &self,
        id: &str,
        engine: Engine,
        file_name: &str,
        expected_sha256: &str,
        tags: Vec<String>,
        installed_by: Option<String>,
    ) -> Result<ModelEntry> {
        if !valid_id(id) || !valid_id(file_name) {
            return Err(Error::Invalid("invalid model id or file name"));
        }
        let file = format!("{}/{id}/{file_name}", engine.dir());
        let mut input = fs::File::open(self.root.join(&file))?;
        let mut hasher = Sha256::new();
        let size_bytes = std::io::copy(&mut input, &mut hasher)?;
        let sha256 = format!("{:x}", hasher.finalize());
        if !expected_sha256.eq_ignore_ascii_case(&sha256) {
            return Err(Error::Checksum(id.to_owned()));
        }
        let entry = ModelEntry {
            id: id.to_owned(),
            engine,
            file,
            size_bytes,
            sha256,
            tags,
            installed_by,
        };
        let _g = self.lock.lock().unwrap();
        let mut manifest = self.read_manifest()?;
        if manifest.models.get(id) != Some(&entry) {
            manifest.version = MANIFEST_VERSION;
            manifest.models.insert(id.to_owned(), entry.clone());
            self.write_manifest(&manifest)?;
        }
        Ok(entry)
    }

    pub fn remove(&self, id: &str) -> Result<()> {
        let _g = self.lock.lock().unwrap();
        let mut manifest = self.read_manifest()?;
        if let Some(entry) = manifest.models.remove(id) {
            let dir = self.root.join(entry.engine.dir()).join(&entry.id);
            if dir.is_dir() {
                fs::remove_dir_all(dir)?;
            }
            self.write_manifest(&manifest)?;
        }
        Ok(())
    }
}

/// Lazily loads one heavy model and drops it after `idle` without use, so a
/// 1 GB GGUF does not stay resident on phones. Generic over the loaded handle.
pub struct IdleSlot<T> {
    idle: Duration,
    inner: Mutex<Option<(String, T, Instant)>>,
}

impl<T> IdleSlot<T> {
    pub fn new(idle: Duration) -> Self {
        Self {
            idle,
            inner: Mutex::new(None),
        }
    }

    /// Runs `f` with the model `key`, loading it via `load` if absent or different.
    pub fn with<R>(
        &self,
        key: &str,
        load: impl FnOnce() -> Result<T>,
        f: impl FnOnce(&mut T) -> R,
    ) -> Result<R> {
        let mut guard = self.inner.lock().unwrap();
        if guard.as_ref().is_none_or(|(k, _, _)| k != key) {
            *guard = None; // release the old model before loading the new one
            *guard = Some((key.to_owned(), load()?, Instant::now()));
        }
        let (_, model, used) = guard.as_mut().unwrap();
        *used = Instant::now();
        Ok(f(model))
    }

    /// Call periodically (or before backgrounding); returns true if it unloaded.
    pub fn sweep(&self) -> bool {
        let mut guard = self.inner.lock().unwrap();
        if guard
            .as_ref()
            .is_some_and(|(_, _, used)| used.elapsed() >= self.idle)
        {
            *guard = None;
            return true;
        }
        false
    }

    pub fn unload(&self) {
        *self.inner.lock().unwrap() = None;
    }

    pub fn loaded_key(&self) -> Option<String> {
        self.inner
            .lock()
            .unwrap()
            .as_ref()
            .map(|(k, _, _)| k.clone())
    }
}

#[cfg(test)]
mod tests;
