//! Pure, framework-agnostic Crux state slice for Rossi aggregator entry routing,
//! swimlane / standalone Rossi retirement gating, and deferred capability tracking (`NSH-97`).
//!
//! Zero UI dependencies, zero I/O, deterministic & unit-testable.
//! Revision increments monotonically on every accepted state transition.

use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

use crate::revision::{Revisioned, StateError};

pub const ROSSI_AGGREGATE_WORKSPACE_ID: &str = "rossi";
pub const ROSSI_DEFAULT_NAV_ROUTE: &str = "rossi:discover";

pub const PRESERVED_UPSTREAM_CRATES: &[&str] = &[
    "vendor/rossi/rust/breeze-core",
    "vendor/rossi/rust/rquickjs_playground",
    "vendor/rossi/rust/wulfperl",
    "vendor/rossi/rust/reader_engine",
    "vendor/rossi/rust/rosier_backend",
    "vendor/rossi/rust/operation_binding_core",
];

pub const LEGACY_RETIREMENT_TARGETS: &[&str] = &[
    "flutter/packages/venire_swimlane",
    "flutter/modules/module_rossi",
];

pub const EXCLUDED_GPL_PATHS: &[&str] = &[
    "vendor/rossi/lib/icons",
    "vendor/rossi/lib/widgets/navigation",
];

/// Returns true for legacy per-plugin `breeze.*` workspace IDs that must not be
/// pinned as standalone workspaces (User Decision #2).
pub fn is_hidden_legacy_breeze_workspace(workspace_id: &str) -> bool {
    workspace_id.trim().to_ascii_lowercase().starts_with("breeze.")
}

/// Extracts the internal plugin ID when given a legacy `breeze.<plugin>` workspace ID.
pub fn extract_legacy_breeze_plugin_id(workspace_id: &str) -> Option<String> {
    let trimmed = workspace_id.trim();
    let lower = trimmed.to_ascii_lowercase();
    if let Some(rest) = lower.strip_prefix("breeze.") {
        let plugin = trimmed[7..].trim();
        if !plugin.is_empty() && !rest.trim().is_empty() {
            return Some(plugin.to_string());
        }
    }
    None
}

/// Result of routing a requested workspace/nav entry through the single Rossi aggregator gate.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct RossiEntryRoute {
    pub workspace_id: String,
    pub nav_route: String,
    pub redirected_from_legacy_breeze: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub plugin_id: Option<String>,
    pub fallback_applied: bool,
}

pub fn normalize_rossi_nav_route(raw: &str, allow_wulfperl: bool) -> (String, bool) {
    let trimmed = raw.trim();
    if trimmed == "wulfperl" {
        return if allow_wulfperl {
            ("wulfperl".to_string(), false)
        } else {
            (ROSSI_DEFAULT_NAV_ROUTE.to_string(), true)
        };
    }
    match trimmed {
        "rossi:discover" | "rossi:search" | "rossi:updates" | "rossi:bookshelf"
        | "rossi:plugins" | "downloads" | "settings" => (trimmed.to_string(), false),
        _ => (ROSSI_DEFAULT_NAV_ROUTE.to_string(), true),
    }
}

