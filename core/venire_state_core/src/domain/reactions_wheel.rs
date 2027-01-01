//! Pure Rust radial wheel layout & hit-testing (1:1 with Flutter VenireReactionWheel).

use std::f64::consts::PI;

use serde::{Deserialize, Serialize};

use super::reactions_types::ReactionWheelConfig;

const fn default_true() -> bool {
    true
}

// ---------------------------------------------------------------------------
// Pure Rust Radial Wheel Geometry & Hit-Testing (1:1 with Flutter)
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
pub struct WheelPoint {
    pub x: f64,
    pub y: f64,
}

#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
pub struct WheelRect {
    pub left: f64,
    pub top: f64,
    pub width: f64,
    pub height: f64,
}

impl WheelRect {
    pub fn right(self) -> f64 {
        self.left + self.width
    }
    pub fn bottom(self) -> f64 {
        self.top + self.height
    }
    pub fn center(self) -> WheelPoint {
        WheelPoint {
            x: self.left + self.width / 2.0,
            y: self.top + self.height / 2.0,
        }
    }
    pub fn contains(self, p: WheelPoint) -> bool {
        p.x >= self.left && p.x <= self.right() && p.y >= self.top && p.y <= self.bottom()
    }
    pub fn inflate(self, delta: f64) -> Self {
        Self {
            left: self.left - delta,
            top: self.top - delta,
            width: self.width + delta * 2.0,
            height: self.height + delta * 2.0,
        }
    }
    pub fn shift(self, offset: WheelPoint) -> Self {
        Self {
            left: self.left + offset.x,
            top: self.top + offset.y,
            width: self.width,
            height: self.height,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WheelSlotLayout {
    pub ring: u8,
    pub index: usize,
    pub angle_rad: f64,
    pub sweep_rad: f64,
    pub start_radius: f64,
    pub end_radius: f64,
    pub center: WheelPoint,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WheelLayout {
    pub origin: WheelPoint,
    pub is_inward_fan: bool,
    pub hub_radius: f64,
    pub inner_slots: Vec<WheelSlotLayout>,
    pub outer_slots: Vec<WheelSlotLayout>,
    pub shortcut_slots: Vec<WheelSlotLayout>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub rating_bar_rect: Option<WheelRect>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub rating_clear_rect: Option<WheelRect>,
    pub rating_on_left: bool,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WheelLayoutInput {
    pub anchor_x: f64,
    pub anchor_y: f64,
    pub viewport_width: f64,
    pub viewport_height: f64,
    pub inner_count: usize,
    #[serde(default)]
    pub outer_count: usize,
    #[serde(default)]
    pub shortcut_count: usize,
    #[serde(default = "default_true")]
    pub has_rating_bar: bool,
    #[serde(default = "default_edge_padding")]
    pub edge_padding: f64,
}

const fn default_edge_padding() -> f64 {
    8.0
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum WheelHitResult {
    None,
    Slot { ring: u8, index: usize },
    RatingBar { rating: f64 },
    RatingClear,
}

pub fn compute_wheel_layout(config: &ReactionWheelConfig, input: &WheelLayoutInput) -> WheelLayout {
    let pad = input.edge_padding.max(0.0);
    let safe_w = (input.viewport_width - pad * 2.0).max(160.0);
    let safe_h = (input.viewport_height - pad * 2.0).max(160.0);
    let safe = WheelRect {
        left: pad,
        top: pad,
        width: safe_w,
        height: safe_h,
    };

    let hub = config.deadzone_radius.max(24.0);
    let band = (config.slot_size + 4.0).max(48.0);
    let ring_limit = (hub + 64.0).max(safe_w.min(safe_h) / 2.0);
    let inner_max = (hub + 64.0).max(ring_limit - if input.outer_count > 0 { band } else { 0.0 });
    let inner_end = (config.inner_radius + band / 2.0).clamp(hub + 64.0, inner_max);
    let fixed_end = if input.outer_count > 0 {
        (inner_end + band).max((config.outer_radius() + band / 2.0).min(ring_limit))
    } else {
        inner_end
    };

    let safe_center = safe.center();
    let dx = input.anchor_x - safe_center.x;
    let dy = input.anchor_y - safe_center.y;
    let near_x = safe.width / 2.0 - dx.abs() < fixed_end;
    let near_y = safe.height / 2.0 - dy.abs() < fixed_end;
    let fan = near_x || near_y;
    let inward_x = if near_x { -sign_nonzero(dx) } else { 0.0 };
    let inward_y = if near_y { -sign_nonzero(dy) } else { 0.0 };
    let inward = inward_y.atan2(inward_x);
    let fan_span = if near_x && near_y { PI / 2.0 } else { PI };

    let portrait = safe.height >= safe.width;
    let extra_direction = if fan {
        inward
    } else if portrait {
        if dy < 0.0 { PI / 2.0 } else { -PI / 2.0 }
    } else if dx < 0.0 {
        0.0
    } else {
        PI
    };

    struct Bounds {
        min_x: f64,
        max_x: f64,
        min_y: f64,
        max_y: f64,
    }
    impl Bounds {
        fn expand(&mut self, x: f64, y: f64) {
            if x < self.min_x {
                self.min_x = x;
            }
            if x > self.max_x {
                self.max_x = x;
            }
            if y < self.min_y {
                self.min_y = y;
            }
            if y > self.max_y {
                self.max_y = y;
            }
        }
    }

    let mut bounds = Bounds {
        min_x: -hub,
        max_x: hub,
        min_y: -hub,
        max_y: hub,
    };

    let mut place = |ring: u8, count: usize, start: f64, end: f64| -> Vec<WheelSlotLayout> {
        if count == 0 {
            return Vec::new();
        }
        let radius = if ring == 0 {
            end - band / 2.0
        } else {
            (start + end) / 2.0
        };
        let min_step = 2.0 * (24.0 / radius).min(1.0).asin();
        let full_step = 2.0 * PI / (count as f64);
        let step = if ring == 2 {
            full_step.min(min_step)
        } else if fan {
            full_step.min(min_step.max(fan_span / (count as f64)))
        } else {
            full_step
        };
        let first = if ring == 2 {
            extra_direction - step * ((count as f64) - 1.0) / 2.0
        } else if fan {
            inward - step * ((count as f64) - 1.0) / 2.0
        } else {
            -PI / 2.0
        };
        (0..count)
            .map(|i| {
                let angle = first + step * (i as f64);
                let cx = angle.cos() * radius;
                let cy = angle.sin() * radius;
                for &a in &[angle - step / 2.0, angle, angle + step / 2.0] {
                    bounds.expand(a.cos() * end, a.sin() * end);
                    bounds.expand(a.cos() * start, a.sin() * start);
                }
                WheelSlotLayout {
                    ring,
                    index: i,
                    angle_rad: angle,
                    sweep_rad: step,
                    start_radius: start,
                    end_radius: end,
                    center: WheelPoint { x: cx, y: cy },
                }
            })
            .collect()
    };

    let inner = place(0, input.inner_count, hub, inner_end);
    let outer = place(1, input.outer_count, inner_end, fixed_end);
    let shortcuts = place(2, input.shortcut_count, fixed_end, fixed_end + band);
    drop(place);

    let mut rel_rating_bar = None;
    let mut rel_rating_clear = None;
    let mut rating_on_left = false;
    if input.has_rating_bar {
        let mut bar_width = 48.0;
        let mut gap = 14.0;
        let clear_size = 40.0;
        let clear_gap = 8.0;
        let bar_height = (safe.height - 64.0).clamp(124.0, 176.0);
        if (bounds.max_x - bounds.min_x) + gap + bar_width > safe.width {
            gap = 8.0;
            bar_width = 40.0;
        }
        if near_x && dx > 0.0 {
            rating_on_left = true;
        } else if near_x && dx < 0.0 {
            rating_on_left = false;
        } else {
            let fits_right = input.anchor_x + bounds.max_x + gap + bar_width <= safe.right();
            let fits_left = input.anchor_x + bounds.min_x - gap - bar_width >= safe.left;
            rating_on_left = !fits_right && fits_left;
        }
        let total_height = bar_height + clear_gap + clear_size;
        let top = (bounds.min_y + bounds.max_y) / 2.0 - total_height / 2.0;
        let bar_left = if rating_on_left {
            bounds.min_x - gap - bar_width
        } else {
            bounds.max_x + gap
        };
        let bar = WheelRect {
            left: bar_left,
            top,
            width: bar_width,
            height: bar_height,
        };
        let clear = WheelRect {
            left: bar_left + (bar_width - clear_size) / 2.0,
            top: top + bar_height + clear_gap,
            width: clear_size,
            height: clear_size,
        };
        bounds.expand(bar.left, bar.top);
        bounds.expand(bar.right(), bar.bottom());
        bounds.expand(clear.left, clear.top);
        bounds.expand(clear.right(), clear.bottom());
        rel_rating_bar = Some(bar);
        rel_rating_clear = Some(clear);
    }

    let fit = |value: f64, lo: f64, hi: f64| -> f64 {
        if lo > hi {
            (lo + hi) / 2.0
        } else {
            value.clamp(lo, hi)
        }
    };
    let origin = WheelPoint {
        x: fit(
            input.anchor_x,
            safe.left - bounds.min_x,
            safe.right() - bounds.max_x,
        ),
        y: fit(
            input.anchor_y,
            safe.top - bounds.min_y,
            safe.bottom() - bounds.max_y,
        ),
    };

    let translate = |slots: Vec<WheelSlotLayout>| -> Vec<WheelSlotLayout> {
        slots
            .into_iter()
            .map(|mut s| {
                s.center = WheelPoint {
                    x: origin.x + s.center.x,
                    y: origin.y + s.center.y,
                };
                s
            })
            .collect()
    };

    WheelLayout {
        origin,
        is_inward_fan: fan,
        hub_radius: hub,
        inner_slots: translate(inner),
        outer_slots: translate(outer),
        shortcut_slots: translate(shortcuts),
        rating_bar_rect: rel_rating_bar.map(|r| r.shift(origin)),
        rating_clear_rect: rel_rating_clear.map(|r| r.shift(origin)),
        rating_on_left,
    }
}

/// Flutter's hold gesture uses kTouchSlop relative to the original press.
/// Safe-area clamping may have moved the painted hub away from that point.
/// Direct taps have no press origin. A standalone column owns its captured
/// pointer until release and clamps even when it leaves the track.
pub fn hit_test_reaction_pointer(
    pointer: WheelPoint,
    layout: &WheelLayout,
    config: &ReactionWheelConfig,
    can_clear_rating: bool,
    press_origin: Option<WheelPoint>,
) -> WheelHitResult {
    if let Some(press) = press_origin
        && (pointer.x - press.x).hypot(pointer.y - press.y) < 18.0
    {
        return WheelHitResult::None;
    }
    if layout.hub_radius == 0.0
        && layout.inner_slots.is_empty()
        && let Some(bar) = layout.rating_bar_rect
    {
        if !bar.contains(pointer)
            && can_clear_rating
            && layout
                .rating_clear_rect
                .is_some_and(|clear| clear.inflate(10.0).contains(pointer))
        {
            return WheelHitResult::RatingClear;
        }
        if bar.height <= 0.0 {
            return WheelHitResult::None;
        }
        let ratio = 1.0 - ((pointer.y - bar.top) / bar.height).clamp(0.0, 1.0);
        return WheelHitResult::RatingBar {
            rating: (ratio * 100.0).round() / 10.0,
        };
    }
    hit_test_wheel(pointer, layout, config, can_clear_rating)
}

pub fn hit_test_wheel(
    pointer: WheelPoint,
    layout: &WheelLayout,
    config: &ReactionWheelConfig,
    can_clear_rating: bool,
) -> WheelHitResult {
    if can_clear_rating
        && let Some(clear_rect) = layout.rating_clear_rect
        && clear_rect.inflate(10.0).contains(pointer)
    {
        return WheelHitResult::RatingClear;
    }

    let slot_hit = hit_test_slots(pointer, layout, config);
    if let Some(bar_rect) = layout.rating_bar_rect {
        let left_pad = if layout.rating_on_left { 16.0 } else { 4.0 };
        let right_pad = if layout.rating_on_left { 4.0 } else { 16.0 };
        let expanded = WheelRect {
            left: bar_rect.left - left_pad,
            top: bar_rect.top - 6.0,
            width: bar_rect.width + left_pad + right_pad,
            height: bar_rect.height + 12.0,
        };
        if expanded.contains(pointer) && (slot_hit.is_none() || bar_rect.contains(pointer)) {
            let ratio = 1.0 - ((pointer.y - bar_rect.top) / bar_rect.height).clamp(0.0, 1.0);
            let rating = (ratio * 100.0).round() / 10.0;
            return WheelHitResult::RatingBar { rating };
        }
    }

    match slot_hit {
        Some((ring, index)) => WheelHitResult::Slot { ring, index },
        None => WheelHitResult::None,
    }
}

fn hit_test_slots(
    pointer: WheelPoint,
    layout: &WheelLayout,
    config: &ReactionWheelConfig,
) -> Option<(u8, usize)> {
    let dx = pointer.x - layout.origin.x;
    let dy = pointer.y - layout.origin.y;
    let distance = dx.hypot(dy);
    if distance < config.deadzone_radius || distance < 24.0 {
        return None;
    }
    let last_band = if !layout.shortcut_slots.is_empty() {
        &layout.shortcut_slots
    } else if !layout.outer_slots.is_empty() {
        &layout.outer_slots
    } else {
        &layout.inner_slots
    };
    let max_r = last_band.first()?.end_radius;
    if distance > max_r {
        return None;
    }

    let outer_threshold = layout
        .outer_slots
        .first()
        .map(|s| s.start_radius)
        .unwrap_or_else(|| config.outer_threshold_radius());

    let candidates =
        if !layout.shortcut_slots.is_empty() && distance >= layout.shortcut_slots[0].start_radius {
            &layout.shortcut_slots
        } else if config.second_ring_enabled
            && !layout.outer_slots.is_empty()
            && distance >= outer_threshold
        {
            &layout.outer_slots
        } else {
            &layout.inner_slots
        };

    let angle = dy.atan2(dx);
    for slot in candidates {
        let delta = wrap_angle_pi(angle - slot.angle_rad);
        if delta.abs() <= slot.sweep_rad / 2.0 {
            return Some((slot.ring, slot.index));
        }
    }
    None
}

fn wrap_angle_pi(angle: f64) -> f64 {
    let mut a = (angle + PI) % (2.0 * PI);
    if a < 0.0 {
        a += 2.0 * PI;
    }
    a - PI
}

fn sign_nonzero(v: f64) -> f64 {
    if v < 0.0 { -1.0 } else { 1.0 }
}

#[cfg(test)]
#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn hold_slop_uses_original_press_and_a_captured_column_clamps_outside() {
        let cfg = ReactionWheelConfig::default();
        let mut layout = compute_wheel_layout(
            &cfg,
            &WheelLayoutInput {
                anchor_x: 5.0,
                anchor_y: 6.0,
                viewport_width: 360.0,
                viewport_height: 640.0,
                inner_count: 6,
                outer_count: 0,
                shortcut_count: 0,
                has_rating_bar: true,
                edge_padding: 10.0,
            },
        );
        let slot = layout.inner_slots[0].center;
        let press = |dx| {
            Some(WheelPoint {
                x: slot.x + dx,
                y: slot.y,
            })
        };
        assert_eq!(
            hit_test_reaction_pointer(slot, &layout, &cfg, false, press(17.9)),
            WheelHitResult::None
        );
        assert!(matches!(
            hit_test_reaction_pointer(slot, &layout, &cfg, false, press(18.1)),
            WheelHitResult::Slot { .. }
        ));
        layout.hub_radius = 0.0;
        layout.inner_slots.clear();
        let bar = layout.rating_bar_rect.unwrap();
        let hit = |y| {
            hit_test_reaction_pointer(
                WheelPoint {
                    x: bar.center().x,
                    y,
                },
                &layout,
                &cfg,
                true,
                None,
            )
        };
        assert_eq!(
            hit(bar.top - 30.0),
            WheelHitResult::RatingBar { rating: 10.0 }
        );
        assert_eq!(hit(bar.bottom()), WheelHitResult::RatingBar { rating: 0.0 });
        assert_eq!(hit(bar.bottom() + 20.0), WheelHitResult::RatingClear);
        assert_eq!(
            hit(bar.bottom() + 100.0),
            WheelHitResult::RatingBar { rating: 0.0 }
        );
    }

    #[test]
    fn radial_wheel_layout_and_hit_test_cover_rings_fan_and_rating_bar() {
        let mut cfg = ReactionWheelConfig::default();
        cfg.second_ring_enabled = true;
        let layout = compute_wheel_layout(
            &cfg,
            &WheelLayoutInput {
                anchor_x: 500.0,
                anchor_y: 400.0,
                viewport_width: 1000.0,
                viewport_height: 800.0,
                inner_count: 6,
                outer_count: 6,
                shortcut_count: 2,
                has_rating_bar: true,
                edge_padding: 8.0,
            },
        );
        assert!(!layout.is_inward_fan);
        assert_eq!(layout.inner_slots.len(), 6);
        assert_eq!(layout.outer_slots.len(), 6);
        assert_eq!(layout.shortcut_slots.len(), 2);
        assert!(layout.rating_bar_rect.is_some());

        // Center deadzone returns None
        assert_eq!(
            hit_test_wheel(layout.origin, &layout, &cfg, false),
            WheelHitResult::None
        );

        // Inner slot 0 center hits ring 0, index 0
        assert_eq!(
            hit_test_wheel(layout.inner_slots[0].center, &layout, &cfg, false),
            WheelHitResult::Slot { ring: 0, index: 0 }
        );

        // Outer slot 2 center hits ring 1, index 2
        assert_eq!(
            hit_test_wheel(layout.outer_slots[2].center, &layout, &cfg, false),
            WheelHitResult::Slot { ring: 1, index: 2 }
        );

        // Rating bar top hits ~10.0
        let bar = layout.rating_bar_rect.unwrap();
        let top_hit = hit_test_wheel(
            WheelPoint {
                x: bar.left + bar.width / 2.0,
                y: bar.top + 1.0,
            },
            &layout,
            &cfg,
            true,
        );
        assert!(matches!(top_hit, WheelHitResult::RatingBar { rating } if rating >= 9.5));

        // Rating clear hit
        let clear = layout.rating_clear_rect.unwrap();
        assert_eq!(
            hit_test_wheel(clear.center(), &layout, &cfg, true),
            WheelHitResult::RatingClear
        );

        // Near right edge triggers inward fan and places rating bar on left
        let edge_layout = compute_wheel_layout(
            &cfg,
            &WheelLayoutInput {
                anchor_x: 980.0,
                anchor_y: 400.0,
                viewport_width: 1000.0,
                viewport_height: 800.0,
                inner_count: 6,
                outer_count: 6,
                shortcut_count: 0,
                has_rating_bar: true,
                edge_padding: 8.0,
            },
        );
        assert!(edge_layout.is_inward_fan);
        assert!(edge_layout.rating_on_left);
    }
}
