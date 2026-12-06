use std::collections::{BTreeMap, HashMap};
use std::path::{Path, PathBuf};
use std::sync::{Arc, RwLock};
use std::time::Duration;

use async_trait::async_trait;
use ptilo_network::{DirectTransportMode, SourceNetworkPolicy};
use tokio::io::AsyncWriteExt;

use crate::download_transport::{
    CancelToken, DownloadPageRequest, DownloadTransport, ProgressReporter,
};
use crate::error::{SourceCoreError, SourceResult};
use crate::source_driver::{
    NativeSourceDriver, SourceCapabilities, SourceDescriptor, SourceFeedPage, SourceQuery,
};
use crate::virtual_book::{
    HistoryPolicy, SourceChapter, SourcePage, VirtualBookDescriptor, VirtualBookKind,
};

pub const PTILO_SOURCE_ID: &str = "ptilo";
pub const PIXIV_REFERER: &str = "https://www.pixiv.net/";

/// Pluggable Rust byte-stream fetcher backing `PtiloDownloadTransport`.
/// Production wires `ptilo-network` / `venire_network_direct` (ADR-0010);
/// offline tests & local mirrors can inject deterministic backends without network.
#[async_trait]
pub trait PtiloFetchBackend: Send + Sync {
    async fn fetch_bytes(
        &self,
        url: &str,
        headers: &BTreeMap<String, String>,
        policy: &SourceNetworkPolicy,
    ) -> SourceResult<Vec<u8>>;
}

/// Deterministic in-memory/file backend for offline verification and local CLI fixtures.
#[derive(Default)]
pub struct InMemoryPtiloBackend {
    blobs: RwLock<HashMap<String, Vec<u8>>>,
    chunk_size: usize,
    chunk_delay: Duration,
    fetch_count: std::sync::atomic::AtomicUsize,
}

impl InMemoryPtiloBackend {
    pub fn new(chunk_size: usize, chunk_delay: Duration) -> Self {
        Self {
            blobs: RwLock::new(HashMap::new()),
            chunk_size: chunk_size.max(1),
            chunk_delay,
            fetch_count: std::sync::atomic::AtomicUsize::new(0),
        }
    }

    pub fn insert_blob(&self, url: impl Into<String>, bytes: Vec<u8>) {
        if let Ok(mut guard) = self.blobs.write() {
            guard.insert(url.into(), bytes);
        }
    }

    pub fn fetch_count(&self) -> usize {
        self.fetch_count.load(std::sync::atomic::Ordering::SeqCst)
    }

    pub fn chunk_size(&self) -> usize {
        self.chunk_size
    }

    pub fn chunk_delay(&self) -> Duration {
        self.chunk_delay
    }
}

#[async_trait]
impl PtiloFetchBackend for InMemoryPtiloBackend {
    async fn fetch_bytes(
        &self,
        url: &str,
        _headers: &BTreeMap<String, String>,
        _policy: &SourceNetworkPolicy,
    ) -> SourceResult<Vec<u8>> {
        self.fetch_count
            .fetch_add(1, std::sync::atomic::Ordering::SeqCst);
        let guard = self.blobs.read().map_err(|_| SourceCoreError::Transport {
            source_id: PTILO_SOURCE_ID.into(),
            message: "backend lock poisoned".into(),
        })?;
        guard
            .get(url)
            .cloned()
            .ok_or_else(|| SourceCoreError::NotFound {
                message: format!("no blob registered for url: {url}"),
            })
    }
}

/// Ptilo direct-connection download transport (Phase 2, ADR-0020).
/// Owns ADR-0010 `SourceNetworkPolicy` (DoH/ECH/SNI bypass) and Pixiv/Booru Referer signing,
/// streaming bytes directly into the host-allocated `.part` file.
pub struct PtiloDownloadTransport {
    policy: SourceNetworkPolicy,
    backend: Arc<dyn PtiloFetchBackend>,
    chunk_size: usize,
    chunk_delay: Duration,
}

impl PtiloDownloadTransport {
    pub fn new(backend: Arc<dyn PtiloFetchBackend>) -> Self {
        Self {
            policy: SourceNetworkPolicy::default_pixiv(),
            backend,
            chunk_size: 64 * 1024,
            chunk_delay: Duration::ZERO,
        }
    }

    pub fn with_policy(mut self, policy: SourceNetworkPolicy) -> Self {
        self.policy = policy;
        self
    }

    pub fn with_streaming_tuning(mut self, chunk_size: usize, chunk_delay: Duration) -> Self {
        self.chunk_size = chunk_size.max(1);
        self.chunk_delay = chunk_delay;
        self
    }

    pub fn policy(&self) -> &SourceNetworkPolicy {
        &self.policy
    }

    pub fn effective_headers(req: &DownloadPageRequest) -> BTreeMap<String, String> {
        let mut headers = req.headers.clone();
        if req.url.contains("pximg.net") || req.url.contains("pixiv.net") {
            headers
                .entry("Referer".to_string())
                .or_insert_with(|| PIXIV_REFERER.to_string());
        }
        headers
    }

