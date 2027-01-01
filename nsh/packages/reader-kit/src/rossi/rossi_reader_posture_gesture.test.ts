import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  resolvePostureForWorkspaceChange,
  type InspectorTab,
  type ReaderPosture,
  type ReaderSessionSummary,
  type ReaderShellState,
} from "../posture";
import {
  ROSSI_ZOOM_DEFAULT,
  ROSSI_ZOOM_MAX,
  ROSSI_ZOOM_MIN,
  buildReaderDetailImagePayload,
  clampRossiPageIndex,
  clampRossiZoom,
  normalizeRossiRotationDeg,
  resolveRossiBottomBarLayout,
  resolveRossiTopBarLayout,
  resolveVisibleSpreadIndices,
  updateZoomPanIsolated,
  type RossiReaderIsolatedState,
} from "./rossi_reader_contract";

const ROSSI_DIR = resolve(import.meta.dir);
const readSrc = (name: string) => readFileSync(resolve(ROSSI_DIR, name), "utf8");
const readPostureSrc = () => readFileSync(resolve(ROSSI_DIR, "../posture.ts"), "utf8");

describe("reader posture state machine (posture.ts)", () => {
  const ALL_POSTURES: readonly ReaderPosture[] = [
    "docked",
    "focus",
    "mini_dock",
    "bar_only",
  ];

  test("yields docked to mini_dock when workspace requires wide split/fullscreen", () => {
    expect(resolvePostureForWorkspaceChange("docked", true)).toBe("mini_dock");
  });

  test("preserves non-docked postures when workspace requires wide layout", () => {
    expect(resolvePostureForWorkspaceChange("focus", true)).toBe("focus");
    expect(resolvePostureForWorkspaceChange("mini_dock", true)).toBe("mini_dock");
    expect(resolvePostureForWorkspaceChange("bar_only", true)).toBe("bar_only");
  });

  test("keeps current posture unchanged when wide workspace is not required (no implicit restore)", () => {
    for (const posture of ALL_POSTURES) {
      expect(resolvePostureForWorkspaceChange(posture, false)).toBe(posture);
    }
  });

  test("repeated workspace-wide triggers are idempotent after yielding", () => {
    const first = resolvePostureForWorkspaceChange("docked", true);
    const second = resolvePostureForWorkspaceChange(first, true);
    expect(first).toBe("mini_dock");
    expect(second).toBe("mini_dock");
  });

  test("ReaderShellState and InspectorTab contract fields match Wulfperl session stub", () => {
    const tabs: readonly InspectorTab[] = ["details", "render_params", "inline_ai"];
    const session: ReaderSessionSummary = {
      sessionId: "sess-01",
      mediaSourceId: "src-local",
      title: "Sample Manga",
      originLabel: "Skwir",
      currentPage: 3,
      totalPages: 24,
    };
    const state: ReaderShellState = {
      posture: "docked",
      inspectorOpen: true,
      activeInspectorTab: tabs[0],
      activeSession: session,
    };
    expect(state.posture).toBe("docked");
    expect(state.inspectorOpen).toBe(true);
    expect(state.activeInspectorTab).toBe("details");
    expect(state.activeSession?.currentPage).toBe(3);
    expect(state.activeSession?.totalPages).toBe(24);
  });

  test("posture.ts remains pure TS with zero NSH/DOM/FRB imports", () => {
    const src = readPostureSrc();
    expect(src).not.toMatch(/from\s+["']nsh["']/);
    expect(src).not.toMatch(/from\s+["']nsh-m3["']/);
    expect(src).not.toContain("document.");
    expect(src).not.toContain("window.");
    expect(src).not.toContain("flutter_rust_bridge");
  });
});

describe("gesture isolation & chrome coordination contract", () => {
  test("zoom/pan gesture sequence keeps chromeRevision immutable across gestures", () => {
    let state: RossiReaderIsolatedState = {
      pageIndex: 2,
      totalPages: 16,
      epoch: 1,
      transform: { zoom: ROSSI_ZOOM_DEFAULT, panX: 0, panY: 0, rotationDeg: 0 },
      chromeRevision: 5,
      transformRevision: 0,
    };

    const gestures = [
      { zoom: 1.5, panX: 12, panY: -8 },
      { zoom: 3.25, panX: -120, panY: 64 },
      { zoom: 0.1, panX: 0, panY: 0 },
      { zoom: 99, panX: Number.NaN, panY: Number.POSITIVE_INFINITY },
      { rotationDeg: -90 },
      { rotationDeg: 450 },
    ];

    for (const g of gestures) {
      state = updateZoomPanIsolated(state, g);
      expect(state.chromeRevision).toBe(5);
    }

    expect(state.transformRevision).toBe(gestures.length);
    expect(state.transform.zoom).toBe(ROSSI_ZOOM_MAX);
    expect(state.transform.panX).toBe(0);
    expect(state.transform.panY).toBe(0);
    expect(state.transform.rotationDeg).toBe(90);
  });

  test("zoom clamping and rotation normalization reject NaN/Infinity safely", () => {
    expect(clampRossiZoom(Number.NaN)).toBe(ROSSI_ZOOM_DEFAULT);
    expect(clampRossiZoom(Number.POSITIVE_INFINITY)).toBe(ROSSI_ZOOM_DEFAULT);
    expect(clampRossiZoom(ROSSI_ZOOM_MIN - 1)).toBe(ROSSI_ZOOM_MIN);
    expect(clampRossiZoom(ROSSI_ZOOM_MAX + 5)).toBe(ROSSI_ZOOM_MAX);
    expect(clampRossiZoom(1.256)).toBe(1.26);

    expect(normalizeRossiRotationDeg(Number.NaN)).toBe(0);
    expect(normalizeRossiRotationDeg(-1)).toBe(359);
    expect(normalizeRossiRotationDeg(360)).toBe(0);
    expect(normalizeRossiRotationDeg(270)).toBe(270);
  });

  test("page tap & double-page RTL spread gestures clamp indices cleanly", () => {
    expect(clampRossiPageIndex(Number.NaN, 12)).toBe(0);
    expect(clampRossiPageIndex(0, 0)).toBe(0);
    expect(clampRossiPageIndex(-5, 12)).toBe(0);
    expect(clampRossiPageIndex(12, 12)).toBe(11);

    expect(resolveVisibleSpreadIndices(0, 1, true, true)).toEqual([0]);
    expect(resolveVisibleSpreadIndices(1, 10, true, false)).toEqual([0, 1]);
    expect(resolveVisibleSpreadIndices(1, 10, true, true)).toEqual([1, 0]);
    expect(resolveVisibleSpreadIndices(9, 10, true, false)).toEqual([8, 9]);
    expect(resolveVisibleSpreadIndices(8, 9, true, true)).toEqual([8]);
  });

  test("top/bottom bar responsive layout handles edge widths consistently", () => {
    const mobileNoExt = resolveRossiTopBarLayout(390, false);
    const mobileBottom = resolveRossiBottomBarLayout(390, false);
    expect(mobileNoExt.isMobile).toBe(true);
    expect(mobileNoExt.rowCount).toBe(2);
    expect(mobileBottom.isCompact).toBe(true);
    expect(mobileBottom.moveSettingsToMoreMenu).toBe(false);

    const mobileExt = resolveRossiBottomBarLayout(390, true);
    expect(mobileExt.buttonSize).toBe(40);
    expect(mobileExt.moveSettingsToMoreMenu).toBe(true);

    const desktopSingle = resolveRossiTopBarLayout(1320, false);
    const desktopBottom = resolveRossiBottomBarLayout(1320, false);
    expect(desktopSingle.isSingleRow).toBe(true);
    expect(desktopBottom.fusedStripHeight).toBe(92);
    expect(desktopBottom.maxWidth).toBe(880);
  });

  test("image tap detail payload snapshots current gesture transform accurately", () => {
    const payload = buildReaderDetailImagePayload(
      { id: "pg-7", fileName: "007.avif", width: 1200, height: 1800 },
      7,
      20,
      { zoom: 2.25, panX: -30, panY: 45, rotationDeg: 180 },
    );
    expect(payload.id).toBe("pg-7");
    expect(payload.pageIndex).toBe(7);
    expect(payload.viewport).toEqual({
      pageIndex: 7,
      totalPages: 20,
      zoom: 2.25,
      panX: -30,
      panY: 45,
      rotationDeg: 180,
    });
  });
});

describe("static coordination audit: posture.ts vs Rossi chrome & surface", () => {
  test("documents current wiring boundary between RossiReaderView and chrome components", () => {
    const viewSrc = readSrc("RossiReaderView.tsx");
    const surfaceSrc = readSrc("RossiReaderSurface.tsx");
    const topSrc = readSrc("RossiReaderTopBar.tsx");
    const bottomSrc = readSrc("RossiReaderBottomBar.tsx");
    const indexSrc = readSrc("index.ts");

    // View toggles top & bottom bars together via chromeVisible signal.
    expect(viewSrc).toContain("const chromeVisible = signal(true);");
    expect(viewSrc).toContain("onToggleChrome={() => chromeVisible.update((v) => !v)}");

    // Surface resets panX/panY when zoom returns <= default and isolates signals.
    expect(surfaceSrc).toContain("if (clamped <= ROSSI_ZOOM_DEFAULT)");
    expect(surfaceSrc).toContain("panX.set(0);");
    expect(surfaceSrc).toContain("panY.set(0);");
    expect(surfaceSrc).toContain("onTransformChange?.(currentTransform())");

    // Top bar keeps mutually exclusive secondary panel and close action.
    expect(topSrc).toContain("props.onTogglePanel(props.activePanel === panel ? null : panel);");
    const topPanelSrc = readSrc("RossiReaderTopBarPanel.tsx");
    expect(topSrc).toContain("<RossiReaderTopBarPanel");
    expect(topPanelSrc).toContain("testID=\"rossi-topbar-panel-close-btn\"");

    // Bottom bar keeps safeAreaBottom padding floor and RTL strip mirroring.
    expect(bottomSrc).toContain("Math.max(10, props.safeAreaBottom ?? 0)");
    expect(bottomSrc).toContain("inverted={props.rtl}");

    // R65 closed-loop wiring assertions: posture.ts, epoch stale drop, vertical onPageChange,
    // deduplicated buildReaderDetailImagePayload, and viewport restore are all wired.
    expect(viewSrc).toContain("resolveChromeVisibilityForPosture");
    expect(viewSrc).toContain("isStalePrefetchResult");
    expect(viewSrc).toContain("buildReaderDetailImagePayload");
    expect(viewSrc).toContain("props.onPageChange?.(idx)");
    expect(surfaceSrc).toContain("restoredViewport");
    expect(indexSrc).toContain("posture");
    expect(indexSrc).toContain("RossiReaderWithDetail");
  });
});
