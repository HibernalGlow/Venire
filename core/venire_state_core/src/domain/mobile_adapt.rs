//! Framework-agnostic Crux domain slice for mobile adaptation (NSH-42).
//!
//! Consolidates the four mobile adaptation pillars under pure Rust state:
//! 1. Skwir / `wulfperl` tab visibility filtering & legacy-session fallback.
//! 2. Android Freya private/shared data directory validation & auth-state resolution.
//! 3. Predictive Back 8-level priority state machine with rapid-press cooldown guard.
//! 4. Safe Area / IME inset normalization, dock offset, and content bottom padding math.
//!
//! Hard boundary: ZERO Flutter, NSH, FRB, UniFFI, JNI, or I/O dependencies.

use serde::{Deserialize, Serialize};

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

pub const MOBILE_DOCK_MAX_SLOTS: usize = 5;
pub const MOBILE_DOCK_OUTER_HEIGHT_PX: i32 = 64;
pub const MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX: i32 = 14;
pub const MOBILE_DOCK_MAX_CLEARANCE_PX: i32 = 104;
pub const DEFAULT_FALLBACK_NAV_TAB: &str = "recommend";

// ---------------------------------------------------------------------------
// 1. Skwir / `wulfperl` Tab Filtering & Fallback
// ---------------------------------------------------------------------------

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TabFilterInput {
    pub raw_order: Vec<String>,
    pub raw_hidden: Vec<String>,
    pub allowed_tabs: Vec<String>,
    pub default_order: Vec<String>,
    pub include_wulfperl: bool,
    pub max_slots: Option<usize>,
}

/// Strictly filters navigation tabs by platform capability (`include_wulfperl`),
/// workspace allow-list, hidden list, deduplication, and optional slot cap.
/// Even if historical config explicitly includes `"wulfperl"`, it is dropped
/// whenever `include_wulfperl == false`.
pub fn filter_nav_tabs(input: &TabFilterInput) -> Vec<String> {
    let mut ordered: Vec<String> = Vec::new();
    let max_slots = input.max_slots.unwrap_or(usize::MAX);

    let push_if_allowed = |ordered: &mut Vec<String>, id: &str| {
        if ordered.len() >= max_slots {
            return;
        }
        let lower = id.trim().to_ascii_lowercase();
        if lower.is_empty() {
            return;
        }
        if lower == "wulfperl" && !input.include_wulfperl {
            return;
        }
        if input
            .raw_hidden
            .iter()
            .any(|h| h.trim().eq_ignore_ascii_case(&lower))
        {
            return;
        }
        if !input.allowed_tabs.is_empty()
            && !input
                .allowed_tabs
                .iter()
                .any(|a| a.trim().eq_ignore_ascii_case(&lower))
        {
            return;
        }
        if ordered.iter().any(|existing| existing == &lower) {
            return;
        }
        ordered.push(lower);
    };

    for id in &input.raw_order {
        push_if_allowed(&mut ordered, id);
    }
    if ordered.is_empty() {
        for id in &input.default_order {
            push_if_allowed(&mut ordered, id);
        }
    }
    if input.include_wulfperl && ordered.len() < max_slots {
        push_if_allowed(&mut ordered, "wulfperl");
    }
    ordered
}

/// Normalizes a candidate nav tab id, falling back to `fallback` (default `"recommend"`)
/// when the tab is empty, `"wulfperl"` on a non-Skwir build, or disallowed by workspace.
pub fn normalize_nav_tab_id(
    raw: Option<&str>,
    include_wulfperl: bool,
    allowed_tabs: &[String],
    fallback: &str,
) -> String {
    let fb = if fallback.trim().is_empty() {
        DEFAULT_FALLBACK_NAV_TAB
    } else {
        fallback.trim()
    };
    let Some(candidate) = raw else {
        return fb.to_string();
    };
    let lower = candidate.trim().to_ascii_lowercase();
    if lower.is_empty() {
        return fb.to_string();
    }
    if lower == "wulfperl" && !include_wulfperl {
        return fb.to_string();
    }
    if !allowed_tabs.is_empty()
        && !allowed_tabs
            .iter()
            .any(|a| a.trim().eq_ignore_ascii_case(&lower))
    {
        return fb.to_string();
    }
    lower
}

