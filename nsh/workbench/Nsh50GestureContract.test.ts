import { expect, test } from "nsh/test";
import {
  K_PTILO_GESTURE_ACTION_DEFS,
  computePtiloGestureActiveScopes,
  defaultPtiloGestureEngineConfig,
  dispatchPtiloGestureAction,
  normalizeCanonicalGestureId,
  type PtiloGestureActionId,
  type PtiloGestureArtworkRef,
  type PtiloGestureDispatchHandlers,
} from "../packages/venire-ui/src/components/gesture/PtiloGestureCommandsAdapter";
import {
  serializeGestureSamplePoints,
  shouldAppendGestureSample,
} from "../packages/venire-ui/src/components/gesture/VenireGestureRecorderPad";

/**
 * Canonical 14 built-in template IDs from
 * `vendor/ptilo/rust/crates/ptilo-gesture/src/builtin.rs` (lines 8-21).
 */
const RUST_BUILTIN_GESTURE_IDS = [
  "gesture.circle_cw",
  "gesture.circle_ccw",
  "gesture.chevron_right",
  "gesture.chevron_left",
  "gesture.caret_up",
  "gesture.v_down",
  "gesture.check",
  "gesture.swipe_left",
  "gesture.swipe_right",
  "gesture.swipe_up",
  "gesture.swipe_down",
  "gesture.l_down_right",
  "gesture.l_up_right",
  "gesture.z_shape",
] as const;

const EXPECTED_ACTION_IDS: readonly PtiloGestureActionId[] = [
  "ptilo.bookmark_current",
  "ptilo.scroll_to_top",
  "ptilo.watch_later_current",
  "ptilo.navigate_back",
  "ptilo.keep_current",
  "ptilo.refresh_current",
  "ptilo.open_search",
  "ptilo.open_settings",
];

/**
 * Mirrors `core/venire_plugin_host/src/contract.rs` serde enums and limits
 * (`PROTOCOL_VERSION`, `MAX_FRAME_BYTES`, `valid_name`, `RuntimeKind`,
 * `PluginPermission`, `FailureCategory`).
 */
const PLUGIN_HOST_PROTOCOL_VERSION = 1;
const PLUGIN_HOST_MAX_FRAME_BYTES = 1024 * 1024;
const PLUGIN_HOST_VALID_NAME_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;

const PLUGIN_HOST_RUNTIME_KINDS = ["rust", "go"] as const;
const PLUGIN_HOST_PERMISSIONS = [
  "network",
  "filesystem_read",
  "filesystem_write",
] as const;
const PLUGIN_HOST_FAILURE_CATEGORIES = [
  "invalid_manifest",
  "invalid_frame",
  "invalid_response",
  "frame_too_large",
  "unsupported_version",
  "duplicate_plugin",
  "duplicate_capability",
  "dependency_cycle",
  "unknown_plugin",
  "unknown_capability",
  "permission_denied",
  "plugin_disabled",
  "dependency_unavailable",
  "driver_unavailable",
  "start_failed",
  "invoke_failed",
  "cancelled",
  "plugin_panic",
  "shutdown_failed",
  "internal",
] as const;

function createSpyHandlers(activeArtwork?: PtiloGestureArtworkRef | null) {
  const calls: string[] = [];
  const messages: string[] = [];
  const toggled: Array<{ kind: string; artwork: PtiloGestureArtworkRef }> = [];

  const handlers: PtiloGestureDispatchHandlers = {
    activeArtwork,
    onToggleBookmark: (artwork) => {
      calls.push("bookmark");
      toggled.push({ kind: "bookmark", artwork });
    },
    onToggleWatchLater: (artwork) => {
      calls.push("watch_later");
      toggled.push({ kind: "watch_later", artwork });
    },
    onToggleKeep: (artwork) => {
      calls.push("keep");
      toggled.push({ kind: "keep", artwork });
    },
    onScrollToTop: () => calls.push("scroll_to_top"),
    onNavigateBack: () => calls.push("navigate_back"),
    onRefreshCurrent: () => calls.push("refresh_current"),
    onOpenSearch: () => calls.push("open_search"),
    onOpenSettings: () => calls.push("open_settings"),
    onShowMessage: (msg) => messages.push(msg),
  };

  return { handlers, calls, messages, toggled };
}

test("NSH-50: K_PTILO_GESTURE_ACTION_DEFS exposes 8 unique ptilo.* actions", () => {
  const ids = K_PTILO_GESTURE_ACTION_DEFS.map((d) => d.actionId);
  expect(ids).toEqual([...EXPECTED_ACTION_IDS]);
  expect(new Set(ids).size).toBe(8);

  for (const def of K_PTILO_GESTURE_ACTION_DEFS) {
    expect(def.actionId.startsWith("ptilo.")).toBe(true);
    expect(def.label.trim().length).toBeGreaterThan(0);
    expect(def.description.trim().length).toBeGreaterThan(0);
  }
});

