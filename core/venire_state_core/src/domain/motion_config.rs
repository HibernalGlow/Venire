//! Serializable Material 3 Expressive motion configuration slice for Venire.
//!
//! Framework-agnostic Rust source of truth (ADR-0028):
//! - Zero dependencies on Flutter, NSH, FRB, UniFFI, or any GUI runtime.
//! - Mirrors `venire.DESIGN` `tokens.motion` + `nsh-m3@0.3.3` `MotionToken` bridge.
//! - Enforces critically-damped zero-overshoot spatial springs (`damping >= 2 * sqrt(k * m)`).
//! - Encodes GPU redline budget (`allow_backdrop_blur = false`, `allow_offscreen_pass = false`,
//!   `pause_when_invisible = true`).

use serde::{Deserialize, Serialize};

/// Schema version for cross-engine serialization compatibility.
pub const MOTION_CONFIG_SCHEMA_VERSION: u32 = 1;

/// Canonical M3E standard decelerate easing curve (`cubic-bezier(0.2, 0, 0, 1)`).
pub const STANDARD_DECELERATE_CURVE: &str = "cubic-bezier(0.2, 0, 0, 1)";

/// Canonical effects ease-out easing curve.
pub const EFFECTS_EASE_OUT_CURVE: &str = "ease-out";

/// Four-tier motion capability level matching `backlog/docs/specs/motion-tier-system.md`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum MotionTier {
    Off,
    Reduced,
    Standard,
    Rich,
}

impl MotionTier {
    /// Parses a persisted tier string, supporting legacy aliases.
    pub fn try_parse(raw: Option<&str>) -> Option<Self> {
        let normalized = raw?.trim().to_ascii_lowercase();
        match normalized.as_str() {
            "off" | "none" | "disabled" => Some(Self::Off),
            "reduced" | "low" | "minimal" => Some(Self::Reduced),
            "standard" | "balanced" | "medium" => Some(Self::Standard),
            "rich" | "full" | "high" => Some(Self::Rich),
            _ => None,
        }
    }

    /// Resolves tier from `appearance.motionTier` with legacy `appearance.reducedMotion` fallback.
    pub fn resolve_from_settings(
        raw_tier: Option<&str>,
        legacy_reduced_motion: Option<bool>,
        fallback: Self,
    ) -> Self {
        if let Some(parsed) = Self::try_parse(raw_tier) {
            return parsed;
        }
        if legacy_reduced_motion == Some(true) {
            return Self::Reduced;
        }
        fallback
    }

    /// Clamps tier to `Off` when the host system requests reduced animations.
    pub fn clamp_for_system(self, system_disable_animations: bool) -> Self {
        if system_disable_animations {
            Self::Off
        } else {
            self
        }
    }

    /// Computes capability flags for this tier.
    pub fn capabilities(self) -> MotionCapabilities {
        let is_off = self == Self::Off;
        let is_reduced_or_off = matches!(self, Self::Off | Self::Reduced);
        let enable_spring = matches!(self, Self::Standard | Self::Rich);
        let is_rich = self == Self::Rich;
        MotionCapabilities {
            is_off,
            is_reduced_or_off,
            enable_transitions: !is_off,
            enable_spring_physics: enable_spring,
            enable_draggable_controls: enable_spring,
            enable_list_diff_motion: enable_spring,
            enable_elastic_press: is_rich,
            enable_goo_surface: is_rich,
            enable_sparkle_shader: is_rich,
            enable_theme_cross_fade: is_rich,
            enable_animated_glyphs: is_rich,
            enable_action_glow: enable_spring,
            enable_action_glow_particles: is_rich,
            enable_action_glow_ambient: is_rich,
        }
    }

    /// Resolves an animation duration in milliseconds for this tier.
    pub fn resolve_duration_ms(self, full_ms: u32, reduced_ms: Option<u32>) -> u32 {
        match self {
            Self::Off => 0,
            Self::Reduced => reduced_ms.unwrap_or_else(|| ((full_ms as f64) * 0.5).round().min(150.0) as u32),
            Self::Standard | Self::Rich => full_ms,
        }
    }
}