/// Resolves the startup navigation tab using the exact priority chain:
/// `session_tab -> home_tab -> archetype_home -> first_visible_tab -> "recommend"`.
/// Any candidate equal to `"wulfperl"` is strictly rejected when `include_wulfperl == false`.
pub fn resolve_startup_tab(
    session_tab: Option<&str>,
    home_tab: Option<&str>,
    archetype_home: Option<&str>,
    visible_tabs: &[String],
    include_wulfperl: bool,
    allowed_tabs: &[String],
) -> String {
    let accept = |raw: Option<&str>| -> Option<String> {
        let candidate = raw?.trim();
        if candidate.is_empty() {
            return None;
        }
        let lower = candidate.to_ascii_lowercase();
        if lower == "wulfperl" && !include_wulfperl {
            return None;
        }
        if !allowed_tabs.is_empty()
            && !allowed_tabs
                .iter()
                .any(|a| a.trim().eq_ignore_ascii_case(&lower))
        {
            return None;
        }
        Some(lower)
    };

    if let Some(tab) = accept(session_tab) {
        return tab;
    }
    if let Some(tab) = accept(home_tab) {
        return tab;
    }
    if let Some(tab) = accept(archetype_home) {
        return tab;
    }
    for v in visible_tabs {
        if let Some(tab) = accept(Some(v.as_str())) {
            return tab;
        }
    }
    DEFAULT_FALLBACK_NAV_TAB.to_string()
}

// ---------------------------------------------------------------------------
// 2. Android Freya Data Directory Plan & Auth State
// ---------------------------------------------------------------------------

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum AndroidStorageMode {
    PrivateSandbox,
    SharedAuthorized,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AndroidFreyaEnvPlan {
    pub home: String,
    pub freya_home: String,
    pub xdg_config_home: String,
    pub xdg_data_home: String,
    pub fallback_db_path: String,
    pub storage_mode: AndroidStorageMode,
    pub platform_override_root: Option<String>,
}

/// Validates that an Android directory path is non-empty, absolute, and NUL-free.
pub fn validate_android_abs_dir(raw: &str) -> Result<String, String> {
    if raw.contains('\0') {
        return Err("android path must not contain NUL byte".to_string());
    }
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return Err("android path must not be empty".to_string());
    }
    if !trimmed.starts_with('/') {
        return Err(format!("android path must be absolute: {trimmed}"));
    }
    let normalized = trimmed.trim_end_matches('/');
    if normalized.is_empty() {
        return Ok("/".to_string());
    }
    Ok(normalized.to_string())
}

