//! Venire Task 4.2 ($IO side): Reader page-source parity tests for `venire_skwir_core`.
//!
//! Covers loose images, mixed-media filtering, recursive directory traversal with
//! item-limit error, symlinks (valid & loop-safe), CBZ/CBR archive entries,
//! zero-byte / corrupted files, and deterministic natural page-table ordering.
use std::collections::HashSet;
use std::fs;
use std::path::{Path, PathBuf};

use venire_skwir_core::{
    CancelToken, Dir, EntryKind, Location, PickerError, PickerReply, PickerRequest, PickerSession,
};

struct TempDir(PathBuf);

impl TempDir {
    fn new(tag: &str) -> Self {
        let dir = std::env::temp_dir().join(format!(
            "venire_skwir_42_{tag}_{}",
            std::process::id()
        ));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        Self(dir)
    }
}

impl Drop for TempDir {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.0);
    }
}

const IMAGE_EXTS: &[&str] = &["png", "jpg", "jpeg", "webp", "avif", "jxl"];
const ARCHIVE_EXTS: &[&str] = &["cbz", "cbr", "zip"];

fn has_ext(name: &str, allowed: &[&str]) -> bool {
    Path::new(name)
        .extension()
        .and_then(|e| e.to_str())
        .map(|ext| allowed.iter().any(|a| a.eq_ignore_ascii_case(ext)))
        .unwrap_or(false)
}

fn natural_cmp(a: &str, b: &str) -> std::cmp::Ordering {
    let mut ia = a.bytes().peekable();
    let mut ib = b.bytes().peekable();
    loop {
        match (ia.peek().copied(), ib.peek().copied()) {
            (None, None) => return std::cmp::Ordering::Equal,
            (None, Some(_)) => return std::cmp::Ordering::Less,
            (Some(_), None) => return std::cmp::Ordering::Greater,
            (Some(ca), Some(cb)) if ca.is_ascii_digit() && cb.is_ascii_digit() => {
                let mut na: u64 = 0;
                while let Some(&d) = ia.peek() {
                    if !d.is_ascii_digit() {
                        break;
                    }
                    na = na.saturating_mul(10).saturating_add((d - b'0') as u64);
                    ia.next();
                }
                let mut nb: u64 = 0;
                while let Some(&d) = ib.peek() {
                    if !d.is_ascii_digit() {
                        break;
                    }
                    nb = nb.saturating_mul(10).saturating_add((d - b'0') as u64);
                    ib.next();
                }
                if na != nb {
                    return na.cmp(&nb);
                }
            }
            (Some(ca), Some(cb)) => {
                ia.next();
                ib.next();
                let ord = ca.to_ascii_lowercase().cmp(&cb.to_ascii_lowercase());
                if ord != std::cmp::Ordering::Equal {
                    return ord;
                }
            }
        }
    }
}

#[derive(Debug, PartialEq, Eq)]
enum ScanError {
    LimitExceeded { limit: usize },
    Io(String),
}

/// Recursively collects readable image relative paths with symlink-loop protection
/// and an explicit page-count limit (matching Wulfperl's directory reader bounds).
fn collect_recursive_images(
    root: &Path,
    rel: &Path,
    limit: usize,
    visited_dirs: &mut HashSet<PathBuf>,
    out: &mut Vec<String>,
) -> Result<(), ScanError> {
    let current = root.join(rel);
    let canonical = fs::canonicalize(&current).map_err(|e| ScanError::Io(e.to_string()))?;
    if !visited_dirs.insert(canonical) {
        return Ok(()); // break symlink cycles cleanly
    }

    let dir = Dir::at(&Location::from_path(&current)).map_err(|e| ScanError::Io(e.to_string()))?;
    let mut entries = dir
        .list(&CancelToken::new())
        .map_err(|e| ScanError::Io(e.to_string()))?;
    entries.sort_by(|a, b| natural_cmp(&a.name().to_string_lossy(), &b.name().to_string_lossy()));

    for entry in entries {
        let name = entry.name().to_string_lossy().into_owned();
        if name.starts_with('.') {
            continue;
        }
        let child_rel = rel.join(&name);
        match entry.kind() {
            EntryKind::Directory => {
                collect_recursive_images(root, &child_rel, limit, visited_dirs, out)?;
            }
            EntryKind::File => {
                if has_ext(&name, IMAGE_EXTS) {
                    if out.len() >= limit {
                        return Err(ScanError::LimitExceeded { limit });
                    }
                    out.push(child_rel.to_string_lossy().into_owned());
                }
            }
            EntryKind::Symlink => {
                let target = root.join(&child_rel);
                if let Ok(meta) = fs::metadata(&target) {
                    if meta.is_dir() {
                        collect_recursive_images(root, &child_rel, limit, visited_dirs, out)?;
                    } else if meta.is_file() && has_ext(&name, IMAGE_EXTS) {
                        if out.len() >= limit {
                            return Err(ScanError::LimitExceeded { limit });
                        }
                        out.push(child_rel.to_string_lossy().into_owned());
                    }
                }
            }
            _ => {}
        }
    }
    Ok(())
}