/// Feature gating matrix derived from `MotionTier`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MotionCapabilities {
    pub is_off: bool,
    pub is_reduced_or_off: bool,
    pub enable_transitions: bool,
    pub enable_spring_physics: bool,
    pub enable_draggable_controls: bool,
    pub enable_list_diff_motion: bool,
    pub enable_elastic_press: bool,
    pub enable_goo_surface: bool,
    pub enable_sparkle_shader: bool,
    pub enable_theme_cross_fade: bool,
    pub enable_animated_glyphs: bool,
    pub enable_action_glow: bool,
    pub enable_action_glow_particles: bool,
    pub enable_action_glow_ambient: bool,
}

/// Physical spring specification. All canonical spatial springs satisfy critical damping.
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SpringSpec {
    pub mass: f64,
    pub stiffness: f64,
    pub damping: f64,
}

impl SpringSpec {
    pub const fn new(mass: f64, stiffness: f64, damping: f64) -> Self {
        Self {
            mass,
            stiffness,
            damping,
        }
    }

    /// Returns the damping ratio `zeta = c / (2 * sqrt(k * m))`.
    pub fn damping_ratio(self) -> f64 {
        self.damping / (2.0 * (self.stiffness * self.mass).sqrt())
    }

    /// Returns true if critically damped or overdamped (zero overshoot).
    pub fn is_critically_damped(self) -> bool {
        let critical = 2.0 * (self.stiffness * self.mass).sqrt();
        self.damping >= critical - 1e-3
    }

    /// Analytic unit-step spring curve clamped to `[0.0, 1.0]`.
    pub fn evaluate_curve(self, t: f64, seconds: f64) -> f64 {
        if t <= 0.0 {
            return 0.0;
        }
        if t >= 1.0 {
            return 1.0;
        }
        let k = self.stiffness / self.mass;
        let c = self.damping / self.mass;
        let disc = c * c - 4.0 * k;
        let eval_x = |s: f64| -> f64 {
            if disc > 1e-6 {
                let sq = disc.sqrt();
                let r1 = (-c + sq) * 0.5;
                let r2 = (-c - sq) * 0.5;
                1.0 - (r2 * (r1 * s).exp() - r1 * (r2 * s).exp()) / (r2 - r1)
            } else {
                let r = -c * 0.5;
                1.0 - (1.0 - r * s) * (r * s).exp()
            }
        };
        let residual = 1.0 - eval_x(seconds);
        let value = eval_x(t * seconds) + residual * t;
        value.clamp(0.0, 1.0)
    }
}

/// All 7 canonical critically-damped springs from `venire.DESIGN`.
pub mod canonical_springs {
    use super::SpringSpec;

    pub const DEFAULT_SPATIAL: SpringSpec = SpringSpec::new(1.0, 380.0, 39.0);
    pub const FAST_SPATIAL: SpringSpec = SpringSpec::new(1.0, 620.0, 49.85);
    pub const SNAPPY_PRESS: SpringSpec = SpringSpec::new(1.0, 780.0, 55.9);
    pub const SHEET_SETTLE: SpringSpec = SpringSpec::new(1.0, 420.0, 41.0);
    pub const MEDIA_STAGE: SpringSpec = SpringSpec::new(1.0, 340.0, 36.9);
    pub const AUTO_LAYOUT: SpringSpec = SpringSpec::new(1.0, 420.0, 41.0);
    pub const SHARED_FLIGHT: SpringSpec = SpringSpec::new(1.0, 360.0, 38.0);

    pub const ALL: [(&str, SpringSpec); 7] = [
        ("defaultSpatial", DEFAULT_SPATIAL),
        ("fastSpatial", FAST_SPATIAL),
        ("snappyPress", SNAPPY_PRESS),
        ("sheetSettle", SHEET_SETTLE),
        ("mediaStage", MEDIA_STAGE),
        ("autoLayout", AUTO_LAYOUT),
        ("sharedFlight", SHARED_FLIGHT),
    ];
}

