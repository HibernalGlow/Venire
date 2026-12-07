use std::path::{Path, PathBuf};

use async_trait::async_trait;
use serde::{Deserialize, Serialize};
use xxhash_rust::xxh3::xxh3_128;

use crate::error::{SourceCoreError, SourceResult};

/// Exact path segment encoder matching Rossi's `vendor/rossi/rust/src/api/simple.rs::encode_path`
/// and `download_storage_layout.dart` (`f_<xxh3_128(segment)>`).
pub fn encode_rossi_path(segment: &str) -> String {
    let hash = xxh3_128(segment.as_bytes()).to_string();
    format!("f_{hash}")
}

/// Sanitize a single path segment so user/remote strings can never escape a root directory.
pub fn sanitize_segment(raw: &str) -> String {
    let cleaned: String = raw
        .trim()
        .chars()
        .map(|c| match c {
            '/' | '\\' | ':' | '*' | '?' | '"' | '<' | '>' | '|' | '\0' => '_',
            _ => c,
        })
        .collect();
    let trimmed = cleaned.trim_matches('.').trim();
    if trimmed.is_empty() {
        "untitled".to_string()
    } else {
        trimmed.to_string()
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AllocatedTarget {
    pub comic_root: PathBuf,
    pub part_path: PathBuf,
    pub final_path: PathBuf,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CommittedAsset {
    pub comic_root: PathBuf,
    pub final_path: PathBuf,
    pub bytes: u64,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StorageStat {
    pub bytes: u64,
    pub file_count: usize,
    pub exists: bool,
}

/// Host-owned storage layout & atomic commit boundary (ADR-0020).
#[async_trait]
pub trait DownloadStorageSink: Send + Sync {
    fn sink_id(&self) -> &'static str;

    /// Canonical root directory for a comic/work under this sink.
    fn comic_root(&self, source_id: &str, comic_id: &str) -> PathBuf;

    /// Allocates parent directories and returns `.part` + final paths for a page.
    async fn allocate_page_target(
        &self,
        source_id: &str,
        comic_id: &str,
        chapter_id: &str,
        page_index: usize,
        extension: &str,
    ) -> SourceResult<AllocatedTarget>;

    /// Atomically commits a completed `.part` file into `final_path`.
    async fn commit_part_file(&self, target: &AllocatedTarget) -> SourceResult<CommittedAsset>;

    /// Cleans up an aborted/cancelled `.part` file without touching committed files.
    async fn abort_part_file(&self, target: &AllocatedTarget) -> SourceResult<()>;

    /// Measures disk footprint strictly inside `comic_root(source_id, comic_id)`.
    async fn measure_comic(&self, source_id: &str, comic_id: &str) -> SourceResult<StorageStat>;

    /// Deletes strictly `comic_root(source_id, comic_id)` and nothing outside it.
    async fn delete_comic(&self, source_id: &str, comic_id: &str) -> SourceResult<u64>;
}

async fn measure_dir_recursive(root: &Path) -> SourceResult<StorageStat> {
    if !tokio::fs::try_exists(root).await? {
        return Ok(StorageStat {
            bytes: 0,
            file_count: 0,
            exists: false,
        });
    }
    let mut stack = vec![root.to_path_buf()];
    let mut total_bytes = 0u64;
    let mut file_count = 0usize;

    while let Some(dir) = stack.pop() {
        let mut entries = tokio::fs::read_dir(&dir).await?;
        while let Some(entry) = entries.next_entry().await? {
            let meta = tokio::fs::symlink_metadata(entry.path()).await?;
            if meta.is_dir() {
                stack.push(entry.path());
            } else if meta.is_file() {
                total_bytes += meta.len();
                file_count += 1;
            }
        }
    }

    Ok(StorageStat {
        bytes: total_bytes,
        file_count,
        exists: true,
    })
}

async fn atomic_commit(target: &AllocatedTarget) -> SourceResult<CommittedAsset> {
    if !tokio::fs::try_exists(&target.part_path).await? {
        return Err(SourceCoreError::Storage {
            message: format!("part file missing: {}", target.part_path.display()),
        });
    }
    if let Some(parent) = target.final_path.parent() {
        tokio::fs::create_dir_all(parent).await?;
    }
    tokio::fs::rename(&target.part_path, &target.final_path).await?;
    let meta = tokio::fs::metadata(&target.final_path).await?;
    Ok(CommittedAsset {
        comic_root: target.comic_root.clone(),
        final_path: target.final_path.clone(),
        bytes: meta.len(),
    })
}

async fn abort_part(target: &AllocatedTarget) -> SourceResult<()> {
    if tokio::fs::try_exists(&target.part_path).await? {
        tokio::fs::remove_file(&target.part_path).await?;
    }
    Ok(())
}

/// Rossi canonical download sink:
/// `<download_root>/f_<xxh3_128(source_id)>/f_<xxh3_128(comic_id)>/<chapter>/<page>.<ext>`
#[derive(Debug, Clone)]
pub struct RossiDownloadSink {
    download_root: PathBuf,
}

impl RossiDownloadSink {
    pub fn new(download_root: impl Into<PathBuf>) -> Self {
        Self {
            download_root: download_root.into(),
        }
    }

    pub fn download_root(&self) -> &Path {
        &self.download_root
    }
}

#[async_trait]
impl DownloadStorageSink for RossiDownloadSink {
    fn sink_id(&self) -> &'static str {
        "rossi_canonical"
    }

    fn comic_root(&self, source_id: &str, comic_id: &str) -> PathBuf {
        self.download_root
            .join(encode_rossi_path(source_id.trim()))
            .join(encode_rossi_path(comic_id.trim()))
    }

    async fn allocate_page_target(
        &self,
        source_id: &str,
        comic_id: &str,
        chapter_id: &str,
        page_index: usize,
        extension: &str,
    ) -> SourceResult<AllocatedTarget> {
        let root = self.comic_root(source_id, comic_id);
        let chapter_dir = root.join(encode_rossi_path(chapter_id.trim()));
        tokio::fs::create_dir_all(&chapter_dir).await?;

        let ext = sanitize_segment(extension.trim_start_matches('.'));
        let file_name = format!("{:04}.{ext}", page_index + 1);
        let final_path = chapter_dir.join(&file_name);
        let part_path = chapter_dir.join(format!("{file_name}.part"));

        Ok(AllocatedTarget {
            comic_root: root,
            part_path,
            final_path,
        })
    }

    async fn commit_part_file(&self, target: &AllocatedTarget) -> SourceResult<CommittedAsset> {
        atomic_commit(target).await
    }

    async fn abort_part_file(&self, target: &AllocatedTarget) -> SourceResult<()> {
        abort_part(target).await
    }

    async fn measure_comic(&self, source_id: &str, comic_id: &str) -> SourceResult<StorageStat> {
        measure_dir_recursive(&self.comic_root(source_id, comic_id)).await
    }

    async fn delete_comic(&self, source_id: &str, comic_id: &str) -> SourceResult<u64> {
        let root = self.comic_root(source_id, comic_id);
        let stat = measure_dir_recursive(&root).await?;
        if stat.exists {
            tokio::fs::remove_dir_all(&root).await?;
        }
        Ok(stat.bytes)
    }
}

/// Standalone Ptilo download sink aligned with ADR-0023 (`.freya/projects/ptilo/downloads/`).
#[derive(Debug, Clone)]
pub struct PtiloStandaloneSink {
    downloads_root: PathBuf,
}

impl PtiloStandaloneSink {
    pub fn new(downloads_root: impl Into<PathBuf>) -> Self {
        Self {
            downloads_root: downloads_root.into(),
        }
    }

    pub fn from_freya_root(freya_root: &Path) -> Self {
        Self::new(freya_root.join("projects").join("ptilo").join("downloads"))
    }
}

#[async_trait]
impl DownloadStorageSink for PtiloStandaloneSink {
    fn sink_id(&self) -> &'static str {
        "ptilo_standalone"
    }

    fn comic_root(&self, _source_id: &str, comic_id: &str) -> PathBuf {
        self.downloads_root.join(sanitize_segment(comic_id))
    }

    async fn allocate_page_target(
        &self,
        source_id: &str,
        comic_id: &str,
        chapter_id: &str,
        page_index: usize,
        extension: &str,
    ) -> SourceResult<AllocatedTarget> {
        let root = self.comic_root(source_id, comic_id);
        let dir = root.join(sanitize_segment(chapter_id));
        tokio::fs::create_dir_all(&dir).await?;

        let ext = sanitize_segment(extension.trim_start_matches('.'));
        let file_name = format!("p{:04}.{ext}", page_index);
        let final_path = dir.join(&file_name);
        let part_path = dir.join(format!("{file_name}.part"));

        Ok(AllocatedTarget {
            comic_root: root,
            part_path,
            final_path,
        })
    }

    async fn commit_part_file(&self, target: &AllocatedTarget) -> SourceResult<CommittedAsset> {
        atomic_commit(target).await
    }

    async fn abort_part_file(&self, target: &AllocatedTarget) -> SourceResult<()> {
        abort_part(target).await
    }

    async fn measure_comic(&self, source_id: &str, comic_id: &str) -> SourceResult<StorageStat> {
        measure_dir_recursive(&self.comic_root(source_id, comic_id)).await
    }

    async fn delete_comic(&self, source_id: &str, comic_id: &str) -> SourceResult<u64> {
        let root = self.comic_root(source_id, comic_id);
        let stat = measure_dir_recursive(&root).await?;
        if stat.exists {
            tokio::fs::remove_dir_all(&root).await?;
        }
        Ok(stat.bytes)
    }
}
