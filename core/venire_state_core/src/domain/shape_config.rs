//! Serializable Material 3 Expressive global shape configuration slice for Venire.
//!
//! Framework-agnostic Rust source of truth (ADR-0028):
//! - Zero dependencies on Flutter, NSH, FRB, UniFFI, or any GUI runtime.
//! - Mirrors `nsh-m3@0.3.3` `MaterialShape::ALL` (35 shapes, 31 widget-friendly pool).
//! - Encodes the 6 canonical `VenireEntityShape` mappings and `appearance.shape*` config.
//! - Provides deterministic FNV-style hash selection matching `expressive_shapes.tsx`.

use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

/// Schema version for cross-engine serialization compatibility.
pub const SHAPE_CONFIG_SCHEMA_VERSION: u32 = 1;

/// Canonical token meaning "pick a random widget-friendly shape".
pub const RANDOM_SHAPE_TOKEN: &str = "random";

/// All 35 official M3E shapes matching `nsh-m3@0.3.3` `MaterialShape`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum MaterialShapeKind {
    Circle,
    Square,
    Slanted,
    Arch,
    SemiCircle,
    Oval,
    Pill,
    Triangle,
    Arrow,
    Fan,
    Diamond,
    ClamShell,
    Pentagon,
    Gem,
    Sunny,
    VerySunny,
    Cookie4Sided,
    Cookie6Sided,
    Cookie7Sided,
    Cookie9Sided,
    Cookie12Sided,
    Clover4Leaf,
    Clover8Leaf,
    Burst,
    SoftBurst,
    Boom,
    SoftBoom,
    Flower,
    Puffy,
    PuffyDiamond,
    Ghostish,
    PixelCircle,
    PixelTriangle,
    Bun,
    Heart,
}

impl MaterialShapeKind {
    pub const ALL: [Self; 35] = [
        Self::Circle,
        Self::Square,
        Self::Slanted,
        Self::Arch,
        Self::SemiCircle,
        Self::Oval,
        Self::Pill,
        Self::Triangle,
        Self::Arrow,
        Self::Fan,
        Self::Diamond,
        Self::ClamShell,
        Self::Pentagon,
        Self::Gem,
        Self::Sunny,
        Self::VerySunny,
        Self::Cookie4Sided,
        Self::Cookie6Sided,
        Self::Cookie7Sided,
        Self::Cookie9Sided,
        Self::Cookie12Sided,
        Self::Clover4Leaf,
        Self::Clover8Leaf,
        Self::Burst,
        Self::SoftBurst,
        Self::Boom,
        Self::SoftBoom,
        Self::Flower,
        Self::Puffy,
        Self::PuffyDiamond,
        Self::Ghostish,
        Self::PixelCircle,
        Self::PixelTriangle,
        Self::Bun,
        Self::Heart,
    ];

    /// Pool of 31 widget-friendly container shapes (excludes semiCircle, triangle, arrow, pixelTriangle).
    pub const WIDGET_CONTAINER_POOL: [Self; 31] = [
        Self::Circle,
        Self::Square,
        Self::Slanted,
        Self::Arch,
        Self::Oval,
        Self::Pill,
        Self::Fan,
        Self::Diamond,
        Self::ClamShell,
        Self::Pentagon,
        Self::Gem,
        Self::Sunny,
        Self::VerySunny,
        Self::Cookie4Sided,
        Self::Cookie6Sided,
        Self::Cookie7Sided,
        Self::Cookie9Sided,
        Self::Cookie12Sided,
        Self::Clover4Leaf,
        Self::Clover8Leaf,
        Self::Burst,
        Self::SoftBurst,
        Self::Boom,
        Self::SoftBoom,
        Self::Flower,
        Self::Puffy,
        Self::PuffyDiamond,
        Self::Ghostish,
        Self::PixelCircle,
        Self::Bun,
        Self::Heart,
    ];