/// Canonical motion durations (ms) matching `expressive_motion.tsx`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MotionDurations {
    pub snappy_press: u32,
    pub fast_effects: u32,
    pub default_effects: u32,
    pub sidebar_transition: u32,
    pub nav_morph_transition: u32,
    pub theme_spatial: u32,
    pub theme_effects: u32,
}

impl Default for MotionDurations {
    fn default() -> Self {
        Self {
            snappy_press: 140,
            fast_effects: 160,
            default_effects: 240,
            sidebar_transition: 300,
            nav_morph_transition: 260,
            theme_spatial: 280,
            theme_effects: 180,
        }
    }
}

/// Mirror of `nsh-m3@0.3.3` `MotionToken` keys.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum M3MotionToken {
    FastSpatial,
    DefaultSpatial,
    SlowSpatial,
    FastEffects,
    DefaultEffects,
    SlowEffects,
}

impl M3MotionToken {
    pub const ALL: [Self; 6] = [
        Self::FastSpatial,
        Self::DefaultSpatial,
        Self::SlowSpatial,
        Self::FastEffects,
        Self::DefaultEffects,
        Self::SlowEffects,
    ];

    pub const fn is_effects(self) -> bool {
        matches!(
            self,
            Self::FastEffects | Self::DefaultEffects | Self::SlowEffects
        )
    }
}

/// 12 canonical semantic motion roles covering page switches, lists, detail transitions,
/// bubbles, popovers, dialogs, sheets, and micro-interactions.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum MotionRole {
    SurfaceBento,
    SurfaceCard,
    NavTab,
    NavWorkspace,
    OverlaySheet,
    OverlayDialog,
    OverlayPopover,
    ContentState,
    ListItem,
    MediaStage,
    MediaChrome,
    MicroEffect,
}

impl MotionRole {
    pub const ALL: [Self; 12] = [
        Self::SurfaceBento,
        Self::SurfaceCard,
        Self::NavTab,
        Self::NavWorkspace,
        Self::OverlaySheet,
        Self::OverlayDialog,
        Self::OverlayPopover,
        Self::ContentState,
        Self::ListItem,
        Self::MediaStage,
        Self::MediaChrome,
        Self::MicroEffect,
    ];

    /// Maps each semantic role to its paired `nsh-m3@0.3.3` `MotionToken`.
    pub const fn m3_token(self) -> M3MotionToken {
        match self {
            Self::SurfaceBento
            | Self::SurfaceCard
            | Self::NavTab
            | Self::OverlaySheet
            | Self::ListItem => M3MotionToken::DefaultSpatial,
            Self::NavWorkspace | Self::MediaStage => M3MotionToken::SlowSpatial,
            Self::OverlayDialog | Self::OverlayPopover | Self::MediaChrome => {
                M3MotionToken::FastSpatial
            }
            Self::ContentState => M3MotionToken::DefaultEffects,
            Self::MicroEffect => M3MotionToken::FastEffects,
        }
    }
}

/// GPU redline guardrails emitted by Rust Core and enforced by the TSX adapter.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MotionGpuBudget {
    /// Prohibits large-area real-time backdrop blur during transitions.
    pub allow_backdrop_blur: bool,
    /// Prohibits unnecessary offscreen render passes during transitions.
    pub allow_offscreen_pass: bool,
    /// Automatically pauses animations for invisible or offscreen subtrees.
    pub pause_when_invisible: bool,
    /// Restricts active animations to GPU compositor properties (`opacity`, `transform`).
    pub prefer_compositor_only: bool,
    /// Hard cap on concurrent active springs for the effective tier.
    pub max_concurrent_springs: u32,
}

impl MotionGpuBudget {
    pub const fn for_tier(tier: MotionTier) -> Self {
        let max_concurrent_springs = match tier {
            MotionTier::Off | MotionTier::Reduced => 0,
            MotionTier::Standard => 8,
            MotionTier::Rich => 16,
        };
        Self {
            allow_backdrop_blur: false,
            allow_offscreen_pass: false,
            pause_when_invisible: true,
            prefer_compositor_only: true,
            max_concurrent_springs,
        }
    }
}

