import { expect, open, test } from "nsh/test";
import {
  DEFAULT_PTILO_CARD_INFO_STYLE,
  computeScrubPillNextValue,
} from "../../../../packages/venire-ui/src/components/settings/PtiloCardsSettingControls";
import { ptiloSegmentedTileRadius } from "../../../../packages/venire-ui/src/components/settings/PtiloSettingsLeafSections";
import { ptiloConnectedPillRadius } from "../../../../packages/venire-ui/src/components/settings/PtiloSettingsLeafInputs";
import {
  PTILO_BYPASS_SYSTEM_PROXY_KEY,
  PTILO_PERFORMANCE_SETTING_KEY,
  networkModeUnavailableReason,
  parsePtiloNetworkMode,
  readBypassSystemProxy,
  readPtiloPerformanceProfile,
  resolveTargetNetworkMode,
} from "../../../../packages/venire-ui/src/components/settings/PtiloSettingsBoundLeaves";
import {
  PtiloSettingsStoreAdapter,
  encodeSettingsKvValue,
} from "../../../../packages/venire-ui/src/components/settings/PtiloSettingsStoreAdapter";
import {
  getSettingsScheme,
  ptiloSettingsCardBackground,
  ptiloSettingsPaneBackground,
  withAlpha,
} from "../../../../packages/venire-ui/src/components/settings/settings_tokens";

const options = { platform: "macos", width: 820, height: 1400 } as const;

test("pure Dart parity helpers match defaults, clamping, radii, and legacy key fallbacks", async () => {
  expect(DEFAULT_PTILO_CARD_INFO_STYLE).toBe("below");

  // Scrub pill snapping and epsilon dedup (ptilo_cards_setting_controls.dart:593-608)
  expect(computeScrubPillNextValue(0.5, 4, 32, 14, 18)).toBeNull();
  expect(computeScrubPillNextValue(0.0, 4, 32, 14, 18)).toBe(4);
  expect(computeScrubPillNextValue(1.5, 4, 32, 14, 18)).toBe(32);
  expect(computeScrubPillNextValue(0.5, 10, 10, 4, 10)).toBeNull();

  // Segmented tile corner radii (ptilo_settings_sections.dart:280-296)
  expect(ptiloSegmentedTileRadius(0, 1)).toEqual({
    topLeft: 24,
    topRight: 24,
    bottomLeft: 24,
    bottomRight: 24,
  });
  expect(ptiloSegmentedTileRadius(0, 3)).toEqual({
    topLeft: 24,
    topRight: 24,
    bottomLeft: 6,
    bottomRight: 6,
  });
  expect(ptiloSegmentedTileRadius(1, 3)).toEqual({
    topLeft: 6,
    topRight: 6,
    bottomLeft: 6,
    bottomRight: 6,
  });
  expect(ptiloSegmentedTileRadius(2, 3)).toEqual({
    topLeft: 6,
    topRight: 6,
    bottomLeft: 24,
    bottomRight: 24,
  });

  // Connected pill radii (ptilo_settings_sections.dart:512-527)
  expect(ptiloConnectedPillRadius(0, 3, true).topRight).toBe(999);
  expect(ptiloConnectedPillRadius(0, 3, false)).toEqual({
    topLeft: 20,
    topRight: 8,
    bottomLeft: 20,
    bottomRight: 8,
  });
  expect(ptiloConnectedPillRadius(2, 3, false)).toEqual({
    topLeft: 8,
    topRight: 20,
    bottomLeft: 8,
    bottomRight: 20,
  });

  // Network mode parsing & IMAGE target disabled constraints
  expect(parsePtiloNetworkMode("PIPIXIV_ECH")).toBe("ENHANCED");
  expect(parsePtiloNetworkMode("SHAFT_QUIC")).toBe("QUIC");
  expect(parsePtiloNetworkMode("COMPAT_DIRECT")).toBe("COMPATIBLE");
  expect(parsePtiloNetworkMode("unknown_mode")).toBe("AUTO");
  expect(networkModeUnavailableReason("ENHANCED", "IMAGE")).not.toBeNull();
  expect(networkModeUnavailableReason("QUIC", "IMAGE")).not.toBeNull();
  expect(networkModeUnavailableReason("ENHANCED", "APP_API")).toBeNull();
  expect(networkModeUnavailableReason("COMPATIBLE", "IMAGE")).toBeNull();

  // Store defaults + legacy fallback precedence
  const kv = new Map<string, string>();
  const store = new PtiloSettingsStoreAdapter(async (method, raw) => {
    const p = JSON.parse(raw || "{}") as Record<string, string>;
    if (method === "settings.set") {
      kv.set(p.key, p.value);
      return JSON.stringify({ ok: true, data: { key: p.key, value: p.value } });
    }
    if (method === "settings.get") {
      return JSON.stringify({ ok: true, data: { key: p.key, value: kv.get(p.key) ?? null } });
    }
    return JSON.stringify({ ok: true, data: {} });
  });
  expect(readBypassSystemProxy(store)).toBe(true);
  expect(readPtiloPerformanceProfile(store)).toBe("smooth");
  expect(resolveTargetNetworkMode(store, "APP_API")).toBe("AUTO");

  store.seedLocal({ "network.bypass_system_proxy": "false" });
  expect(readBypassSystemProxy(store)).toBe(false);
  const verify = await store.setAndVerify(PTILO_BYPASS_SYSTEM_PROXY_KEY, true);
  expect(verify.ok).toBe(true);
  expect(verify.persistedValue).toBe("true");
  expect(readBypassSystemProxy(store)).toBe(true);

  await store.setAndVerify(PTILO_PERFORMANCE_SETTING_KEY, 60);
  expect(readPtiloPerformanceProfile(store)).toBe("efficient");
  expect(encodeSettingsKvValue(["a", "b"])).toBe('["a","b"]');

  // Theme tokens parity (light/dark + calm/energy)
  const calmLight = getSettingsScheme(false, "calm_m3e");
  const calmDark = getSettingsScheme(true, "calm_m3e");
  const energyDark = getSettingsScheme(true, "energy");
  expect(ptiloSettingsPaneBackground(calmLight)).toBe(calmLight.surfaceContainerLow);
  expect(ptiloSettingsPaneBackground(calmDark)).toBe(calmDark.surface);
  expect(ptiloSettingsCardBackground(energyDark)).toBe("#0D0E10");
  expect(withAlpha("#47672E", 0.5)).toBe("#47672E80");
});

