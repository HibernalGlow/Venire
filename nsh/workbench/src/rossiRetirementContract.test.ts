import { describe, expect, test } from "bun:test";
import {
  EXCLUDED_GPL_PATHS,
  LEGACY_RETIREMENT_TARGETS,
  PRESERVED_UPSTREAM_CRATES,
  canRemoveLegacyEntries,
  extractLegacyBreezePluginId,
  resolveRossiEntryRoute,
  type RetirementGateKey,
  type RetirementGateStatus,
} from "./rossiRetirementContract";

describe("Rossi retirement & single-entry contract (NSH-97)", () => {
  test("redirects legacy breeze.* workspaces to single rossi hub while preserving plugin id", () => {
    expect(extractLegacyBreezePluginId("breeze.jmcomic")).toBe("jmcomic");
    expect(extractLegacyBreezePluginId("rossi")).toBeUndefined();

    const route = resolveRossiEntryRoute("breeze.jmcomic", "rossi:search", true);
    expect(route).toEqual({
      workspaceId: "rossi",
      navRoute: "rossi:search",
      redirectedFromLegacyBreeze: true,
      pluginId: "jmcomic",
      fallbackApplied: false,
    });
  });

  test("falls back to rossi:discover when wulfperl is disabled or route is unknown", () => {
    const noSkwir = resolveRossiEntryRoute("rossi", "wulfperl", false);
    expect(noSkwir.navRoute).toBe("rossi:discover");
    expect(noSkwir.fallbackApplied).toBe(true);

    const unknown = resolveRossiEntryRoute("rossi", "legacy:swimlane", true);
    expect(unknown.navRoute).toBe("rossi:discover");
    expect(unknown.fallbackApplied).toBe(true);
  });

  test("gates physical legacy removal behind keepStandaloneOverride and all verified gates", () => {
    const allVerified: Record<RetirementGateKey, RetirementGateStatus> = {
      nsh93_detail_and_reader: "verified",
      nsh94_operation_binding_and_nine_grid: "verified",
      nsh95_aggregator_workspace: "verified",
      nsh96_search_download_cloud_sync: "verified",
      shared_db_and_cloud_interop: "verified",
      breeze_server_excluded: "verified",
      legacy_object_box_excluded: "verified",
      fl_clash_gpl_excluded: "verified",
    };

    expect(canRemoveLegacyEntries(true, allVerified)).toBe(false);
    expect(canRemoveLegacyEntries(false, allVerified)).toBe(true);

    const pending = {
      ...allVerified,
      nsh96_search_download_cloud_sync: "in_progress" as const,
    };
    expect(canRemoveLegacyEntries(false, pending)).toBe(false);
  });

  test("tracks exact upstream retention, retirement targets, and GPL exclusion paths", () => {
    expect(PRESERVED_UPSTREAM_CRATES.length).toBe(6);
    expect(LEGACY_RETIREMENT_TARGETS).toEqual([
      "flutter/packages/venire_swimlane",
      "flutter/modules/module_rossi",
    ]);
    expect(EXCLUDED_GPL_PATHS).toEqual([
      "vendor/rossi/lib/icons",
      "vendor/rossi/lib/widgets/navigation",
    ]);
  });
});
