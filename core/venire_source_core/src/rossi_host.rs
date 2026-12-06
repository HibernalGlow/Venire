use std::collections::{BTreeMap, HashMap};
use std::path::PathBuf;
use std::sync::{Arc, RwLock};
use std::time::Duration;

use serde::{Deserialize, Serialize};

use crate::download_transport::{
    CancelToken, DownloadOrchestrator, DownloadPageRequest, DownloadTransport,
};
use crate::error::{SourceCoreError, SourceResult};
use crate::source_driver::{NativeSourceDriver, NativeSourceRegistry};
use crate::storage_sink::{DownloadStorageSink, RossiDownloadSink, StorageStat};
use crate::virtual_book::VirtualBookDescriptor;

/// Mirrors Rossi's `database.downloads` record keyed by `$source:$comic_id`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DownloadRecord {
    pub key: String,
    pub source_id: String,
    pub comic_id: String,
    pub title: String,
    pub category: String,
    pub storage_root: PathBuf,
    pub page_paths: Vec<PathBuf>,
    pub total_bytes: u64,
    pub offline_ready: bool,
}

/// Lightweight cross-engine reference reconciled back to Ptilo Keep / download index
/// without storing a second physical copy of the image bytes (ADR-0020 §4).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ArchiveReferenceEvent {
    pub source_id: String,
    pub comic_id: String,
    pub work_ids: Vec<String>,
    pub category: String,
    pub canonical_root: PathBuf,
    pub page_paths: Vec<PathBuf>,
    pub total_bytes: u64,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HostHistoryEntry {
    pub source_id: String,
    pub comic_id: String,
    pub title: String,
    pub chapter_index: usize,
    pub page_index: usize,
}

/// Framework-agnostic Rust host combining Rossi's `NativeSourceRegistry`,
/// `RossiDownloadSink`, `DownloadOrchestrator`, history isolation, and Ptilo
/// archive-reference reconciliation (Phase 3, ADR-0020).
pub struct RossiNativeSourceHost {
    registry: Arc<NativeSourceRegistry>,
    transports: RwLock<HashMap<String, Arc<dyn DownloadTransport>>>,
    sink: Arc<RossiDownloadSink>,
    orchestrator: Arc<DownloadOrchestrator>,
    downloads: RwLock<BTreeMap<String, DownloadRecord>>,
    host_history: RwLock<Vec<HostHistoryEntry>>,
    archive_events: RwLock<Vec<ArchiveReferenceEvent>>,
}

impl RossiNativeSourceHost {
    pub fn new(download_root: impl Into<PathBuf>, max_concurrency: usize) -> Self {
        Self {
            registry: Arc::new(NativeSourceRegistry::new()),
            transports: RwLock::new(HashMap::new()),
            sink: Arc::new(RossiDownloadSink::new(download_root)),
            orchestrator: Arc::new(DownloadOrchestrator::new(
                max_concurrency,
                Duration::from_millis(150),
            )),
            downloads: RwLock::new(BTreeMap::new()),
            host_history: RwLock::new(Vec::new()),
            archive_events: RwLock::new(Vec::new()),
        }
    }

    pub fn registry(&self) -> &Arc<NativeSourceRegistry> {
        &self.registry
    }

    pub fn sink(&self) -> &Arc<RossiDownloadSink> {
        &self.sink
    }

    pub fn orchestrator(&self) -> &Arc<DownloadOrchestrator> {
        &self.orchestrator
    }

    pub fn register_native_source(
        &self,
        driver: Arc<dyn NativeSourceDriver>,
        transport: Arc<dyn DownloadTransport>,
    ) -> SourceResult<()> {
        let source_id = driver.descriptor().source_id.clone();
        self.registry.register(driver)?;
        let mut guard = self.transports.write().map_err(|_| SourceCoreError::Storage {
            message: "transports lock poisoned".into(),
        })?;
        guard.insert(source_id, transport);
        Ok(())
    }

    /// Opens a virtual book in Rossi respecting ADR-0015 history isolation:
    /// ephemeral / `persist_in_host_history == false` books never write to `host_history`.
    pub fn record_open_session(
        &self,
        book: &VirtualBookDescriptor,
        chapter_index: usize,
        page_index: usize,
    ) -> SourceResult<bool> {
        if !book.history_policy.persist_in_host_history {
            return Ok(false);
        }
        let mut guard = self.host_history.write().map_err(|_| SourceCoreError::Storage {
            message: "host history lock poisoned".into(),
        })?;
        guard.push(HostHistoryEntry {
            source_id: book.source_id.clone(),
            comic_id: book.comic_id.clone(),
            title: book.title.clone(),
            chapter_index,
            page_index,
        });
        Ok(true)
    }

    pub fn host_history(&self) -> Vec<HostHistoryEntry> {
        self.host_history
            .read()
            .map(|g| g.clone())
            .unwrap_or_default()
    }

    pub fn archive_events(&self) -> Vec<ArchiveReferenceEvent> {
        self.archive_events
            .read()
            .map(|g| g.clone())
            .unwrap_or_default()
    }