/// Resolved motion specification for one semantic role at a given effective tier.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MotionSpec {
    pub role: MotionRole,
    pub tier: MotionTier,
    pub m3_token: M3MotionToken,
    pub spring: SpringSpec,
    pub duration_ms: u32,
    pub easing_curve: String,
    pub enable_spatial_transform: bool,
    pub enable_shared_flight: bool,
    pub stagger_step_ms: u32,
    pub slide_distance_px: f64,
    pub exit_scale: f64,
    pub enter_scale: f64,
    pub parallax_exit_factor: f64,
    pub is_instant: bool,
}

/// Resolves a single `MotionRole` into a concrete serializable `MotionSpec`.
pub fn resolve_motion_spec(
    role: MotionRole,
    tier: MotionTier,
    system_disable_animations: bool,
) -> MotionSpec {
    let effective = tier.clamp_for_system(system_disable_animations);
    let m3_token = role.m3_token();
    if effective == MotionTier::Off {
        return MotionSpec {
            role,
            tier: MotionTier::Off,
            m3_token,
            spring: canonical_springs::DEFAULT_SPATIAL,
            duration_ms: 0,
            easing_curve: STANDARD_DECELERATE_CURVE.to_string(),
            enable_spatial_transform: false,
            enable_shared_flight: false,
            stagger_step_ms: 0,
            slide_distance_px: 0.0,
            exit_scale: 1.0,
            enter_scale: 1.0,
            parallax_exit_factor: 0.35,
            is_instant: true,
        };
    }

    let d = MotionDurations::default();
    let is_reduced = effective == MotionTier::Reduced;
    let is_rich = effective == MotionTier::Rich;
    let dur = |full: u32, reduced: Option<u32>| effective.resolve_duration_ms(full, reduced);
    let stagger = |ms: u32| if is_reduced { 0 } else { ms };

    let mut spec = MotionSpec {
        role,
        tier: effective,
        m3_token,
        spring: canonical_springs::DEFAULT_SPATIAL,
        duration_ms: dur(d.default_effects, None),
        easing_curve: STANDARD_DECELERATE_CURVE.to_string(),
        enable_spatial_transform: !is_reduced,
        enable_shared_flight: false,
        stagger_step_ms: 0,
        slide_distance_px: 0.0,
        exit_scale: 1.0,
        enter_scale: 1.0,
        parallax_exit_factor: 0.35,
        is_instant: false,
    };

    match role {
        MotionRole::SurfaceBento => {
            spec.spring = canonical_springs::AUTO_LAYOUT;
            spec.stagger_step_ms = stagger(24);
            spec.slide_distance_px = 10.0;
            spec.exit_scale = 0.985;
            spec.enter_scale = 0.985;
        }
        MotionRole::SurfaceCard => {
            spec.spring = canonical_springs::DEFAULT_SPATIAL;
            spec.stagger_step_ms = stagger(28);
            spec.slide_distance_px = 12.0;
            spec.exit_scale = 0.98;
            spec.enter_scale = 0.98;
        }
        MotionRole::NavTab => {
            spec.spring = canonical_springs::DEFAULT_SPATIAL;
            spec.slide_distance_px = 18.0;
            spec.parallax_exit_factor = 0.65;
        }
        MotionRole::NavWorkspace => {
            spec.spring = canonical_springs::DEFAULT_SPATIAL;
            spec.duration_ms = dur(d.sidebar_transition, None);
            spec.slide_distance_px = 24.0;
            spec.exit_scale = 0.97;
            spec.enter_scale = 0.985;
        }
        MotionRole::OverlaySheet => {
            spec.spring = canonical_springs::SHEET_SETTLE;
            spec.duration_ms = dur(d.sidebar_transition, None);
            spec.slide_distance_px = 32.0;
        }
        MotionRole::OverlayDialog => {
            spec.spring = canonical_springs::FAST_SPATIAL;
            spec.exit_scale = 0.94;
            spec.enter_scale = 0.94;
        }
        MotionRole::OverlayPopover => {
            spec.spring = canonical_springs::FAST_SPATIAL;
            spec.duration_ms = dur(d.fast_effects, None);
            spec.slide_distance_px = 6.0;
            spec.exit_scale = 0.96;
            spec.enter_scale = 0.96;
        }
        MotionRole::ContentState => {
            spec.spring = canonical_springs::DEFAULT_SPATIAL;
            spec.exit_scale = 0.985;
            spec.enter_scale = 0.985;
        }
        MotionRole::ListItem => {
            spec.spring = canonical_springs::AUTO_LAYOUT;
            spec.stagger_step_ms = stagger(24);
            spec.slide_distance_px = 12.0;
        }
        MotionRole::MediaStage => {
            spec.spring = canonical_springs::MEDIA_STAGE;
            spec.duration_ms = dur(300, Some(120));
            spec.enable_shared_flight = is_rich;
            spec.slide_distance_px = 40.0;
            spec.exit_scale = 0.94;
            spec.enter_scale = 0.97;
            spec.parallax_exit_factor = 0.35;
        }
        MotionRole::MediaChrome => {
            spec.spring = canonical_springs::FAST_SPATIAL;
            spec.duration_ms = dur(190, Some(110));
            spec.stagger_step_ms = stagger(24);
            spec.slide_distance_px = 8.0;
            spec.parallax_exit_factor = 0.4;
        }
        MotionRole::MicroEffect => {
            spec.spring = canonical_springs::SNAPPY_PRESS;
            spec.duration_ms = dur(d.fast_effects, None);
            spec.enable_spatial_transform = false;
            spec.easing_curve = EFFECTS_EASE_OUT_CURVE.to_string();
        }
    }

    spec.is_instant = spec.duration_ms == 0;
    spec
}

