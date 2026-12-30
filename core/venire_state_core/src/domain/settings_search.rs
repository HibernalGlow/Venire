//! Pure-Rust multi-token, tiered-scoring settings search index (NSH-51).
//!
//! Tier score bands (aligned with r80 spec):
//! - Featured: 82..=120
//! - Secondary: 76..=108
//! - Primary: 72..=115
//! - Field: 48..=88 (capped by `max_field_hits`, default 30)

use super::settings_schema::SettingCatalog;
use serde::{Deserialize, Serialize};

pub const DEFAULT_MAX_FIELD_HITS: usize = 30;

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum SearchTier {
    Featured,
    Primary,
    Secondary,
    Field,
}

impl SearchTier {
    fn base_score(self) -> u32 {
        match self {
            Self::Featured => 82,
            Self::Primary => 72,
            Self::Secondary => 76,
            Self::Field => 48,
        }
    }

    fn max_score(self) -> u32 {
        match self {
            Self::Featured => 120,
            Self::Primary => 115,
            Self::Secondary => 108,
            Self::Field => 88,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SearchableEntry {
    pub id: String,
    pub section_id: String,
    pub title: String,
    #[serde(default)]
    pub subtitle: String,
    #[serde(default)]
    pub keywords: Vec<String>,
    #[serde(default)]
    pub keys: Vec<String>,
    pub tier: SearchTier,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SettingSearchHit {
    pub id: String,
    pub section_id: String,
    pub title: String,
    pub tier: SearchTier,
    pub score: u32,
}

#[derive(Debug, Clone)]
pub struct SettingSearchIndex {
    entries: Vec<SearchableEntry>,
    pub max_field_hits: usize,
}

impl Default for SettingSearchIndex {
    fn default() -> Self {
        Self {
            entries: Vec::new(),
            max_field_hits: DEFAULT_MAX_FIELD_HITS,
        }
    }
}

impl SettingSearchIndex {
    pub fn new(entries: Vec<SearchableEntry>) -> Self {
        Self {
            entries,
            max_field_hits: DEFAULT_MAX_FIELD_HITS,
        }
    }

    pub fn with_max_field_hits(mut self, max_field_hits: usize) -> Self {
        self.max_field_hits = max_field_hits;
        self
    }

    /// Indexes all definitions in a `SettingCatalog` as `Field` entries.
    pub fn from_catalog(catalog: &SettingCatalog) -> Self {
        let entries = catalog
            .all()
            .map(|def| SearchableEntry {
                id: def.id.clone(),
                section_id: def.section_id.clone().unwrap_or_else(|| {
                    def.id.split('.').next().unwrap_or("general").to_owned()
                }),
                title: def
                    .label_fallback
                    .clone()
                    .unwrap_or_else(|| def.id.clone()),
                subtitle: def.subtitle_key.clone().unwrap_or_default(),
                keywords: def.keywords.clone(),
                keys: def
                    .keys
                    .iter()
                    .chain(def.legacy_aliases.iter())
                    .cloned()
                    .collect(),
                tier: SearchTier::Field,
            })
            .collect();
        Self::new(entries)
    }

    pub fn push(&mut self, entry: SearchableEntry) {
        self.entries.push(entry);
    }

    pub fn len(&self) -> usize {
        self.entries.len()
    }

    pub fn is_empty(&self) -> bool {
        self.entries.is_empty()
    }

    /// Searches entries with whitespace-delimited multi-token AND matching and tiered scoring.
    pub fn search(&self, query: &str) -> Vec<SettingSearchHit> {
        let tokens: Vec<String> = query
            .split_whitespace()
            .map(|t| t.trim().to_ascii_lowercase())
            .filter(|t| !t.is_empty())
            .collect();
        if tokens.is_empty() {
            return Vec::new();
        }

        let mut hits: Vec<SettingSearchHit> = self
            .entries
            .iter()
            .filter_map(|entry| score_entry(entry, &tokens))
            .collect();

        hits.sort_by(|a, b| {
            b.score
                .cmp(&a.score)
                .then_with(|| a.title.cmp(&b.title))
                .then_with(|| a.id.cmp(&b.id))
        });

        let mut field_count = 0usize;
        hits.retain(|hit| {
            if hit.tier == SearchTier::Field {
                if field_count >= self.max_field_hits {
                    return false;
                }
                field_count += 1;
            }
            true
        });
        hits
    }
}

fn score_entry(entry: &SearchableEntry, tokens: &[String]) -> Option<SettingSearchHit> {
    let title = entry.title.to_ascii_lowercase();
    let id = entry.id.to_ascii_lowercase();
    let section = entry.section_id.to_ascii_lowercase();
    let subtitle = entry.subtitle.to_ascii_lowercase();
    let keywords: Vec<String> = entry
        .keywords
        .iter()
        .map(|k| k.to_ascii_lowercase())
        .collect();
    let keys: Vec<String> = entry.keys.iter().map(|k| k.to_ascii_lowercase()).collect();

    let mut bonus: u32 = 0;
    for token in tokens {
        let mut matched = false;
        if id == *token || title == *token {
            bonus = bonus.saturating_add(28);
            matched = true;
        } else if title.starts_with(token) {
            bonus = bonus.saturating_add(18);
            matched = true;
        } else if title.contains(token) || id.contains(token) {
            bonus = bonus.saturating_add(12);
            matched = true;
        } else if keywords.iter().any(|k| k.contains(token)) {
            bonus = bonus.saturating_add(10);
            matched = true;
        } else if keys.iter().any(|k| k.contains(token)) {
            bonus = bonus.saturating_add(8);
            matched = true;
        } else if section.contains(token) || subtitle.contains(token) {
            bonus = bonus.saturating_add(5);
            matched = true;
        }
        if !matched {
            return None;
        }
    }

    let score = (entry.tier.base_score() + bonus).min(entry.tier.max_score());
    Some(SettingSearchHit {
        id: entry.id.clone(),
        section_id: entry.section_id.clone(),
        title: entry.title.clone(),
        tier: entry.tier,
        score,
    })
}