    pub const fn is_widget_friendly(self) -> bool {
        !matches!(
            self,
            Self::SemiCircle | Self::Triangle | Self::Arrow | Self::PixelTriangle
        )
    }

    pub const fn as_token(self) -> &'static str {
        match self {
            Self::Circle => "circle",
            Self::Square => "square",
            Self::Slanted => "slanted",
            Self::Arch => "arch",
            Self::SemiCircle => "semiCircle",
            Self::Oval => "oval",
            Self::Pill => "pill",
            Self::Triangle => "triangle",
            Self::Arrow => "arrow",
            Self::Fan => "fan",
            Self::Diamond => "diamond",
            Self::ClamShell => "clamShell",
            Self::Pentagon => "pentagon",
            Self::Gem => "gem",
            Self::Sunny => "sunny",
            Self::VerySunny => "verySunny",
            Self::Cookie4Sided => "cookie4Sided",
            Self::Cookie6Sided => "cookie6Sided",
            Self::Cookie7Sided => "cookie7Sided",
            Self::Cookie9Sided => "cookie9Sided",
            Self::Cookie12Sided => "cookie12Sided",
            Self::Clover4Leaf => "clover4Leaf",
            Self::Clover8Leaf => "clover8Leaf",
            Self::Burst => "burst",
            Self::SoftBurst => "softBurst",
            Self::Boom => "boom",
            Self::SoftBoom => "softBoom",
            Self::Flower => "flower",
            Self::Puffy => "puffy",
            Self::PuffyDiamond => "puffyDiamond",
            Self::Ghostish => "ghostish",
            Self::PixelCircle => "pixelCircle",
            Self::PixelTriangle => "pixelTriangle",
            Self::Bun => "bun",
            Self::Heart => "heart",
        }
    }

    pub fn try_parse(token: &str) -> Option<Self> {
        Self::ALL.iter().copied().find(|s| s.as_token() == token)
    }
}

/// Canonical semantic entity-to-shape vocabulary (`venire.DESIGN` `tokens.entity_shapes`).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum EntityShapeRole {
    Album,
    ItemOrCreator,
    ActiveOrPlaying,
    CollectionOrPool,
    HonorScoreSelected,
    DestructiveClear,
}

impl EntityShapeRole {
    pub const ALL: [Self; 6] = [
        Self::Album,
        Self::ItemOrCreator,
        Self::ActiveOrPlaying,
        Self::CollectionOrPool,
        Self::HonorScoreSelected,
        Self::DestructiveClear,
    ];

    pub const fn shape(self) -> MaterialShapeKind {
        match self {
            Self::Album => MaterialShapeKind::Bun,
            Self::ItemOrCreator => MaterialShapeKind::Circle,
            Self::ActiveOrPlaying => MaterialShapeKind::Triangle,
            Self::CollectionOrPool => MaterialShapeKind::Ghostish,
            Self::HonorScoreSelected => MaterialShapeKind::Cookie12Sided,
            Self::DestructiveClear => MaterialShapeKind::Cookie9Sided,
        }
    }
}

/// Surfaces controlled by the global shape scope.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum ShapeSurface {
    Avatar,
    Hero,
    EmptyState,
    Badge,
    MediaAccent,
}

impl ShapeSurface {
    pub const ALL: [Self; 5] = [
        Self::Avatar,
        Self::Hero,
        Self::EmptyState,
        Self::Badge,
        Self::MediaAccent,
    ];
}

/// When the global shape scope rotates random shapes.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum ShapeRandomTrigger {
    OnLaunch,
    Periodic,
    Fixed,
}

impl ShapeRandomTrigger {
    pub fn parse(raw: Option<&str>) -> Self {
        match raw.unwrap_or("").trim().to_ascii_uppercase().as_str() {
            "PERIODIC" => Self::Periodic,
            "FIXED" => Self::Fixed,
            _ => Self::OnLaunch,
        }
    }
}

/// Six curated hero shape presets compatible with `appearance.shapeFixedHeroPreset`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum ShapePresetId {
    Cookie12Sided,
    Cookie9Sided,
    Clover4Leaf,
    Sunny,
    Flower,
    SoftBurst,
}