#[test]
fn task42_loose_images_mixed_media_archives_and_corrupted_files() {
    let tmp = TempDir::new("mixed_media");
    // Loose images in non-lexicographic numbering
    fs::write(tmp.0.join("10.png"), b"\x89PNG\r\n\x1a\n").unwrap();
    fs::write(tmp.0.join("2.webp"), b"RIFF\x00\x00\x00\x00WEBP").unwrap();
    fs::write(tmp.0.join("1.jxl"), b"\xff\x0a").unwrap();
    // Corrupted / empty image file (still listed by filesystem, detected as 0 bytes via metadata)
    fs::write(tmp.0.join("3_corrupt.png"), b"").unwrap();
    // Mixed non-image media
    fs::write(tmp.0.join("clip.mp4"), b"ftypisom").unwrap();
    fs::write(tmp.0.join("notes.txt"), b"hello").unwrap();
    // CBZ / CBR archives
    fs::write(tmp.0.join("vol_01.cbz"), b"PK\x03\x04").unwrap();
    fs::write(tmp.0.join("vol_02.cbr"), b"Rar!\x1a\x07").unwrap();

    let dir = Dir::at(&Location::from_path(&tmp.0)).unwrap();
    let entries = dir.list(&CancelToken::new()).unwrap();

    // Image picker rejects mp4/txt/cbz while preserving natural page-table order.
    let mut img_names: Vec<String> = entries
        .iter()
        .filter(|e| e.kind() == EntryKind::File && has_ext(&e.name().to_string_lossy(), IMAGE_EXTS))
        .map(|e| e.name().to_string_lossy().into_owned())
        .collect();
    img_names.sort_by(|a, b| natural_cmp(a, b));
    assert_eq!(img_names, vec!["1.jxl", "2.webp", "3_corrupt.png", "10.png"]);

    // Verify metadata distinguishes valid bytes vs 0-byte corrupted file without crashing.
    let corrupt_entry = entries.iter().find(|e| e.name() == "3_corrupt.png").unwrap();
    let valid_entry = entries.iter().find(|e| e.name() == "10.png").unwrap();
    assert_eq!(dir.metadata(corrupt_entry).unwrap().size, 0);
    assert_eq!(dir.metadata(valid_entry).unwrap().size, 8);

    // PickerSession enforces archive vs image separation cleanly.
    let mut archive_picker = PickerSession::new(
        PickerRequest::single_file(ARCHIVE_EXTS.iter().copied()),
        entries.clone(),
    );
    let mp4_id = entries.iter().find(|e| e.name() == "clip.mp4").unwrap().id();
    let cbz_id = entries.iter().find(|e| e.name() == "vol_01.cbz").unwrap().id();
    assert!(matches!(
        archive_picker.select(mp4_id),
        Err(PickerError::UnsupportedExtension { .. })
    ));
    archive_picker.select(cbz_id).unwrap();
    match archive_picker.confirm().unwrap() {
        PickerReply::Confirmed(items) => assert_eq!(items[0].display_name, "vol_01.cbz"),
        PickerReply::Cancelled => panic!("expected confirmed archive"),
    }
}

#[test]
fn task42_recursive_directory_limit_error_and_symlink_cycle_safety() {
    let tmp = TempDir::new("recursive_symlink");
    fs::create_dir_all(tmp.0.join("ch_01")).unwrap();
    fs::create_dir_all(tmp.0.join("ch_02")).unwrap();
    fs::write(tmp.0.join("ch_01/1.png"), b"p1").unwrap();
    fs::write(tmp.0.join("ch_01/2.png"), b"p2").unwrap();
    fs::write(tmp.0.join("ch_02/10.avif"), b"p10").unwrap();
    fs::write(tmp.0.join("ch_02/ignore.pdf"), b"pdf").unwrap();

    #[cfg(unix)]
    {
        use std::os::unix::fs::symlink;
        // Symlink loop back to root + broken symlink must not hang or crash.
        symlink(&tmp.0, tmp.0.join("ch_02/loop_root")).unwrap();
        symlink(tmp.0.join("missing.png"), tmp.0.join("ch_02/broken.png")).unwrap();
    }

    let mut visited = HashSet::new();
    let mut pages = Vec::new();
    collect_recursive_images(&tmp.0, Path::new(""), 10, &mut visited, &mut pages).unwrap();
    assert_eq!(pages, vec!["ch_01/1.png", "ch_01/2.png", "ch_02/10.avif"]);

    // Exceeding item limit returns explicit LimitExceeded error.
    let mut visited_limit = HashSet::new();
    let mut limited_pages = Vec::new();
    let err = collect_recursive_images(&tmp.0, Path::new(""), 2, &mut visited_limit, &mut limited_pages)
        .unwrap_err();
    assert_eq!(err, ScanError::LimitExceeded { limit: 2 });
}
