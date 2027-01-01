//! Crux domain for Rossi Bookshelf, Workspace Insights, Portable Import/Export,
//! and Context Menu Resolution (`NSH-110`).
//!
//! Ported from:
//! - `vendor/rossi/lib/model/context_menu/context_menu_resolver.dart`
//! - `vendor/rossi/lib/workspace/model/history_insights.dart`
//! - `vendor/rossi/lib/workspace/model/shelf_library_query.dart`
//! - `vendor/rossi/lib/workspace/model/bookmark_library_portable.dart`
//! - `vendor/rossi/lib/page/bookshelf/service/{comic_folder,comic_link}_service.dart`

use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::collections::{BTreeMap, BTreeSet};

use crate::domain::rossi_policy::{fold_zh_lower, is_local_comic_source};
use crate::revision::StateError;

// ── ContextMenuResolver ─────────────────────────────────────────────────────

pub const MAX_CONTEXT_MENU_STRIP_ITEMS: usize = 6;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum ContextMenuVisibility {
    #[default]
    Normal,
    Collapsed,
    Hidden,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum ContextMenuPin {
    #[default]
    None,
    Top,
    Bottom,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ContextMenuBucket {
    Top,
    List,
    Collapsed,
    Bottom,
    Hidden,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ContextMenuCapabilities {
    pub can_hide: bool,
    pub can_collapse: bool,
    pub can_pin: bool,
    pub can_icon_only: bool,
}

impl Default for ContextMenuCapabilities {
    fn default() -> Self {
        Self {
            can_hide: true,
            can_collapse: true,
            can_pin: true,
            can_icon_only: true,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ContextMenuEntryDefinition {
    pub id: String,
    pub available: bool,
    pub persistent: bool,
    #[serde(default)]
    pub capabilities: ContextMenuCapabilities,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
pub struct ContextMenuItemOverride {
    #[serde(default)]
    pub visibility: ContextMenuVisibility,
    #[serde(default)]
    pub pin: ContextMenuPin,
    #[serde(default)]
    pub icon_only: bool,
}

impl ContextMenuItemOverride {
    pub fn is_default(&self) -> bool {
        self.visibility == ContextMenuVisibility::Normal
            && self.pin == ContextMenuPin::None
            && !self.icon_only
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
pub struct ContextMenuScopeLayout {
    #[serde(default)]
    pub order: Vec<String>,
    #[serde(default)]
    pub overrides: BTreeMap<String, ContextMenuItemOverride>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ContextMenuDefinition {
    pub scope: String,
    pub supports_icon_strip: bool,
    pub entries: Vec<ContextMenuEntryDefinition>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ContextMenuPlannedEntry {
    pub id: String,
    pub visibility: ContextMenuVisibility,
    pub pin: ContextMenuPin,
    pub icon_only: bool,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
pub struct ContextMenuPlan {
    pub top_strip: Vec<ContextMenuPlannedEntry>,
    pub top_rows: Vec<ContextMenuPlannedEntry>,
    pub list: Vec<ContextMenuPlannedEntry>,
    pub collapsed: Vec<ContextMenuPlannedEntry>,
    pub bottom_rows: Vec<ContextMenuPlannedEntry>,
    pub bottom_strip: Vec<ContextMenuPlannedEntry>,
    pub ephemeral: Vec<ContextMenuPlannedEntry>,
}

pub fn materialize_context_menu_layout(
    definition: &ContextMenuDefinition,
    stored: Option<&ContextMenuScopeLayout>,
) -> ContextMenuScopeLayout {
    let valid: BTreeSet<&str> = definition
        .entries
        .iter()
        .filter(|e| e.persistent)
        .map(|e| e.id.as_str())
        .collect();
    let mut order = Vec::new();
    let mut seen = BTreeSet::new();
    if let Some(layout) = stored {
        for raw in &layout.order {
            let id = raw.trim();
            if valid.contains(id) && seen.insert(id.to_string()) {
                order.push(id.to_string());
            }
        }
    }
    for entry in definition.entries.iter().filter(|e| e.persistent) {
        if seen.insert(entry.id.clone()) {
            order.push(entry.id.clone());
        }
    }
    let mut overrides = BTreeMap::new();
    if let Some(layout) = stored {
        for (raw_id, ov) in &layout.overrides {
            let id = raw_id.trim();
            if valid.contains(id) && !ov.is_default() {
                overrides.insert(id.to_string(), ov.clone());
            }
        }
    }
    ContextMenuScopeLayout { order, overrides }
}

pub fn resolve_context_menu(
    definition: &ContextMenuDefinition,
    layout: Option<&ContextMenuScopeLayout>,
    max_strip_items: usize,
) -> ContextMenuPlan {
    let materialized = materialize_context_menu_layout(definition, layout);
    let by_id: BTreeMap<&str, &ContextMenuEntryDefinition> = definition
        .entries
        .iter()
        .map(|e| (e.id.as_str(), e))
        .collect();

    let mut top = Vec::new();
    let mut list = Vec::new();
    let mut collapsed = Vec::new();
    let mut bottom = Vec::new();

    for id in &materialized.order {
        let Some(&entry) = by_id.get(id.as_str()) else {
            continue;
        };
        if !entry.available {
            continue;
        }
        let ov = materialized
            .overrides
            .get(id)
            .cloned()
            .unwrap_or_default();
        let visibility = match ov.visibility {
            ContextMenuVisibility::Hidden if entry.capabilities.can_hide => {
                ContextMenuVisibility::Hidden
            }
            ContextMenuVisibility::Collapsed if entry.capabilities.can_collapse => {
                ContextMenuVisibility::Collapsed
            }
            _ => ContextMenuVisibility::Normal,
        };
        if visibility == ContextMenuVisibility::Hidden {
            continue;
        }
        let pin = if entry.capabilities.can_pin {
            ov.pin
        } else {
            ContextMenuPin::None
        };
        let icon_only =
            ov.icon_only && pin != ContextMenuPin::None && entry.capabilities.can_icon_only;
        let planned = ContextMenuPlannedEntry {
            id: entry.id.clone(),
            visibility,
            pin,
            icon_only,
        };
        match pin {
            ContextMenuPin::Top => top.push(planned),
            ContextMenuPin::Bottom => bottom.push(planned),
            ContextMenuPin::None => {
                if visibility == ContextMenuVisibility::Collapsed {
                    collapsed.push(planned);
                } else {
                    list.push(planned);
                }
            }
        }
    }

    let ephemeral = definition
        .entries
        .iter()
        .filter(|e| !e.persistent && e.available)
        .map(|e| ContextMenuPlannedEntry {
            id: e.id.clone(),
            visibility: ContextMenuVisibility::Normal,
            pin: ContextMenuPin::None,
            icon_only: false,
        })
        .collect();

    let mut top_strip = Vec::new();
    let mut top_rows = Vec::new();
    for planned in top {
        if definition.supports_icon_strip && planned.icon_only && top_strip.len() < max_strip_items
        {
            top_strip.push(planned);
        } else {
            top_rows.push(planned);
        }
    }

    let mut bottom_strip = Vec::new();
    let mut bottom_rows = Vec::new();
    for planned in bottom {
        if definition.supports_icon_strip
            && planned.icon_only
            && bottom_strip.len() < max_strip_items
        {
            bottom_strip.push(planned);
        } else {
            bottom_rows.push(planned);
        }
    }

    ContextMenuPlan {
        top_strip,
        top_rows,
        list,
        collapsed,
        bottom_rows,
        bottom_strip,
        ephemeral,
    }
}

// ── History Insights pure aggregation ───────────────────────────────────────

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct HistoryInsightEvent {
    /// Local calendar day number since Unix epoch (`days = epoch_secs / 86400`).
    pub day_number: i64,
    /// `0 = Sunday .. 6 = Saturday`.
    pub weekday: u8,
    /// `0 .. 23`.
    pub hour: u8,
    pub source: String,
    #[serde(default)]
    pub comic_id: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
pub struct DailyTrendSummary {
    /// 7 counts from 6 days ago to today.
    pub last_7_days: Vec<u32>,
    pub current_week: u32,
    pub previous_week: u32,
    pub delta_percent: i32,
    pub max_count: u32,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
pub struct ReadingStreakSummary {
    pub current_streak: u32,
    pub longest_streak: u32,
    pub last_active_day: Option<i64>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
pub struct ReadingHeatmapSummary {
    /// Flattened 7 * 24 = 168 counts (`weekday * 24 + hour`).
    pub cells: Vec<u32>,
    pub max_count: u32,
    pub top_slot_index: Option<usize>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct SourceBreakdownItem {
    pub source: String,
    pub count: u32,
    pub percent: u32,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
pub struct HistoryInsightsBundle {
    pub daily_trend: DailyTrendSummary,
    pub streak: ReadingStreakSummary,
    pub heatmap: ReadingHeatmapSummary,
    pub source_breakdown: Vec<SourceBreakdownItem>,
}

pub fn build_history_insights(
    events: &[HistoryInsightEvent],
    today_day_number: i64,
) -> HistoryInsightsBundle {
    let mut day_counts: BTreeMap<i64, u32> = BTreeMap::new();
    let mut cells = vec![0u32; 168];
    let mut source_counts: BTreeMap<String, u32> = BTreeMap::new();

    for ev in events {
        *day_counts.entry(ev.day_number).or_insert(0) += 1;
        let wd = usize::from(ev.weekday % 7);
        let hr = usize::from(ev.hour % 24);
        cells[wd * 24 + hr] += 1;
        let key = if is_local_comic_source(&ev.source, &ev.comic_id) {
            "local".to_string()
        } else {
            let trimmed = ev.source.trim().to_ascii_lowercase();
            if trimmed.is_empty() {
                "unknown".to_string()
            } else {
                trimmed
            }
        };
        *source_counts.entry(key).or_insert(0) += 1;
    }

    // 7-day trend
    let mut last_7_days = Vec::with_capacity(7);
    for offset in (0..=6).rev() {
        last_7_days.push(*day_counts.get(&(today_day_number - offset)).unwrap_or(&0));
    }
    let current_week: u32 = last_7_days.iter().sum();
    let previous_week: u32 = (7..=13)
        .map(|offset| *day_counts.get(&(today_day_number - offset)).unwrap_or(&0))
        .sum();
    let delta_percent = if previous_week > 0 {
        (((current_week as f64 - previous_week as f64) / previous_week as f64) * 100.0).round()
            as i32
    } else if current_week > 0 {
        100
    } else {
        0
    };
    let max_count = last_7_days.iter().copied().max().unwrap_or(0).max(1);

    // Reading streak
    let mut running = 0u32;
    let mut longest = 0u32;
    let mut prev_day: Option<i64> = None;
    let mut last_streak = 0u32;
    for &day in day_counts.keys() {
        running = if prev_day == Some(day - 1) {
            running + 1
        } else {
            1
        };
        prev_day = Some(day);
        longest = longest.max(running);
        last_streak = running;
    }
    let current_streak = match prev_day {
        Some(last) if last == today_day_number || last == today_day_number - 1 => last_streak,
        _ => 0,
    };

    // Heatmap top slot
    let mut hm_max = 0u32;
    let mut top_slot_index = None;
    for (idx, &count) in cells.iter().enumerate() {
        if count > hm_max {
            hm_max = count;
            top_slot_index = Some(idx);
        }
    }

    // Source breakdown
    let total = events.len() as u32;
    let mut breakdown: Vec<SourceBreakdownItem> = source_counts
        .into_iter()
        .map(|(source, count)| SourceBreakdownItem {
            source,
            count,
            percent: if total > 0 {
                ((count as f64 / total as f64) * 100.0).round() as u32
            } else {
                0
            },
        })
        .collect();
    breakdown.sort_by(|a, b| b.count.cmp(&a.count).then_with(|| a.source.cmp(&b.source)));

    HistoryInsightsBundle {
        daily_trend: DailyTrendSummary {
            last_7_days,
            current_week,
            previous_week,
            delta_percent,
            max_count,
        },
        streak: ReadingStreakSummary {
            current_streak,
            longest_streak: longest,
            last_active_day: prev_day,
        },
        heatmap: ReadingHeatmapSummary {
            cells,
            max_count: hm_max,
            top_slot_index,
        },
        source_breakdown: breakdown,
    }
}

// ── Portable Bookmark / History JSON Import & Export ────────────────────────

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PortableComicRecord {
    pub unique_key: String,
    pub source: String,
    pub comic_id: String,
    pub title: String,
    #[serde(default)]
    pub updated_at_ms: i64,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
pub struct PortableImportReport {
    pub imported: Vec<PortableComicRecord>,
    pub skipped: Vec<String>,
}

pub fn export_portable_library(kind: &str, records: &[PortableComicRecord]) -> Value {
    json!({
        "format": format!("rossi-{kind}-portable"),
        "version": 1,
        "entries": records,
    })
}

pub fn import_portable_library(raw: &Value) -> PortableImportReport {
    let mut report = PortableImportReport::default();
    let Some(entries) = raw.get("entries").and_then(Value::as_array) else {
        report.skipped.push("missing_entries_array".into());
        return report;
    };
    let mut seen = BTreeSet::new();
    for (idx, item) in entries.iter().enumerate() {
        let key = item["unique_key"]
            .as_str()
            .or_else(|| item["uniqueKey"].as_str())
            .unwrap_or_default()
            .trim();
        let source = item["source"].as_str().unwrap_or_default().trim();
        let comic_id = item["comic_id"]
            .as_str()
            .or_else(|| item["comicId"].as_str())
            .unwrap_or_default()
            .trim();
        let title = item["title"].as_str().unwrap_or_default().trim();
        if key.is_empty() || source.is_empty() || comic_id.is_empty() || title.is_empty() {
            report
                .skipped
                .push(format!("entry[{idx}]: missing required fields"));
            continue;
        }
        if !seen.insert(key.to_string()) {
            report
                .skipped
                .push(format!("entry[{idx}]: duplicate unique_key '{key}'"));
            continue;
        }
        report.imported.push(PortableComicRecord {
            unique_key: key.to_string(),
            source: source.to_string(),
            comic_id: comic_id.to_string(),
            title: title.to_string(),
            updated_at_ms: item["updated_at_ms"]
                .as_i64()
                .or_else(|| item["updatedAt"].as_i64())
                .unwrap_or(0),
        });
    }
    report
}

// ── Shelf Query Filter ──────────────────────────────────────────────────────

pub fn matches_shelf_query(title: &str, author: &str, source: &str, query: &str) -> bool {
    let needle = fold_zh_lower(query);
    if needle.is_empty() {
        return true;
    }
    fold_zh_lower(title).contains(&needle)
        || fold_zh_lower(author).contains(&needle)
        || fold_zh_lower(source).contains(&needle)
}

// ── Crux Domain State / Events / ViewModel ──────────────────────────────────

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ShelfFolderSummary {
    pub sync_id: String,
    pub name: String,
    pub folder_type: String,
    pub sort_order: i32,
    pub item_count: u32,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "op", rename_all = "snake_case")]
pub enum RossiShelfEvent {
    HydrateFolders {
        folders: Vec<ShelfFolderSummary>,
    },
    CreateFolder {
        sync_id: String,
        name: String,
        folder_type: String,
    },
    RenameFolder {
        sync_id: String,
        name: String,
    },
    DeleteFolder {
        sync_id: String,
    },
    LinkComicToFolder {
        comic_unique_key: String,
        folder_sync_id: String,
        folder_type: String,
    },
    UnlinkComicFromFolder {
        comic_unique_key: String,
        folder_sync_id: String,
    },
    SetContextMenuLayout {
        scope: String,
        layout: ContextMenuScopeLayout,
    },
    UpdateInsights {
        events: Vec<HistoryInsightEvent>,
        today_day_number: i64,
    },
    RequestLocalImport {
        paths: Vec<String>,
    },
    RequestComicExport {
        unique_key: String,
        destination_path: String,
        format: String,
    },
    SaveComicMetadataEdit {
        unique_key: String,
        title: String,
        author: String,
        tags: Vec<String>,
    },
}

#[derive(Debug, Clone, Default)]
pub struct RossiShelfState {
    pub folders: BTreeMap<String, ShelfFolderSummary>,
    pub menu_layouts: BTreeMap<String, ContextMenuScopeLayout>,
    pub insights: HistoryInsightsBundle,
    pub active_job: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
pub struct RossiShelfView {
    pub folders: Vec<ShelfFolderSummary>,
    pub menu_scopes: Vec<String>,
    pub insights: HistoryInsightsBundle,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub active_job: Option<String>,
}

impl RossiShelfState {
    pub fn validate(&self, event: &RossiShelfEvent) -> Result<(), StateError> {
        match event {
            RossiShelfEvent::CreateFolder { sync_id, name, .. } => {
                if sync_id.trim().is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "sync_id".into(),
                    });
                }
                if name.trim().is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "name".into(),
                    });
                }
                Ok(())
            }
            RossiShelfEvent::RenameFolder { sync_id, name } => {
                if sync_id.trim().is_empty() || name.trim().is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "folder".into(),
                    });
                }
                Ok(())
            }
            RossiShelfEvent::DeleteFolder { sync_id } => {
                if sync_id.trim().is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "sync_id".into(),
                    });
                }
                Ok(())
            }
            RossiShelfEvent::SaveComicMetadataEdit {
                unique_key, title, ..
            } => {
                if unique_key.trim().is_empty() || title.trim().is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "comic_edit".into(),
                    });
                }
                Ok(())
            }
            _ => Ok(()),
        }
    }

    pub fn apply(&mut self, event: RossiShelfEvent) -> bool {
        match event {
            RossiShelfEvent::HydrateFolders { folders } => {
                self.folders.clear();
                for f in folders {
                    self.folders.insert(f.sync_id.clone(), f);
                }
                true
            }
            RossiShelfEvent::CreateFolder {
                sync_id,
                name,
                folder_type,
            } => {
                let id = sync_id.trim().to_string();
                let next_order = self.folders.len() as i32;
                self.folders.insert(
                    id.clone(),
                    ShelfFolderSummary {
                        sync_id: id,
                        name: name.trim().to_string(),
                        folder_type: folder_type.trim().to_string(),
                        sort_order: next_order,
                        item_count: 0,
                    },
                );
                true
            }
            RossiShelfEvent::RenameFolder { sync_id, name } => {
                if let Some(folder) = self.folders.get_mut(sync_id.trim()) {
                    let trimmed = name.trim().to_string();
                    if folder.name == trimmed {
                        return false;
                    }
                    folder.name = trimmed;
                    return true;
                }
                false
            }
            RossiShelfEvent::DeleteFolder { sync_id } => {
                self.folders.remove(sync_id.trim()).is_some()
            }
            RossiShelfEvent::LinkComicToFolder { folder_sync_id, .. } => {
                if let Some(folder) = self.folders.get_mut(folder_sync_id.trim()) {
                    folder.item_count = folder.item_count.saturating_add(1);
                }
                true
            }
            RossiShelfEvent::UnlinkComicFromFolder { folder_sync_id, .. } => {
                if let Some(folder) = self.folders.get_mut(folder_sync_id.trim()) {
                    folder.item_count = folder.item_count.saturating_sub(1);
                }
                true
            }
            RossiShelfEvent::SetContextMenuLayout { scope, layout } => {
                self.menu_layouts.insert(scope.trim().to_string(), layout);
                true
            }
            RossiShelfEvent::UpdateInsights {
                events,
                today_day_number,
            } => {
                self.insights = build_history_insights(&events, today_day_number);
                true
            }
            RossiShelfEvent::RequestLocalImport { paths } => {
                self.active_job = Some(format!("import:{}", paths.len()));
                true
            }
            RossiShelfEvent::RequestComicExport { unique_key, .. } => {
                self.active_job = Some(format!("export:{}", unique_key.trim()));
                true
            }
            RossiShelfEvent::SaveComicMetadataEdit { unique_key, .. } => {
                self.active_job = Some(format!("edit:{}", unique_key.trim()));
                true
            }
        }
    }

    pub fn view(&self) -> RossiShelfView {
        let mut folders: Vec<ShelfFolderSummary> = self.folders.values().cloned().collect();
        folders.sort_by_key(|f| (f.sort_order, f.name.clone()));
        RossiShelfView {
            folders,
            menu_scopes: self.menu_layouts.keys().cloned().collect(),
            insights: self.insights.clone(),
            active_job: self.active_job.clone(),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn context_menu_resolver_enforces_strip_cap_and_ephemeral() {
        let def = ContextMenuDefinition {
            scope: "shelf_entry".into(),
            supports_icon_strip: true,
            entries: vec![
                ContextMenuEntryDefinition {
                    id: "open".into(),
                    available: true,
                    persistent: true,
                    capabilities: ContextMenuCapabilities::default(),
                },
                ContextMenuEntryDefinition {
                    id: "download".into(),
                    available: true,
                    persistent: true,
                    capabilities: ContextMenuCapabilities::default(),
                },
                ContextMenuEntryDefinition {
                    id: "hidden_item".into(),
                    available: true,
                    persistent: true,
                    capabilities: ContextMenuCapabilities::default(),
                },
                ContextMenuEntryDefinition {
                    id: "ephemeral_tag".into(),
                    available: true,
                    persistent: false,
                    capabilities: ContextMenuCapabilities::default(),
                },
            ],
        };
        let mut overrides = BTreeMap::new();
        overrides.insert(
            "open".into(),
            ContextMenuItemOverride {
                visibility: ContextMenuVisibility::Normal,
                pin: ContextMenuPin::Top,
                icon_only: true,
            },
        );
        overrides.insert(
            "download".into(),
            ContextMenuItemOverride {
                visibility: ContextMenuVisibility::Normal,
                pin: ContextMenuPin::Top,
                icon_only: true,
            },
        );
        overrides.insert(
            "hidden_item".into(),
            ContextMenuItemOverride {
                visibility: ContextMenuVisibility::Hidden,
                pin: ContextMenuPin::None,
                icon_only: false,
            },
        );
        let plan = resolve_context_menu(
            &def,
            Some(&ContextMenuScopeLayout {
                order: vec!["open".into(), "download".into(), "hidden_item".into()],
                overrides,
            }),
            1,
        );
        assert_eq!(plan.top_strip.len(), 1);
        assert_eq!(plan.top_rows.len(), 1);
        assert_eq!(plan.ephemeral.len(), 1);
        assert!(plan.list.is_empty());
    }

    #[test]
    fn history_insights_and_portable_import_work() {
        let events = vec![
            HistoryInsightEvent {
                day_number: 100,
                weekday: 1,
                hour: 22,
                source: "bika".into(),
                comic_id: "1".into(),
            },
            HistoryInsightEvent {
                day_number: 101,
                weekday: 2,
                hour: 22,
                source: "local".into(),
                comic_id: "/a.cbz".into(),
            },
        ];
        let bundle = build_history_insights(&events, 102);
        assert_eq!(bundle.streak.current_streak, 2);
        assert_eq!(bundle.streak.longest_streak, 2);
        assert_eq!(bundle.daily_trend.current_week, 2);
        assert_eq!(bundle.heatmap.cells[2 * 24 + 22], 1);

        let doc = export_portable_library(
            "bookmarks",
            &[PortableComicRecord {
                unique_key: "bika:1".into(),
                source: "bika".into(),
                comic_id: "1".into(),
                title: "Test".into(),
                updated_at_ms: 123,
            }],
        );
        let report = import_portable_library(&doc);
        assert_eq!(report.imported.len(), 1);
        assert!(report.skipped.is_empty());
    }

    #[test]
    fn context_menu_resolver_handles_bad_config_capabilities_and_no_strip() {
        let def = ContextMenuDefinition {
            scope: "shelf".into(),
            supports_icon_strip: false,
            entries: vec![
                ContextMenuEntryDefinition {
                    id: "fixed".into(),
                    available: true,
                    persistent: true,
                    capabilities: ContextMenuCapabilities {
                        can_hide: false,
                        can_collapse: false,
                        can_pin: false,
                        can_icon_only: false,
                    },
                },
                ContextMenuEntryDefinition {
                    id: "pinned".into(),
                    available: true,
                    persistent: true,
                    capabilities: ContextMenuCapabilities::default(),
                },
                ContextMenuEntryDefinition {
                    id: "offline".into(),
                    available: false,
                    persistent: true,
                    capabilities: ContextMenuCapabilities::default(),
                },
            ],
        };
        let mut overrides = BTreeMap::new();
        overrides.insert("fixed".into(), ContextMenuItemOverride {
            visibility: ContextMenuVisibility::Hidden,
            pin: ContextMenuPin::Bottom,
            icon_only: true,
        });
        overrides.insert("pinned".into(), ContextMenuItemOverride {
            visibility: ContextMenuVisibility::Collapsed,
            pin: ContextMenuPin::Bottom,
            icon_only: true,
        });
        overrides.insert("unknown".into(), ContextMenuItemOverride::default());
        let stored = ContextMenuScopeLayout {
            order: vec![" unknown ".into(), "pinned".into(), "pinned".into()],
            overrides,
        };
        let mat = materialize_context_menu_layout(&def, Some(&stored));
        assert_eq!(mat.order, vec!["pinned", "fixed", "offline"]);
        assert!(!mat.overrides.contains_key("unknown"));
        let plan = resolve_context_menu(&def, Some(&stored), MAX_CONTEXT_MENU_STRIP_ITEMS);
        assert!(plan.top_strip.is_empty() && plan.bottom_strip.is_empty());
        assert_eq!(plan.bottom_rows.len(), 1);
        assert_eq!(plan.bottom_rows[0].id, "pinned");
        assert_eq!(plan.list.len(), 1);
        assert_eq!(plan.list[0].id, "fixed");
    }

    #[test]
    fn history_insights_empty_broken_streak_and_source_sorting() {
        let empty = build_history_insights(&[], 100);
        assert_eq!(empty.streak.current_streak, 0);
        assert_eq!(empty.streak.longest_streak, 0);
        assert_eq!(empty.daily_trend.delta_percent, 0);
        assert_eq!(empty.heatmap.cells.len(), 168);
        assert!(empty.heatmap.top_slot_index.is_none());

        let ev = |day, src: &str, id: &str| HistoryInsightEvent {
            day_number: day,
            weekday: 0,
            hour: 1,
            source: src.into(),
            comic_id: id.into(),
        };
        let events = vec![
            ev(90, "bika", "1"), ev(91, "bika", "2"), ev(92, "  ", "3"),
            ev(95, "jm", "4"), ev(100, "local", "/x.cbz"),
        ];
        let b = build_history_insights(&events, 102);
        assert_eq!(b.streak.longest_streak, 3);
        assert_eq!(b.streak.current_streak, 0);
        assert_eq!(b.daily_trend.current_week, 1);
        assert_eq!(b.daily_trend.previous_week, 4);
        assert_eq!(b.source_breakdown[0].source, "bika");
        assert_eq!(b.source_breakdown[0].count, 2);
        assert_eq!(b.source_breakdown.len(), 4);
    }

    #[test]
    fn portable_import_reports_missing_and_duplicate_keys() {
        assert_eq!(import_portable_library(&json!({})).skipped, vec!["missing_entries_array"]);
        let raw = json!({
            "entries": [
                { "uniqueKey": "k1", "source": "eh", "comicId": "10", "title": "Camel", "updatedAt": 7 },
                { "unique_key": "k1", "source": "eh", "comic_id": "10", "title": "Dup" },
                { "unique_key": "k2", "source": "eh", "comic_id": "", "title": "Bad" }
            ]
        });
        let report = import_portable_library(&raw);
        assert_eq!(report.imported.len(), 1);
        assert_eq!(report.imported[0].updated_at_ms, 7);
        assert_eq!(report.skipped.len(), 2);
        assert!(report.skipped[0].contains("duplicate unique_key 'k1'"));
        assert!(report.skipped[1].contains("missing required fields"));
    }

    #[test]
    fn shelf_query_matches_case_and_zh_folded() {
        assert!(matches_shelf_query("Title", "Author", "bika", "  "));
        assert!(matches_shelf_query("Hello World", "Jane", "eh", "hello"));
        assert!(matches_shelf_query("漫畫", "作者", "local", "漫画"));
        assert!(!matches_shelf_query("Alpha", "Beta", "eh", "gamma"));
    }

    #[test]
    fn validation_and_state_invariants_hold() {
        let mut s = RossiShelfState::default();
        assert!(s.validate(&RossiShelfEvent::CreateFolder {
            sync_id: " ".into(), name: "A".into(), folder_type: "local".into(),
        }).is_err());
        assert!(s.validate(&RossiShelfEvent::RenameFolder {
            sync_id: "f1".into(), name: "".into(),
        }).is_err());
        assert!(s.validate(&RossiShelfEvent::DeleteFolder { sync_id: "".into() }).is_err());
        assert!(s.validate(&RossiShelfEvent::SaveComicMetadataEdit {
            unique_key: "k".into(), title: " ".into(), author: "".into(), tags: vec![],
        }).is_err());
        assert!(s.apply(RossiShelfEvent::CreateFolder {
            sync_id: " f1 ".into(), name: " Z ".into(), folder_type: "custom".into(),
        }));
        assert!(!s.apply(RossiShelfEvent::RenameFolder { sync_id: "f1".into(), name: "Z".into() }));
        assert!(s.apply(RossiShelfEvent::LinkComicToFolder {
            comic_unique_key: "k1".into(), folder_sync_id: "f1".into(), folder_type: "custom".into(),
        }));
        assert_eq!(s.view().folders[0].item_count, 1);
        assert!(s.apply(RossiShelfEvent::UnlinkComicFromFolder {
            comic_unique_key: "k1".into(), folder_sync_id: "f1".into(),
        }));
        assert!(s.apply(RossiShelfEvent::UnlinkComicFromFolder {
            comic_unique_key: "k1".into(), folder_sync_id: "f1".into(),
        }));
        assert_eq!(s.view().folders[0].item_count, 0);
        assert!(!s.apply(RossiShelfEvent::DeleteFolder { sync_id: "missing".into() }));
        assert!(s.apply(RossiShelfEvent::DeleteFolder { sync_id: "f1".into() }));
    }

    #[test]
    fn crux_app_revision_is_monotonic_and_emits_host_effects() {
        use crate::app::{VenireApp, VenireEvent, VenireModel};
        use crate::effect::{HostOperation, VenireEffect};
        use crux_core::App;
        let app = VenireApp;
        let mut model = VenireModel::default();
        assert_eq!(model.revision(), 0);
        let mut cmd = app.update(
            VenireEvent::RossiShelf(RossiShelfEvent::CreateFolder {
                sync_id: "f1".into(),
                name: "Shelf".into(),
                folder_type: "custom".into(),
            }),
            &mut model,
        );
        assert_eq!(model.revision(), 1);
        let effects: Vec<VenireEffect> = cmd.effects().collect();
        assert!(effects.iter().any(|e| matches!(
            e,
            VenireEffect::Host(req) if matches!(
                req.operation,
                HostOperation::PersistRossiFolderOp { .. }
            )
        )));
        let r1 = model.revision();
        let mut cmd_noop = app.update(
            VenireEvent::RossiShelf(RossiShelfEvent::RenameFolder {
                sync_id: "f1".into(),
                name: "Shelf".into(),
            }),
            &mut model,
        );
        assert_eq!(model.revision(), r1);
        assert!(cmd_noop.is_done());
        let _ = app.update(
            VenireEvent::RossiShelf(RossiShelfEvent::RequestLocalImport {
                paths: vec!["/a.cbz".into()],
            }),
            &mut model,
        );
        assert_eq!(model.revision(), r1 + 1);
        assert_eq!(
            app.view(&model).data.rossi_shelf.active_job.as_deref(),
            Some("import:1")
        );
    }
}
