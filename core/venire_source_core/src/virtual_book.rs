use serde::{Deserialize, Serialize};
use xxhash_rust::xxh3::xxh3_64;

use crate::error::{SourceCoreError, SourceResult};

/// Canonical entity classification mapping Ptilo browsing modes into Rossi's
/// unified Book -> Chapter -> Page abstraction (ADR-0020).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum VirtualBookKind {
    Artwork,
    Series,
    ArtistPortfolio,
    SearchSession,
    TagPoolSession,
    QuickReviewSession,
}

impl VirtualBookKind {
    /// Sessions and single artworks default to ephemeral so browsing does not
    /// pollute Rossi's comic history or bookshelf (ADR-0015 / ADR-0020).
    pub fn default_ephemeral(self) -> bool {
        matches!(
            self,
            Self::Artwork
                | Self::SearchSession
                | Self::TagPoolSession
                | Self::QuickReviewSession
        )
    }

    pub fn is_session(self) -> bool {
        matches!(
            self,
            Self::SearchSession | Self::TagPoolSession | Self::QuickReviewSession
        )
    }
}

/// History & bookshelf persistence contract aligned with ADR-0015.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HistoryPolicy {
    pub ephemeral: bool,
    pub persist_in_host_history: bool,
}

impl HistoryPolicy {
    pub fn ephemeral_session() -> Self {
        Self {
            ephemeral: true,
            persist_in_host_history: false,
        }
    }

    pub fn persisted_library_item() -> Self {
        Self {
            ephemeral: false,
            persist_in_host_history: true,
        }
    }
}

/// Single media page inside a chapter.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SourcePage {
    pub index: usize,
    pub url: String,
    pub extension: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub width: Option<u32>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub height: Option<u32>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub expected_bytes: Option<u64>,
}

/// Chapter inside a book. For a search/review virtual book, each chapter wraps
/// one individual artwork (`work_id`) so it can be materialized independently.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SourceChapter {
    pub chapter_id: String,
    pub work_id: String,
    pub title: String,
    pub order: u32,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub artist_id: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub artist_name: Option<String>,
    #[serde(default)]
    pub tags: Vec<String>,
    #[serde(default)]
    pub pages: Vec<SourcePage>,
}

/// Unified Book descriptor consumable by Rossi, Ptilo, CMP, Flutter, and CLI.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct VirtualBookDescriptor {
    pub source_id: String,
    pub comic_id: String,
    pub kind: VirtualBookKind,
    pub title: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub artist_id: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub artist_name: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub cover_url: Option<String>,
    #[serde(default)]
    pub tags: Vec<String>,
    pub history_policy: HistoryPolicy,
    pub chapters: Vec<SourceChapter>,
}

impl VirtualBookDescriptor {
    /// Build canonical `comic_id` conventions from ADR-0020.
    pub fn canonical_comic_id(kind: VirtualBookKind, raw_key: &str) -> String {
        let trimmed = raw_key.trim();
        match kind {
            VirtualBookKind::Artwork => format!("illust:{trimmed}"),
            VirtualBookKind::Series => format!("series:{trimmed}"),
            VirtualBookKind::ArtistPortfolio => format!("artist:{trimmed}"),
            VirtualBookKind::SearchSession => {
                let hash = xxh3_64(trimmed.as_bytes());
                format!("session:search:{hash:016x}")
            }
            VirtualBookKind::TagPoolSession => format!("session:pool:{trimmed}"),
            VirtualBookKind::QuickReviewSession => format!("session:review:{trimmed}"),
        }
    }

    /// Materializes a single chapter (e.g., from a search result or quick-review
    /// virtual book) into a standalone `illust:<work_id>` book ready for Rossi
    /// bookshelf categorization and download without polluting the bookshelf with
    /// the entire ephemeral session.
    pub fn materialize_chapter(&self, chapter_index: usize) -> SourceResult<Self> {
        let chapter = self
            .chapters
            .get(chapter_index)
            .ok_or_else(|| SourceCoreError::NotFound {
                message: format!(
                    "chapter index {chapter_index} out of bounds (len={})",
                    self.chapters.len()
                ),
            })?;

        let mut single_chapter = chapter.clone();
        single_chapter.order = 0;

        let cover = single_chapter
            .pages
            .first()
            .map(|p| p.url.clone())
            .or_else(|| self.cover_url.clone());

        Ok(Self {
            source_id: self.source_id.clone(),
            comic_id: Self::canonical_comic_id(VirtualBookKind::Artwork, &single_chapter.work_id),
            kind: VirtualBookKind::Artwork,
            title: single_chapter.title.clone(),
            artist_id: single_chapter.artist_id.clone().or_else(|| self.artist_id.clone()),
            artist_name: single_chapter
                .artist_name
                .clone()
                .or_else(|| self.artist_name.clone()),
            cover_url: cover,
            tags: single_chapter.tags.clone(),
            history_policy: HistoryPolicy::persisted_library_item(),
            chapters: vec![single_chapter],
        })
    }

    /// Promotes an ephemeral artwork/series/portfolio into a persisted Rossi library item.
    /// Rejects session books so search/review batches are never persisted as a whole.
    pub fn promote_to_library(&self) -> SourceResult<Self> {
        if self.kind.is_session() {
            return Err(SourceCoreError::InvalidArgument {
                message: "session virtual books cannot be persisted directly; materialize an individual chapter instead".into(),
            });
        }
        let mut promoted = self.clone();
        promoted.history_policy = HistoryPolicy::persisted_library_item();
        Ok(promoted)
    }
}
