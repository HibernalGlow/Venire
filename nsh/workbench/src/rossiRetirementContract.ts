/**
 * Thin TypeScript contract mirroring `core/venire_state_core/src/domain/rossi_retirement.rs`
 * for `NSH-97` (single Rossi aggregate entry, legacy swimlane / standalone Rossi
 * retirement gates, and non-blocking deferred capabilities).
 *
 * Pure TypeScript: zero DOM, zero `node:*`, zero parallel business state.
 */

import {
  ROSSI_DEFAULT_TAB,
  ROSSI_WORKSPACE_ID,
  isHiddenLegacyBreezeWorkspace,
  normalizeRossiNavId,
} from "./rossiContract";

export type RetirementGateStatus = "to_do" | "in_progress" | "blocked" | "verified";

export type RetirementGateKey =
  | "nsh93_detail_and_reader"
  | "nsh94_operation_binding_and_nine_grid"
  | "nsh95_aggregator_workspace"
  | "nsh96_search_download_cloud_sync"
  | "shared_db_and_cloud_interop"
  | "breeze_server_excluded"
  | "legacy_object_box_excluded"
  | "fl_clash_gpl_excluded";

export type DeferredCapabilityKey =
  | "ocr_translation"
  | "onnx_super_resolution_and_color"
  | "video_page_libmpv";

export interface RossiEntryRoute {
  readonly workspaceId: string;
  readonly navRoute: string;
  readonly redirectedFromLegacyBreeze: boolean;
  readonly pluginId?: string;
  readonly fallbackApplied: boolean;
}

export interface DeferredCapabilityEntry {
  readonly taskId: string;
  readonly status: RetirementGateStatus;
  readonly fallbackBehavior: string;
  readonly nonBlocking: true;
}

export const PRESERVED_UPSTREAM_CRATES: readonly string[] = [
  "vendor/rossi/rust/breeze-core",
  "vendor/rossi/rust/rquickjs_playground",
  "vendor/rossi/rust/wulfperl",
  "vendor/rossi/rust/reader_engine",
  "vendor/rossi/rust/rosier_backend",
  "vendor/rossi/rust/operation_binding_core",
];

export const LEGACY_RETIREMENT_TARGETS: readonly string[] = [
  "flutter/packages/venire_swimlane",
  "flutter/modules/module_rossi",
];

export const EXCLUDED_GPL_PATHS: readonly string[] = [
  "vendor/rossi/lib/icons",
  "vendor/rossi/lib/widgets/navigation",
];

export function extractLegacyBreezePluginId(
  workspaceId: string | null | undefined,
): string | undefined {
  const trimmed = (workspaceId ?? "").trim();
  if (!isHiddenLegacyBreezeWorkspace(trimmed)) {
    return undefined;
  }
  const plugin = trimmed.slice("breeze.".length).trim();
  return plugin.length > 0 ? plugin : undefined;
}

export function resolveRossiEntryRoute(
  requestedWorkspaceId: string,
  requestedNavRoute: string,
  allowWulfperl = true,
): RossiEntryRoute {
  const trimmedWs = requestedWorkspaceId.trim();
  const redirected = isHiddenLegacyBreezeWorkspace(trimmedWs);
  const pluginId = redirected ? extractLegacyBreezePluginId(trimmedWs) : undefined;
  const workspaceId =
    redirected || trimmedWs.toLowerCase() === ROSSI_WORKSPACE_ID
      ? ROSSI_WORKSPACE_ID
      : trimmedWs;

  const navRoute = normalizeRossiNavId(requestedNavRoute, allowWulfperl);
  const trimmedNav = requestedNavRoute.trim();
  const fallbackApplied =
    navRoute === ROSSI_DEFAULT_TAB && trimmedNav !== ROSSI_DEFAULT_TAB;

  return {
    workspaceId,
    navRoute,
    redirectedFromLegacyBreeze: redirected,
    ...(pluginId ? { pluginId } : {}),
    fallbackApplied,
  };
}

export function canRemoveLegacyEntries(
  keepStandaloneOverride: boolean,
  gates: Readonly<Record<RetirementGateKey, RetirementGateStatus>>,
): boolean {
  if (keepStandaloneOverride) {
    return false;
  }
  return Object.values(gates).every((status) => status === "verified");
}