    pub fn uses_direct_ech(&self) -> bool {
        self.policy.mode == DirectTransportMode::RustRhttpDirect && self.policy.enable_ech
    }
}

#[async_trait]
impl DownloadTransport for PtiloDownloadTransport {
    fn source_id(&self) -> &str {
        PTILO_SOURCE_ID
    }

    async fn fetch_page_to_part(
        &self,
        req: &DownloadPageRequest,
        part_path: &Path,
        cancel: &CancelToken,
        progress: &ProgressReporter,
    ) -> SourceResult<u64> {
        if cancel.is_cancelled() {
            return Err(SourceCoreError::Cancelled {
                task_id: req.task_id.clone(),
            });
        }

        let headers = Self::effective_headers(req);
        let bytes = self
            .backend
            .fetch_bytes(&req.url, &headers, &self.policy)
            .await?;
        let total = bytes.len() as u64;

        let mut file = tokio::fs::File::create(part_path).await?;
        let mut written = 0u64;
        for chunk in bytes.chunks(self.chunk_size) {
            if cancel.is_cancelled() {
                drop(file);
                return Err(SourceCoreError::Cancelled {
                    task_id: req.task_id.clone(),
                });
            }
            if !self.chunk_delay.is_zero() {
                tokio::time::sleep(self.chunk_delay).await;
            }
            file.write_all(chunk).await?;
            written += chunk.len() as u64;
            progress.report_running(written, Some(total));
        }
        file.flush().await?;
        Ok(written)
    }
}

/// Ptilo catalog item used to construct unified `VirtualBookDescriptor` entries.
#[derive(Debug, Clone)]
pub struct PtiloCatalogWork {
    pub work_id: String,
    pub title: String,
    pub artist_id: String,
    pub artist_name: String,
    pub tags: Vec<String>,
    pub pages: Vec<SourcePage>,
    pub series_id: Option<String>,
    pub series_title: Option<String>,
    pub local_cache_paths: HashMap<usize, PathBuf>,
}

/// Native Rust source driver registering Ptilo as a first-class source in Rossi (ADR-0020).
#[derive(Default)]
pub struct PtiloNativeSourceDriver {
    works: RwLock<BTreeMap<String, PtiloCatalogWork>>,
}

impl PtiloNativeSourceDriver {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn upsert_work(&self, work: PtiloCatalogWork) {
        if let Ok(mut guard) = self.works.write() {
            guard.insert(work.work_id.clone(), work);
        }
    }

    /// Wraps a single artwork into an ephemeral 1-chapter book (`illust:<work_id>`).
    pub fn artwork_to_book(work: &PtiloCatalogWork) -> VirtualBookDescriptor {
        let cover = work.pages.first().map(|p| p.url.clone());
        VirtualBookDescriptor {
            source_id: PTILO_SOURCE_ID.to_string(),
            comic_id: VirtualBookDescriptor::canonical_comic_id(
                VirtualBookKind::Artwork,
                &work.work_id,
            ),
            kind: VirtualBookKind::Artwork,
            title: work.title.clone(),
            artist_id: Some(work.artist_id.clone()),
            artist_name: Some(work.artist_name.clone()),
            cover_url: cover,
            tags: work.tags.clone(),
            history_policy: HistoryPolicy::ephemeral_session(),
            chapters: vec![SourceChapter {
                chapter_id: work.work_id.clone(),
                work_id: work.work_id.clone(),
                title: work.title.clone(),
                order: 0,
                artist_id: Some(work.artist_id.clone()),
                artist_name: Some(work.artist_name.clone()),
                tags: work.tags.clone(),
                pages: work.pages.clone(),
            }],
        }
    }

    /// Bundles a search result, tag pool, or quick-review batch into a single
    /// ephemeral virtual book where each artwork is one chapter.
    pub fn build_session_book(
        kind: VirtualBookKind,
        session_key: &str,
        title: impl Into<String>,
        works: &[PtiloCatalogWork],
    ) -> VirtualBookDescriptor {
        let chapters = works
            .iter()
            .enumerate()
            .map(|(idx, w)| SourceChapter {
                chapter_id: w.work_id.clone(),
                work_id: w.work_id.clone(),
                title: w.title.clone(),
                order: idx as u32,
                artist_id: Some(w.artist_id.clone()),
                artist_name: Some(w.artist_name.clone()),
                tags: w.tags.clone(),
                pages: w.pages.clone(),
            })
            .collect::<Vec<_>>();
        let cover = works.first().and_then(|w| w.pages.first().map(|p| p.url.clone()));
        VirtualBookDescriptor {
            source_id: PTILO_SOURCE_ID.to_string(),
            comic_id: VirtualBookDescriptor::canonical_comic_id(kind, session_key),
            kind,
            title: title.into(),
            artist_id: None,
            artist_name: None,
            cover_url: cover,
            tags: Vec::new(),
            history_policy: HistoryPolicy::ephemeral_session(),
            chapters,
        }
    }
}