/// Builds the single-source Android Freya environment plan.
/// Roots `HOME` / `XDG_*` in the app's private `files_dir`; uses the authorized
/// `shared_root` as `freya_home` and `platform_override_root` only when storage
/// permission is explicitly granted (aligned with `shared-data.md` doc-12).
pub fn build_android_freya_env_plan(
    files_dir: &str,
    shared_root: &str,
    has_storage_permission: bool,
) -> Result<AndroidFreyaEnvPlan, String> {
    let private_dir = validate_android_abs_dir(files_dir)?;
    let fallback_db_path = format!("{private_dir}/ptilo_rust.db");
    let xdg_config_home = format!("{private_dir}/.config");
    let xdg_data_home = format!("{private_dir}/.local/share");

    let (storage_mode, freya_home, platform_override_root) =
        if has_storage_permission && !shared_root.trim().is_empty() {
            let valid_shared = validate_android_abs_dir(shared_root)?;
            (
                AndroidStorageMode::SharedAuthorized,
                valid_shared.clone(),
                Some(valid_shared),
            )
        } else {
            (
                AndroidStorageMode::PrivateSandbox,
                private_dir.clone(),
                None,
            )
        };

    Ok(AndroidFreyaEnvPlan {
        home: private_dir,
        freya_home,
        xdg_config_home,
        xdg_data_home,
        fallback_db_path,
        storage_mode,
        platform_override_root,
    })
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum BackendAuthStateKind {
    Uninitialized,
    NotLoggedIn,
    Expired,
    Ready,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ResolveBackendAuthInput {
    pub backend_initialized: bool,
    pub has_local_account: bool,
    pub has_active_credential: bool,
    pub explicitly_expired: bool,
    pub last_error: Option<String>,
}

/// Deterministically maps backend initialization and credential flags into a single auth state.
pub fn resolve_backend_auth_state(input: &ResolveBackendAuthInput) -> BackendAuthStateKind {
    if !input.backend_initialized {
        return BackendAuthStateKind::Uninitialized;
    }
    let err_lower = input
        .last_error
        .as_deref()
        .unwrap_or("")
        .to_ascii_lowercase();
    let error_implies_expired = err_lower.contains("invalid_grant")
        || err_lower.contains("expired")
        || err_lower.contains("token_expired");
    if input.explicitly_expired || (input.has_local_account && error_implies_expired) {
        return BackendAuthStateKind::Expired;
    }
    if !input.has_local_account || !input.has_active_credential {
        return BackendAuthStateKind::NotLoggedIn;
    }
    BackendAuthStateKind::Ready
}

// ---------------------------------------------------------------------------
// 3. Predictive Back 8-Level Priority Stack
// ---------------------------------------------------------------------------

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum PredictiveBackAction {
    CloseSearchOverlay,
    CloseModal,
    CloseDrawer,
    ClosePopover,
    CloseDetailSubmodule,
    CloseDetail,
    CloseSettingsSubpage,
    ReturnRecommend,
    YieldToSystem,
    Debounced,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PredictiveBackSnapshot {
    pub switcher_open: bool,
    pub active_detail_id: Option<String>,
    pub selected_nav: String,
    pub root_nav: String,
    pub search_overlay_open: bool,
    pub settings_sub_page: Option<String>,
    pub modal_open: bool,
    pub drawer_open: bool,
    pub detail_sub_module: Option<String>,
}

impl Default for PredictiveBackSnapshot {
    fn default() -> Self {
        Self {
            switcher_open: false,
            active_detail_id: None,
            selected_nav: DEFAULT_FALLBACK_NAV_TAB.to_string(),
            root_nav: DEFAULT_FALLBACK_NAV_TAB.to_string(),
            search_overlay_open: false,
            settings_sub_page: None,
            modal_open: false,
            drawer_open: false,
            detail_sub_module: None,
        }
    }
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PredictiveBackStepResult {
    pub consumed: bool,
    pub debounced: bool,
    pub action: PredictiveBackAction,
    pub next: PredictiveBackSnapshot,
}

/// Resolves a single Predictive Back step following the 8-level consumption order:
/// `searchOverlay -> modal -> drawer -> switcherPopover -> detailSubModule -> detail -> settingsSubPage -> rootNav -> yieldToSystem`.
pub fn resolve_predictive_back_step(state: &PredictiveBackSnapshot) -> PredictiveBackStepResult {
    let mut next = state.clone();

    if state.search_overlay_open {
        next.search_overlay_open = false;
        return PredictiveBackStepResult {
            consumed: true,
            debounced: false,
            action: PredictiveBackAction::CloseSearchOverlay,
            next,
        };
    }
    if state.modal_open {
        next.modal_open = false;
        return PredictiveBackStepResult {
            consumed: true,
            debounced: false,
            action: PredictiveBackAction::CloseModal,
            next,
        };
    }
    if state.drawer_open {
        next.drawer_open = false;
        return PredictiveBackStepResult {
            consumed: true,
            debounced: false,
            action: PredictiveBackAction::CloseDrawer,
            next,
        };
    }
    if state.switcher_open {
        next.switcher_open = false;
        return PredictiveBackStepResult {
            consumed: true,
            debounced: false,
            action: PredictiveBackAction::ClosePopover,
            next,
        };
    }
    if state.detail_sub_module.is_some() {
        next.detail_sub_module = None;
        return PredictiveBackStepResult {
            consumed: true,
            debounced: false,
            action: PredictiveBackAction::CloseDetailSubmodule,
            next,
        };
    }
    if state.active_detail_id.is_some() {
        next.active_detail_id = None;
        return PredictiveBackStepResult {
            consumed: true,
            debounced: false,
            action: PredictiveBackAction::CloseDetail,
            next,
        };
    }
    if state.settings_sub_page.is_some() {
        next.settings_sub_page = None;
        return PredictiveBackStepResult {
            consumed: true,
            debounced: false,
            action: PredictiveBackAction::CloseSettingsSubpage,
            next,
        };
    }
    let root = if state.root_nav.trim().is_empty() {
        DEFAULT_FALLBACK_NAV_TAB
    } else {
        state.root_nav.trim()
    };
    if state.selected_nav != root {
        next.selected_nav = root.to_string();
        return PredictiveBackStepResult {
            consumed: true,
            debounced: false,
            action: PredictiveBackAction::ReturnRecommend,
            next,
        };
    }
    PredictiveBackStepResult {
        consumed: false,
        debounced: false,
        action: PredictiveBackAction::YieldToSystem,
        next,
    }
}

// ---------------------------------------------------------------------------
// 4. Safe Area / IME / Dock Clearance Math
// ---------------------------------------------------------------------------

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SafeAreaEdges {
    pub top: i32,
    pub right: i32,
    pub bottom: i32,
    pub left: i32,
}

/// Normalizes a raw floating-point inset into a non-negative integer pixel value.
pub fn normalize_safe_area_edge(raw: Option<f64>) -> i32 {
    let Some(val) = raw else {
        return 0;
    };
    if !val.is_finite() || val <= 0.0 {
        return 0;
    }
    val.round() as i32
}

pub fn normalize_safe_area_edges(
    top: Option<f64>,
    right: Option<f64>,
    bottom: Option<f64>,
    left: Option<f64>,
) -> SafeAreaEdges {
    SafeAreaEdges {
        top: normalize_safe_area_edge(top),
        right: normalize_safe_area_edge(right),
        bottom: normalize_safe_area_edge(bottom),
        left: normalize_safe_area_edge(left),
    }
}

pub fn resolve_mobile_dock_bottom_offset(bottom_inset: Option<f64>, fallback: Option<i32>) -> i32 {
    let sa = normalize_safe_area_edge(bottom_inset);
    if sa > 0 {
        sa + 8
    } else {
        fallback.unwrap_or(MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX)
    }
}

pub fn resolve_mobile_bottom_padding(
    bottom_inset: Option<f64>,
    base: Option<i32>,
    fallback: Option<i32>,
) -> i32 {
    let sa = normalize_safe_area_edge(bottom_inset);
    if sa > 0 {
        base.unwrap_or(MOBILE_DOCK_OUTER_HEIGHT_PX + 20) + sa
    } else {
        fallback.unwrap_or(MOBILE_DOCK_MAX_CLEARANCE_PX)
    }
}

pub fn should_hide_mobile_bottom_dock(
    active_nav: &str,
    dock_tab_ids: &[String],
    hide_for_extra_overlay: bool,
    keyboard_height: i32,
) -> bool {
    if hide_for_extra_overlay || keyboard_height > 0 {
        return true;
    }
    if active_nav == "settings" {
        return true;
    }
    !dock_tab_ids.iter().any(|id| id == active_nav)
}

// ---------------------------------------------------------------------------
// 5. Monotonically Revisioned Slice State (`Event -> Model -> View`)
// ---------------------------------------------------------------------------

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MobileAdaptState {
    pub revision: u64,
    pub include_wulfperl: bool,
    pub safe_area: SafeAreaEdges,
    pub keyboard_height: i32,
    pub back_stack: PredictiveBackSnapshot,
    pub last_back_at_ms: Option<i64>,
    pub back_cooldown_ms: i64,
    pub env_plan: Option<AndroidFreyaEnvPlan>,
    pub auth_state: BackendAuthStateKind,
}

impl Default for MobileAdaptState {
    fn default() -> Self {
        Self {
            revision: 0,
            include_wulfperl: false,
            safe_area: SafeAreaEdges::default(),
            keyboard_height: 0,
            back_stack: PredictiveBackSnapshot::default(),
            last_back_at_ms: None,
            back_cooldown_ms: 0,
            env_plan: None,
            auth_state: BackendAuthStateKind::Uninitialized,
        }
    }
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "camelCase")]
pub enum MobileAdaptEvent {
    SetIncludeWulfperl {
        enabled: bool,
    },
    UpdateSafeArea {
        top: Option<f64>,
        right: Option<f64>,
        bottom: Option<f64>,
        left: Option<f64>,
    },
    UpdateKeyboardHeight {
        height: Option<f64>,
    },
    InitAndroidPaths {
        files_dir: String,
        shared_root: String,
        has_storage_permission: bool,
    },
    UpdateAuthState {
        input: ResolveBackendAuthInput,
    },
    SyncBackStack {
        snapshot: PredictiveBackSnapshot,
    },
    PressBack {
        now_ms: i64,
    },
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MobileAdaptView {
    pub revision: u64,
    pub include_wulfperl: bool,
    pub safe_area: SafeAreaEdges,
    pub keyboard_height: i32,
    pub dock_bottom_offset: i32,
    pub content_bottom_padding: i32,
    pub dock_visible: bool,
    pub storage_mode: Option<AndroidStorageMode>,
    pub auth_state: BackendAuthStateKind,
    pub selected_nav: String,
}

impl MobileAdaptState {
    /// Applies a single event, returning an optional Predictive Back outcome for `PressBack`.
    /// Invalid Android path initialization leaves `revision` unchanged (atomic error semantics).
    pub fn apply(
        &mut self,
        event: MobileAdaptEvent,
    ) -> Result<Option<PredictiveBackStepResult>, String> {
        match event {
            MobileAdaptEvent::SetIncludeWulfperl { enabled } => {
                self.include_wulfperl = enabled;
                self.revision = self.revision.saturating_add(1);
                Ok(None)
            }
            MobileAdaptEvent::UpdateSafeArea {
                top,
                right,
                bottom,
                left,
            } => {
                self.safe_area = normalize_safe_area_edges(top, right, bottom, left);
                self.revision = self.revision.saturating_add(1);
                Ok(None)
            }
            MobileAdaptEvent::UpdateKeyboardHeight { height } => {
                self.keyboard_height = normalize_safe_area_edge(height);
                self.revision = self.revision.saturating_add(1);
                Ok(None)
            }
            MobileAdaptEvent::InitAndroidPaths {
                files_dir,
                shared_root,
                has_storage_permission,
            } => {
                let plan = build_android_freya_env_plan(
                    &files_dir,
                    &shared_root,
                    has_storage_permission,
                )?;
                self.env_plan = Some(plan);
                self.revision = self.revision.saturating_add(1);
                Ok(None)
            }
            MobileAdaptEvent::UpdateAuthState { input } => {
                self.auth_state = resolve_backend_auth_state(&input);
                self.revision = self.revision.saturating_add(1);
                Ok(None)
            }
            MobileAdaptEvent::SyncBackStack { snapshot } => {
                self.back_stack = snapshot;
                self.revision = self.revision.saturating_add(1);
                Ok(None)
            }
            MobileAdaptEvent::PressBack { now_ms } => {
                if self.back_cooldown_ms > 0 {
                    if let Some(last) = self.last_back_at_ms {
                        if now_ms >= last && now_ms - last < self.back_cooldown_ms {
                            return Ok(Some(PredictiveBackStepResult {
                                consumed: true,
                                debounced: true,
                                action: PredictiveBackAction::Debounced,
                                next: self.back_stack.clone(),
                            }));
                        }
                    }
                }
                self.last_back_at_ms = Some(now_ms);
                let step = resolve_predictive_back_step(&self.back_stack);
                if step.consumed {
                    self.back_stack = step.next.clone();
                    self.revision = self.revision.saturating_add(1);
                }
                Ok(Some(step))
            }
        }
    }

    pub fn view(&self) -> MobileAdaptView {
        let bottom = Some(self.safe_area.bottom as f64);
        let content_bottom_padding = if self.keyboard_height > 0 {
            self.keyboard_height + 24
        } else {
            resolve_mobile_bottom_padding(bottom, None, None)
        };
        MobileAdaptView {
            revision: self.revision,
            include_wulfperl: self.include_wulfperl,
            safe_area: self.safe_area,
            keyboard_height: self.keyboard_height,
            dock_bottom_offset: resolve_mobile_dock_bottom_offset(bottom, None),
            content_bottom_padding,
            dock_visible: self.keyboard_height <= 0,
            storage_mode: self.env_plan.as_ref().map(|p| p.storage_mode),
            auth_state: self.auth_state,
            selected_nav: self.back_stack.selected_nav.clone(),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn s(items: &[&str]) -> Vec<String> {
        items.iter().map(|v| (*v).to_string()).collect()
    }

    #[test]
    fn hides_wulfperl_even_when_in_legacy_order_and_caps_at_five() {
        let input = TabFilterInput {
            raw_order: s(&["recommend", "wulfperl", "discover", "me"]),
            raw_hidden: vec![],
            allowed_tabs: s(&["recommend", "discover", "following", "search", "me", "wulfperl"]),
            default_order: s(&["recommend", "discover", "following", "me"]),
            include_wulfperl: false,
            max_slots: Some(MOBILE_DOCK_MAX_SLOTS),
        };
        assert_eq!(filter_nav_tabs(&input), s(&["recommend", "discover", "me"]));

        let full = TabFilterInput {
            raw_order: s(&["recommend", "discover", "following", "search", "me"]),
            include_wulfperl: true,
            ..input
        };
        let result = filter_nav_tabs(&full);
        assert_eq!(result.len(), MOBILE_DOCK_MAX_SLOTS);
        assert!(!result.iter().any(|id| id == "wulfperl"));
    }

    #[test]
    fn normalize_nav_tab_id_falls_back_from_wulfperl() {
        let allowed = s(&["recommend", "discover", "search", "me", "wulfperl"]);
        assert_eq!(
            normalize_nav_tab_id(Some("wulfperl"), false, &allowed, "recommend"),
            "recommend"
        );
        assert_eq!(
            normalize_nav_tab_id(Some("wulfperl"), true, &allowed, "recommend"),
            "wulfperl"
        );
        assert_eq!(
            normalize_nav_tab_id(Some("unknown"), true, &allowed, "recommend"),
            "recommend"
        );
    }

    #[test]
    fn resolve_startup_tab_rejects_wulfperl_when_disabled() {
        let allowed = s(&["recommend", "discover", "search", "me", "wulfperl"]);
        let visible = s(&["wulfperl", "discover", "me"]);
        assert_eq!(
            resolve_startup_tab(
                Some("wulfperl"),
                Some("wulfperl"),
                Some("wulfperl"),
                &visible,
                false,
                &allowed,
            ),
            "discover"
        );
        assert_eq!(
            resolve_startup_tab(
                Some("wulfperl"),
                Some("wulfperl"),
                Some("wulfperl"),
                &s(&["wulfperl"]),
                false,
                &allowed,
            ),
            "recommend"
        );
        assert_eq!(
            resolve_startup_tab(
                Some("wulfperl"),
                Some("discover"),
                Some("recommend"),
                &visible,
                true,
                &allowed,
            ),
            "wulfperl"
        );
    }

    #[test]
    fn android_env_plan_enforces_sandbox_and_rejects_invalid_paths() {
        let private = build_android_freya_env_plan(
            "/data/user/0/io.github.hibernalglow.venire/files/",
            "/storage/emulated/0/Freya",
            false,
        )
        .unwrap();
        assert_eq!(private.storage_mode, AndroidStorageMode::PrivateSandbox);
        assert_eq!(private.platform_override_root, None);
        assert_eq!(
            private.freya_home,
            "/data/user/0/io.github.hibernalglow.venire/files"
        );
        assert_eq!(
            private.fallback_db_path,
            "/data/user/0/io.github.hibernalglow.venire/files/ptilo_rust.db"
        );

        let shared = build_android_freya_env_plan(
            "/data/user/0/io.github.hibernalglow.venire/files",
            "/storage/emulated/0/Freya/",
            true,
        )
        .unwrap();
        assert_eq!(shared.storage_mode, AndroidStorageMode::SharedAuthorized);
        assert_eq!(shared.freya_home, "/storage/emulated/0/Freya");
        assert_eq!(
            shared.platform_override_root.as_deref(),
            Some("/storage/emulated/0/Freya")
        );

        assert!(build_android_freya_env_plan("relative/path", "", false).is_err());
        assert!(build_android_freya_env_plan("/bad\0path", "", false).is_err());
    }

    #[test]
    fn auth_state_resolves_all_four_variants() {
        assert_eq!(
            resolve_backend_auth_state(&ResolveBackendAuthInput {
                backend_initialized: false,
                has_local_account: true,
                has_active_credential: true,
                explicitly_expired: false,
                last_error: None,
            }),
            BackendAuthStateKind::Uninitialized
        );
        assert_eq!(
            resolve_backend_auth_state(&ResolveBackendAuthInput {
                backend_initialized: true,
                has_local_account: true,
                has_active_credential: false,
                explicitly_expired: false,
                last_error: None,
            }),
            BackendAuthStateKind::NotLoggedIn
        );
        assert_eq!(
            resolve_backend_auth_state(&ResolveBackendAuthInput {
                backend_initialized: true,
                has_local_account: true,
                has_active_credential: true,
                explicitly_expired: false,
                last_error: Some("oauth invalid_grant".to_string()),
            }),
            BackendAuthStateKind::Expired
        );
        assert_eq!(
            resolve_backend_auth_state(&ResolveBackendAuthInput {
                backend_initialized: true,
                has_local_account: true,
                has_active_credential: true,
                explicitly_expired: false,
                last_error: None,
            }),
            BackendAuthStateKind::Ready
        );
    }

    #[test]
    fn predictive_back_steps_through_all_eight_levels_and_respects_cooldown() {
        let mut state = MobileAdaptState {
            back_cooldown_ms: 250,
            back_stack: PredictiveBackSnapshot {
                search_overlay_open: true,
                modal_open: true,
                drawer_open: true,
                switcher_open: true,
                detail_sub_module: Some("comments".to_string()),
                active_detail_id: Some("illust:42".to_string()),
                settings_sub_page: Some("appearance".to_string()),
                selected_nav: "me".to_string(),
                root_nav: "recommend".to_string(),
            },
            ..MobileAdaptState::default()
        };

        let first = state
            .apply(MobileAdaptEvent::PressBack { now_ms: 1000 })
            .unwrap()
            .unwrap();
        assert_eq!(first.action, PredictiveBackAction::CloseSearchOverlay);
        assert_eq!(state.revision, 1);

        let debounced = state
            .apply(MobileAdaptEvent::PressBack { now_ms: 1100 })
            .unwrap()
            .unwrap();
        assert_eq!(debounced.action, PredictiveBackAction::Debounced);
        assert!(debounced.debounced);
        assert_eq!(state.revision, 1);

        let expected = [
            PredictiveBackAction::CloseModal,
            PredictiveBackAction::CloseDrawer,
            PredictiveBackAction::ClosePopover,
            PredictiveBackAction::CloseDetailSubmodule,
            PredictiveBackAction::CloseDetail,
            PredictiveBackAction::CloseSettingsSubpage,
            PredictiveBackAction::ReturnRecommend,
            PredictiveBackAction::YieldToSystem,
        ];
        let mut ts = 1300;
        for exp in expected {
            let step = state
                .apply(MobileAdaptEvent::PressBack { now_ms: ts })
                .unwrap()
                .unwrap();
            assert_eq!(step.action, exp);
            ts += 300;
        }
        assert_eq!(state.view().selected_nav, "recommend");
    }

    #[test]
    fn safe_area_and_dock_visibility_match_mobile_contract() {
        let mut state = MobileAdaptState::default();
        assert_eq!(state.view().dock_bottom_offset, 14);
        assert_eq!(state.view().content_bottom_padding, 104);

        state
            .apply(MobileAdaptEvent::UpdateSafeArea {
                top: Some(28.4),
                right: Some(-5.0),
                bottom: Some(23.6),
                left: Some(f64::NAN),
            })
            .unwrap();
        assert_eq!(state.safe_area.top, 28);
        assert_eq!(state.safe_area.right, 0);
        assert_eq!(state.safe_area.bottom, 24);
        assert_eq!(state.safe_area.left, 0);
        assert_eq!(state.view().dock_bottom_offset, 32);
        assert_eq!(state.view().content_bottom_padding, 108);

        state
            .apply(MobileAdaptEvent::UpdateKeyboardHeight { height: Some(300.2) })
            .unwrap();
        assert!(!state.view().dock_visible);
        assert_eq!(state.view().content_bottom_padding, 324);

        assert!(should_hide_mobile_bottom_dock("settings", &s(&["settings"]), false, 0));
        assert!(should_hide_mobile_bottom_dock("recommend", &s(&["recommend"]), false, 120));
        assert!(!should_hide_mobile_bottom_dock("recommend", &s(&["recommend", "me"]), false, 0));
    }

    #[test]
    fn invalid_android_paths_keep_revision_atomic() {
        let mut state = MobileAdaptState::default();
        let err = state.apply(MobileAdaptEvent::InitAndroidPaths {
            files_dir: "relative".to_string(),
            shared_root: String::new(),
            has_storage_permission: false,
        });
        assert!(err.is_err());
        assert_eq!(state.revision, 0);
        assert!(state.env_plan.is_none());
    }
}