test("card controls obey defaults, disabled guards, empty-label boundary, and single callbacks", async () => {
  const app = await open("./LaneAApp.tsx", options);
  await app.waitFor("FRAME:below:0");

  // Frame style enum selection fires once per press
  await app.press("id:frame-style-group_overlay");
  await app.waitFor("FRAME:overlay:1");
  await app.press("id:frame-style-group_minimal");
  await app.waitFor("FRAME:minimal:2");

  // Disabled frame style group blocks callbacks completely
  await app.press("id:toggle-frame-disabled");
  await app.waitFor("FRAME:DISABLED");
  await app.press("id:frame-style-group_below");
  await app.wait(40);
  expect(app.texts("id:frame-state")).toEqual(["FRAME:minimal:2"]);

  // Toggle chip: enabled fires once; disabled blocks; empty-label badge chip renders 3P and toggles once
  await app.waitFor("CHIPS:true:0:0:false:0:false:0");
  await app.press("id:chip-title");
  await app.waitFor("CHIPS:false:1:0:false:0:false:0");
  await app.press("id:chip-disabled");
  await app.wait(40);
  expect(app.texts("id:chip-state")).toEqual(["CHIPS:false:1:0:false:0:false:0"]);
  expect(app.texts("id:chip-badge-only")).toEqual(["3P"]);
  await app.press("id:chip-badge-only");
  await app.waitFor("CHIPS:false:1:0:true:1:false:0");

  // Visual option tile toggles once
  await app.press("id:visual-option-tile");
  await app.waitFor("CHIPS:false:1:0:true:1:true:1");
});

test("headings, enum pills, segmented switches, jump pill, and light/dark/energy themes work", async () => {
  const app = await open("./LaneAApp.tsx", options);

  // Heading with subtitle vs empty subtitle boundary
  expect(app.texts("id:heading-with-sub")).toEqual([
    "画框信息栏与质感",
    "实时同步圆角、边框与阴影质感",
  ]);
  expect(app.texts("id:heading-no-sub")).toEqual(["仅标题分段"]);

  // Pane header back button fires strictly once
  await app.press("id:ptilo_settings_detail_back");
  await app.waitFor("BACK_CLICKS:1");

  // Connected pill enum selector switches cleanly
  await app.waitFor("TAG_MODE:favoritesOnly:0");
  await app.press("id:tag_mode_all");
  await app.waitFor("TAG_MODE:all:1");
  await app.press("id:tag_mode_off");
  await app.waitFor("TAG_MODE:off:2");

  // Segmented switch tile: row press fires ONCE, switch press fires ONCE (never double-fires!), disabled blocks BOTH
  await app.waitFor("SWITCH_STATE:false:0");
  await app.press("id:leaf-switch-tile_row");
  await app.waitFor("SWITCH_STATE:true:1");
  await app.press("id:leaf-switch-tile_switch");
  await app.waitFor("SWITCH_STATE:false:2");

  await app.press("id:toggle-switch-disabled");
  await app.waitFor("SWITCH:DISABLED");
  await app.press("id:leaf-switch-tile_row");
  await app.press("id:leaf-switch-tile_switch");
  await app.wait(40);
  expect(app.texts("id:leaf-static-tile")).toEqual(["SWITCH_STATE:false:2"]);

  // Jump pill opens menu, selects once, and hides when sections is empty
  await app.waitFor("JUMP:0:0");
  await app.press("id:ptilo_settings_jump_pill");
  await app.press("id:jump_item_json");
  await app.waitFor("JUMP:2:1");
  await app.press("id:toggle-jump-empty");
  await app.waitFor("JUMP:EMPTY");
  expect(app.texts("id:jump-pill-wrap")).toEqual([]);

  // Light/Dark & Calm/Energy switches stay reactive without crashing
  await app.press("id:toggle-dark");
  await app.waitFor("MODE:LIGHT");
  await app.press("id:toggle-theme-mode");
  await app.waitFor("PACK:ENERGY");
  await app.press("id:toggle-dark");
  await app.waitFor("MODE:DARK");
});

