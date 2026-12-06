use std::collections::BTreeMap;
use std::sync::{Arc, RwLock};

use async_trait::async_trait;
use serde::{Deserialize, Serialize};

use crate::error::{SourceCoreError, SourceResult};
use crate::virtual_book::{SourcePage, VirtualBookDescriptor, VirtualBookKind};

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SourceCapabilities {
    pub supports_search: bool,
    pub supports_series: bool,
    pub supports_quick_review: bool,
    pub supports_direct_download: bool,
    pub bypasses_quickjs: bool,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SourceDescriptor {
    pub source_id: String,
    pub display_name: String,
    pub description: String,
    pub capabilities: SourceCapabilities,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SourceQuery {
    pub keyword: String,
    pub page: u32,
    pub page_size: usize,
    #[serde(default)]
    pub kind_hint: Option<VirtualBookKind>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SourceFeedPage {
    pub source_id: String,
    pub query: String,
    pub page: u32,
    pub has_more: bool,
    pub items: Vec<VirtualBookDescriptor>,
    /// Optional unified virtual book bundling this feed page as a sequential
    /// session so the reader can open search results like a book.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub session_book: Option<VirtualBookDescriptor>,
}

/// Native Rust source driver registered alongside Breeze QuickJS plugins (ADR-0020).
#[async_trait]
pub trait NativeSourceDriver: Send + Sync {
    fn descriptor(&self) -> SourceDescriptor;

    async fn search(&self, query: &SourceQuery) -> SourceResult<SourceFeedPage>;

    async fn resolve_book(&self, comic_id: &str) -> SourceResult<VirtualBookDescriptor>;

    async fn resolve_chapter_pages(
        &self,
        comic_id: &str,
        chapter_id: &str,
    ) -> SourceResult<Vec<SourcePage>>;
}

/// Process-local registry of native Rust sources (e.g., `ptilo`).
#[derive(Default)]
pub struct NativeSourceRegistry {
    drivers: RwLock<BTreeMap<String, Arc<dyn NativeSourceDriver>>>,
}

impl NativeSourceRegistry {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn register(&self, driver: Arc<dyn NativeSourceDriver>) -> SourceResult<()> {
        let id = driver.descriptor().source_id.trim().to_string();
        if id.is_empty() {
            return Err(SourceCoreError::InvalidArgument {
                message: "source_id cannot be empty".into(),
            });
        }
        let mut guard = self.drivers.write().map_err(|_| SourceCoreError::Storage {
            message: "native source registry lock poisoned".into(),
        })?;
        guard.insert(id, driver);
        Ok(())
    }

    pub fn unregister(&self, source_id: &str) -> SourceResult<bool> {
        let mut guard = self.drivers.write().map_err(|_| SourceCoreError::Storage {
            message: "native source registry lock poisoned".into(),
        })?;
        Ok(guard.remove(source_id.trim()).is_some())
    }

    pub fn get(&self, source_id: &str) -> Option<Arc<dyn NativeSourceDriver>> {
        self.drivers.read().ok()?.get(source_id.trim()).cloned()
    }

    pub fn list(&self) -> Vec<SourceDescriptor> {
        self.drivers
            .read()
            .map(|guard| guard.values().map(|d| d.descriptor()).collect())
            .unwrap_or_default()
    }

    pub fn contains(&self, source_id: &str) -> bool {
        self.drivers
            .read()
            .map(|guard| guard.contains_key(source_id.trim()))
            .unwrap_or(false)
    }
}
