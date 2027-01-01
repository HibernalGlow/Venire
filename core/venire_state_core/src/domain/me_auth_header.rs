//! Pure Crux domain slice for Ptilo "Me" page auth state, header status chip
//! deduplication, and guide-card visibility (NSH-76).
//!
//! Architectural boundary:
//! - Zero UI, Flutter, NSH, or platform dependencies.
//! - Computes the single immutable `Revisioned<MeAuthHeaderView>` snapshot from
//!   raw auth/platform inputs so TSX only draws layout and styling.
//! - Enforces:
//!   1. Explicit 4-state auth resolution (`authenticated`, `unauthenticated`,
//!      `expired`, `backend_uninitialized`) plus `loading`.
//!   2. Duplicate `"未登录"` status chip suppression when the title itself
//!      already states the signed-out status.
//!   3. Redundant bottom signed-out empty card always suppressed.
//!   4. Android-only Freya credential import guide gating.

use crate::{Revisioned, VenireEffect};
use crux_core::{App, Command, Core, render::render};
use serde::{Deserialize, Serialize};

#[derive(Debug, Default, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum MeAuthState {
    Authenticated,
    #[default]
    Unauthenticated,
    Expired,
    BackendUninitialized,
}

#[derive(Debug, Default, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum MeFreyaStorageMode {
    SharedAuthorized,
    PrivateSandbox,
    #[default]
    Uninitialized,
}

#[derive(Debug, Default, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum MeSubtitleKind {
    BackendUninitializedDesktop,
    BackendUninitializedMobile,
    Expired,
    External,
    AuthenticatedHandleUid,
    AuthenticatedHandle,
    AuthenticatedUid,
    AuthenticatedFallback,
    GuestAndroidShared,
    GuestAndroidSandbox,
    #[default]
    GuestDesktop,
    Loading,
}