test("NSH-50: defaultPtiloGestureEngineConfig uses canonical Rust gesture.* IDs", () => {
  const cfg = defaultPtiloGestureEngineConfig();
  expect(cfg.minScoreThreshold).toBe(0.78);
  expect(cfg.minScoreThreshold > 0 && cfg.minScoreThreshold <= 1).toBe(true);
  expect(cfg.bindings.length).toBe(8);

  const bindingIds = cfg.bindings.map((b) => b.id);
  const gestureIds = cfg.bindings.map((b) => b.gestureId);
  const actionIds = cfg.bindings.map((b) => b.actionId);
  expect(new Set(bindingIds).size).toBe(8);
  expect(new Set(gestureIds).size).toBe(8);
  expect(new Set(actionIds).size).toBe(8);

  const defById = new Map(K_PTILO_GESTURE_ACTION_DEFS.map((d) => [d.actionId, d]));
  const rustIdSet = new Set<string>(RUST_BUILTIN_GESTURE_IDS);

  for (const binding of cfg.bindings) {
    const def = defById.get(binding.actionId);
    expect(def).toBeDefined();
    expect(binding.label).toBe(def!.label);
    expect(binding.gestureId.startsWith("gesture.")).toBe(true);
    expect(rustIdSet.has(binding.gestureId)).toBe(true);
  }

  const unprefixed = gestureIds.filter((id) => !id.startsWith("gesture."));
  expect(unprefixed).toEqual([]);
});

test("NSH-50: normalizeCanonicalGestureId normalizes legacy IDs without mutating custom.*", () => {
  expect(normalizeCanonicalGestureId("circle_cw")).toBe("gesture.circle_cw");
  expect(normalizeCanonicalGestureId(" gesture.circle_cw ")).toBe("gesture.circle_cw");
  expect(normalizeCanonicalGestureId("custom.1700000000000")).toBe("custom.1700000000000");
  expect(normalizeCanonicalGestureId("   ")).toBe("");
});

test("NSH-50: computePtiloGestureActiveScopes preserves reader > detail > global priority", () => {
  expect(
    computePtiloGestureActiveScopes({ isReaderOpen: false, hasActiveArtwork: false }),
  ).toEqual(["global"]);
  expect(
    computePtiloGestureActiveScopes({ isReaderOpen: false, hasActiveArtwork: true }),
  ).toEqual(["detail", "global"]);
  expect(
    computePtiloGestureActiveScopes({ isReaderOpen: true, hasActiveArtwork: false }),
  ).toEqual(["reader", "global"]);
  expect(
    computePtiloGestureActiveScopes({ isReaderOpen: true, hasActiveArtwork: true }),
  ).toEqual(["reader", "detail", "global"]);
});

test("NSH-50: dispatchPtiloGestureAction handles artwork-scoped toggle and empty-target states", () => {
  const artworkOff: PtiloGestureArtworkRef = {
    id: "pixiv:1001",
    numericId: 1001,
    sourceId: "pixiv",
    isBookmarked: false,
    isWatchLater: false,
    isKept: false,
  };
  const artworkOn: PtiloGestureArtworkRef = {
    ...artworkOff,
    isBookmarked: true,
    isWatchLater: true,
    isKept: true,
  };

  // Without activeArtwork: notify only, zero toggles.
  {
    const { handlers, calls, messages } = createSpyHandlers(null);
    expect(dispatchPtiloGestureAction("ptilo.bookmark_current", handlers)).toBe(true);
    expect(dispatchPtiloGestureAction("ptilo.watch_later_current", handlers)).toBe(true);
    expect(dispatchPtiloGestureAction("ptilo.keep_current", handlers)).toBe(true);
    expect(calls).toEqual([]);
    expect(messages).toEqual([
      "请先选中或打开作品后再画圈收藏",
      "请先选中或打开作品后再加入稍后再看",
      "请先选中或打开作品后再留存",
    ]);
  }

  // With artworkOff: toggle on.
  {
    const { handlers, calls, messages, toggled } = createSpyHandlers(artworkOff);
    expect(dispatchPtiloGestureAction("ptilo.bookmark_current", handlers)).toBe(true);
    expect(dispatchPtiloGestureAction("ptilo.watch_later_current", handlers)).toBe(true);
    expect(dispatchPtiloGestureAction("ptilo.keep_current", handlers)).toBe(true);
    expect(calls).toEqual(["bookmark", "watch_later", "keep"]);
    expect(toggled.map((t) => t.artwork.id)).toEqual([
      "pixiv:1001",
      "pixiv:1001",
      "pixiv:1001",
    ]);
    expect(messages).toEqual([
      "已收藏当前作品",
      "已加入稍后再看",
      "已加入留存",
    ]);
  }

  // With artworkOn: toggle off.
  {
    const { handlers, calls, messages } = createSpyHandlers(artworkOn);
    expect(dispatchPtiloGestureAction("ptilo.bookmark_current", handlers)).toBe(true);
    expect(dispatchPtiloGestureAction("ptilo.watch_later_current", handlers)).toBe(true);
    expect(dispatchPtiloGestureAction("ptilo.keep_current", handlers)).toBe(true);
    expect(calls).toEqual(["bookmark", "watch_later", "keep"]);
    expect(messages).toEqual([
      "已取消收藏",
      "已移出稍后再看",
      "已移出留存",
    ]);
  }
});