/// Complete serializable snapshot of global M3E motion configuration.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MotionConfigSnapshot {
    pub schema_version: u32,
    pub requested_tier: MotionTier,
    pub system_disable_animations: bool,
    pub effective_tier: MotionTier,
    pub capabilities: MotionCapabilities,
    pub durations: MotionDurations,
    pub gpu_budget: MotionGpuBudget,
    pub roles: Vec<MotionSpec>,
}

impl MotionConfigSnapshot {
    /// Builds a deterministic snapshot for the given requested tier and system flag.
    pub fn build(requested_tier: MotionTier, system_disable_animations: bool) -> Self {
        let effective_tier = requested_tier.clamp_for_system(system_disable_animations);
        let roles = MotionRole::ALL
            .iter()
            .copied()
            .map(|role| resolve_motion_spec(role, requested_tier, system_disable_animations))
            .collect();
        Self {
            schema_version: MOTION_CONFIG_SCHEMA_VERSION,
            requested_tier,
            system_disable_animations,
            effective_tier,
            capabilities: effective_tier.capabilities(),
            durations: MotionDurations::default(),
            gpu_budget: MotionGpuBudget::for_tier(effective_tier),
            roles,
        }
    }

    /// Finds a resolved role spec inside the snapshot.
    pub fn role_spec(&self, role: MotionRole) -> Option<&MotionSpec> {
        self.roles.iter().find(|spec| spec.role == role)
    }

    /// Serializes this snapshot to compact JSON for NSH/FFI consumption.
    pub fn to_json(&self) -> Result<String, serde_json::Error> {
        serde_json::to_string(self)
    }