impl ShapePresetId {
    pub const ALL: [Self; 6] = [
        Self::Cookie12Sided,
        Self::Cookie9Sided,
        Self::Clover4Leaf,
        Self::Sunny,
        Self::Flower,
        Self::SoftBurst,
    ];

    pub const fn shape(self) -> MaterialShapeKind {
        match self {
            Self::Cookie12Sided => MaterialShapeKind::Cookie12Sided,
            Self::Cookie9Sided => MaterialShapeKind::Cookie9Sided,
            Self::Clover4Leaf => MaterialShapeKind::Clover4Leaf,
            Self::Sunny => MaterialShapeKind::Sunny,
            Self::Flower => MaterialShapeKind::Flower,
            Self::SoftBurst => MaterialShapeKind::SoftBurst,
        }
    }

    pub const fn index(self) -> usize {
        match self {
            Self::Cookie12Sided => 0,
            Self::Cookie9Sided => 1,
            Self::Clover4Leaf => 2,
            Self::Sunny => 3,
            Self::Flower => 4,
            Self::SoftBurst => 5,
        }
    }

    pub fn parse(raw: Option<&str>) -> Self {
        let normalized = raw.unwrap_or("").trim().to_ascii_uppercase();
        match normalized.as_str() {
            "COOKIE_9_SIDED" => Self::Cookie9Sided,
            "CLOVER_4_LEAF" => Self::Clover4Leaf,
            "SUNNY" => Self::Sunny,
            "FLOWER" => Self::Flower,
            "SOFT_BURST" => Self::SoftBurst,
            _ => Self::Cookie12Sided,
        }
    }
}

/// Global shape scope configuration persisted under `appearance.shape*` keys.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ShapeConfig {
    pub morph_enabled: bool,
    pub random_trigger: ShapeRandomTrigger,
    pub random_interval_seconds: u32,
    pub fixed_hero_preset: ShapePresetId,
    pub apply_avatars: bool,
    pub apply_hero: bool,
    pub apply_empty_states: bool,
    pub apply_badges: bool,
    pub apply_media_accents: bool,
    pub launch_seed: i32,
    pub periodic_tick: i32,
}

impl Default for ShapeConfig {
    fn default() -> Self {
        Self {
            morph_enabled: true,
            random_trigger: ShapeRandomTrigger::OnLaunch,
            random_interval_seconds: 30,
            fixed_hero_preset: ShapePresetId::Cookie12Sided,
            apply_avatars: true,
            apply_hero: true,
            apply_empty_states: true,
            apply_badges: true,
            apply_media_accents: true,
            launch_seed: 0,
            periodic_tick: 0,
        }
    }
}

impl ShapeConfig {
    /// Clamps `random_interval_seconds` into `[5, 300]`.
    pub fn clamped_interval_seconds(&self) -> u32 {
        self.random_interval_seconds.clamp(5, 300)
    }

    pub fn is_surface_enabled(&self, surface: ShapeSurface) -> bool {
        if !self.morph_enabled {
            return false;
        }
        match surface {
            ShapeSurface::Avatar => self.apply_avatars,
            ShapeSurface::Hero => self.apply_hero,
            ShapeSurface::EmptyState => self.apply_empty_states,
            ShapeSurface::Badge => self.apply_badges,
            ShapeSurface::MediaAccent => self.apply_media_accents,
        }
    }