test("bound settings leaves enforce legacy defaults, disabled modes, non-optimistic save errors, and real Rust persistence", async () => {
  const app = await open("./LaneAApp.tsx", options);

  // Bypass tile reads legacy key `false` (canonical unset) -> pressing switch persists canonical `true` once
  await app.waitFor("BYPASS:false:false:0");
  await app.press("id:net_bypass_system_proxy_switch");
  await app.waitFor("BYPASS:true:true:1");

  // Network mode options: IMAGE target disables ENHANCED and QUIC (blocked!) while allowing COMPATIBLE
  await app.waitFor("NET_MODE:IMAGE:AUTO:0");
  await app.press("id:net_mode_IMAGE_ENHANCED");
  await app.press("id:net_mode_IMAGE_QUIC");
  await app.wait(40);
  expect(app.texts("id:net-mode-state")).toEqual(["NET_MODE:IMAGE:AUTO:0"]);
  await app.press("id:net_mode_IMAGE_COMPATIBLE");
  await app.waitFor("NET_MODE:IMAGE:COMPATIBLE:1");

  // Desktop window chrome: switches enum once, hides completely when supported=false
  await app.waitFor("CHROME:native:0");
  await app.press("id:ptilo_settings_title_bar_fused");
  await app.waitFor("CHROME:fused:1");
  await app.press("id:toggle-chrome-supported");
  await app.waitFor("CHROME:OFF");
  expect(app.texts("id:chrome-wrap")).toEqual([]);

  // Performance selector: shows error banner on failed non-optimistic write, succeeds once restored
  await app.press("id:toggle-fail-writes");
  await app.waitFor("WRITE:FAIL");
  await app.press("id:ptilo_performance_profile_efficient");
  await app.waitFor("保存性能配置失败，请重试");
  expect(app.texts("id:perf-selector").join(" ")).toContain("120 Hz");

  await app.press("id:toggle-fail-writes");
  await app.waitFor("WRITE:OK");
  await app.press("id:ptilo_performance_profile_efficient");
  await app.waitFor("60 Hz");

  // Sync domain chips: 8 chips when onEmojiReactionsChanged set, 7 chips when null, single callback
  expect(app.texts("id:sync-domain-chips-full")).toContain("表情评价");
  expect(app.texts("id:sync-domain-chips-no-emoji")).not.toContain("表情评价");
  await app.waitFor("SYNC_CHIPS:true:true:0");
  await app.press("id:sync_include_emoji_reactions_switch");
  await app.waitFor("SYNC_CHIPS:true:false:1");

  // Direct test widgets: tier chip, checkbox single-callback (box & label) + disabled guard, result card collapse
  expect(app.texts("id:tuner-tier-chip")).toEqual(["Tier 1 · ECH"]);
  await app.waitFor("DIRECT_CHECK:false:0");
  await app.press("id:direct-checkbox-row_box");
  await app.waitFor("DIRECT_CHECK:true:1");
  await app.press("id:direct-checkbox-row_label");
  await app.waitFor("DIRECT_CHECK:false:2");
  await app.press("id:toggle-direct-enabled");
  await app.waitFor("DIRECT:DISABLED");
  await app.press("id:direct-checkbox-row_box");
  await app.press("id:direct-checkbox-row_label");
  await app.wait(40);
  expect(app.texts("id:direct-check-state")).toEqual(["DIRECT_CHECK:false:2"]);

  expect(app.texts("id:direct-result-card")).toContain("DoH 1.1.1.1");
  await app.press("id:direct-result-card_toggle");
  await app.wait(40);
  expect(app.texts("id:direct-result-card")).not.toContain("DoH 1.1.1.1");

  // Expressive dialog shell: title, badge, subtitle, close single callback + disabled guard
  expect(app.texts("id:dialog-shell")).toContain("设置预览弹窗");
  expect(app.texts("id:dialog-shell")).toContain("M3E");
  await app.waitFor("DIALOG_CLOSE:0");
  await app.press("id:dialog-shell_close");
  await app.waitFor("DIALOG_CLOSE:1");
  await app.press("id:toggle-dialog-close-disabled");
  await app.waitFor("CLOSE:DISABLED");
  await app.press("id:dialog-shell_close");
  await app.wait(40);
  expect(app.texts("id:dialog-close-state")).toEqual(["DIALOG_CLOSE:1"]);

  // Real Rust backend verification (full write+read-back+clamp when PTILO_RUST_DB_PATH is isolated)
  await app.press("id:run-live-rust");
  if (process.env.PTILO_RUST_DB_PATH?.trim()) {
    await app.waitFor("RUST:RUST_PERSIST_VERIFIED");
  } else {
    await app.waitFor("RUST:READONLY_OK:");
  }
});
