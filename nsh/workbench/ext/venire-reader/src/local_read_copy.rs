//! Per-session local temporary read copy lifecycle (`reader-page-continuity`).
//!
//! Mirrors `vendor/rossi/lib/reader/local_read_copy.dart`:
//! - Each session gets an isolated `session-*` temp directory under `<cache_root>/rossi_reader_copies/`.
//! - Archives are copied as a single file; folders copy only the enumerated `page_names`.
//! - Chunks (1 MiB) check `cancelled` continuously.
//! - Source size and modified timestamp are verified before and after copy, plus target length.
//! - Error, cancel, or `Drop` removes the temporary session directory so no partial copy leaks.
//! - Abandoned `session-*` directories older than 24 hours are swept on subsequent `create()`.

use std::collections::HashSet;
use std::fs::{self, File};
use std::io::{Read, Write};
use std::path::{Component, Path, PathBuf};
use std::sync::{Mutex, OnceLock};
use std::time::{Duration, SystemTime};
use tempfile::TempDir;

const COPIES_SUBDIR: &str = "rossi_reader_copies";
const SESSION_PREFIX: &str = "session-";
const COPY_CHUNK_BYTES: usize = 1024 * 1024;
const ABANDONED_AGE: Duration = Duration::from_secs(24 * 60 * 60);

fn active_dirs() -> &'static Mutex<HashSet<PathBuf>> {
    static ACTIVE: OnceLock<Mutex<HashSet<PathBuf>>> = OnceLock::new();
    ACTIVE.get_or_init(|| Mutex::new(HashSet::new()))
}

#[derive(Debug)]
pub struct LocalReadCopy {
    session_dir: Option<TempDir>,
    dir_path: PathBuf,
    read_path: PathBuf,
}

impl LocalReadCopy {
    /// Creates an isolated copy of a local archive (`folder_pages == None`) or
    /// only the listed pages of a local image directory (`folder_pages == Some(names)`).
    pub fn create(
        original: &Path,
        folder_pages: Option<&[String]>,
        cache_root: &Path,
        cancelled: impl Fn() -> bool,
    ) -> std::io::Result<Self> {
        let root = cache_root.join(COPIES_SUBDIR);
        fs::create_dir_all(&root)?;
        clear_abandoned(&root);

        let session_dir = tempfile::Builder::new()
            .prefix(SESSION_PREFIX)
            .tempdir_in(&root)?;
        let dir_path = session_dir.path().to_path_buf();
        active_dirs()
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .insert(dir_path.clone());

        let read_path = match folder_pages {
            None => {
                let name = original.file_name().ok_or_else(|| {
                    std::io::Error::new(std::io::ErrorKind::InvalidInput, "Missing local filename")
                })?;
                dir_path.join(name)
            }
            Some(_) => dir_path.join("pages"),
        };

        let mut copy = Self {
            session_dir: Some(session_dir),
            dir_path,
            read_path,
        };

        let result = (|| -> std::io::Result<()> {
            let mut buffer = vec![0u8; COPY_CHUNK_BYTES];
            match folder_pages {
                None => copy_file_verified(original, &copy.read_path, &mut buffer, &cancelled)?,
                Some(pages) => {
                    for page_name in pages {
                        if !is_safe_relative_page_name(page_name) {
                            return Err(std::io::Error::new(
                                std::io::ErrorKind::InvalidInput,
                                "Invalid local page name",
                            ));
                        }
                        copy_file_verified(
                            &original.join(page_name),
                            &copy.read_path.join(page_name),
                            &mut buffer,
                            &cancelled,
                        )?;
                    }
                }
            }
            Ok(())
        })();

        if let Err(err) = result {
            copy.release();
            return Err(err);
        }
        Ok(copy)
    }

    /// Path to the copied archive or `pages/` directory used for raster/GPU reads.
    /// Callers must keep the original path for identity, history, covers, and AI caches.
    pub fn read_path(&self) -> &Path {
        &self.read_path
    }

    /// Explicitly removes the temporary session directory and unregisters it.
    pub fn release(&mut self) {
        active_dirs()
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .remove(&self.dir_path);
        if let Some(dir) = self.session_dir.take() {
            let _ = dir.close();
        }
    }
}

impl Drop for LocalReadCopy {
    fn drop(&mut self) {
        self.release();
    }
}

fn is_safe_relative_page_name(name: &str) -> bool {
    let path = Path::new(name);
    if path.is_absolute() || name.is_empty() {
        return false;
    }
    path.components()
        .all(|c| !matches!(c, Component::ParentDir | Component::RootDir | Component::Prefix(_)))
}