    /// Resolves the active `MaterialShapeKind` for a surface, matching `resolveSurfaceShapeKind`.
    pub fn resolve_surface_shape(
        &self,
        surface: ShapeSurface,
        salt: i32,
        override_kind: Option<MaterialShapeKind>,
    ) -> Option<MaterialShapeKind> {
        if !self.is_surface_enabled(surface) {
            return None;
        }
        if let Some(kind) = override_kind {
            return Some(kind);
        }
        let mut index = (self.fixed_hero_preset.index() as i64) + (salt as i64);
        match self.random_trigger {
            ShapeRandomTrigger::OnLaunch => {
                index += self.launch_seed as i64;
            }
            ShapeRandomTrigger::Periodic => {
                index += (self.launch_seed as i64) + (self.periodic_tick as i64);
            }
            ShapeRandomTrigger::Fixed => {}
        }
        let len = ShapePresetId::ALL.len() as i64;
        let idx = (index.unsigned_abs() % (len as u64)) as usize;
        Some(ShapePresetId::ALL[idx].shape())
    }
}

/// Deterministic FNV-style hash matching `pickRandomExpressiveShape` in `expressive_shapes.tsx`.
pub fn pick_random_expressive_shape(seed_key: &str, shuffle_seed: i32) -> MaterialShapeKind {
    let mut hash: u32 = 0x811c9dc5_u32 ^ ((shuffle_seed as u32).wrapping_mul(0x01000193));
    for unit in seed_key.encode_utf16() {
        hash ^= unit as u32;
        hash = hash.wrapping_mul(0x01000193) & 0x7fffffff;
    }
    hash = (hash ^ ((shuffle_seed as u32).wrapping_mul(2654435761))) & 0x7fffffff;
    let pool = MaterialShapeKind::WIDGET_CONTAINER_POOL;
    pool[(hash as usize) % pool.len()]
}

/// Assigns non-repeating random shape tokens across sibling widgets, matching
/// `assignUniqueRandomShapeTokens` in `expressive_shapes.tsx`.
pub fn assign_unique_random_shapes(
    ids: &[&str],
    shuffle_seed: i32,
) -> BTreeMap<String, MaterialShapeKind> {
    let mut pool = MaterialShapeKind::WIDGET_CONTAINER_POOL;
    let mut state: u32 = ((shuffle_seed as u32)
        .wrapping_mul(0x9e3779b9)
        .wrapping_add(0x243f6a88))
        & 0x7fffffff;
    for i in (1..pool.len()).rev() {
        state = (state.wrapping_mul(1103515245).wrapping_add(12345)) & 0x7fffffff;
        let j = (state as usize) % (i + 1);
        pool.swap(i, j);
    }
    let mut out = BTreeMap::new();
    for (i, id) in ids.iter().enumerate() {
        out.insert((*id).to_string(), pool[i % pool.len()]);
    }
    out
}

/// Complete serializable snapshot of global M3E shape configuration.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ShapeConfigSnapshot {
    pub schema_version: u32,
    pub total_shapes: usize,
    pub widget_pool_count: usize,
    pub config: ShapeConfig,
    pub resolved_surfaces: BTreeMap<String, Option<MaterialShapeKind>>,
    pub entity_shapes: BTreeMap<String, MaterialShapeKind>,
}

impl ShapeConfigSnapshot {
    pub fn build(config: ShapeConfig) -> Self {
        let mut normalized = config;
        normalized.random_interval_seconds = normalized.clamped_interval_seconds();

        let mut resolved_surfaces = BTreeMap::new();
        for surface in ShapeSurface::ALL {
            let key = match surface {
                ShapeSurface::Avatar => "avatar",
                ShapeSurface::Hero => "hero",
                ShapeSurface::EmptyState => "emptyState",
                ShapeSurface::Badge => "badge",
                ShapeSurface::MediaAccent => "mediaAccent",
            };
            resolved_surfaces.insert(key.to_string(), normalized.resolve_surface_shape(surface, 0, None));
        }

        let mut entity_shapes = BTreeMap::new();
        for role in EntityShapeRole::ALL {
            let key = match role {
                EntityShapeRole::Album => "album",
                EntityShapeRole::ItemOrCreator => "itemOrCreator",
                EntityShapeRole::ActiveOrPlaying => "activeOrPlaying",
                EntityShapeRole::CollectionOrPool => "collectionOrPool",
                EntityShapeRole::HonorScoreSelected => "honorScoreSelected",
                EntityShapeRole::DestructiveClear => "destructiveClear",
            };
            entity_shapes.insert(key.to_string(), role.shape());
        }

        Self {
            schema_version: SHAPE_CONFIG_SCHEMA_VERSION,
            total_shapes: MaterialShapeKind::ALL.len(),
            widget_pool_count: MaterialShapeKind::WIDGET_CONTAINER_POOL.len(),
            config: normalized,
            resolved_surfaces,
            entity_shapes,
        }
    }