    /// Deserializes a snapshot from JSON.
    pub fn from_json(raw: &str) -> Result<Self, serde_json::Error> {
        serde_json::from_str(raw)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn canonical_springs_are_critically_damped_and_monotonic() {
        let samples = [0.0, 0.1, 0.25, 0.5, 0.75, 1.0];
        for (name, spring) in canonical_springs::ALL {
            assert!(
                spring.is_critically_damped(),
                "spring `{name}` must be critically damped, got ratio {}",
                spring.damping_ratio()
            );
            assert!(spring.damping_ratio() >= 0.999);
            assert_eq!(spring.evaluate_curve(-0.2, 0.55), 0.0);
            assert_eq!(spring.evaluate_curve(0.0, 0.55), 0.0);
            assert_eq!(spring.evaluate_curve(1.0, 0.55), 1.0);
            assert_eq!(spring.evaluate_curve(1.4, 0.55), 1.0);

            let mut prev = -1.0;
            for t in samples {
                let v = spring.evaluate_curve(t, 0.55);
                assert!((0.0..=1.0).contains(&v));
                assert!(v >= prev - 1e-9, "spring `{name}` overshot or dipped at t={t}");
                prev = v;
            }
        }
    }

    #[test]
    fn settings_resolution_supports_legacy_reduced_motion() {
        assert_eq!(
            MotionTier::resolve_from_settings(Some("standard"), Some(true), MotionTier::Rich),
            MotionTier::Standard
        );
        assert_eq!(
            MotionTier::resolve_from_settings(Some(""), Some(true), MotionTier::Rich),
            MotionTier::Reduced
        );
        assert_eq!(
            MotionTier::resolve_from_settings(None, Some(false), MotionTier::Standard),
            MotionTier::Standard
        );
        assert_eq!(MotionTier::try_parse(Some("minimal")), Some(MotionTier::Reduced));
        assert_eq!(MotionTier::try_parse(Some("DISABLED")), Some(MotionTier::Off));
    }

    #[test]
    fn system_disable_animations_forces_off_and_zero_gpu_springs() {
        let snap = MotionConfigSnapshot::build(MotionTier::Rich, true);
        assert_eq!(snap.effective_tier, MotionTier::Off);
        assert!(snap.capabilities.is_off);
        assert!(!snap.capabilities.enable_transitions);
        assert_eq!(snap.gpu_budget.max_concurrent_springs, 0);
        assert!(!snap.gpu_budget.allow_backdrop_blur);
        assert!(!snap.gpu_budget.allow_offscreen_pass);
        assert!(snap.gpu_budget.pause_when_invisible);
        assert!(snap.gpu_budget.prefer_compositor_only);

        assert_eq!(snap.roles.len(), 12);
        for spec in &snap.roles {
            assert!(spec.is_instant);
            assert_eq!(spec.duration_ms, 0);
            assert!(!spec.enable_spatial_transform);
            assert_eq!(spec.stagger_step_ms, 0);
            assert_eq!(spec.slide_distance_px, 0.0);
        }
    }

    #[test]
    fn reduced_tier_disables_spatial_and_caps_duration_at_150ms() {
        let snap = MotionConfigSnapshot::build(MotionTier::Reduced, false);
        assert_eq!(snap.effective_tier, MotionTier::Reduced);
        assert_eq!(snap.gpu_budget.max_concurrent_springs, 0);
        for spec in &snap.roles {
            assert!(!spec.is_instant);
            assert!(!spec.enable_spatial_transform);
            assert!(!spec.enable_shared_flight);
            assert_eq!(spec.stagger_step_ms, 0);
            assert!(spec.duration_ms > 0 && spec.duration_ms <= 150);
        }
    }

    #[test]
    fn snapshot_json_roundtrip_preserves_all_roles_and_gpu_redlines() {
        let snap = MotionConfigSnapshot::build(MotionTier::Rich, false);
        assert_eq!(snap.schema_version, MOTION_CONFIG_SCHEMA_VERSION);
        assert_eq!(snap.gpu_budget.max_concurrent_springs, 16);
        assert!(!snap.gpu_budget.allow_backdrop_blur);
        assert!(!snap.gpu_budget.allow_offscreen_pass);
        assert!(snap.gpu_budget.pause_when_invisible);

        let json = snap.to_json().expect("serialize MotionConfigSnapshot");
        let decoded = MotionConfigSnapshot::from_json(&json).expect("deserialize MotionConfigSnapshot");
        assert_eq!(decoded, snap);

        let nav = decoded.role_spec(MotionRole::NavWorkspace).unwrap();
        assert_eq!(nav.m3_token, M3MotionToken::SlowSpatial);
        assert_eq!(nav.duration_ms, 300);

        let popover = decoded.role_spec(MotionRole::OverlayPopover).unwrap();
        assert_eq!(popover.m3_token, M3MotionToken::FastSpatial);
        assert_eq!(popover.duration_ms, 160);
    }
}