#[derive(Debug, Default, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct MeAccountInput {
    pub user_id: i64,
    pub user_name: String,
    pub user_account: String,
    pub is_external: bool,
    pub external_subtitle: Option<String>,
    pub credential_summary: Option<String>,
    pub avatar_initial: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum MeAuthHeaderEvent {
    SyncSnapshot {
        backend_ready: bool,
        loading: bool,
        authenticated: bool,
        session_expired: bool,
        account: Option<MeAccountInput>,
        is_android: bool,
        is_phone: bool,
        freya_storage_mode: MeFreyaStorageMode,
        has_download_source: bool,
    },
    SetFreyaStorageMode {
        mode: MeFreyaStorageMode,
    },
    SetPlatform {
        is_android: bool,
        is_phone: bool,
    },
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct MeAuthHeaderView {
    pub auth_state: MeAuthState,
    pub loading: bool,
    pub authenticated: bool,
    pub is_external: bool,
    pub display_name: String,
    pub handle: Option<String>,
    pub user_id: Option<String>,
    pub avatar_initial: String,
    pub status_label: String,
    pub show_status_chip: bool,
    pub primary_button_label: String,
    pub subtitle_kind: MeSubtitleKind,
    pub show_freya_import_guide: bool,
    pub show_signed_out_empty_card: bool,
    pub show_empty_auth_button: bool,
}

impl Default for MeAuthHeaderView {
    fn default() -> Self {
        compute_me_auth_header_view(&MeAuthHeaderModel::default())
    }
}

#[derive(Debug, Clone)]
pub struct MeAuthHeaderModel {
    backend_ready: bool,
    loading: bool,
    authenticated: bool,
    session_expired: bool,
    account: Option<MeAccountInput>,
    is_android: bool,
    is_phone: bool,
    freya_storage_mode: MeFreyaStorageMode,
    has_download_source: bool,
    view: MeAuthHeaderView,
    revision: u64,
}

impl Default for MeAuthHeaderModel {
    fn default() -> Self {
        let mut model = Self {
            backend_ready: true,
            loading: false,
            authenticated: false,
            session_expired: false,
            account: None,
            is_android: false,
            is_phone: false,
            freya_storage_mode: MeFreyaStorageMode::Uninitialized,
            has_download_source: false,
            view: MeAuthHeaderView {
                auth_state: MeAuthState::Unauthenticated,
                loading: false,
                authenticated: false,
                is_external: false,
                display_name: "未登录账号".to_string(),
                handle: None,
                user_id: None,
                avatar_initial: "?".to_string(),
                status_label: "未登录".to_string(),
                show_status_chip: false,
                primary_button_label: "立即登录".to_string(),
                subtitle_kind: MeSubtitleKind::GuestDesktop,
                show_freya_import_guide: false,
                show_signed_out_empty_card: false,
                show_empty_auth_button: true,
            },
            revision: 0,
        };
        model.view = compute_me_auth_header_view(&model);
        model
    }
}

fn first_upper_initial(text: &str, max_chars: usize, fallback: &str) -> String {
    let trimmed = text.trim();
    if trimmed.is_empty() {
        return fallback.to_string();
    }
    trimmed
        .chars()
        .take(max_chars)
        .flat_map(|c| c.to_uppercase())
        .collect()
}

/// Pure status-chip deduplication rule matching NSH-76:
/// suppresses redundant `"未登录"` chip when the account title already states
/// the unauthenticated status (`"未登录"` or `"未登录账号"`).
pub fn should_show_status_chip(
    auth_state: MeAuthState,
    display_name: &str,
    status_label: &str,
) -> bool {
    let title = display_name.trim();
    let label = status_label.trim();
    if label.is_empty() || title == label {
        return false;
    }
    if auth_state == MeAuthState::Unauthenticated
        && label == "未登录"
        && (title == "未登录" || title == "未登录账号")
    {
        return false;
    }
    true
}

/// Android-only Freya shared storage authorization / credential import banner gate.
pub fn should_show_freya_import_guide(
    is_android: bool,
    auth_state: MeAuthState,
    freya_storage_mode: MeFreyaStorageMode,
) -> bool {
    if !is_android {
        return false;
    }
    if auth_state == MeAuthState::BackendUninitialized {
        return true;
    }
    auth_state != MeAuthState::Authenticated
        && freya_storage_mode != MeFreyaStorageMode::SharedAuthorized
}

pub fn compute_me_auth_header_view(model: &MeAuthHeaderModel) -> MeAuthHeaderView {
    let is_external = model.account.as_ref().is_some_and(|a| a.is_external);

    // 1. Resolve canonical auth state & loading precedence
    let (auth_state, loading, authenticated, display_name, handle, user_id, avatar_initial) =
        if !model.backend_ready {
            (
                MeAuthState::BackendUninitialized,
                false,
                false,
                "离线模式".to_string(),
                None,
                None,
                "—".to_string(),
            )
        } else if model.loading && model.account.is_none() {
            (
                MeAuthState::Unauthenticated,
                true,
                false,
                "正在同步账号…".to_string(),
                Some("读取登录态".to_string()),
                None,
                "…".to_string(),
            )
        } else if model.session_expired || (!model.authenticated && model.account.is_some()) {
            match &model.account {
                None => (
                    MeAuthState::Expired,
                    false,
                    false,
                    "登录态已失效".to_string(),
                    None,
                    None,
                    "!".to_string(),
                ),
                Some(acc) => {
                    let name = if !acc.user_name.trim().is_empty() {
                        acc.user_name.clone()
                    } else if !acc.user_account.trim().is_empty() {
                        acc.user_account.clone()
                    } else {
                        "登录态已失效".to_string()
                    };
                    let handle = (!acc.user_account.trim().is_empty())
                        .then(|| acc.user_account.clone());
                    let uid = (acc.user_id > 0).then(|| acc.user_id.to_string());
                    let initial = acc
                        .avatar_initial
                        .clone()
                        .unwrap_or_else(|| first_upper_initial(&name, 1, "!"));
                    (
                        MeAuthState::Expired,
                        false,
                        false,
                        name,
                        handle,
                        uid,
                        initial,
                    )
                }
            }
        } else if !model.authenticated && model.account.is_none() {
            (
                MeAuthState::Unauthenticated,
                false,
                false,
                "未登录账号".to_string(),
                None,
                None,
                "?".to_string(),
            )
        } else if let Some(acc) = &model.account {
            let name = if !acc.user_name.trim().is_empty() {
                acc.user_name.clone()
            } else if !acc.user_account.trim().is_empty() {
                acc.user_account.clone()
            } else {
                "Pixiv 用户".to_string()
            };
            let handle =
                (!acc.user_account.trim().is_empty()).then(|| acc.user_account.clone());
            let uid = (acc.user_id > 0).then(|| acc.user_id.to_string());
            let max_chars = if acc.is_external { 2 } else { 1 };
            let initial = acc
                .avatar_initial
                .clone()
                .unwrap_or_else(|| first_upper_initial(&name, max_chars, "U"));
            (
                MeAuthState::Authenticated,
                false,
                true,
                name,
                handle,
                uid,
                initial,
            )
        } else {
            (
                MeAuthState::Authenticated,
                false,
                true,
                "Pixiv 用户".to_string(),
                None,
                None,
                "U".to_string(),
            )
        };

    // 2. Labels & visibility rules
    let status_label = match auth_state {
        MeAuthState::BackendUninitialized => "未初始化后端",
        MeAuthState::Expired => "登录态已失效",
        MeAuthState::Authenticated if is_external => "已配置凭据",
        MeAuthState::Authenticated => "已登录",
        MeAuthState::Unauthenticated if is_external => "匿名浏览",
        MeAuthState::Unauthenticated => "未登录",
    }
    .to_string();

    let primary_button_label = match auth_state {
        MeAuthState::BackendUninitialized => "重试初始化",
        MeAuthState::Expired => "重新登录",
        MeAuthState::Authenticated if is_external => "站点凭据",
        MeAuthState::Authenticated => "切换账号",
        MeAuthState::Unauthenticated if is_external => "配置凭据",
        MeAuthState::Unauthenticated => "立即登录",
    }
    .to_string();

    let subtitle_kind = if loading {
        MeSubtitleKind::Loading
    } else {
        match auth_state {
            MeAuthState::BackendUninitialized if model.is_phone => {
                MeSubtitleKind::BackendUninitializedMobile
            }
            MeAuthState::BackendUninitialized => MeSubtitleKind::BackendUninitializedDesktop,
            MeAuthState::Expired => MeSubtitleKind::Expired,
            MeAuthState::Authenticated if is_external => MeSubtitleKind::External,
            MeAuthState::Authenticated => match (&handle, &user_id) {
                (Some(_), Some(_)) => MeSubtitleKind::AuthenticatedHandleUid,
                (Some(_), None) => MeSubtitleKind::AuthenticatedHandle,
                (None, Some(_)) => MeSubtitleKind::AuthenticatedUid,
                (None, None) => MeSubtitleKind::AuthenticatedFallback,
            },
            MeAuthState::Unauthenticated if is_external => MeSubtitleKind::External,
            MeAuthState::Unauthenticated
                if model.is_android
                    && model.freya_storage_mode == MeFreyaStorageMode::SharedAuthorized =>
            {
                MeSubtitleKind::GuestAndroidShared
            }
            MeAuthState::Unauthenticated if model.is_android => {
                MeSubtitleKind::GuestAndroidSandbox
            }
            MeAuthState::Unauthenticated => MeSubtitleKind::GuestDesktop,
        }
    };

    let show_status_chip = should_show_status_chip(auth_state, &display_name, &status_label);
    let show_freya_import_guide =
        should_show_freya_import_guide(model.is_android, auth_state, model.freya_storage_mode);
    let show_empty_auth_button =
        !model.has_download_source && !authenticated && auth_state != MeAuthState::BackendUninitialized;

    MeAuthHeaderView {
        auth_state,
        loading,
        authenticated,
        is_external,
        display_name,
        handle,
        user_id,
        avatar_initial,
        status_label,
        show_status_chip,
        primary_button_label,
        subtitle_kind,
        show_freya_import_guide,
        show_signed_out_empty_card: false,
        show_empty_auth_button,
    }
}

#[derive(Default)]
pub struct MeAuthHeader;

impl App for MeAuthHeader {
    type Model = MeAuthHeaderModel;
    type ViewModel = Revisioned<MeAuthHeaderView>;
    type Event = MeAuthHeaderEvent;
    type Effect = VenireEffect;

    fn update(
        &self,
        event: Self::Event,
        model: &mut Self::Model,
    ) -> Command<Self::Effect, Self::Event> {
        match event {
            MeAuthHeaderEvent::SyncSnapshot {
                backend_ready,
                loading,
                authenticated,
                session_expired,
                account,
                is_android,
                is_phone,
                freya_storage_mode,
                has_download_source,
            } => {
                model.backend_ready = backend_ready;
                model.loading = loading;
                model.authenticated = authenticated;
                model.session_expired = session_expired;
                model.account = account;
                model.is_android = is_android;
                model.is_phone = is_phone;
                model.freya_storage_mode = freya_storage_mode;
                model.has_download_source = has_download_source;
            }
            MeAuthHeaderEvent::SetFreyaStorageMode { mode } => {
                model.freya_storage_mode = mode;
            }
            MeAuthHeaderEvent::SetPlatform {
                is_android,
                is_phone,
            } => {
                model.is_android = is_android;
                model.is_phone = is_phone;
            }
        }

        let next = compute_me_auth_header_view(model);
        if next == model.view {
            return Command::done();
        }
        model.view = next;
        model.revision = model.revision.saturating_add(1);
        render()
    }

    fn view(&self, model: &Self::Model) -> Self::ViewModel {
        Revisioned::new(model.revision, model.view.clone())
    }
}

pub struct MeAuthHeaderRuntime(Core<MeAuthHeader>);

impl Default for MeAuthHeaderRuntime {
    fn default() -> Self {
        Self(Core::new())
    }
}

impl MeAuthHeaderRuntime {
    pub fn dispatch(&mut self, event: MeAuthHeaderEvent) -> Option<Revisioned<MeAuthHeaderView>> {
        let effects = self.0.process_event(event);
        (!effects.is_empty()).then(|| self.0.view())
    }

    pub fn view(&self) -> Revisioned<MeAuthHeaderView> {
        self.0.view()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sample_account() -> MeAccountInput {
        MeAccountInput {
            user_id: 29371886,
            user_name: "canwang".to_string(),
            user_account: "user_hzas2448".to_string(),
            is_external: false,
            external_subtitle: None,
            credential_summary: None,
            avatar_initial: None,
        }
    }

    #[test]
    fn authenticated_snapshot_preserves_account_and_shows_chip() {
        let mut rt = MeAuthHeaderRuntime::default();
        let snap = rt
            .dispatch(MeAuthHeaderEvent::SyncSnapshot {
                backend_ready: true,
                loading: false,
                authenticated: true,
                session_expired: false,
                account: Some(sample_account()),
                is_android: false,
                is_phone: false,
                freya_storage_mode: MeFreyaStorageMode::Uninitialized,
                has_download_source: true,
            })
            .expect("should emit snapshot");
        assert_eq!(snap.revision, 1);
        assert_eq!(snap.data.auth_state, MeAuthState::Authenticated);
        assert!(snap.data.authenticated);
        assert_eq!(snap.data.display_name, "canwang");
        assert_eq!(snap.data.handle.as_deref(), Some("user_hzas2448"));
        assert_eq!(snap.data.user_id.as_deref(), Some("29371886"));
        assert_eq!(snap.data.avatar_initial, "C");
        assert_eq!(snap.data.status_label, "已登录");
        assert!(snap.data.show_status_chip);
        assert_eq!(snap.data.primary_button_label, "切换账号");
        assert_eq!(
            snap.data.subtitle_kind,
            MeSubtitleKind::AuthenticatedHandleUid
        );
        assert!(!snap.data.show_freya_import_guide);
        assert!(!snap.data.show_signed_out_empty_card);
        assert!(!snap.data.show_empty_auth_button);

        // Idempotent event must not bump revision
        assert!(rt
            .dispatch(MeAuthHeaderEvent::SetPlatform {
                is_android: false,
                is_phone: false,
            })
            .is_none());
        assert_eq!(rt.view().revision, 1);
    }

    #[test]
    fn unauthenticated_suppresses_duplicate_chip_and_redundant_card() {
        let view = MeAuthHeaderRuntime::default().view().data;
        assert_eq!(view.auth_state, MeAuthState::Unauthenticated);
        assert_eq!(view.display_name, "未登录账号");
        assert_eq!(view.status_label, "未登录");
        assert!(!view.show_status_chip);
        assert!(!view.show_signed_out_empty_card);
        assert!(view.show_empty_auth_button);
        assert!(!view.show_freya_import_guide);

        assert!(!should_show_status_chip(
            MeAuthState::Unauthenticated,
            "未登录",
            "未登录"
        ));
        assert!(should_show_status_chip(
            MeAuthState::Unauthenticated,
            "游客",
            "未登录"
        ));
    }

    #[test]
    fn expired_with_and_without_cached_account() {
        let mut rt = MeAuthHeaderRuntime::default();
        let with_cache = rt
            .dispatch(MeAuthHeaderEvent::SyncSnapshot {
                backend_ready: true,
                loading: false,
                authenticated: false,
                session_expired: false,
                account: Some(sample_account()),
                is_android: false,
                is_phone: false,
                freya_storage_mode: MeFreyaStorageMode::Uninitialized,
                has_download_source: false,
            })
            .expect("should transition to expired");
        assert_eq!(with_cache.data.auth_state, MeAuthState::Expired);
        assert_eq!(with_cache.data.display_name, "canwang");
        assert_eq!(with_cache.data.status_label, "登录态已失效");
        assert!(with_cache.data.show_status_chip);
        assert_eq!(with_cache.data.primary_button_label, "重新登录");
        assert!(with_cache.data.show_empty_auth_button);

        let without_cache = rt
            .dispatch(MeAuthHeaderEvent::SyncSnapshot {
                backend_ready: true,
                loading: false,
                authenticated: false,
                session_expired: true,
                account: None,
                is_android: false,
                is_phone: false,
                freya_storage_mode: MeFreyaStorageMode::Uninitialized,
                has_download_source: false,
            })
            .expect("should update expired without account");
        assert_eq!(without_cache.data.auth_state, MeAuthState::Expired);
        assert_eq!(without_cache.data.display_name, "登录态已失效");
        assert!(!without_cache.data.show_status_chip);
    }

    #[test]
    fn backend_uninitialized_overrides_loading_and_hides_empty_auth_btn() {
        let mut rt = MeAuthHeaderRuntime::default();
        let snap = rt
            .dispatch(MeAuthHeaderEvent::SyncSnapshot {
                backend_ready: false,
                loading: true,
                authenticated: false,
                session_expired: false,
                account: None,
                is_android: true,
                is_phone: true,
                freya_storage_mode: MeFreyaStorageMode::Uninitialized,
                has_download_source: false,
            })
            .expect("should transition to backend_uninitialized");
        assert_eq!(snap.data.auth_state, MeAuthState::BackendUninitialized);
        assert!(!snap.data.loading);
        assert_eq!(snap.data.display_name, "离线模式");
        assert!(snap.data.show_status_chip);
        assert!(snap.data.show_freya_import_guide);
        assert!(!snap.data.show_empty_auth_button);
        assert_eq!(
            snap.data.subtitle_kind,
            MeSubtitleKind::BackendUninitializedMobile
        );
    }

    #[test]
    fn freya_import_guide_android_gating_matrix() {
        assert!(!should_show_freya_import_guide(
            false,
            MeAuthState::Unauthenticated,
            MeFreyaStorageMode::PrivateSandbox
        ));
        assert!(should_show_freya_import_guide(
            true,
            MeAuthState::Unauthenticated,
            MeFreyaStorageMode::PrivateSandbox
        ));
        assert!(!should_show_freya_import_guide(
            true,
            MeAuthState::Authenticated,
            MeFreyaStorageMode::PrivateSandbox
        ));
        assert!(!should_show_freya_import_guide(
            true,
            MeAuthState::Unauthenticated,
            MeFreyaStorageMode::SharedAuthorized
        ));
        assert!(should_show_freya_import_guide(
            true,
            MeAuthState::BackendUninitialized,
            MeFreyaStorageMode::SharedAuthorized
        ));
    }
}