    pub fn to_json(&self) -> Result<String, serde_json::Error> {
        serde_json::to_string(self)
    }

    pub fn from_json(raw: &str) -> Result<Self, serde_json::Error> {
        serde_json::from_str(raw)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::HashSet;

    #[test]
    fn shape_registry_has_35_unique_shapes_and_31_widget_pool() {
        assert_eq!(MaterialShapeKind::ALL.len(), 35);
        let unique: HashSet<&str> = MaterialShapeKind::ALL.iter().map(|s| s.as_token()).collect();
        assert_eq!(unique.len(), 35);

        assert_eq!(MaterialShapeKind::WIDGET_CONTAINER_POOL.len(), 31);
        for s in MaterialShapeKind::WIDGET_CONTAINER_POOL {
            assert!(s.is_widget_friendly());
        }
        assert!(!MaterialShapeKind::WIDGET_CONTAINER_POOL.contains(&MaterialShapeKind::SemiCircle));
        assert!(!MaterialShapeKind::WIDGET_CONTAINER_POOL.contains(&MaterialShapeKind::Triangle));
        assert!(!MaterialShapeKind::WIDGET_CONTAINER_POOL.contains(&MaterialShapeKind::Arrow));
        assert!(!MaterialShapeKind::WIDGET_CONTAINER_POOL.contains(&MaterialShapeKind::PixelTriangle));
    }

    #[test]
    fn random_selection_is_deterministic_and_unique_for_siblings() {
        let a = pick_random_expressive_shape("widget-a", 7);
        let b = pick_random_expressive_shape("widget-a", 7);
        assert_eq!(a, b);

        let assigned = assign_unique_random_shapes(&["a", "b", "c", "d", "e"], 42);
        let unique_vals: HashSet<MaterialShapeKind> = assigned.values().copied().collect();
        assert_eq!(unique_vals.len(), 5);
    }

    #[test]
    fn snapshot_respects_interval_clamping_surface_gates_and_json_roundtrip() {
        let cfg = ShapeConfig {
            morph_enabled: true,
            random_trigger: ShapeRandomTrigger::Periodic,
            random_interval_seconds: 1, // clamped to 5
            fixed_hero_preset: ShapePresetId::Cookie12Sided,
            apply_badges: false,
            launch_seed: 1,
            periodic_tick: 2,
            ..ShapeConfig::default()
        };
        let snap = ShapeConfigSnapshot::build(cfg);
        assert_eq!(snap.schema_version, SHAPE_CONFIG_SCHEMA_VERSION);
        assert_eq!(snap.config.random_interval_seconds, 5);
        assert_eq!(snap.resolved_surfaces.get("badge"), Some(&None));
        assert!(snap.resolved_surfaces.get("hero").unwrap().is_some());
        assert_eq!(snap.entity_shapes.get("album"), Some(&MaterialShapeKind::Bun));
        assert_eq!(
            snap.entity_shapes.get("honorScoreSelected"),
            Some(&MaterialShapeKind::Cookie12Sided)
        );

        let json = snap.to_json().expect("serialize ShapeConfigSnapshot");
        let decoded = ShapeConfigSnapshot::from_json(&json).expect("deserialize ShapeConfigSnapshot");
        assert_eq!(decoded, snap);

        let off_snap = ShapeConfigSnapshot::build(ShapeConfig {
            morph_enabled: false,
            ..ShapeConfig::default()
        });
        for val in off_snap.resolved_surfaces.values() {
            assert_eq!(*val, None);
        }
    }
}
