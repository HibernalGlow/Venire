//! Settings Bento weighted layout engine ported from
//! `flutter/packages/venire_settings_kit/lib/src/venire_settings_bento_layout.dart`.
//! Pure Rust domain logic with zero UI/platform dependencies.
use super::widget_board::{Placement, STAGE};
use serde::{Deserialize, Serialize};
use serde_json::{Map, Value, json};
use std::collections::{BTreeMap, HashSet};

pub const SPACER: &str = "__venire_preview_spacer__";

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum BentoTier {
    Narrow,
    SingleCallout,
    DualCallout,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub enum BentoPlacement {
    #[default]
    Side,
    Callout,
    Below,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BentoPreviewItem {
    pub id: String,
    #[serde(default)]
    pub entry_id: Option<String>,
    pub label: String,
    #[serde(default)]
    pub description: Option<String>,
    #[serde(default)]
    pub importance: i32,
    #[serde(default)]
    pub bento_weight: Option<f64>,
    #[serde(default)]
    pub placement: BentoPlacement,
    #[serde(default)]
    pub has_editor: bool,
    #[serde(default)]
    pub has_toggle: bool,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CornerRadii {
    pub top_left: f64,
    pub top_right: f64,
    pub bottom_right: f64,
    pub bottom_left: f64,
}

impl CornerRadii {
    const fn uniform(r: f64) -> Self {
        Self {
            top_left: r,
            top_right: r,
            bottom_right: r,
            bottom_left: r,
        }
    }
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BentoTileMetrics {
    pub weight: f64,
    pub variant: u32,
    pub border_radius: CornerRadii,
    pub highlight_radius: CornerRadii,
    pub is_compact_pill: bool,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BentoPackedCell {
    pub id: String,
    pub metrics: BentoTileMetrics,
    pub flex: i32,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BentoPartition {
    pub left_wing: Vec<String>,
    pub right_wing: Vec<String>,
    pub bottom_items: Vec<String>,
}

fn stable_hash(key: &str, seed: i32) -> u32 {
    let mut h: u32 = 0x811c_9dc5 ^ (seed as u32).wrapping_mul(0x0100_0193);
    for unit in key.encode_utf16() {
        h ^= unit as u32;
        h = h.wrapping_mul(0x0100_0193) & 0x7fff_ffff;
    }
    h
}

/// Estimates Bento area weight matching Flutter `venireEstimateBentoWeight`.
pub fn estimate_weight(item: &BentoPreviewItem) -> f64 {
    if let Some(w) = item.bento_weight {
        return w.clamp(0.75, 3.6);
    }
    let label_len = item.label.chars().count() as i32;
    let has_desc = item
        .description
        .as_deref()
        .is_some_and(|d| !d.trim().is_empty());

    if !item.has_toggle {
        let raw: f64 = 2.25
            + if has_desc { 0.35 } else { 0.0 }
            + if label_len > 12 { 0.2 } else { 0.0 };
        return raw.clamp(2.0, 3.0);
    }
    if has_desc {
        return 1.95;
    }
    if item.placement == BentoPlacement::Callout && !item.has_editor {
        let len_bonus = (label_len - 6).clamp(0, 12) as f64 * 0.02;
        return (0.85 + len_bonus).clamp(0.85, 1.12);
    }
    let bonus: f64 = if label_len > 10 { 0.15 } else { 0.0 };
    (1.58_f64 + bonus).clamp(1.5, 1.95)
}

/// Computes deterministic tile metrics (weight, compact pill flag, organic radii).
pub fn build_metrics(items: &[BentoPreviewItem], shuffle_seed: i32) -> BTreeMap<String, BentoTileMetrics> {
    let mut out = BTreeMap::new();
    for item in items {
        let weight = estimate_weight(item);
        let is_compact_pill = weight <= 1.32 && item.has_toggle;
        let variant = stable_hash(&item.id, shuffle_seed) % 4;
        let (border_radius, highlight_radius) = if is_compact_pill {
            match variant {
                0 => (CornerRadii::uniform(999.0), CornerRadii::uniform(24.0)),
                1 => (
                    CornerRadii { top_left: 28.0, top_right: 12.0, bottom_right: 28.0, bottom_left: 12.0 },
                    CornerRadii::uniform(24.0),
                ),
                2 => (
                    CornerRadii { top_left: 14.0, top_right: 28.0, bottom_right: 14.0, bottom_left: 28.0 },
                    CornerRadii::uniform(24.0),
                ),
                _ => (
                    CornerRadii { top_left: 26.0, top_right: 26.0, bottom_right: 26.0, bottom_left: 12.0 },
                    CornerRadii::uniform(28.0),
                ),
            }
        } else if weight < 2.1 {
            let base = match variant {
                0 => CornerRadii { top_left: 26.0, top_right: 14.0, bottom_right: 26.0, bottom_left: 14.0 },
                1 => CornerRadii { top_left: 14.0, top_right: 26.0, bottom_right: 14.0, bottom_left: 26.0 },
                2 => CornerRadii { top_left: 26.0, top_right: 26.0, bottom_right: 14.0, bottom_left: 14.0 },
                _ => CornerRadii::uniform(22.0),
            };
            (base, CornerRadii::uniform(28.0))
        } else {
            let base = if variant % 2 == 0 {
                CornerRadii::uniform(26.0)
            } else {
                CornerRadii { top_left: 28.0, top_right: 18.0, bottom_right: 28.0, bottom_left: 18.0 }
            };
            (base, CornerRadii::uniform(30.0))
        };
        out.insert(
            item.id.clone(),
            BentoTileMetrics {
                weight,
                variant,
                border_radius,
                highlight_radius,
                is_compact_pill,
            },
        );
    }
    out
}

fn fallback_metrics() -> BentoTileMetrics {
    BentoTileMetrics {
        weight: 1.5,
        variant: 0,
        border_radius: CornerRadii::uniform(20.0),
        highlight_radius: CornerRadii::uniform(26.0),
        is_compact_pill: false,
    }
}

/// Sorts items by descending importance, favoring anchored stage targets on ties.
pub fn sort_items<'a>(
    items: &'a [BentoPreviewItem],
    known_targets: &HashSet<String>,
) -> Vec<&'a BentoPreviewItem> {
    let mut indexed: Vec<(usize, &'a BentoPreviewItem)> = items.iter().enumerate().collect();
    indexed.sort_by(|a, b| {
        b.1.importance
            .cmp(&a.1.importance)
            .then_with(|| {
                let aa = known_targets.contains(&a.1.id);
                let ba = known_targets.contains(&b.1.id);
                ba.cmp(&aa)
            })
            .then_with(|| a.0.cmp(&b.0))
    });
    indexed.into_iter().map(|(_, item)| item).collect()
}

/// Partitions setting items into left wing, right wing, and bottom Bento grid.
pub fn partition_stage(
    items: &[BentoPreviewItem],
    metrics: &BTreeMap<String, BentoTileMetrics>,
    left_side_hint: &BTreeMap<String, bool>,
    known_targets: &HashSet<String>,
    tier: BentoTier,
) -> BentoPartition {
    if items.is_empty() {
        return BentoPartition {
            left_wing: vec![],
            right_wing: vec![],
            bottom_items: vec![],
        };
    }
    let prioritized = sort_items(items, known_targets);
    if tier == BentoTier::Narrow {
        return BentoPartition {
            left_wing: vec![],
            right_wing: vec![],
            bottom_items: prioritized.into_iter().map(|i| i.id.clone()).collect(),
        };
    }

    let mut left_wing = Vec::new();
    let mut right_wing = Vec::new();
    let mut bottom_items = Vec::new();
    let max_wing_weight: f64 = if tier == BentoTier::DualCallout { 3.7 } else { 3.4 };
    let mut left_weight: f64 = 0.0;
    let mut right_weight: f64 = 0.0;

    for (idx, item) in prioritized.iter().enumerate() {
        let w = metrics.get(&item.id).map_or(1.5, |m| m.weight);
        if known_targets.contains(&item.id) {
            let prefer_left = left_side_hint.get(&item.id).copied().unwrap_or(idx % 2 == 0);
            if tier == BentoTier::SingleCallout {
                if right_weight + w <= max_wing_weight || right_wing.is_empty() {
                    right_wing.push(item.id.clone());
                    right_weight += w;
                } else {
                    bottom_items.push(item.id.clone());
                }
            } else {
                let can_left = left_weight + w <= max_wing_weight || left_wing.is_empty();
                let can_right = right_weight + w <= max_wing_weight || right_wing.is_empty();
                if prefer_left && can_left {
                    left_wing.push(item.id.clone());
                    left_weight += w;
                } else if !prefer_left && can_right {
                    right_wing.push(item.id.clone());
                    right_weight += w;
                } else if can_left && left_weight <= right_weight {
                    left_wing.push(item.id.clone());
                    left_weight += w;
                } else if can_right {
                    right_wing.push(item.id.clone());
                    right_weight += w;
                } else {
                    bottom_items.push(item.id.clone());
                }
            }
        } else {
            let w_unanchored = metrics.get(&item.id).map_or(1.0, |m| m.weight);
            let left_needs_balance =
                tier == BentoTier::DualCallout && left_wing.is_empty() && !right_wing.is_empty();
            let right_needs_balance = right_wing.is_empty() && !left_wing.is_empty();
            if left_needs_balance && left_weight + w_unanchored <= max_wing_weight {
                left_wing.push(item.id.clone());
                left_weight += w_unanchored;
            } else if right_needs_balance && right_weight + w_unanchored <= max_wing_weight {
                right_wing.push(item.id.clone());
                right_weight += w_unanchored;
            } else {
                bottom_items.push(item.id.clone());
            }
        }
    }

    BentoPartition {
        left_wing,
        right_wing,
        bottom_items,
    }
}

/// Justified weighted Bento row packer with anti-orphan last-row borrowing.
pub fn pack_rows(
    items: &[BentoPreviewItem],
    metrics: &BTreeMap<String, BentoTileMetrics>,
    target_row_weight: f64,
) -> Vec<Vec<BentoPackedCell>> {
    if items.is_empty() || !target_row_weight.is_finite() || target_row_weight <= 0.0 {
        return vec![];
    }
    let mut raw_rows: Vec<Vec<&BentoPreviewItem>> = Vec::new();
    let mut current_row: Vec<&BentoPreviewItem> = Vec::new();
    let mut current_weight = 0.0;

    for item in items {
        let w = metrics.get(&item.id).map_or(1.5, |m| m.weight);
        if !current_row.is_empty() && current_weight + w > target_row_weight * 1.18 {
            raw_rows.push(std::mem::take(&mut current_row));
            current_row.push(item);
            current_weight = w;
        } else {
            current_row.push(item);
            current_weight += w;
        }
    }
    if !current_row.is_empty() {
        raw_rows.push(current_row);
    }

    if raw_rows.len() >= 2 {
        let last_len = raw_rows[raw_rows.len() - 1].len();
        let prev_len = raw_rows[raw_rows.len() - 2].len();
        if last_len == 1 && prev_len >= 3 {
            let last_w = metrics
                .get(&raw_rows[raw_rows.len() - 1][0].id)
                .map_or(1.5, |m| m.weight);
            if last_w < target_row_weight * 0.65 {
                let len = raw_rows.len();
                let borrowed = raw_rows[len - 2].pop().expect("prev row has >=3");
                raw_rows[len - 1].insert(0, borrowed);
            }
        }
    }

    raw_rows
        .into_iter()
        .map(|row| {
            row.into_iter()
                .map(|item| {
                    let m = metrics.get(&item.id).cloned().unwrap_or_else(fallback_metrics);
                    let flex = ((m.weight * 100.0).round() as i32).clamp(80, 400);
                    BentoPackedCell {
                        id: item.id.clone(),
                        metrics: m,
                        flex,
                    }
                })
                .collect()
        })
        .collect()
}

fn make_placement(id: &str, cols: i32, rows: i32, surface: &str) -> Placement {
    let mut extra = Map::new();
    extra.insert("surfaceStyle".into(), json!(surface));
    extra.insert("chromeMode".into(), json!("ambient"));
    extra.insert("presentation".into(), json!("widget"));
    Placement {
        id: id.to_owned(),
        cols,
        rows,
        visible: true,
        group_id: None,
        custom_height_dp: None,
        extra,
    }
}

/// 48dp vertical quantum default matching Flutter `venireDefaultPreviewPlacement`.
pub fn default_preview_placement(item: &BentoPreviewItem, metrics: &BentoTileMetrics) -> Placement {
    let (cols, rows) = if metrics.is_compact_pill || metrics.weight <= 1.25 {
        (1, 2)
    } else if metrics.weight < 2.05 {
        (2, 2)
    } else if metrics.weight < 2.25 {
        (2, 3)
    } else {
        (2, 4)
    };
    make_placement(&item.id, cols, rows, "card")
}

/// Reconciles persisted settings preview placements with current items & stage slots.
pub fn sync_preview_placements(
    ordered_items: &[BentoPreviewItem],
    metrics: &BTreeMap<String, BentoTileMetrics>,
    include_stage: bool,
    stage_cols: i32,
    stage_rows: i32,
    stage_spacer_cells: i32,
    existing: Option<&[Placement]>,
) -> Vec<Placement> {
    let mut valid_ids: HashSet<String> = ordered_items.iter().map(|i| i.id.clone()).collect();
    if include_stage {
        valid_ids.insert(STAGE.to_owned());
        if stage_spacer_cells > 0 {
            valid_ids.insert(SPACER.to_owned());
        }
    }

    let mut defaults = BTreeMap::new();
    if include_stage {
        defaults.insert(
            STAGE.to_owned(),
            make_placement(STAGE, stage_cols.clamp(1, 4), stage_rows.clamp(1, 6), "transparent"),
        );
        if stage_spacer_cells > 0 {
            defaults.insert(
                SPACER.to_owned(),
                make_placement(SPACER, stage_spacer_cells.clamp(1, 4), 1, "transparent"),
            );
        }
    }
    let fb = fallback_metrics();
    for item in ordered_items {
        defaults.insert(
            item.id.clone(),
            default_preview_placement(item, metrics.get(&item.id).unwrap_or(&fb)),
        );
    }

    let Some(existing) = existing.filter(|e| !e.is_empty()) else {
        let mut fresh = Vec::new();
        if include_stage {
            fresh.push(defaults[STAGE].clone());
            if stage_spacer_cells > 0 {
                fresh.push(defaults[SPACER].clone());
            }
        }
        for item in ordered_items {
            fresh.push(defaults[&item.id].clone());
        }
        return fresh;
    };

    let mut next = Vec::new();
    let mut seen = HashSet::new();
    for p in existing {
        if valid_ids.contains(&p.id) && seen.insert(p.id.clone()) {
            next.push(p.clone());
        }
    }
    if include_stage && seen.insert(STAGE.to_owned()) {
        next.insert(0, defaults[STAGE].clone());
    }
    if include_stage && stage_spacer_cells > 0 && seen.insert(SPACER.to_owned()) {
        let stage_idx = next.iter().position(|p| p.id == STAGE).unwrap_or(0);
        next.insert(stage_idx + 1, defaults[SPACER].clone());
    }
    for item in ordered_items {
        if seen.insert(item.id.clone()) {
            next.push(defaults[&item.id].clone());
        }
    }
    next
}

/// Dispatches read-only `bento_*` JSON protocol requests.
pub fn handle_protocol_op(op: &str, msg: &Value) -> Result<Value, String> {
    let items: Vec<BentoPreviewItem> =
        serde_json::from_value(msg["items"].clone()).map_err(|e| format!("invalid items: {e}"))?;
    let seed = msg["shuffleSeed"].as_i64().unwrap_or(0) as i32;
    let metrics = build_metrics(&items, seed);
    match op {
        "bento_metrics" => Ok(json!({ "metrics": metrics })),
        "bento_partition" => {
            let tier: BentoTier = serde_json::from_value(msg["tier"].clone())
                .map_err(|e| format!("invalid tier: {e}"))?;
            let left_side_hint: BTreeMap<String, bool> = msg
                .get("leftSideHint")
                .map(|v| serde_json::from_value(v.clone()).unwrap_or_default())
                .unwrap_or_default();
            let known_targets: HashSet<String> = msg
                .get("knownTargets")
                .and_then(Value::as_array)
                .map(|arr| {
                    arr.iter()
                        .filter_map(Value::as_str)
                        .map(str::to_owned)
                        .collect()
                })
                .unwrap_or_default();
            Ok(json!({
                "partition": partition_stage(&items, &metrics, &left_side_hint, &known_targets, tier),
                "metrics": metrics
            }))
        }
        "bento_pack" => {
            let target = msg["targetRowWeight"].as_f64().unwrap_or(4.0);
            Ok(json!({ "rows": pack_rows(&items, &metrics, target) }))
        }
        "bento_sync" => {
            let include_stage = msg["includeStage"].as_bool().unwrap_or(true);
            let stage_cols = msg["stageCols"].as_i64().unwrap_or(2) as i32;
            let stage_rows = msg["stageRows"].as_i64().unwrap_or(6) as i32;
            let spacer = msg["stageSpacerCells"].as_i64().unwrap_or(0) as i32;
            let existing: Option<Vec<Placement>> = msg
                .get("existing")
                .filter(|v| !v.is_null())
                .map(|v| serde_json::from_value(v.clone()))
                .transpose()
                .map_err(|e| format!("invalid existing: {e}"))?;
            Ok(json!({
                "placements": sync_preview_placements(
                    &items,
                    &metrics,
                    include_stage,
                    stage_cols,
                    stage_rows,
                    spacer,
                    existing.as_deref(),
                )
            }))
        }
        _ => Err(format!("unknown bento op: {op}")),
    }
}
