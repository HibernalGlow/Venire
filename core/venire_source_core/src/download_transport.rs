use std::collections::BTreeMap;
use std::path::{Path, PathBuf};
use std::sync::Arc;
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::{Duration, Instant};

use async_trait::async_trait;
use serde::{Deserialize, Serialize};
use tokio::sync::{Notify, Semaphore, broadcast};

use crate::error::{SourceCoreError, SourceResult};
use crate::storage_sink::{CommittedAsset, DownloadStorageSink};

/// Cooperative cancellation token shared across orchestrator, transport, and sink.
#[derive(Debug, Clone, Default)]
pub struct CancelToken {
    cancelled: Arc<AtomicBool>,
    notify: Arc<Notify>,
}

impl CancelToken {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn cancel(&self) {
        self.cancelled.store(true, Ordering::SeqCst);
        self.notify.notify_waiters();
    }

    pub fn is_cancelled(&self) -> bool {
        self.cancelled.load(Ordering::SeqCst)
    }

    pub async fn cancelled(&self) {
        if self.is_cancelled() {
            return;
        }
        self.notify.notified().await;
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum DownloadStatus {
    Queued,
    Running,
    Completed,
    Cancelled,
    Failed,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DownloadProgressEvent {
    pub task_id: String,
    pub source_id: String,
    pub comic_id: String,
    pub chapter_id: String,
    pub page_index: usize,
    pub status: DownloadStatus,
    pub downloaded_bytes: u64,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub total_bytes: Option<u64>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub final_path: Option<PathBuf>,
    #[serde(default)]
    pub cache_reused: bool,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DownloadPageRequest {
    pub task_id: String,
    pub source_id: String,
    pub comic_id: String,
    pub chapter_id: String,
    pub work_id: String,
    pub page_index: usize,
    pub url: String,
    pub extension: String,
    #[serde(default)]
    pub headers: BTreeMap<String, String>,
    /// Optional local cache path already resolved by online reader; when present
    /// and readable, the orchestrator copies/links directly into the sink without
    /// hitting the remote network again (ADR-0020 §4.4).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub existing_cache_path: Option<PathBuf>,
}

/// Progress reporting sink passed to a `DownloadTransport` implementation.
#[derive(Clone)]
pub struct ProgressReporter {
    tx: broadcast::Sender<DownloadProgressEvent>,
    req: DownloadPageRequest,
    min_interval: Duration,
    last_emit: Arc<std::sync::Mutex<Instant>>,
}

impl ProgressReporter {
    pub fn new(
        tx: broadcast::Sender<DownloadProgressEvent>,
        req: DownloadPageRequest,
        min_interval: Duration,
    ) -> Self {
        let initial = Instant::now() - min_interval;
        Self {
            tx,
            req,
            min_interval,
            last_emit: Arc::new(std::sync::Mutex::new(initial)),
        }
    }

    pub fn report_running(&self, downloaded_bytes: u64, total_bytes: Option<u64>) {
        let should_emit = if let Ok(mut guard) = self.last_emit.lock() {
            let now = Instant::now();
            if now.duration_since(*guard) >= self.min_interval {
                *guard = now;
                true
            } else {
                false
            }
        } else {
            true
        };
        if !should_emit {
            return;
        }
        let _ = self.tx.send(DownloadProgressEvent {
            task_id: self.req.task_id.clone(),
            source_id: self.req.source_id.clone(),
            comic_id: self.req.comic_id.clone(),
            chapter_id: self.req.chapter_id.clone(),
            page_index: self.req.page_index,
            status: DownloadStatus::Running,
            downloaded_bytes,
            total_bytes,
            final_path: None,
            cache_reused: false,
            error: None,
        });
    }
}

/// Source-owned network transport driver (implemented by `ptilo-network` adapter).
/// Streams bytes directly into `part_path` in Rust without crossing UI FFI heaps.
#[async_trait]
pub trait DownloadTransport: Send + Sync {
    fn source_id(&self) -> &str;

    async fn fetch_page_to_part(
        &self,
        req: &DownloadPageRequest,
        part_path: &Path,
        cancel: &CancelToken,
        progress: &ProgressReporter,
    ) -> SourceResult<u64>;
}

/// Coordinates host-owned `DownloadStorageSink` + source-owned `DownloadTransport`.
pub struct DownloadOrchestrator {
    semaphore: Arc<Semaphore>,
    throttle_interval: Duration,
    events_tx: broadcast::Sender<DownloadProgressEvent>,
}

impl DownloadOrchestrator {
    pub fn new(max_concurrency: usize, throttle_interval: Duration) -> Self {
        let (events_tx, _) = broadcast::channel(512);
        Self {
            semaphore: Arc::new(Semaphore::new(max_concurrency.max(1))),
            throttle_interval,
            events_tx,
        }
    }

    pub fn subscribe(&self) -> broadcast::Receiver<DownloadProgressEvent> {
        self.events_tx.subscribe()
    }

    pub async fn execute_page(
        &self,
        req: DownloadPageRequest,
        transport: &dyn DownloadTransport,
        sink: &dyn DownloadStorageSink,
        cancel: &CancelToken,
    ) -> SourceResult<CommittedAsset> {
        let _ = self.events_tx.send(DownloadProgressEvent {
            task_id: req.task_id.clone(),
            source_id: req.source_id.clone(),
            comic_id: req.comic_id.clone(),
            chapter_id: req.chapter_id.clone(),
            page_index: req.page_index,
            status: DownloadStatus::Queued,
            downloaded_bytes: 0,
            total_bytes: None,
            final_path: None,
            cache_reused: false,
            error: None,
        });

        let _permit = self
            .semaphore
            .clone()
            .acquire_owned()
            .await
            .map_err(|_| SourceCoreError::Storage {
                message: "download orchestrator semaphore closed".into(),
            })?;

        if cancel.is_cancelled() {
            self.emit_cancelled(&req);
            return Err(SourceCoreError::Cancelled {
                task_id: req.task_id,
            });
        }

        let target = sink
            .allocate_page_target(
                &req.source_id,
                &req.comic_id,
                &req.chapter_id,
                req.page_index,
                &req.extension,
            )
            .await?;

        let mut cache_reused = false;
        let fetch_outcome: SourceResult<u64> = if let Some(cache_path) = &req.existing_cache_path {
            if tokio::fs::try_exists(cache_path).await.unwrap_or(false) {
                cache_reused = true;
                tokio::fs::copy(cache_path, &target.part_path)
                    .await
                    .map_err(SourceCoreError::from)
            } else {
                let reporter =
                    ProgressReporter::new(self.events_tx.clone(), req.clone(), self.throttle_interval);
                transport
                    .fetch_page_to_part(&req, &target.part_path, cancel, &reporter)
                    .await
            }
        } else {
            let reporter =
                ProgressReporter::new(self.events_tx.clone(), req.clone(), self.throttle_interval);
            transport
                .fetch_page_to_part(&req, &target.part_path, cancel, &reporter)
                .await
        };

        match fetch_outcome {
            Ok(_) => {
                if cancel.is_cancelled() {
                    let _ = sink.abort_part_file(&target).await;
                    self.emit_cancelled(&req);
                    return Err(SourceCoreError::Cancelled {
                        task_id: req.task_id,
                    });
                }
                let committed = sink.commit_part_file(&target).await?;
                let _ = self.events_tx.send(DownloadProgressEvent {
                    task_id: req.task_id.clone(),
                    source_id: req.source_id.clone(),
                    comic_id: req.comic_id.clone(),
                    chapter_id: req.chapter_id.clone(),
                    page_index: req.page_index,
                    status: DownloadStatus::Completed,
                    downloaded_bytes: committed.bytes,
                    total_bytes: Some(committed.bytes),
                    final_path: Some(committed.final_path.clone()),
                    cache_reused,
                    error: None,
                });
                Ok(committed)
            }
            Err(err) => {
                let _ = sink.abort_part_file(&target).await;
                if matches!(err, SourceCoreError::Cancelled { .. }) {
                    self.emit_cancelled(&req);
                } else {
                    let _ = self.events_tx.send(DownloadProgressEvent {
                        task_id: req.task_id.clone(),
                        source_id: req.source_id.clone(),
                        comic_id: req.comic_id.clone(),
                        chapter_id: req.chapter_id.clone(),
                        page_index: req.page_index,
                        status: DownloadStatus::Failed,
                        downloaded_bytes: 0,
                        total_bytes: None,
                        final_path: None,
                        cache_reused,
                        error: Some(err.to_string()),
                    });
                }
                Err(err)
            }
        }
    }

    fn emit_cancelled(&self, req: &DownloadPageRequest) {
        let _ = self.events_tx.send(DownloadProgressEvent {
            task_id: req.task_id.clone(),
            source_id: req.source_id.clone(),
            comic_id: req.comic_id.clone(),
            chapter_id: req.chapter_id.clone(),
            page_index: req.page_index,
            status: DownloadStatus::Cancelled,
            downloaded_bytes: 0,
            total_bytes: None,
            final_path: None,
            cache_reused: false,
            error: Some("cancelled".into()),
        });
    }
}
