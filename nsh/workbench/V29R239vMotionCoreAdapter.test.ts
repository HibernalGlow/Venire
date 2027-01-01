/**
 * [V29-R239V-HEL-FEAT-MOTION] Rust Core <-> TSX motion adapter contract tests.
 * Verifies:
 * - Serializable `MotionConfigSnapshot` schema parity across all 12 roles
 * - 4 interaction domains: page switch, list item, detail transition, bubble/popover
 * - GPU redline guardrails (`allowBackdropBlur: false`, `allowOffscreenPass: false`, compositor-only)
 * - Invisible animation pausing (`visible: false` -> `{}`)
 */

import { describe, expect, test } from "nsh/test";
import {
  ALL_VENIRE_MOTION_ROLES,
  MOTION_CONFIG_SCHEMA_VERSION,
  buildVisibilityAwareMotionStyle,
  diffMotionSnapshots,
  exportMotionConfigSnapshot,
  getMotionGpuBudget,
  isMotionGpuBudgetSafe,
  mapCoreRoleToTransitionStyle,
  parseMotionConfigSnapshot,
  sanitizeCompositorProperties,
} from "../packages/venire-ui/src/components/expressive/motion_core_adapter";

describe("[V29-R239V-HEL-FEAT-MOTION] Motion Core Adapter", () => {
  test("exports complete serializable snapshot with GPU redlines enforced", () => {
    const rich = exportMotionConfigSnapshot("rich", false);
    expect(rich.schemaVersion).toBe(MOTION_CONFIG_SCHEMA_VERSION);
    expect(rich.effectiveTier).toBe("rich");
    expect(rich.roles.length).toBe(ALL_VENIRE_MOTION_ROLES.length);
    expect(isMotionGpuBudgetSafe(rich.gpuBudget)).toBe(true);
    expect(rich.gpuBudget.allowBackdropBlur).toBe(false);
    expect(rich.gpuBudget.allowOffscreenPass).toBe(false);
    expect(rich.gpuBudget.pauseWhenInvisible).toBe(true);
    expect(rich.gpuBudget.preferCompositorOnly).toBe(true);
    expect(rich.gpuBudget.maxConcurrentSprings).toBe(16);

    const parsed = parseMotionConfigSnapshot(JSON.stringify(rich));
    expect(parsed).not.toBeNull();
    expect(diffMotionSnapshots(parsed!, rich)).toEqual([]);
  });

  test("rejects unsafe GPU budgets that enable blur or offscreen passes", () => {
    const unsafe = {
      ...exportMotionConfigSnapshot("rich", false),
      gpuBudget: {
        ...getMotionGpuBudget("rich"),
        allowBackdropBlur: true,
      },
    };
    expect(isMotionGpuBudgetSafe(unsafe.gpuBudget)).toBe(false);
    expect(parseMotionConfigSnapshot(JSON.stringify(unsafe))).toBeNull();
  });

  test("sanitizes non-compositor properties and pauses invisible animations", () => {
    expect(sanitizeCompositorProperties("opacity, filter, backdrop-filter, transform")).toBe(
      "opacity, transform",
    );
    expect(sanitizeCompositorProperties("box-shadow, filter")).toBe("opacity");

    const paused = buildVisibilityAwareMotionStyle(
      "navWorkspace",
      "rich",
      false,
      "opacity, transform, filter",
    );
    expect(paused).toEqual({});

    const active = buildVisibilityAwareMotionStyle(
      "navWorkspace",
      "rich",
      true,
      "opacity, transform, filter",
    );
    expect(active.transitionProperty).toBe("opacity, transform");
    expect(active.transitionDuration).toBe("300ms");
  });

  test("covers page switch, list item, detail transition, and bubble/popover roles", () => {
    const rich = exportMotionConfigSnapshot("rich", false);
    const listSpec = rich.roles.find((r) => r.role === "listItem")!;
    const detailSpec = rich.roles.find((r) => r.role === "mediaStage")!;
    const bubbleSpec = rich.roles.find((r) => r.role === "overlayPopover")!;
    const pageSpec = rich.roles.find((r) => r.role === "navWorkspace")!;

    expect(pageSpec.m3Token).toBe("slowSpatial");
    expect(listSpec.m3Token).toBe("defaultSpatial");
    expect(detailSpec.m3Token).toBe("slowSpatial");
    expect(bubbleSpec.m3Token).toBe("fastSpatial");

    expect(mapCoreRoleToTransitionStyle(pageSpec, "opacity, transform", { visible: true }).transitionDuration).toBe("300ms");
    expect(mapCoreRoleToTransitionStyle(listSpec, "opacity, transform", { visible: true }).transitionDuration).toBe("240ms");
    expect(mapCoreRoleToTransitionStyle(detailSpec, "opacity, transform", { visible: true }).transitionDuration).toBe("300ms");
    expect(mapCoreRoleToTransitionStyle(bubbleSpec, "opacity, transform", { visible: true }).transitionDuration).toBe("160ms");

    const off = exportMotionConfigSnapshot("rich", true);
    expect(off.effectiveTier).toBe("off");
    expect(off.gpuBudget.maxConcurrentSprings).toBe(0);
    for (const r of off.roles) {
      expect(mapCoreRoleToTransitionStyle(r, "opacity, transform", { visible: true })).toEqual({});
    }
  });
});