#[async_trait]
impl NativeSourceDriver for PtiloNativeSourceDriver {
    fn descriptor(&self) -> SourceDescriptor {
        SourceDescriptor {
            source_id: PTILO_SOURCE_ID.to_string(),
            display_name: "Ptilo".to_string(),
            description: "Pixiv & Booru 原生直连源（绕过 QuickJS，支持虚拟书与流式直写）".to_string(),
            capabilities: SourceCapabilities {
                supports_search: true,
                supports_series: true,
                supports_quick_review: true,
                supports_direct_download: true,
                bypasses_quickjs: true,
            },
        }
    }

    async fn search(&self, query: &SourceQuery) -> SourceResult<SourceFeedPage> {
        let kw = query.keyword.trim().to_lowercase();
        let guard = self.works.read().map_err(|_| SourceCoreError::Storage {
            message: "ptilo catalog lock poisoned".into(),
        })?;
        let matched: Vec<PtiloCatalogWork> = guard
            .values()
            .filter(|w| {
                kw.is_empty()
                    || w.title.to_lowercase().contains(&kw)
                    || w.artist_name.to_lowercase().contains(&kw)
                    || w.tags.iter().any(|t| t.to_lowercase().contains(&kw))
            })
            .take(query.page_size.max(1))
            .cloned()
            .collect();

        let items = matched.iter().map(Self::artwork_to_book).collect::<Vec<_>>();
        let session_kind = query.kind_hint.unwrap_or(VirtualBookKind::SearchSession);
        let session_book = if matched.is_empty() {
            None
        } else {
            Some(Self::build_session_book(
                session_kind,
                &query.keyword,
                format!("Ptilo 搜索: {}", query.keyword),
                &matched,
            ))
        };

        Ok(SourceFeedPage {
            source_id: PTILO_SOURCE_ID.to_string(),
            query: query.keyword.clone(),
            page: query.page,
            has_more: false,
            items,
            session_book,
        })
    }

    async fn resolve_book(&self, comic_id: &str) -> SourceResult<VirtualBookDescriptor> {
        let guard = self.works.read().map_err(|_| SourceCoreError::Storage {
            message: "ptilo catalog lock poisoned".into(),
        })?;

        if let Some(work_id) = comic_id.strip_prefix("illust:") {
            let work = guard
                .get(work_id)
                .ok_or_else(|| SourceCoreError::NotFound {
                    message: format!("artwork not found: {work_id}"),
                })?;
            return Ok(Self::artwork_to_book(work));
        }

        if let Some(series_id) = comic_id.strip_prefix("series:") {
            let works: Vec<PtiloCatalogWork> = guard
                .values()
                .filter(|w| w.series_id.as_deref() == Some(series_id))
                .cloned()
                .collect();
            if works.is_empty() {
                return Err(SourceCoreError::NotFound {
                    message: format!("series not found: {series_id}"),
                });
            }
            let title = works[0]
                .series_title
                .clone()
                .unwrap_or_else(|| format!("Series {series_id}"));
            let mut book =
                Self::build_session_book(VirtualBookKind::Series, series_id, title, &works);
            book.artist_id = Some(works[0].artist_id.clone());
            book.artist_name = Some(works[0].artist_name.clone());
            book.history_policy = HistoryPolicy::persisted_library_item();
            return Ok(book);
        }

        if let Some(artist_id) = comic_id.strip_prefix("artist:") {
            let works: Vec<PtiloCatalogWork> = guard
                .values()
                .filter(|w| w.artist_id == artist_id)
                .cloned()
                .collect();
            if works.is_empty() {
                return Err(SourceCoreError::NotFound {
                    message: format!("artist not found: {artist_id}"),
                });
            }
            let title = format!("{} 作品集", works[0].artist_name);
            let mut book = Self::build_session_book(
                VirtualBookKind::ArtistPortfolio,
                artist_id,
                title,
                &works,
            );
            book.artist_id = Some(artist_id.to_string());
            book.artist_name = Some(works[0].artist_name.clone());
            book.history_policy = HistoryPolicy::persisted_library_item();
            return Ok(book);
        }

        Err(SourceCoreError::NotFound {
            message: format!("unsupported comic_id: {comic_id}"),
        })
    }

    async fn resolve_chapter_pages(
        &self,
        _comic_id: &str,
        chapter_id: &str,
    ) -> SourceResult<Vec<SourcePage>> {
        let guard = self.works.read().map_err(|_| SourceCoreError::Storage {
            message: "ptilo catalog lock poisoned".into(),
        })?;
        let work = guard
            .get(chapter_id)
            .ok_or_else(|| SourceCoreError::NotFound {
                message: format!("chapter/work not found: {chapter_id}"),
            })?;
        Ok(work.pages.clone())
    }
}