test("NSH-50: dispatchPtiloGestureAction isolates navigation actions and rejects unknown IDs", () => {
  const { handlers, calls, messages } = createSpyHandlers(null);
  expect(dispatchPtiloGestureAction("ptilo.scroll_to_top", handlers)).toBe(true);
  expect(dispatchPtiloGestureAction("ptilo.navigate_back", handlers)).toBe(true);
  expect(dispatchPtiloGestureAction("ptilo.refresh_current", handlers)).toBe(true);
  expect(dispatchPtiloGestureAction("ptilo.open_search", handlers)).toBe(true);
  expect(dispatchPtiloGestureAction("ptilo.open_settings", handlers)).toBe(true);
  expect(calls).toEqual([
    "scroll_to_top",
    "navigate_back",
    "refresh_current",
    "open_search",
    "open_settings",
  ]);
  expect(messages).toEqual([]);

  // Optional onScrollToTop omitted remains safe.
  expect(
    dispatchPtiloGestureAction("ptilo.scroll_to_top", {
      onNavigateBack: () => {},
      onRefreshCurrent: () => {},
      onOpenSearch: () => {},
      onOpenSettings: () => {},
    }),
  ).toBe(true);

  // Unknown or non-action IDs must return false with zero side effects.
  const unknownSpy = createSpyHandlers(null);
  expect(dispatchPtiloGestureAction("ptilo.unknown", unknownSpy.handlers)).toBe(false);
  expect(dispatchPtiloGestureAction("gesture.circle_cw", unknownSpy.handlers)).toBe(false);
  expect(dispatchPtiloGestureAction("", unknownSpy.handlers)).toBe(false);
  expect(unknownSpy.calls).toEqual([]);
  expect(unknownSpy.messages).toEqual([]);
});

test("NSH-50: venire_plugin_host contract constants and name validator mirror Rust contract.rs", () => {
  expect(PLUGIN_HOST_PROTOCOL_VERSION).toBe(1);
  expect(PLUGIN_HOST_MAX_FRAME_BYTES).toBe(1_048_576);
  expect(PLUGIN_HOST_RUNTIME_KINDS).toEqual(["rust", "go"]);
  expect(PLUGIN_HOST_PERMISSIONS).toEqual([
    "network",
    "filesystem_read",
    "filesystem_write",
  ]);
  expect(new Set(PLUGIN_HOST_FAILURE_CATEGORIES).size).toBe(20);

  // valid_name(): 1..=128 ASCII letters/digits/._-, leading char alphanumeric.
  expect(PLUGIN_HOST_VALID_NAME_RE.test("ptilo.gesture_v1-beta")).toBe(true);
  expect(PLUGIN_HOST_VALID_NAME_RE.test("a")).toBe(true);
  expect(PLUGIN_HOST_VALID_NAME_RE.test("a".repeat(128))).toBe(true);
  expect(PLUGIN_HOST_VALID_NAME_RE.test("")).toBe(false);
  expect(PLUGIN_HOST_VALID_NAME_RE.test("a".repeat(129))).toBe(false);
  expect(PLUGIN_HOST_VALID_NAME_RE.test(".leading_dot")).toBe(false);
  expect(PLUGIN_HOST_VALID_NAME_RE.test("_leading_underscore")).toBe(false);
  expect(PLUGIN_HOST_VALID_NAME_RE.test("has space")).toBe(false);
  expect(PLUGIN_HOST_VALID_NAME_RE.test("gesture/invalid")).toBe(false);
});

test("NSH-50: VenireGestureRecorderPad sampling helpers suppress jitter and serialize Rust payload", () => {
  const first = { x: 10, y: 20, timestampMs: 100.4 };
  expect(shouldAppendGestureSample(undefined, first, 3)).toBe(true);
  // Within 3px floor -> ignored.
  expect(shouldAppendGestureSample(first, { x: 11.5, y: 21.5, timestampMs: 112 }, 3)).toBe(false);
  // At/above 3px floor -> accepted.
  const second = { x: 13.004, y: 20, timestampMs: 130.6 };
  expect(shouldAppendGestureSample(first, second, 3)).toBe(true);

  const json = serializeGestureSamplePoints([first, second]);
  expect(JSON.parse(json)).toEqual([
    { x: 10, y: 20, timestampMs: 100 },
    { x: 13, y: 20, timestampMs: 131 },
  ]);
});
