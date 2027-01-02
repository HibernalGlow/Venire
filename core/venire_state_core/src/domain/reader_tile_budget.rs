//! Framework-agnostic tiered 8K decode queue, partial viewport crop scheduler,
//! anti-bleed texture math, and GPU texture memory-budget state machine for
//! `NSH-70` (modeled on Rosier `v0.23.0` `pane.rs`, `viewer.rs`, `resize.rs`,
//! `viewer/crisp.rs`, `ui.rs`, and `ui_browse.rs`).
//!
//! Zero UI framework, NSH, GPUI, FRB, or `vendor/` dependencies.
//! Follows the Venire Crux `Event -> State -> Effect -> View` contract with
//! monotonic `revision: u64` and `generation: u64` fencing.

use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

use crate::revision::StateError;

/// Desktop whole-image decode cap (`WHOLE_MAX = 8192`).
pub const WHOLE_MAX_DESKTOP: u32 = 8192;
/// Mobile whole-image decode cap (`WHOLE_MAX = 4096`).
pub const WHOLE_MAX_MOBILE: u32 = 4096;
/// Desktop early preview long side.
pub const EARLY_LONG_DESKTOP: u32 = 1920;
/// Mobile early preview long side.
pub const EARLY_LONG_MOBILE: u32 = 1440;
/// Desktop full-res BGRA pixel cap (~1 GiB).
pub const FULL_RES_MAX_PIXELS_DESKTOP: u64 = 250_000_000;
/// Mobile full-res BGRA pixel cap (~256 MiB).
pub const FULL_RES_MAX_PIXELS_MOBILE: u64 = 64_000_000;
/// Desktop GPU texture cache budget (384 MiB, aligned with `viewport.rs::evict`).
pub const GPU_BUDGET_BYTES_DESKTOP: u64 = 384 << 20;
/// Mobile GPU texture cache budget (96 MiB, aligned with `viewport.rs::evict`).
pub const GPU_BUDGET_BYTES_MOBILE: u64 = 96 << 20;
/// Desktop crisp upscale global pixel budget (~256 MiB @ BGRA).
pub const CRISP_MOST_DESKTOP: u64 = 64_000_000;
/// Mobile crisp upscale global pixel budget (~64 MiB @ BGRA).
pub const CRISP_MOST_MOBILE: u64 = 16_000_000;
/// Desktop crisp line-art ArtCNN threshold.
pub const CRISP_MOST_LINES_DESKTOP: u64 = 4_000_000;
/// Mobile crisp line-art ArtCNN threshold.
pub const CRISP_MOST_LINES_MOBILE: u64 = 2_000_000;
/// Minimum view long side (`viewer.rs:50-53`).
pub const MIN_VIEW_LONG: u32 = 256;
/// >25% hysteresis divisor for sharper re-decode requests.
pub const SHARPER_HYSTERESIS_DIVISOR: u32 = 4;
/// Detail crop trigger ratio (`1.05x`).
pub const DETAIL_TRIGGER_RATIO: f64 = 1.05;
/// Enlarged nearest-neighbor threshold (`2.0x`).
pub const NEAREST_FROM: f64 = 2.0;
/// Small-image integer pre-upscale ceiling (`resize.rs::ROOM_ENOUGH`).
pub const ROOM_ENOUGH: u32 = 512;
/// Default browse thumbnail overscan per side in logical pixels.
pub const THUMB_OVERSCAN_PX: f64 = 2.0;
/// Crisp upscale trigger ratio (`1.05x`).
pub const CRISP_FROM: f64 = 1.05;
/// Empirical outer decode concurrency cap for ultra-HD AVIF (R227/R244AK: 2w/4w give 0.56x-1.03x speedup with high RSS spike).
pub const OUTER_DECODE_CONCURRENCY_CAP: u8 = 1;

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum PlatformTier {
    #[default]
    Desktop,
    Mobile,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum CropResizeAlg {
    Bilinear,
    Nearest,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum CrispAlgorithm {
    Artcnn2x,
    Lanczos3,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlatformTierBudget {
    pub tier: PlatformTier,
    pub early_long: u32,
    pub whole_max: u32,
    pub full_res_max_pixels: u64,
    pub gpu_budget_bytes: u64,
    pub crisp_max_global_pixels: u64,
    pub crisp_max_line_pixels: u64,
}

impl PlatformTierBudget {
    pub fn for_tier(tier: PlatformTier, gpu_max_texture_dim: Option<u32>) -> Self {
        let base_whole = match tier {
            PlatformTier::Desktop => WHOLE_MAX_DESKTOP,
            PlatformTier::Mobile => WHOLE_MAX_MOBILE,
        };
        let whole_max = match gpu_max_texture_dim {
            Some(dim) if dim >= MIN_VIEW_LONG => base_whole.min(dim),
            _ => base_whole,
        };
        match tier {
            PlatformTier::Desktop => Self {
                tier,
                early_long: EARLY_LONG_DESKTOP,
                whole_max,
                full_res_max_pixels: FULL_RES_MAX_PIXELS_DESKTOP,
                gpu_budget_bytes: GPU_BUDGET_BYTES_DESKTOP,
                crisp_max_global_pixels: CRISP_MOST_DESKTOP,
                crisp_max_line_pixels: CRISP_MOST_LINES_DESKTOP,
            },
            PlatformTier::Mobile => Self {
                tier,
                early_long: EARLY_LONG_MOBILE,
                whole_max,
                full_res_max_pixels: FULL_RES_MAX_PIXELS_MOBILE,
                gpu_budget_bytes: GPU_BUDGET_BYTES_MOBILE,
                crisp_max_global_pixels: CRISP_MOST_MOBILE,
                crisp_max_line_pixels: CRISP_MOST_LINES_MOBILE,
            },
        }
    }
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct VisibleCropPlan {
    /// Normalized bounds `[x0, y0, x1, y1]` inside `[0.0, 1.0]`.
    pub normalized: [f64; 4],
    pub crop_width_px: u32,
    pub crop_height_px: u32,
    pub resize_alg: CropResizeAlg,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DetailLayerSnapshot {
    pub generation: u64,
    pub key: String,
    pub normalized: [f64; 4],
    pub texel_width: u32,
    pub texel_height: u32,
    pub nearest: bool,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct TextureCacheEntry {
    pub key: String,
    pub bytes: u64,
    pub last_used_tick: u64,
    pub pinned: bool,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "op", rename_all = "snake_case")]
pub enum ReaderTileBudgetEvent {
    BeginPageGeneration {
        #[serde(default)]
        next_generation: Option<u64>,
    },
    SetPlatformTier {
        tier: PlatformTier,
    },
    SetMaxTextureDim {
        max_dim: Option<u32>,
    },
    SetMemoryPressure {
        active: bool,
    },
    ReportViewportCrop {
        generation: u64,
        wants_detail: bool,
        enlarged: bool,
        crop: Option<VisibleCropPlan>,
    },
    CompleteFullResLoad {
        generation: u64,
    },
    CompleteDetailCrop {
        result: DetailLayerSnapshot,
    },
    RegisterTexture {
        key: String,
        bytes: u64,
        #[serde(default)]
        pinned: bool,
    },
    TouchTexture {
        key: String,
    },
    UnpinTexture {
        key: String,
    },
    Clear,
}

#[derive(Debug, Clone, PartialEq)]
pub enum ReaderTileBudgetEffect {
    LoadFullRes { generation: u64 },
    DispatchDetailCrop { generation: u64, crop: VisibleCropPlan },
    ClearDetailLayer { generation: u64 },
    EvictTextures { keys: Vec<String> },
}

#[derive(Debug, Clone)]
pub struct ReaderTileBudgetState {
    pub revision: u64,
    pub generation: u64,
    pub tier: PlatformTier,
    pub gpu_max_texture_dim: Option<u32>,
    pub memory_pressure: bool,
    pub decoded_long: u32,
    pub full_res_ready: bool,
    pub full_res_loading: bool,
    pub detail_busy: bool,
    pub detail_again: bool,
    pub pending_crop: Option<VisibleCropPlan>,
    pub active_detail: Option<DetailLayerSnapshot>,
    pub tick: u64,
    pub textures: BTreeMap<String, TextureCacheEntry>,
    pub evicted_total: u64,
    pub coalesced_total: u64,
    pub rejected_stale_total: u64,
    pub cache_hits: u64,
    pub cache_misses: u64,
}

impl Default for ReaderTileBudgetState {
    fn default() -> Self {
        Self {
            revision: 0,
            generation: 1,
            tier: PlatformTier::Desktop,
            gpu_max_texture_dim: None,
            memory_pressure: false,
            decoded_long: 0,
            full_res_ready: false,
            full_res_loading: false,
            detail_busy: false,
            detail_again: false,
            pending_crop: None,
            active_detail: None,
            tick: 0,
            textures: BTreeMap::new(),
            evicted_total: 0,
            coalesced_total: 0,
            rejected_stale_total: 0,
            cache_hits: 0,
            cache_misses: 0,
        }
    }
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ReaderTileBudgetView {
    pub revision: u64,
    pub generation: u64,
    pub budget: PlatformTierBudget,
    pub effective_budget_bytes: u64,
    pub used_texture_bytes: u64,
    pub texture_count: usize,
    pub pressure_bps: u16,
    pub memory_pressure: bool,
    pub full_res_ready: bool,
    pub full_res_loading: bool,
    pub detail_busy: bool,
    pub detail_again: bool,
    pub has_pending_crop: bool,
    pub active_detail: Option<DetailLayerSnapshot>,
    pub evicted_total: u64,
    pub coalesced_total: u64,
    pub rejected_stale_total: u64,
    pub cache_hits: u64,
    pub cache_misses: u64,
    pub cache_hit_rate_bps: u16,
    pub outer_decode_concurrency_cap: u8,
}

// ── Pure Rosier v0.23.0 Math Functions ─────────────────────────────────────

/// Exact port of Rosier `pane::full_res_long` (`src/pane.rs:1549-1557`).
pub fn compute_full_res_long(full_width: u32, full_height: u32, max_pixels: u64) -> u32 {
    let w = u64::from(full_width.max(1));
    let h = u64::from(full_height.max(1));
    let cap = max_pixels.max(1);
    let long_side = w.max(h) as f64;
    let total = w.saturating_mul(h);
    if total <= cap {
        return w.max(h) as u32;
    }
    let scaled = (long_side * (cap as f64 / total as f64).sqrt()).floor();
    scaled.max(1.0) as u32
}

/// Exact port of Rosier `Pane::request_sharper` (>25% hysteresis).
pub fn should_request_sharper(decoded_long: u32, need: u32) -> bool {
    need > decoded_long.saturating_add(decoded_long / SHARPER_HYSTERESIS_DIVISOR)
}

/// Exact port of Rosier `Pane::sharper_arrived` with generation gating.
pub fn should_accept_sharper_arrival(
    current_decoded_long: u32,
    arrived_need: u32,
    current_generation: u64,
    arrived_generation: u64,
) -> bool {
    arrived_generation == current_generation && arrived_need >= current_decoded_long
}

/// Computes bounded sharper target decode size (`computeSharperNeed`).
pub fn compute_sharper_need(drawn_long_px: u32, full_long: u32, whole_max: u32) -> u32 {
    let safe_whole = whole_max.max(MIN_VIEW_LONG);
    let safe_full = full_long.max(1);
    let upper = safe_whole.min(safe_full);
    let lower = MIN_VIEW_LONG.min(upper);
    drawn_long_px.clamp(lower, upper)
}

/// Exact port of Rosier `ui.rs:106-109` anti-bleed padding.
pub fn compute_anti_bleed_pad(shown_px: f64, texels: u32) -> u32 {
    if !shown_px.is_finite() || shown_px <= 0.0 {
        return 0;
    }
    let n = f64::from(texels.max(2));
    let pad = (shown_px / (2.0 * (n - 1.0))).ceil();
    pad.max(1.0) as u32
}

/// Exact port of Rosier `ui_browse.rs:1460-1490` 2 px per-side thumbnail overscan.
pub fn compute_thumbnail_overscan_scale(
    tile_width: f64,
    tile_height: f64,
    image_width: f64,
    image_height: f64,
    overscan_per_side_px: f64,
) -> f64 {
    let iw = image_width.max(1.0);
    let ih = image_height.max(1.0);
    let pad = overscan_per_side_px.max(0.0);
    ((tile_width.max(0.0) + pad * 2.0) / iw).max((tile_height.max(0.0) + pad * 2.0) / ih)
}

/// Exact port of Rosier `resize.rs:41-47` small-image integer pre-upscale factor.
pub fn compute_roomy_scale_factor(
    decoded_width: u32,
    decoded_height: u32,
    full_width: u32,
    full_height: u32,
    target_long: u32,
) -> u32 {
    let side = decoded_width.max(decoded_height).max(1);
    let full_long = full_width.max(full_height);
    if side >= ROOM_ENOUGH || side < full_long {
        return 1;
    }
    let denom = side.saturating_mul(2) as f64;
    (target_long as f64 / denom).ceil().max(1.0) as u32
}

/// Exact port of Rosier `pane::visible_part` (`src/pane.rs:1423-1444`).
#[allow(clippy::too_many_arguments)]
pub fn compute_visible_part(
    full_width: u32,
    full_height: u32,
    place_x: f64,
    place_y: f64,
    place_w: f64,
    place_h: f64,
    viewport_w: f64,
    viewport_h: f64,
    px_scale: f64,
    upscale: bool,
) -> Option<VisibleCropPlan> {
    if full_width == 0
        || full_height == 0
        || place_w <= 0.0
        || place_h <= 0.0
        || viewport_w <= 0.0
        || viewport_h <= 0.0
    {
        return None;
    }
    let clamp01 = |v: f64| if v.is_finite() { v.clamp(0.0, 1.0) } else { 0.0 };
    let n0 = clamp01(-place_x / place_w);
    let n1 = clamp01(-place_y / place_h);
    let n2 = clamp01((viewport_w - place_x) / place_w);
    let n3 = clamp01((viewport_h - place_y) / place_h);
    if n2 <= n0 || n3 <= n1 {
        return None;
    }
    let scale = if px_scale.is_finite() && px_scale > 0.0 {
        px_scale
    } else {
        1.0
    };
    let calc_dim = |a: f64, b: f64, src: u32, shown: f64| -> u32 {
        let source = (b - a) * f64::from(src);
        let screen = (b - a) * shown * scale;
        let chosen = if upscale { screen } else { source.min(screen) };
        chosen.round().max(1.0) as u32
    };
    Some(VisibleCropPlan {
        normalized: [n0, n1, n2, n3],
        crop_width_px: calc_dim(n0, n2, full_width, place_w),
        crop_height_px: calc_dim(n1, n3, full_height, place_h),
        resize_alg: if upscale {
            CropResizeAlg::Nearest
        } else {
            CropResizeAlg::Bilinear
        },
    })
}

/// Crisp upscale eligibility — mutually exclusive with `enlarged` nearest mode.
pub fn is_crisp_upscale_eligible(
    drawn_long_px: f64,
    full_long: u32,
    enlarged: bool,
    crisp_enabled: bool,
) -> bool {
    if !crisp_enabled || enlarged || full_long == 0 || drawn_long_px <= 0.0 {
        return false;
    }
    drawn_long_px > f64::from(full_long) * CRISP_FROM
}

pub fn select_crisp_algorithm(
    full_width: u32,
    full_height: u32,
    budget: &PlatformTierBudget,
) -> CrispAlgorithm {
    let pixels = u64::from(full_width).saturating_mul(u64::from(full_height));
    if pixels <= budget.crisp_max_line_pixels {
        CrispAlgorithm::Artcnn2x
    } else {
        CrispAlgorithm::Lanczos3
    }
}

impl ReaderTileBudgetState {
    pub fn budget(&self) -> PlatformTierBudget {
        PlatformTierBudget::for_tier(self.tier, self.gpu_max_texture_dim)
    }

    pub fn effective_budget_bytes(&self) -> u64 {
        if self.memory_pressure {
            0
        } else {
            self.budget().gpu_budget_bytes
        }
    }

    pub fn used_texture_bytes(&self) -> u64 {
        self.textures.values().map(|e| e.bytes).sum()
    }

    fn bump_tick(&mut self) -> u64 {
        self.tick = self.tick.saturating_add(1);
        self.tick
    }

    fn evict_over_budget(&mut self) -> Vec<String> {
        let cap = self.effective_budget_bytes();
        let mut total = self.used_texture_bytes();
        let mut evicted = Vec::new();
        while total > cap {
            let candidate = self
                .textures
                .iter()
                .filter(|(_, e)| !e.pinned)
                .min_by_key(|(_, e)| e.last_used_tick)
                .map(|(k, e)| (k.clone(), e.bytes));
            let Some((key, bytes)) = candidate else {
                break;
            };
            self.textures.remove(&key);
            total = total.saturating_sub(bytes);
            self.evicted_total = self.evicted_total.saturating_add(1);
            evicted.push(key);
        }
        evicted
    }

    pub fn validate(&self, event: &ReaderTileBudgetEvent) -> Result<(), StateError> {
        match event {
            ReaderTileBudgetEvent::RegisterTexture { key, .. }
            | ReaderTileBudgetEvent::TouchTexture { key }
            | ReaderTileBudgetEvent::UnpinTexture { key } => {
                if key.trim().is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "texture_key".into(),
                    });
                }
                Ok(())
            }
            _ => Ok(()),
        }
    }

    pub fn apply(
        &mut self,
        event: ReaderTileBudgetEvent,
    ) -> Result<(bool, Vec<ReaderTileBudgetEffect>), StateError> {
        self.validate(&event)?;
        let mut effects = Vec::new();
        let changed = match event {
            ReaderTileBudgetEvent::BeginPageGeneration { next_generation } => {
                let next_gen = match next_generation {
                    Some(g) if g > self.generation => g,
                    _ => self.generation.saturating_add(1),
                };
                self.generation = next_gen;
                self.decoded_long = 0;
                self.full_res_ready = false;
                self.full_res_loading = false;
                self.detail_busy = false;
                self.detail_again = false;
                self.pending_crop = None;
                self.active_detail = None;
                effects.push(ReaderTileBudgetEffect::ClearDetailLayer {
                    generation: self.generation,
                });
                true
            }
            ReaderTileBudgetEvent::SetPlatformTier { tier } => {
                if self.tier == tier {
                    false
                } else {
                    self.tier = tier;
                    let evicted = self.evict_over_budget();
                    if !evicted.is_empty() {
                        effects.push(ReaderTileBudgetEffect::EvictTextures { keys: evicted });
                    }
                    true
                }
            }
            ReaderTileBudgetEvent::SetMaxTextureDim { max_dim } => {
                if self.gpu_max_texture_dim == max_dim {
                    false
                } else {
                    self.gpu_max_texture_dim = max_dim;
                    true
                }
            }
            ReaderTileBudgetEvent::SetMemoryPressure { active } => {
                if self.memory_pressure == active {
                    false
                } else {
                    self.memory_pressure = active;
                    if active {
                        self.pending_crop = None;
                        self.detail_again = false;
                        self.active_detail = None;
                        let evicted = self.evict_over_budget();
                        if !evicted.is_empty() {
                            effects.push(ReaderTileBudgetEffect::EvictTextures { keys: evicted });
                        }
                    }
                    true
                }
            }
            ReaderTileBudgetEvent::ReportViewportCrop {
                generation,
                wants_detail,
                enlarged: _,
                crop,
            } => {
                if generation != self.generation {
                    self.rejected_stale_total = self.rejected_stale_total.saturating_add(1);
                    return Ok((false, effects));
                }
                let Some(crop) = crop.filter(|_| wants_detail) else {
                    let had = self.active_detail.is_some()
                        || self.detail_again
                        || self.pending_crop.is_some();
                    self.detail_again = false;
                    self.pending_crop = None;
                    self.active_detail = None;
                    if had {
                        effects.push(ReaderTileBudgetEffect::ClearDetailLayer {
                            generation: self.generation,
                        });
                    }
                    return Ok((had, effects));
                };
                if !self.full_res_ready {
                    self.pending_crop = Some(crop);
                    if !self.full_res_loading {
                        self.full_res_loading = true;
                        effects.push(ReaderTileBudgetEffect::LoadFullRes {
                            generation: self.generation,
                        });
                    } else {
                        self.coalesced_total = self.coalesced_total.saturating_add(1);
                    }
                    true
                } else if self.detail_busy {
                    self.detail_again = true;
                    self.pending_crop = Some(crop);
                    self.coalesced_total = self.coalesced_total.saturating_add(1);
                    true
                } else {
                    self.detail_busy = true;
                    self.detail_again = false;
                    self.pending_crop = None;
                    effects.push(ReaderTileBudgetEffect::DispatchDetailCrop {
                        generation: self.generation,
                        crop,
                    });
                    true
                }
            }
            ReaderTileBudgetEvent::CompleteFullResLoad { generation } => {
                if generation != self.generation {
                    self.rejected_stale_total = self.rejected_stale_total.saturating_add(1);
                    return Ok((false, effects));
                }
                self.full_res_ready = true;
                self.full_res_loading = false;
                if let Some(crop) = self.pending_crop.take()
                    && !self.detail_busy
                {
                    self.detail_busy = true;
                    self.detail_again = false;
                    effects.push(ReaderTileBudgetEffect::DispatchDetailCrop {
                        generation: self.generation,
                        crop,
                    });
                }
                true
            }
            ReaderTileBudgetEvent::CompleteDetailCrop { result } => {
                if result.generation != self.generation {
                    self.rejected_stale_total = self.rejected_stale_total.saturating_add(1);
                    return Ok((false, effects));
                }
                self.active_detail = Some(result);
                if self.detail_again
                    && let Some(next_crop) = self.pending_crop.take()
                {
                    self.detail_busy = true;
                    self.detail_again = false;
                    effects.push(ReaderTileBudgetEffect::DispatchDetailCrop {
                        generation: self.generation,
                        crop: next_crop,
                    });
                } else {
                    self.detail_busy = false;
                    self.detail_again = false;
                    self.pending_crop = None;
                }
                true
            }
            ReaderTileBudgetEvent::RegisterTexture { key, bytes, pinned } => {
                let tick = self.bump_tick();
                let k = key.trim().to_string();
                if self.textures.contains_key(&k) {
                    self.cache_hits = self.cache_hits.saturating_add(1);
                } else {
                    self.cache_misses = self.cache_misses.saturating_add(1);
                }
                self.textures.insert(
                    k.clone(),
                    TextureCacheEntry {
                        key: k,
                        bytes,
                        last_used_tick: tick,
                        pinned,
                    },
                );
                let evicted = self.evict_over_budget();
                if !evicted.is_empty() {
                    effects.push(ReaderTileBudgetEffect::EvictTextures { keys: evicted });
                }
                true
            }
            ReaderTileBudgetEvent::TouchTexture { key } => {
                let k = key.trim();
                if self.textures.contains_key(k) {
                    self.cache_hits = self.cache_hits.saturating_add(1);
                    let tick = self.bump_tick();
                    if let Some(entry) = self.textures.get_mut(k) {
                        entry.last_used_tick = tick;
                    }
                    true
                } else {
                    self.cache_misses = self.cache_misses.saturating_add(1);
                    false
                }
            }
            ReaderTileBudgetEvent::UnpinTexture { key } => {
                let k = key.trim();
                if let Some(entry) = self.textures.get_mut(k)
                    && entry.pinned
                {
                    entry.pinned = false;
                    let evicted = self.evict_over_budget();
                    if !evicted.is_empty() {
                        effects.push(ReaderTileBudgetEffect::EvictTextures { keys: evicted });
                    }
                    true
                } else {
                    false
                }
            }
            ReaderTileBudgetEvent::Clear => {
                self.generation = self.generation.saturating_add(1);
                self.decoded_long = 0;
                self.full_res_ready = false;
                self.full_res_loading = false;
                self.detail_busy = false;
                self.detail_again = false;
                self.pending_crop = None;
                self.active_detail = None;
                let keys: Vec<String> = self.textures.keys().cloned().collect();
                self.textures.clear();
                self.cache_hits = 0;
                self.cache_misses = 0;
                if !keys.is_empty() {
                    effects.push(ReaderTileBudgetEffect::EvictTextures { keys });
                }
                effects.push(ReaderTileBudgetEffect::ClearDetailLayer {
                    generation: self.generation,
                });
                true
            }
        };
        if changed {
            self.revision = self.revision.saturating_add(1);
        }
        Ok((changed, effects))
    }

    pub fn view(&self) -> ReaderTileBudgetView {
        let budget = self.budget();
        let effective = self.effective_budget_bytes();
        let used = self.used_texture_bytes();
        let pressure_bps = if effective == 0 {
            if used > 0 { 10_000 } else { 0 }
        } else {
            ((u128::from(used).saturating_mul(10_000)) / u128::from(effective)).min(10_000) as u16
        };
        ReaderTileBudgetView {
            revision: self.revision,
            generation: self.generation,
            budget,
            effective_budget_bytes: effective,
            used_texture_bytes: used,
            texture_count: self.textures.len(),
            pressure_bps,
            memory_pressure: self.memory_pressure,
            full_res_ready: self.full_res_ready,
            full_res_loading: self.full_res_loading,
            detail_busy: self.detail_busy,
            detail_again: self.detail_again,
            has_pending_crop: self.pending_crop.is_some(),
            active_detail: self.active_detail.clone(),
            evicted_total: self.evicted_total,
            coalesced_total: self.coalesced_total,
            rejected_stale_total: self.rejected_stale_total,
            cache_hits: self.cache_hits,
            cache_misses: self.cache_misses,
            cache_hit_rate_bps: {
                let total_lookups = self.cache_hits.saturating_add(self.cache_misses);
                if total_lookups == 0 {
                    0
                } else {
                    ((u128::from(self.cache_hits).saturating_mul(10_000))
                        / u128::from(total_lookups))
                    .min(10_000) as u16
                }
            },
            outer_decode_concurrency_cap: OUTER_DECODE_CONCURRENCY_CAP,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sample_crop(x0: f64) -> VisibleCropPlan {
        VisibleCropPlan {
            normalized: [x0, 0.1, (x0 + 0.25).min(1.0), 0.6],
            crop_width_px: 1200,
            crop_height_px: 800,
            resize_alg: CropResizeAlg::Bilinear,
        }
    }

    #[test]
    fn rosier_tiered_decode_and_anti_bleed_formulas_match() {
        let desktop = PlatformTierBudget::for_tier(PlatformTier::Desktop, None);
        let mobile = PlatformTierBudget::for_tier(PlatformTier::Mobile, None);
        assert_eq!(desktop.whole_max, 8192);
        assert_eq!(desktop.gpu_budget_bytes, 384 << 20);
        assert_eq!(mobile.whole_max, 4096);
        assert_eq!(mobile.gpu_budget_bytes, 96 << 20);
        assert_eq!(
            PlatformTierBudget::for_tier(PlatformTier::Desktop, Some(4096)).whole_max,
            4096
        );

        let full_800mp = compute_full_res_long(40_000, 20_000, FULL_RES_MAX_PIXELS_DESKTOP);
        assert!((22_360..=22_361).contains(&full_800mp));
        assert_eq!(
            compute_full_res_long(20_000, 20_000, FULL_RES_MAX_PIXELS_MOBILE),
            8_000
        );

        assert!(!should_request_sharper(2000, 2500));
        assert!(should_request_sharper(2000, 2501));
        assert!(should_accept_sharper_arrival(2000, 2501, 3, 3));
        assert!(!should_accept_sharper_arrival(2000, 4000, 3, 2));
        assert!(!should_accept_sharper_arrival(3000, 2500, 3, 3));

        assert_eq!(compute_anti_bleed_pad(0.0, 1024), 0);
        assert_eq!(compute_anti_bleed_pad(1000.0, 1001), 1);
        assert_eq!(compute_anti_bleed_pad(4000.0, 501), 4);
        assert!((compute_thumbnail_overscan_scale(200.0, 100.0, 200.0, 100.0, 2.0) - 1.04).abs() < 1e-6);
        assert_eq!(compute_roomy_scale_factor(256, 256, 256, 256, 1536), 3);
        assert_eq!(compute_roomy_scale_factor(512, 512, 512, 512, 2048), 1);
    }

    #[test]
    fn coalesces_fifty_viewport_updates_to_single_inflight_and_reruns_latest() {
        let mut state = ReaderTileBudgetState::default();
        let (changed, eff) = state
            .apply(ReaderTileBudgetEvent::ReportViewportCrop {
                generation: 1,
                wants_detail: true,
                enlarged: false,
                crop: Some(sample_crop(0.0)),
            })
            .unwrap();
        assert!(changed);
        assert_eq!(eff, vec![ReaderTileBudgetEffect::LoadFullRes { generation: 1 }]);

        let (_, eff_ready) = state
            .apply(ReaderTileBudgetEvent::CompleteFullResLoad { generation: 1 })
            .unwrap();
        assert!(matches!(
            eff_ready.as_slice(),
            [ReaderTileBudgetEffect::DispatchDetailCrop { generation: 1, .. }]
        ));
        assert!(state.detail_busy);

        for i in 1..=50 {
            let x0 = (i as f64) * 0.01;
            let (_, e) = state
                .apply(ReaderTileBudgetEvent::ReportViewportCrop {
                    generation: 1,
                    wants_detail: true,
                    enlarged: false,
                    crop: Some(sample_crop(x0)),
                })
                .unwrap();
            assert!(e.is_empty(), "update {i} must coalesce while detail_busy");
            assert!(state.detail_busy && state.detail_again);
        }
        assert_eq!(state.coalesced_total, 50);

        let (_, rerun) = state
            .apply(ReaderTileBudgetEvent::CompleteDetailCrop {
                result: DetailLayerSnapshot {
                    generation: 1,
                    key: "crop-0".into(),
                    normalized: [0.0, 0.1, 0.25, 0.6],
                    texel_width: 1200,
                    texel_height: 800,
                    nearest: false,
                },
            })
            .unwrap();
        let Some(ReaderTileBudgetEffect::DispatchDetailCrop { crop, .. }) = rerun.first() else {
            panic!("expected coalesced rerun of latest crop");
        };
        assert!((crop.normalized[0] - 0.50).abs() < 1e-6);
    }

    #[test]
    fn page_generation_fences_stale_full_res_and_detail_completions() {
        let mut state = ReaderTileBudgetState::default();
        state
            .apply(ReaderTileBudgetEvent::ReportViewportCrop {
                generation: 1,
                wants_detail: true,
                enlarged: false,
                crop: Some(sample_crop(0.1)),
            })
            .unwrap();
        state
            .apply(ReaderTileBudgetEvent::BeginPageGeneration {
                next_generation: None,
            })
            .unwrap();
        assert_eq!(state.generation, 2);

        let (c1, e1) = state
            .apply(ReaderTileBudgetEvent::CompleteFullResLoad { generation: 1 })
            .unwrap();
        assert!(!c1 && e1.is_empty());

        let (c2, e2) = state
            .apply(ReaderTileBudgetEvent::CompleteDetailCrop {
                result: DetailLayerSnapshot {
                    generation: 1,
                    key: "stale".into(),
                    normalized: [0.0, 0.0, 0.5, 0.5],
                    texel_width: 500,
                    texel_height: 500,
                    nearest: false,
                },
            })
            .unwrap();
        assert!(!c2 && e2.is_empty());
        assert_eq!(state.rejected_stale_total, 2);
        assert!(state.active_detail.is_none());
    }

    #[test]
    fn texture_budget_lru_eviction_and_pressure_flush() {
        let mut state = ReaderTileBudgetState::default();
        state
            .apply(ReaderTileBudgetEvent::SetPlatformTier {
                tier: PlatformTier::Mobile,
            })
            .unwrap();
        let mb = 1u64 << 20;

        state
            .apply(ReaderTileBudgetEvent::RegisterTexture {
                key: "p0".into(),
                bytes: 40 * mb,
                pinned: false,
            })
            .unwrap();
        state
            .apply(ReaderTileBudgetEvent::RegisterTexture {
                key: "p1".into(),
                bytes: 40 * mb,
                pinned: true,
            })
            .unwrap();
        let (_, ev) = state
            .apply(ReaderTileBudgetEvent::RegisterTexture {
                key: "p2".into(),
                bytes: 30 * mb,
                pinned: false,
            })
            .unwrap();
        // Total 110 MiB > 96 MiB -> evicts oldest unpinned (p0), keeps pinned p1.
        assert_eq!(
            ev,
            vec![ReaderTileBudgetEffect::EvictTextures {
                keys: vec!["p0".into()]
            }]
        );
        assert!(state.textures.contains_key("p1"));
        assert!(state.textures.contains_key("p2"));

        // Memory pressure drops effective budget to 0 and evicts unpinned p2 while retaining pinned p1.
        let (_, pev) = state
            .apply(ReaderTileBudgetEvent::SetMemoryPressure { active: true })
            .unwrap();
        assert_eq!(
            pev,
            vec![ReaderTileBudgetEffect::EvictTextures {
                keys: vec!["p2".into()]
            }]
        );
        assert_eq!(state.view().effective_budget_bytes, 0);
        assert_eq!(state.view().pressure_bps, 10_000);
    }

    #[test]
    fn crisp_and_enlarged_are_mutually_exclusive_and_visible_crop_computes_bounds() {
        let budget = PlatformTierBudget::for_tier(PlatformTier::Desktop, None);
        assert!(is_crisp_upscale_eligible(2200.0, 2000, false, true));
        assert!(!is_crisp_upscale_eligible(2200.0, 2000, true, true));
        assert!(!is_crisp_upscale_eligible(2050.0, 2000, false, true));
        assert_eq!(select_crisp_algorithm(1000, 1500, &budget), CrispAlgorithm::Artcnn2x);
        assert_eq!(select_crisp_algorithm(4000, 2000, &budget), CrispAlgorithm::Lanczos3);

        let crop = compute_visible_part(
            8000, 6000, -500.0, -300.0, 2000.0, 1500.0, 1000.0, 800.0, 2.0, true,
        )
        .unwrap();
        assert_eq!(crop.resize_alg, CropResizeAlg::Nearest);
        assert!((crop.normalized[0] - 0.25).abs() < 1e-6);
        assert!((crop.normalized[1] - 0.20).abs() < 1e-6);
        assert!((crop.normalized[2] - 0.75).abs() < 1e-6);
        assert!((crop.normalized[3] - 0.7333333).abs() < 1e-5);
    }

    #[test]
    fn cache_hit_rate_and_outer_concurrency_cap_are_tracked() {
        let mut state = ReaderTileBudgetState::default();
        assert_eq!(state.view().outer_decode_concurrency_cap, 1);
        assert_eq!(state.view().cache_hit_rate_bps, 0);

        state
            .apply(ReaderTileBudgetEvent::RegisterTexture {
                key: "page-0".into(),
                bytes: 1024,
                pinned: false,
            })
            .unwrap();
        state
            .apply(ReaderTileBudgetEvent::TouchTexture {
                key: "page-0".into(),
            })
            .unwrap();
        state
            .apply(ReaderTileBudgetEvent::TouchTexture {
                key: "missing".into(),
            })
            .unwrap();
        let view = state.view();
        assert_eq!(view.cache_hits, 1);
        assert_eq!(view.cache_misses, 2);
        assert_eq!(view.cache_hit_rate_bps, 3333);

        state.apply(ReaderTileBudgetEvent::Clear).unwrap();
        assert_eq!(state.view().cache_hits, 0);
        assert_eq!(state.view().cache_misses, 0);
    }
}