fn copy_file_verified(
    from: &Path,
    to: &Path,
    buffer: &mut [u8],
    cancelled: &dyn Fn() -> bool,
) -> std::io::Result<()> {
    if cancelled() {
        return Err(std::io::Error::new(
            std::io::ErrorKind::Interrupted,
            "Reader closed",
        ));
    }
    let before = fs::symlink_metadata(from)?;
    if !before.file_type().is_file() {
        return Err(std::io::Error::new(
            std::io::ErrorKind::NotFound,
            "Missing local page",
        ));
    }
    let expected_len = before.len();
    let expected_mtime = before.modified().ok();

    if let Some(parent) = to.parent() {
        fs::create_dir_all(parent)?;
    }

    let mut input = File::open(from)?;
    let mut output = File::create(to)?;
    let mut written: u64 = 0;
    while written < expected_len {
        if cancelled() {
            return Err(std::io::Error::new(
                std::io::ErrorKind::Interrupted,
                "Reader closed",
            ));
        }
        let n = input.read(buffer)?;
        if n == 0 {
            break;
        }
        output.write_all(&buffer[..n])?;
        written = written.saturating_add(n as u64);
    }
    output.flush()?;
    drop(output);
    drop(input);

    let after = fs::symlink_metadata(from)?;
    let target_len = fs::metadata(to)?.len();
    if after.len() != expected_len
        || after.modified().ok() != expected_mtime
        || target_len != expected_len
    {
        return Err(std::io::Error::other("Local book changed while copying"));
    }
    Ok(())
}

/// Removes abandoned `session-*` directories older than 24 hours that are not active.
pub fn clear_abandoned(root: &Path) {
    let cutoff = SystemTime::now()
        .checked_sub(ABANDONED_AGE)
        .unwrap_or(SystemTime::UNIX_EPOCH);
    let Ok(entries) = fs::read_dir(root) else {
        return;
    };
    let active = active_dirs()
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .clone();
    for entry in entries.flatten() {
        let path = entry.path();
        let Some(name) = path.file_name().and_then(|s| s.to_str()) else {
            continue;
        };
        if !name.starts_with(SESSION_PREFIX) || active.contains(&path) {
            continue;
        }
        let Ok(meta) = fs::symlink_metadata(&path) else {
            continue;
        };
        if !meta.file_type().is_dir() {
            continue;
        }
        if meta.modified().is_ok_and(|mtime| mtime < cutoff) {
            let _ = fs::remove_dir_all(&path);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::atomic::{AtomicBool, Ordering};

    #[test]
    fn archive_copy_verifies_and_cleans_up_on_drop() {
        let src_dir = tempfile::tempdir().unwrap();
        let cache_dir = tempfile::tempdir().unwrap();
        let archive = src_dir.path().join("demo.cbz");
        let payload = vec![0x42u8; 64 * 1024];
        fs::write(&archive, &payload).unwrap();

        let copy_path;
        {
            let copy = LocalReadCopy::create(&archive, None, cache_dir.path(), || false).unwrap();
            copy_path = copy.read_path().to_path_buf();
            assert_eq!(fs::read(&copy_path).unwrap(), payload);
        }
        assert!(!copy_path.exists());
    }

    #[test]
    fn folder_copy_copies_only_listed_pages_and_rejects_traversal() {
        let src_dir = tempfile::tempdir().unwrap();
        let cache_dir = tempfile::tempdir().unwrap();
        fs::write(src_dir.path().join("001.png"), b"page1").unwrap();
        fs::write(src_dir.path().join("notes.txt"), b"skip me").unwrap();

        let pages = vec!["001.png".to_string()];
        let copy = LocalReadCopy::create(src_dir.path(), Some(&pages), cache_dir.path(), || false)
            .unwrap();
        assert_eq!(fs::read(copy.read_path().join("001.png")).unwrap(), b"page1");
        assert!(!copy.read_path().join("notes.txt").exists());
        drop(copy);

        let bad = vec!["../escape.png".to_string()];
        let err = LocalReadCopy::create(src_dir.path(), Some(&bad), cache_dir.path(), || false);
        assert!(err.is_err());
    }

    #[test]
    fn cancel_mid_copy_cleans_partial_directory() {
        let src_dir = tempfile::tempdir().unwrap();
        let cache_dir = tempfile::tempdir().unwrap();
        let archive = src_dir.path().join("big.cbz");
        fs::write(&archive, vec![1u8; 2048]).unwrap();

        let cancelled = AtomicBool::new(true);
        let err = LocalReadCopy::create(&archive, None, cache_dir.path(), || {
            cancelled.load(Ordering::Relaxed)
        });
        assert!(err.is_err());

        let copies_root = cache_dir.path().join(COPIES_SUBDIR);
        let remaining: Vec<_> = fs::read_dir(&copies_root).unwrap().flatten().collect();
        assert!(remaining.is_empty());
    }
}
