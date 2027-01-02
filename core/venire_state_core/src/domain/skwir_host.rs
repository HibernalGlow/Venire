//! Pure, framework-agnostic Crux domain slice for Skwir + NSH host migration
//! to `gpui-fast 0.1.25` (`NSH-90`):
//! - Host profile & capability gating (`models-3d` off on macOS, `desktop-host`
//!   isolated in `embedded`, `platform_clipboard_files` always preserved).
//! - Platform clipboard file protocol state machine mirroring
//!   `skwir_platform::clipboard_files` (`NSPasteboard` `changeCount`, byte-level
//!   `file://` URLs, Finder `file:///.file/id=...` references, cut semantics).
//! - `AGENTS.md` native-view vs TSX fallback boundary resolution.
//!
//! Zero GUI / NSH / GPUI / Flutter / native runtime dependencies.

use serde::{Deserialize, Serialize};

pub const SKWIR_GPUI_FAST_VERSION: &str = "0.1.25";
pub const SKWIR_NSH_M3_LOCKED_VERSION: &str = "0.3.3";

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum SkwirHostProfile {
    /// Full macOS standalone desktop host (`desktop-host` ON, `models-3d` OFF).
    Standalone,
    /// Embedded NSH host (`desktop-host` OFF, `models-3d` OFF, clipboard file protocol ON).
    #[default]
    Embedded,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum SkwirHostPlatform {
    #[default]
    Macos,
    Linux,
    Windows,
    Other,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum SkwirIdleInhibitMode {
    #[default]
    Disabled,
    /// Maps legacy `Window::set_idle_inhibited` to `gpui-fast` `App::prevent_idle_sleep`.
    AppPreventIdleSleep,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum SkwirRenderSurface {
    /// Native GPUI surface (`skwir.workspace` / `CoWindowHost`).
    GpuiNative,
    /// Pure NSH TSX fallback browser when native GPUI surface is unavailable.
    #[default]
    TsxFallback,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct SkwirHostCapabilities {
    pub profile: SkwirHostProfile,
    pub platform: SkwirHostPlatform,
    pub gpui_fast_version: String,
    pub nsh_m3_version: String,
    /// Always `false` on macOS standalone & embedded (`models-3d` excluded).
    pub models_3d_enabled: bool,
    /// `true` for standalone, strictly `false` for embedded.
    pub desktop_host_enabled: bool,
    /// Always `true` regardless of `desktop_host_enabled` (hard requirement).
    pub platform_clipboard_files_enabled: bool,
    /// Isolated desktop-only capabilities (all `false` when `embedded`).
    pub window_decorations: bool,
    pub window_position_memory: bool,
    pub foreign_parent: bool,
    pub system_menu: bool,
    pub tray_icon: bool,
    pub external_drag_out: bool,
    pub promised_files: bool,
    pub global_shortcuts: bool,
    pub idle_inhibit_mode: SkwirIdleInhibitMode,
    /// Core capabilities preserved in both `standalone` and `embedded`.
    pub file_list_and_nav: bool,
    pub gpu_image_render: bool,
    pub video_preview: bool,
    pub internal_drag_drop_0046_0050: bool,
    pub nsh_host_event_bridge: bool,
    /// `runtime-shaders` enabled when building without `xcrun metal`.
    pub runtime_shaders_fallback: bool,
}

/// Pure capability resolver enforcing all NSH-90 architectural invariants.
pub fn resolve_skwir_host_capabilities(
    profile: SkwirHostProfile,
    platform: SkwirHostPlatform,
    requested_models_3d: bool,
    runtime_shaders_fallback: bool,
) -> SkwirHostCapabilities {
    let is_standalone = matches!(profile, SkwirHostProfile::Standalone);
    let is_macos = matches!(platform, SkwirHostPlatform::Macos);
    // Hard invariant: macOS standalone & embedded both disable models-3d.
    let models_3d_enabled = if is_macos { false } else { requested_models_3d };

    SkwirHostCapabilities {
        profile,
        platform,
        gpui_fast_version: SKWIR_GPUI_FAST_VERSION.to_owned(),
        nsh_m3_version: SKWIR_NSH_M3_LOCKED_VERSION.to_owned(),
        models_3d_enabled,
        desktop_host_enabled: is_standalone,
        // Hard invariant: platform clipboard file protocol is NEVER gated behind desktop-host.
        platform_clipboard_files_enabled: true,
        window_decorations: is_standalone,
        window_position_memory: is_standalone,
        foreign_parent: is_standalone,
        system_menu: is_standalone,
        tray_icon: is_standalone,
        external_drag_out: is_standalone,
        promised_files: is_standalone,
        global_shortcuts: is_standalone,
        idle_inhibit_mode: if is_standalone {
            SkwirIdleInhibitMode::AppPreventIdleSleep
        } else {
            SkwirIdleInhibitMode::Disabled
        },
        file_list_and_nav: true,
        gpu_image_render: true,
        video_preview: true,
        internal_drag_drop_0046_0050: true,
        nsh_host_event_bridge: matches!(profile, SkwirHostProfile::Embedded),
        runtime_shaders_fallback,
    }
}

/// Resolve native GPUI vs TSX fallback boundary per `AGENTS.md`.
pub fn resolve_render_surface(
    native_gpui_available: bool,
    file_operations_enabled: bool,
    suspended: bool,
) -> SkwirRenderSurface {
    if native_gpui_available && file_operations_enabled && !suspended {
        SkwirRenderSurface::GpuiNative
    } else {
        SkwirRenderSurface::TsxFallback
    }
}

// ── Platform Clipboard File Protocol State Machine ──────────────────────────

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
pub struct SkwirClipboardFilesPayload {
    #[serde(default)]
    pub paths: Vec<String>,
    #[serde(default)]
    pub cut: bool,
    /// Preserved non-file URLs (e.g. `sftp://...`).
    #[serde(default)]
    pub others: Vec<String>,
    /// Preserved Finder file reference URLs (`file:///.file/id=...`).
    #[serde(default)]
    pub references: Vec<String>,
}

impl SkwirClipboardFilesPayload {
    pub fn is_empty(&self) -> bool {
        self.paths.is_empty() && self.others.is_empty() && self.references.is_empty()
    }
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum SkwirClipboardOwner {
    #[default]
    None,
    SelfOwned,
    External,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "op", rename_all = "snake_case")]
pub enum SkwirHostEvent {
    ConfigureHost {
        profile: SkwirHostProfile,
        platform: SkwirHostPlatform,
        #[serde(default)]
        requested_models_3d: bool,
        #[serde(default = "default_true")]
        runtime_shaders_fallback: bool,
    },
    SetRuntimeAvailability {
        native_gpui_available: bool,
        file_operations_enabled: bool,
        suspended: bool,
    },
    WriteClipboardFiles {
        change_count: u64,
        payload: SkwirClipboardFilesPayload,
    },
    ReadClipboardObserved {
        change_count: u64,
        payload: SkwirClipboardFilesPayload,
    },
    NotifyClipboardFilesGone {
        change_count: u64,
    },
    ClearOwnClipboardFiles {
        change_count: u64,
    },
}

fn default_true() -> bool {
    true
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "effect", rename_all = "snake_case")]
pub enum SkwirHostEffect {
    ApplyCapabilities {
        capabilities: SkwirHostCapabilities,
    },
    SwitchRenderSurface {
        surface: SkwirRenderSurface,
    },
    WritePlatformPasteboard {
        payload: SkwirClipboardFilesPayload,
    },
    ClearPlatformPasteboard,
    ReportClipboardGone {
        change_count: u64,
    },
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct SkwirHostView {
    pub revision: u64,
    pub capabilities: SkwirHostCapabilities,
    pub render_surface: SkwirRenderSurface,
    pub native_gpui_available: bool,
    pub file_operations_enabled: bool,
    pub suspended: bool,
    pub clipboard_owner: SkwirClipboardOwner,
    pub clipboard_change_count: u64,
    pub clipboard_payload: SkwirClipboardFilesPayload,
    pub clipboard_gone_detected: bool,
}

#[derive(Debug, Clone)]
pub struct SkwirHostState {
    revision: u64,
    capabilities: SkwirHostCapabilities,
    native_gpui_available: bool,
    file_operations_enabled: bool,
    suspended: bool,
    clipboard_owner: SkwirClipboardOwner,
    clipboard_change_count: u64,
    clipboard_payload: SkwirClipboardFilesPayload,
    clipboard_gone_detected: bool,
}

impl Default for SkwirHostState {
    fn default() -> Self {
        Self {
            revision: 0,
            capabilities: resolve_skwir_host_capabilities(
                SkwirHostProfile::Embedded,
                SkwirHostPlatform::Macos,
                false,
                true,
            ),
            native_gpui_available: false,
            file_operations_enabled: true,
            suspended: false,
            clipboard_owner: SkwirClipboardOwner::None,
            clipboard_change_count: 0,
            clipboard_payload: SkwirClipboardFilesPayload::default(),
            clipboard_gone_detected: false,
        }
    }
}

impl SkwirHostState {
    pub fn revision(&self) -> u64 {
        self.revision
    }

    fn bump(&mut self) {
        self.revision = self.revision.saturating_add(1);
    }

    pub fn view(&self) -> SkwirHostView {
        SkwirHostView {
            revision: self.revision,
            capabilities: self.capabilities.clone(),
            render_surface: resolve_render_surface(
                self.native_gpui_available,
                self.file_operations_enabled,
                self.suspended,
            ),
            native_gpui_available: self.native_gpui_available,
            file_operations_enabled: self.file_operations_enabled,
            suspended: self.suspended,
            clipboard_owner: self.clipboard_owner,
            clipboard_change_count: self.clipboard_change_count,
            clipboard_payload: self.clipboard_payload.clone(),
            clipboard_gone_detected: self.clipboard_gone_detected,
        }
    }

    pub fn update(&mut self, event: SkwirHostEvent) -> Vec<SkwirHostEffect> {
        match event {
            SkwirHostEvent::ConfigureHost {
                profile,
                platform,
                requested_models_3d,
                runtime_shaders_fallback,
            } => {
                let next = resolve_skwir_host_capabilities(
                    profile,
                    platform,
                    requested_models_3d,
                    runtime_shaders_fallback,
                );
                if next == self.capabilities {
                    return Vec::new();
                }
                self.capabilities = next.clone();
                self.bump();
                vec![SkwirHostEffect::ApplyCapabilities { capabilities: next }]
            }
            SkwirHostEvent::SetRuntimeAvailability {
                native_gpui_available,
                file_operations_enabled,
                suspended,
            } => {
                let prev_surface = resolve_render_surface(
                    self.native_gpui_available,
                    self.file_operations_enabled,
                    self.suspended,
                );
                let changed = self.native_gpui_available != native_gpui_available
                    || self.file_operations_enabled != file_operations_enabled
                    || self.suspended != suspended;
                if !changed {
                    return Vec::new();
                }
                self.native_gpui_available = native_gpui_available;
                self.file_operations_enabled = file_operations_enabled;
                self.suspended = suspended;
                let next_surface = resolve_render_surface(
                    native_gpui_available,
                    file_operations_enabled,
                    suspended,
                );
                self.bump();
                if prev_surface != next_surface {
                    vec![SkwirHostEffect::SwitchRenderSurface {
                        surface: next_surface,
                    }]
                } else {
                    Vec::new()
                }
            }
            SkwirHostEvent::WriteClipboardFiles {
                change_count,
                payload,
            } => {
                self.clipboard_owner = if payload.is_empty() {
                    SkwirClipboardOwner::None
                } else {
                    SkwirClipboardOwner::SelfOwned
                };
                self.clipboard_change_count = change_count;
                self.clipboard_payload = payload.clone();
                self.clipboard_gone_detected = false;
                self.bump();
                vec![SkwirHostEffect::WritePlatformPasteboard { payload }]
            }
            SkwirHostEvent::ReadClipboardObserved {
                change_count,
                payload,
            } => {
                // Keep self-owned cut flag & references when macOS changeCount matches.
                if self.clipboard_owner == SkwirClipboardOwner::SelfOwned
                    && change_count == self.clipboard_change_count
                {
                    return Vec::new();
                }
                let next_owner = if payload.is_empty() {
                    SkwirClipboardOwner::None
                } else {
                    SkwirClipboardOwner::External
                };
                let changed = self.clipboard_owner != next_owner
                    || self.clipboard_change_count != change_count
                    || self.clipboard_payload != payload
                    || self.clipboard_gone_detected;
                if !changed {
                    return Vec::new();
                }
                self.clipboard_owner = next_owner;
                self.clipboard_change_count = change_count;
                self.clipboard_payload = payload;
                self.clipboard_gone_detected = false;
                self.bump();
                Vec::new()
            }
            SkwirHostEvent::NotifyClipboardFilesGone { change_count } => {
                if self.clipboard_owner != SkwirClipboardOwner::SelfOwned
                    || change_count != self.clipboard_change_count
                {
                    return Vec::new();
                }
                self.clipboard_gone_detected = true;
                self.bump();
                vec![SkwirHostEffect::ReportClipboardGone { change_count }]
            }
            SkwirHostEvent::ClearOwnClipboardFiles { change_count } => {
                if self.clipboard_owner != SkwirClipboardOwner::SelfOwned
                    || change_count != self.clipboard_change_count
                {
                    return Vec::new();
                }
                self.clipboard_owner = SkwirClipboardOwner::None;
                self.clipboard_payload = SkwirClipboardFilesPayload::default();
                self.clipboard_gone_detected = false;
                self.bump();
                vec![SkwirHostEffect::ClearPlatformPasteboard]
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn embedded_macos_disables_3d_and_desktop_host_but_keeps_clipboard_files() {
        let caps = resolve_skwir_host_capabilities(
            SkwirHostProfile::Embedded,
            SkwirHostPlatform::Macos,
            true, // explicitly requesting 3D must still be forced OFF on macOS
            true,
        );
        assert_eq!(caps.gpui_fast_version, "0.1.25");
        assert_eq!(caps.nsh_m3_version, "0.3.3");
        assert!(!caps.models_3d_enabled);
        assert!(!caps.desktop_host_enabled);
        assert!(caps.platform_clipboard_files_enabled);
        assert!(!caps.window_decorations);
        assert!(!caps.window_position_memory);
        assert!(!caps.foreign_parent);
        assert!(!caps.system_menu);
        assert!(!caps.tray_icon);
        assert!(!caps.external_drag_out);
        assert!(!caps.promised_files);
        assert!(!caps.global_shortcuts);
        assert_eq!(caps.idle_inhibit_mode, SkwirIdleInhibitMode::Disabled);
        assert!(caps.file_list_and_nav);
        assert!(caps.gpu_image_render);
        assert!(caps.video_preview);
        assert!(caps.internal_drag_drop_0046_0050);
        assert!(caps.nsh_host_event_bridge);
        assert!(caps.runtime_shaders_fallback);
    }

    #[test]
    fn standalone_macos_enables_desktop_host_and_prevent_idle_sleep_without_3d() {
        let caps = resolve_skwir_host_capabilities(
            SkwirHostProfile::Standalone,
            SkwirHostPlatform::Macos,
            true,
            false,
        );
        assert!(!caps.models_3d_enabled);
        assert!(caps.desktop_host_enabled);
        assert!(caps.platform_clipboard_files_enabled);
        assert!(caps.window_decorations);
        assert!(caps.system_menu);
        assert!(caps.tray_icon);
        assert!(caps.promised_files);
        assert_eq!(
            caps.idle_inhibit_mode,
            SkwirIdleInhibitMode::AppPreventIdleSleep
        );
        assert!(!caps.nsh_host_event_bridge);
    }

    #[test]
    fn clipboard_protocol_preserves_cut_references_and_change_count_ownership() {
        let mut st = SkwirHostState::default();
        assert_eq!(st.revision(), 0);
        assert!(st.view().capabilities.platform_clipboard_files_enabled);

        let payload = SkwirClipboardFilesPayload {
            paths: vec!["/Users/glow/Pictures/a%20b.png".into()],
            cut: true,
            others: vec!["sftp://nas/gallery/01.jpg".into()],
            references: vec!["file:///.file/id=6571367.12345".into()],
        };
        let eff = st.update(SkwirHostEvent::WriteClipboardFiles {
            change_count: 42,
            payload: payload.clone(),
        });
        assert_eq!(st.revision(), 1);
        assert_eq!(eff, vec![SkwirHostEffect::WritePlatformPasteboard { payload }]);
        assert_eq!(st.view().clipboard_owner, SkwirClipboardOwner::SelfOwned);
        assert!(st.view().clipboard_payload.cut);

        // Matching changeCount keeps self-owned cut flag & Finder reference intact.
        let ignored = st.update(SkwirHostEvent::ReadClipboardObserved {
            change_count: 42,
            payload: SkwirClipboardFilesPayload {
                paths: vec!["/Users/glow/Pictures/a%20b.png".into()],
                cut: false,
                others: vec![],
                references: vec![],
            },
        });
        assert!(ignored.is_empty());
        assert!(st.view().clipboard_payload.cut);
        assert_eq!(st.revision(), 1);

        // Clear with stale changeCount must NOT wipe active own clipboard.
        let stale_clear = st.update(SkwirHostEvent::ClearOwnClipboardFiles { change_count: 41 });
        assert!(stale_clear.is_empty());
        assert_eq!(st.view().clipboard_owner, SkwirClipboardOwner::SelfOwned);

        // Notify gone on matching changeCount emits ReportClipboardGone.
        let gone = st.update(SkwirHostEvent::NotifyClipboardFilesGone { change_count: 42 });
        assert_eq!(gone, vec![SkwirHostEffect::ReportClipboardGone { change_count: 42 }]);
        assert!(st.view().clipboard_gone_detected);

        // Matching clear resets to None.
        let cleared = st.update(SkwirHostEvent::ClearOwnClipboardFiles { change_count: 42 });
        assert_eq!(cleared, vec![SkwirHostEffect::ClearPlatformPasteboard]);
        assert_eq!(st.view().clipboard_owner, SkwirClipboardOwner::None);
        assert!(st.view().clipboard_payload.is_empty());
    }

    #[test]
    fn render_surface_enforces_gpui_native_vs_tsx_fallback_boundary() {
        let mut st = SkwirHostState::default();
        assert_eq!(st.view().render_surface, SkwirRenderSurface::TsxFallback);

        let eff = st.update(SkwirHostEvent::SetRuntimeAvailability {
            native_gpui_available: true,
            file_operations_enabled: true,
            suspended: false,
        });
        assert_eq!(
            eff,
            vec![SkwirHostEffect::SwitchRenderSurface {
                surface: SkwirRenderSurface::GpuiNative,
            }]
        );

        let fallback = st.update(SkwirHostEvent::SetRuntimeAvailability {
            native_gpui_available: true,
            file_operations_enabled: false,
            suspended: false,
        });
        assert_eq!(
            fallback,
            vec![SkwirHostEffect::SwitchRenderSurface {
                surface: SkwirRenderSurface::TsxFallback,
            }]
        );
    }
}