/// Routes a workspace + nav request through the single `rossi` aggregate hub.
/// Legacy `breeze.<plugin>` workspace IDs are redirected to `rossi` while
/// preserving `plugin_id` as an internal source identity.
pub fn resolve_rossi_entry_route(
    requested_workspace_id: &str,
    requested_nav_route: &str,
    allow_wulfperl: bool,
) -> RossiEntryRoute {
    let trimmed_ws = requested_workspace_id.trim();
    let (workspace_id, redirected_from_legacy_breeze, plugin_id) =
        if is_hidden_legacy_breeze_workspace(trimmed_ws) {
            (
                ROSSI_AGGREGATE_WORKSPACE_ID.to_string(),
                true,
                extract_legacy_breeze_plugin_id(trimmed_ws),
            )
        } else if trimmed_ws.eq_ignore_ascii_case(ROSSI_AGGREGATE_WORKSPACE_ID) {
            (ROSSI_AGGREGATE_WORKSPACE_ID.to_string(), false, None)
        } else {
            (trimmed_ws.to_string(), false, None)
        };

    let (nav_route, fallback_applied) =
        normalize_rossi_nav_route(requested_nav_route, allow_wulfperl);

    RossiEntryRoute {
        workspace_id,
        nav_route,
        redirected_from_legacy_breeze,
        plugin_id,
        fallback_applied,
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum GateStatus {
    ToDo,
    InProgress,
    Blocked,
    Verified,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum RetirementGateKey {
    Nsh93DetailAndReader,
    Nsh94OperationBindingAndNineGrid,
    Nsh95AggregatorWorkspace,
    Nsh96SearchDownloadCloudSync,
    SharedDbAndCloudInterop,
    BreezeServerExcluded,
    LegacyObjectBoxExcluded,
    FlClashGplExcluded,
}

impl RetirementGateKey {
    pub const ALL: &'static [RetirementGateKey] = &[
        Self::Nsh93DetailAndReader,
        Self::Nsh94OperationBindingAndNineGrid,
        Self::Nsh95AggregatorWorkspace,
        Self::Nsh96SearchDownloadCloudSync,
        Self::SharedDbAndCloudInterop,
        Self::BreezeServerExcluded,
        Self::LegacyObjectBoxExcluded,
        Self::FlClashGplExcluded,
    ];
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum DeferredCapabilityKey {
    OcrTranslation,
    OnnxSuperResolutionAndColor,
    VideoPageLibmpv,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct DeferredCapabilityEntry {
    pub task_id: String,
    pub status: GateStatus,
    pub fallback_behavior: String,
    pub non_blocking: bool,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct RossiRetirementModel {
    pub keep_standalone_override: bool,
    pub active_route: RossiEntryRoute,
    pub gates: BTreeMap<RetirementGateKey, GateStatus>,
    pub deferred: BTreeMap<DeferredCapabilityKey, DeferredCapabilityEntry>,
    pub revision: u64,
}

impl Default for RossiRetirementModel {
    fn default() -> Self {
        let mut gates = BTreeMap::new();
        gates.insert(RetirementGateKey::Nsh93DetailAndReader, GateStatus::InProgress);
        gates.insert(
            RetirementGateKey::Nsh94OperationBindingAndNineGrid,
            GateStatus::InProgress,
        );
        gates.insert(
            RetirementGateKey::Nsh95AggregatorWorkspace,
            GateStatus::InProgress,
        );
        gates.insert(
            RetirementGateKey::Nsh96SearchDownloadCloudSync,
            GateStatus::InProgress,
        );
        gates.insert(RetirementGateKey::SharedDbAndCloudInterop, GateStatus::Blocked);
        gates.insert(RetirementGateKey::BreezeServerExcluded, GateStatus::Verified);
        gates.insert(RetirementGateKey::LegacyObjectBoxExcluded, GateStatus::Verified);
        gates.insert(RetirementGateKey::FlClashGplExcluded, GateStatus::Verified);

        let mut deferred = BTreeMap::new();
        deferred.insert(
            DeferredCapabilityKey::OcrTranslation,
            DeferredCapabilityEntry {
                task_id: "NSH-98".to_string(),
                status: GateStatus::InProgress,
                fallback_behavior: "keep_original_image".to_string(),
                non_blocking: true,
            },
        );
        deferred.insert(
            DeferredCapabilityKey::OnnxSuperResolutionAndColor,
            DeferredCapabilityEntry {
                task_id: "NSH-99".to_string(),
                status: GateStatus::InProgress,
                fallback_behavior: "keep_original_image".to_string(),
                non_blocking: true,
            },
        );
        deferred.insert(
            DeferredCapabilityKey::VideoPageLibmpv,
            DeferredCapabilityEntry {
                task_id: "NSH-100".to_string(),
                status: GateStatus::ToDo,
                fallback_behavior: "libmpv_unavailable_fallback".to_string(),
                non_blocking: true,
            },
        );

        Self {
            // Mirrors backlog/tasks/nsh-97 2026-12-31 联调记录: retain standalone entry until cleared.
            keep_standalone_override: true,
            active_route: resolve_rossi_entry_route(
                ROSSI_AGGREGATE_WORKSPACE_ID,
                ROSSI_DEFAULT_NAV_ROUTE,
                true,
            ),
            gates,
            deferred,
            revision: 0,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "op", rename_all = "snake_case")]
pub enum RossiRetirementEvent {
    RouteEntry {
        workspace_id: String,
        nav_route: String,
        allow_wulfperl: bool,
    },
    SetGateStatus {
        gate: RetirementGateKey,
        status: GateStatus,
    },
    SetKeepStandaloneOverride {
        keep: bool,
    },
    UpdateDeferredCapability {
        capability: DeferredCapabilityKey,
        status: GateStatus,
    },
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum RossiRetirementEffect {
    NavigateToAggregateEntry {
        route: RossiEntryRoute,
    },
    EmitRetirementReadinessChanged {
        can_remove_legacy_entries: bool,
        blocking_gates: Vec<RetirementGateKey>,
    },
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct RossiRetirementViewModel {
    pub active_route: RossiEntryRoute,
    pub keep_standalone_override: bool,
    pub can_remove_legacy_entries: bool,
    pub blocking_gates: Vec<RetirementGateKey>,
    pub verified_gate_count: usize,
    pub total_gate_count: usize,
    pub deferred_capabilities: BTreeMap<DeferredCapabilityKey, DeferredCapabilityEntry>,
    pub legacy_retirement_targets: Vec<String>,
    pub preserved_upstream_crates: Vec<String>,
    pub excluded_gpl_paths: Vec<String>,
}

impl RossiRetirementModel {
    pub fn blocking_gates(&self) -> Vec<RetirementGateKey> {
        RetirementGateKey::ALL
            .iter()
            .copied()
            .filter(|key| self.gates.get(key).copied() != Some(GateStatus::Verified))
            .collect()
    }

    pub fn can_remove_legacy_entries(&self) -> bool {
        !self.keep_standalone_override && self.blocking_gates().is_empty()
    }

    pub fn view_model(&self) -> Revisioned<RossiRetirementViewModel> {
        let blocking = self.blocking_gates();
        let total = RetirementGateKey::ALL.len();
        Revisioned::new(
            self.revision,
            RossiRetirementViewModel {
                active_route: self.active_route.clone(),
                keep_standalone_override: self.keep_standalone_override,
                can_remove_legacy_entries: !self.keep_standalone_override && blocking.is_empty(),
                blocking_gates: blocking.clone(),
                verified_gate_count: total.saturating_sub(blocking.len()),
                total_gate_count: total,
                deferred_capabilities: self.deferred.clone(),
                legacy_retirement_targets: LEGACY_RETIREMENT_TARGETS
                    .iter()
                    .map(|s| (*s).to_string())
                    .collect(),
                preserved_upstream_crates: PRESERVED_UPSTREAM_CRATES
                    .iter()
                    .map(|s| (*s).to_string())
                    .collect(),
                excluded_gpl_paths: EXCLUDED_GPL_PATHS
                    .iter()
                    .map(|s| (*s).to_string())
                    .collect(),
            },
        )
    }

    pub fn update(
        &mut self,
        event: RossiRetirementEvent,
    ) -> Result<Vec<RossiRetirementEffect>, StateError> {
        match event {
            RossiRetirementEvent::RouteEntry {
                workspace_id,
                nav_route,
                allow_wulfperl,
            } => {
                if workspace_id.trim().is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "workspace_id".to_string(),
                    });
                }
                let next_route =
                    resolve_rossi_entry_route(&workspace_id, &nav_route, allow_wulfperl);
                if next_route == self.active_route {
                    return Ok(Vec::new());
                }
                self.active_route = next_route.clone();
                self.revision = self.revision.saturating_add(1);
                Ok(vec![RossiRetirementEffect::NavigateToAggregateEntry {
                    route: next_route,
                }])
            }
            RossiRetirementEvent::SetGateStatus { gate, status } => {
                if self.gates.get(&gate).copied() == Some(status) {
                    return Ok(Vec::new());
                }
                let prev_ready = self.can_remove_legacy_entries();
                self.gates.insert(gate, status);
                self.revision = self.revision.saturating_add(1);
                let next_ready = self.can_remove_legacy_entries();
                if prev_ready != next_ready {
                    Ok(vec![RossiRetirementEffect::EmitRetirementReadinessChanged {
                        can_remove_legacy_entries: next_ready,
                        blocking_gates: self.blocking_gates(),
                    }])
                } else {
                    Ok(Vec::new())
                }
            }
            RossiRetirementEvent::SetKeepStandaloneOverride { keep } => {
                if self.keep_standalone_override == keep {
                    return Ok(Vec::new());
                }
                let prev_ready = self.can_remove_legacy_entries();
                self.keep_standalone_override = keep;
                self.revision = self.revision.saturating_add(1);
                let next_ready = self.can_remove_legacy_entries();
                if prev_ready != next_ready {
                    Ok(vec![RossiRetirementEffect::EmitRetirementReadinessChanged {
                        can_remove_legacy_entries: next_ready,
                        blocking_gates: self.blocking_gates(),
                    }])
                } else {
                    Ok(Vec::new())
                }
            }
            RossiRetirementEvent::UpdateDeferredCapability { capability, status } => {
                let entry = self
                    .deferred
                    .get_mut(&capability)
                    .ok_or_else(|| StateError::InvalidValue {
                        field: "capability".to_string(),
                        reason: "unknown deferred capability".to_string(),
                    })?;
                if entry.status == status {
                    return Ok(Vec::new());
                }
                entry.status = status;
                self.revision = self.revision.saturating_add(1);
                Ok(Vec::new())
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn redirects_legacy_breeze_workspace_to_single_rossi_aggregate() {
        let mut model = RossiRetirementModel::default();
        assert_eq!(model.revision, 0);

        let fx = model
            .update(RossiRetirementEvent::RouteEntry {
                workspace_id: "breeze.jmcomic".to_string(),
                nav_route: "rossi:search".to_string(),
                allow_wulfperl: true,
            })
            .unwrap();
        assert_eq!(model.revision, 1);
        assert_eq!(model.active_route.workspace_id, "rossi");
        assert!(model.active_route.redirected_from_legacy_breeze);
        assert_eq!(model.active_route.plugin_id.as_deref(), Some("jmcomic"));
        assert_eq!(model.active_route.nav_route, "rossi:search");
        assert!(!model.active_route.fallback_applied);
        assert_eq!(fx.len(), 1);

        // Disabling wulfperl falls back to rossi:discover
        model
            .update(RossiRetirementEvent::RouteEntry {
                workspace_id: "rossi".to_string(),
                nav_route: "wulfperl".to_string(),
                allow_wulfperl: false,
            })
            .unwrap();
        assert_eq!(model.revision, 2);
        assert_eq!(model.active_route.nav_route, "rossi:discover");
        assert!(model.active_route.fallback_applied);

        // Empty workspace keeps revision atomic
        let err = model.update(RossiRetirementEvent::RouteEntry {
            workspace_id: "   ".to_string(),
            nav_route: "rossi:discover".to_string(),
            allow_wulfperl: true,
        });
        assert!(err.is_err());
        assert_eq!(model.revision, 2);
    }

    #[test]
    fn keep_standalone_override_and_prerequisites_gate_retirement() {
        let mut model = RossiRetirementModel::default();
        assert!(!model.can_remove_legacy_entries());
        assert_eq!(model.blocking_gates().len(), 5);

        for gate in [
            RetirementGateKey::Nsh93DetailAndReader,
            RetirementGateKey::Nsh94OperationBindingAndNineGrid,
            RetirementGateKey::Nsh95AggregatorWorkspace,
            RetirementGateKey::Nsh96SearchDownloadCloudSync,
            RetirementGateKey::SharedDbAndCloudInterop,
        ] {
            model
                .update(RossiRetirementEvent::SetGateStatus {
                    gate,
                    status: GateStatus::Verified,
                })
                .unwrap();
        }

        // Still blocked while keep_standalone_override is true
        assert!(model.blocking_gates().is_empty());
        assert!(!model.can_remove_legacy_entries());

        let fx = model
            .update(RossiRetirementEvent::SetKeepStandaloneOverride { keep: false })
            .unwrap();
        assert!(model.can_remove_legacy_entries());
        assert!(matches!(
            fx.as_slice(),
            [RossiRetirementEffect::EmitRetirementReadinessChanged {
                can_remove_legacy_entries: true,
                ..
            }]
        ));
    }

    #[test]
    fn deferred_capabilities_stay_non_blocking_and_track_updates() {
        let mut model = RossiRetirementModel::default();
        let vm = model.view_model();
        assert_eq!(vm.data.deferred_capabilities.len(), 3);
        assert!(vm.data.deferred_capabilities.values().all(|c| c.non_blocking));
        assert_eq!(vm.data.preserved_upstream_crates.len(), 6);
        assert_eq!(vm.data.excluded_gpl_paths.len(), 2);

        model
            .update(RossiRetirementEvent::UpdateDeferredCapability {
                capability: DeferredCapabilityKey::OcrTranslation,
                status: GateStatus::Verified,
            })
            .unwrap();
        assert_eq!(model.revision, 1);
        assert_eq!(
            model.deferred[&DeferredCapabilityKey::OcrTranslation].status,
            GateStatus::Verified
        );
        // Deferred items do not flip legacy retirement readiness
        assert!(!model.can_remove_legacy_entries());
    }
}
