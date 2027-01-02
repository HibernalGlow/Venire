//! Standalone integration tests for `venire_state_core::domain::theme_pack`.

use venire_state_core::domain::theme_pack::{
    resolve_seed, SeedSource, ThemePackCapabilities, ThemePackId, ThemePackSnapshot,
    ThemePackTokens, THEME_PACK_SCHEMA_VERSION,
};

#[test]
fn parses_aliases_and_unknown_fallback() {
    assert_eq!(ThemePackId::parse(Some("yoin")), ThemePackId::Yoin);
    assert_eq!(
        ThemePackId::parse(Some("YOIN_EXPRESSIVE")),
        ThemePackId::Yoin
    );
    assert_eq!(ThemePackId::parse(Some("tinted_rooms")), ThemePackId::Yoin);
    assert_eq!(ThemePackId::parse(Some("energy")), ThemePackId::Energy);
    assert_eq!(
        ThemePackId::parse(Some("venire_energy")),
        ThemePackId::Energy
    );
    assert_eq!(
        ThemePackId::parse(Some("material_3_expressive")),
        ThemePackId::Expressive
    );
    assert_eq!(
        ThemePackId::parse(Some("calm_m3e")),
        ThemePackId::Expressive
    );
    assert_eq!(
        ThemePackId::parse(Some("expressive")),
        ThemePackId::Expressive
    );
    assert_eq!(ThemePackId::parse(Some("m3e")), ThemePackId::Expressive);
    assert_eq!(ThemePackId::parse(Some("unknown")), ThemePackId::Expressive);
    assert_eq!(ThemePackId::parse(None), ThemePackId::Expressive);
}

#[test]
fn yoin_optical_capabilities_and_room_tokens_match_spec() {
    let m3e_caps = ThemePackCapabilities::for_pack(ThemePackId::Expressive);
    assert_eq!(m3e_caps.scheme_variant, "tonalSpot");
    assert!(!m3e_caps.uses_tinted_rooms);
    assert!(!m3e_caps.supports_ambient_aurora);
    assert!(m3e_caps.supports_action_glow);
    assert!(!m3e_caps.uses_optical_shaders);

    let energy_caps = ThemePackCapabilities::for_pack(ThemePackId::Energy);
    assert!(energy_caps.uses_optical_shaders);
    assert!(!energy_caps.supports_ambient_aurora);
    assert!(!energy_caps.supports_action_glow);

    let yoin_caps = ThemePackCapabilities::for_pack(ThemePackId::Yoin);
    assert_eq!(yoin_caps.scheme_variant, "expressive");
    assert_eq!(yoin_caps.default_seed, "#6750A4");
    assert!(yoin_caps.uses_tinted_rooms);
    assert!(yoin_caps.uses_optical_shaders);
    assert!(yoin_caps.supports_ambient_aurora);
    assert!(yoin_caps.supports_action_glow);
    assert!(yoin_caps.supports_entity_backdrops);

    let yoin_tokens = ThemePackTokens::for_pack(ThemePackId::Yoin);
    assert_eq!(yoin_tokens.room_gap, 8);
    assert_eq!(yoin_tokens.room_radius, 28);
    assert!((yoin_tokens.room_top_tint_alpha - 0.42).abs() < f32::EPSILON);
    assert_eq!(yoin_tokens.list_group_outer, 20);
    assert_eq!(yoin_tokens.list_group_inner, 4);
    assert_eq!(yoin_tokens.list_group_gap, 2);
    assert_eq!(yoin_tokens.nav_item_radius, 999);
    assert_eq!(yoin_tokens.chip_radius, 999);
}

#[test]
fn seed_priority_and_snapshot_roundtrip() {
    let energy = resolve_seed(
        ThemePackId::Energy,
        Some("rossiCrimson"),
        Some("#ABCDEF"),
        Some("#123456"),
        true,
    );
    assert_eq!(energy.preset, "energy");
    assert_eq!(energy.seed, "#3186FF");
    assert_eq!(energy.source, SeedSource::Preset);

    let yoin_fb = resolve_seed(ThemePackId::Yoin, Some("system"), Some("#123"), None, true);
    assert_eq!(yoin_fb.seed, "#6750A4");
    assert_eq!(yoin_fb.source, SeedSource::PackDefault);

    for pack in ThemePackId::ALL {
        let snap = ThemePackSnapshot::for_pack(pack);
        assert_eq!(snap.schema_version, THEME_PACK_SCHEMA_VERSION);
        let json = snap.to_json().expect("serialize");
        let decoded = ThemePackSnapshot::from_json(&json).expect("deserialize");
        assert_eq!(decoded, snap);
    }
}
