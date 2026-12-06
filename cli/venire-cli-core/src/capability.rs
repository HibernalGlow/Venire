use std::collections::BTreeMap;
use std::path::Path;
use std::sync::Arc;

use async_trait::async_trait;
use serde::Serialize;

use crate::error::CliResult;

/// 跨项目统一搜索结果条目（Rossi 本地漫画 / Ptilo Pixiv & Booru 统一抽象）。
#[derive(Debug, Clone, Serialize)]
pub struct MediaSearchHit {
    pub source: String,
    pub id: String,
    pub title: String,
    pub author: String,
    pub tags: Vec<String>,
    pub kind: String,
}

/// 跨项目统一本地库扫描报告。
#[derive(Debug, Clone, Serialize)]
pub struct LibraryScanReport {
    pub source: String,
    pub root_path: String,
    pub scanned_entries: usize,
    pub archives_detected: usize,
    pub folders_detected: usize,
}

/// 跨项目统一后台任务摘要。
#[derive(Debug, Clone, Serialize)]
pub struct TaskSummary {
    pub source: String,
    pub task_id: String,
    pub title: String,
    pub state: String,
    pub progress: f32,
}

#[async_trait]
pub trait UnifiedSearchProvider: Send + Sync {
    fn source_id(&self) -> &'static str;
    async fn search(&self, query: &str, limit: usize) -> CliResult<Vec<MediaSearchHit>>;
}

#[async_trait]
pub trait LibraryScanProvider: Send + Sync {
    fn source_id(&self) -> &'static str;
    async fn scan(&self, root: &Path) -> CliResult<LibraryScanReport>;
}

#[async_trait]
pub trait TaskManagerProvider: Send + Sync {
    fn source_id(&self) -> &'static str;
    async fn list_tasks(&self) -> CliResult<Vec<TaskSummary>>;
}

/// 跨项目能力注册表：由各个 `CliModule` 注册，`cli-cross` 严格只面向本注册表编程。
#[derive(Default)]
pub struct CapabilityRegistry {
    search_providers: BTreeMap<String, Arc<dyn UnifiedSearchProvider>>,
    library_providers: BTreeMap<String, Arc<dyn LibraryScanProvider>>,
    task_providers: BTreeMap<String, Arc<dyn TaskManagerProvider>>,
}

impl CapabilityRegistry {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn register_search(&mut self, provider: Arc<dyn UnifiedSearchProvider>) {
        self.search_providers
            .insert(provider.source_id().to_string(), provider);
    }

    pub fn register_library(&mut self, provider: Arc<dyn LibraryScanProvider>) {
        self.library_providers
            .insert(provider.source_id().to_string(), provider);
    }

    pub fn register_tasks(&mut self, provider: Arc<dyn TaskManagerProvider>) {
        self.task_providers
            .insert(provider.source_id().to_string(), provider);
    }

    pub fn search_provider(&self, source: &str) -> Option<Arc<dyn UnifiedSearchProvider>> {
        self.search_providers.get(source).cloned()
    }

    pub fn all_search_providers(&self) -> Vec<Arc<dyn UnifiedSearchProvider>> {
        self.search_providers.values().cloned().collect()
    }

    pub fn search_source_ids(&self) -> Vec<String> {
        self.search_providers.keys().cloned().collect()
    }

    pub fn library_provider(&self, source: &str) -> Option<Arc<dyn LibraryScanProvider>> {
        self.library_providers.get(source).cloned()
    }

    pub fn all_library_providers(&self) -> Vec<Arc<dyn LibraryScanProvider>> {
        self.library_providers.values().cloned().collect()
    }

    pub fn all_task_providers(&self) -> Vec<Arc<dyn TaskManagerProvider>> {
        self.task_providers.values().cloned().collect()
    }
}