    pub fn get_download_record(&self, source_id: &str, comic_id: &str) -> Option<DownloadRecord> {
        let key = format!("{}:{}", source_id.trim(), comic_id.trim());
        self.downloads.read().ok()?.get(&key).cloned()
    }

    pub fn list_downloads_by_category(&self, category: &str) -> Vec<DownloadRecord> {
        self.downloads
            .read()
            .map(|g| {
                g.values()
                    .filter(|rec| rec.category == category)
                    .cloned()
                    .collect()
            })
            .unwrap_or_default()
    }

    /// Materializes a single chapter from an ephemeral search/review session book
    /// and downloads ONLY that standalone artwork (`illust:<work_id>`) into the chosen Rossi category.
    pub async fn download_chapter_from_session(
        &self,
        session_book: &VirtualBookDescriptor,
        chapter_index: usize,
        category: impl Into<String>,
        cancel: &CancelToken,
    ) -> SourceResult<DownloadRecord> {
        let materialized = session_book.materialize_chapter(chapter_index)?;
        self.download_book(&materialized, category, cancel).await
    }

    /// Downloads all pages of a persisted/materialized book via the registered native
    /// `DownloadTransport` directly into `RossiDownloadSink` (single physical copy).
    pub async fn download_book(
        &self,
        book: &VirtualBookDescriptor,
        category: impl Into<String>,
        cancel: &CancelToken,
    ) -> SourceResult<DownloadRecord> {
        let persisted = book.promote_to_library()?;
        let transport = {
            let guard = self.transports.read().map_err(|_| SourceCoreError::Storage {
                message: "transports lock poisoned".into(),
            })?;
            guard
                .get(&persisted.source_id)
                .cloned()
                .ok_or_else(|| SourceCoreError::SourceNotFound {
                    source_id: persisted.source_id.clone(),
                })?
        };

        let mut page_paths = Vec::new();
        let mut total_bytes = 0u64;
        let mut work_ids = Vec::new();

        for chapter in &persisted.chapters {
            work_ids.push(chapter.work_id.clone());
            for page in &chapter.pages {
                let req = DownloadPageRequest {
                    task_id: format!(
                        "{}:{}:{}:{}",
                        persisted.source_id, persisted.comic_id, chapter.chapter_id, page.index
                    ),
                    source_id: persisted.source_id.clone(),
                    comic_id: persisted.comic_id.clone(),
                    chapter_id: chapter.chapter_id.clone(),
                    work_id: chapter.work_id.clone(),
                    page_index: page.index,
                    url: page.url.clone(),
                    extension: page.extension.clone(),
                    headers: BTreeMap::new(),
                    existing_cache_path: None,
                };
                let committed = self
                    .orchestrator
                    .execute_page(req, transport.as_ref(), self.sink.as_ref(), cancel)
                    .await?;
                total_bytes += committed.bytes;
                page_paths.push(committed.final_path);
            }
        }

        let category_str = category.into();
        let storage_root = self
            .sink
            .comic_root(&persisted.source_id, &persisted.comic_id);
        let key = format!("{}:{}", persisted.source_id, persisted.comic_id);
        let record = DownloadRecord {
            key: key.clone(),
            source_id: persisted.source_id.clone(),
            comic_id: persisted.comic_id.clone(),
            title: persisted.title.clone(),
            category: category_str.clone(),
            storage_root: storage_root.clone(),
            page_paths: page_paths.clone(),
            total_bytes,
            offline_ready: !page_paths.is_empty(),
        };

        {
            let mut guard = self.downloads.write().map_err(|_| SourceCoreError::Storage {
                message: "downloads lock poisoned".into(),
            })?;
            guard.insert(key, record.clone());
        }

        {
            let mut events = self
                .archive_events
                .write()
                .map_err(|_| SourceCoreError::Storage {
                    message: "archive_events lock poisoned".into(),
                })?;
            events.push(ArchiveReferenceEvent {
                source_id: persisted.source_id,
                comic_id: persisted.comic_id,
                work_ids,
                category: category_str,
                canonical_root: storage_root,
                page_paths,
                total_bytes,
            });
        }

        Ok(record)
    }

    pub async fn measure_downloaded_book(
        &self,
        source_id: &str,
        comic_id: &str,
    ) -> SourceResult<StorageStat> {
        self.sink.measure_comic(source_id, comic_id).await
    }

    /// Deletes strictly the Rossi canonical files and download index record;
    /// never touches external template export directories (ADR-0020 §4.3).
    pub async fn delete_downloaded_book(
        &self,
        source_id: &str,
        comic_id: &str,
    ) -> SourceResult<u64> {
        let freed = self.sink.delete_comic(source_id, comic_id).await?;
        let key = format!("{}:{}", source_id.trim(), comic_id.trim());
        if let Ok(mut guard) = self.downloads.write() {
            guard.remove(&key);
        }
        Ok(freed)
    }
}
