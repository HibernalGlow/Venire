import { expect, open, test } from "nsh/test";
import { PTILO_SETTINGS_SECTIONS } from "../../../workbench/pages/PtiloSettingsPage";
import {
  createFreyaSharedStore,
  type FreyaBackendAdapter,
} from "../../../workbench/src/freyaSharedStore";
import type { WorkspaceRegistryPayload, WorkspaceSessionSnapshot } from "../../../workbench/src/ptiloBackend";

const EMPTY_WS: WorkspaceRegistryPayload = {
  activeWorkspaceId: "ptilo",
  workspaces: [],
  orderedWorkspaces: [],
  categoryOrder: [],
  hiddenSiteKeys: [],
};

function makePersistentAdapter(seed: Record<string, unknown> = {}) {
  let kv: Record<string, unknown> = { ...seed };
  let writes = 0;
  const adapter: FreyaBackendAdapter = {
    async exportSettingsSnapshot() {
      return { ...kv };
    },
    async fetchSetting(k) {
      return kv[k] === undefined ? null : String(kv[k]);
    },
    async saveSetting(k, v) {
      kv = { ...kv, [k]: v };
      writes += 1;
    },
    async fetchWorkspaces() {
      return EMPTY_WS;
    },
    async switchWorkspace() {
      return EMPTY_WS;
    },
    async fetchWorkspaceSession() {
      return {} as WorkspaceSessionSnapshot;
    },
    async saveWorkspaceSession() {},
  };
  return { adapter, kv: () => ({ ...kv }), writes: () => writes };
}

test("all 20 Dart settings sections are cataloged", () => {
  expect(PTILO_SETTINGS_SECTIONS.length).toBe(20);
  const ids = PTILO_SETTINGS_SECTIONS.map((s) => s.id);
  for (const required of [
    "appearance",
    "theme",
    "cards",
    "fushiMedia",
    "network",
    "download",
    "navigation",
    "permissions",
    "diagnostics",
    "about",
  ]) {
    expect(ids).toContain(required);
  }
});

test("freyaSharedStore writes back immediately and restores on reload", async () => {
  const disk = makePersistentAdapter({
    "appearance.themeMode": "dark",
    "cards.cardGridSpacingDp": 12,
    "network.desktopProxyType": "DIRECT",
    "download.concurrent": 3,
  });

  const storeA = createFreyaSharedStore(disk.adapter);
  await storeA.hydrate();
  await storeA.setSettingValue("cards.cardGridSpacingDp", 18);
  await storeA.setSettingValue("network.desktopProxyType", "SOCKS5");
  await storeA.setSettingValue("download.concurrent", 5);
  await storeA.setDarkMode(false);
  expect(disk.writes()).toBe(4);

  const storeB = createFreyaSharedStore(disk.adapter);
  await storeB.hydrate();
  expect(storeB.numberValue("cards.cardGridSpacingDp", 0)).toBe(18);
  expect(storeB.stringValue("network.desktopProxyType", "")).toBe("SOCKS5");
  expect(storeB.numberValue("download.concurrent", 0)).toBe(5);
  expect(storeB.isDark()).toBe(false);
});

test("desktop 1920x1209 settings sections switch, persist, and capture baselines", async () => {
  // 2x Retina DPR on macOS: 960x605 logical -> ~1920x1210 physical
  const app = await open("./App.tsx", { platform: "macos", width: 960, height: 605 });
  await app.waitUntil(() => app.texts().some((t) => t.includes("外观与详情")));
  await app.screenshot("nsh/settings_appearance_desktop.png");

  // Switch to Cards and edit spacing + radius
  await app.press("id:settings-rail-cards");
  await app.waitUntil(() => app.texts().some((t) => t.includes("画框与卡片")));
  await app.press("id:card-radius-inc");
  await app.press("id:card-spacing-inc");
  await app.waitUntil(() => app.texts().some((t) => t.includes("10dp")));
  await app.waitUntil(() => app.texts().some((t) => t.includes("14dp")));
  await app.screenshot("nsh/settings_cards_desktop.png");

  // Network
  await app.press("id:settings-rail-network");
  await app.waitUntil(() => app.texts().some((t) => t.includes("网络与代理")));
  await app.press("id:proxy-socks5");
  await app.waitUntil(() => app.texts().some((t) => t.includes("SOCKS5")));
  await app.screenshot("nsh/settings_network_desktop.png");

  // Download
  await app.press("id:settings-rail-download");
  await app.waitUntil(() => app.texts().some((t) => t.includes("下载与存储")));
  await app.press("id:dl-concurrent-inc");
  await app.waitUntil(() => app.texts().some((t) => t.includes("×4")));
  await app.screenshot("nsh/settings_download_desktop.png");

  // Media
  await app.press("id:settings-rail-fushiMedia");
  await app.waitUntil(() => app.texts().some((t) => t.includes("媒体与播放")));
  await app.screenshot("nsh/settings_media_desktop.png");

  // Navigation / top customizer entry
  await app.press("id:settings-rail-navigation");
  await app.waitUntil(() => app.texts().some((t) => t.includes("顶部自定义入口与布局")));
  await app.screenshot("nsh/settings_navigation_desktop.png");

  // Permissions & Diagnostics
  await app.press("id:settings-rail-permissions");
  await app.waitUntil(() => app.texts().some((t) => t.includes("权限中心")));
  await app.screenshot("nsh/settings_permissions_desktop.png");

  // Expand Bento Home
  await app.press("id:settings-bento-expand");
  await app.waitUntil(() => app.texts().some((t) => t.includes("设置")));
  await app.screenshot("nsh/settings_bento_expanded_desktop.png");
});

test("mobile 585x1209 settings Bento index and detail navigation", async () => {
  // 2x Retina DPR on macOS: 293x605 logical -> ~586x1210 physical
  const mobile = await open("./App.tsx", { platform: "macos", width: 293, height: 605 });
  await mobile.waitUntil(() => mobile.texts().some((t) => t.includes("画框与卡片")));
  await mobile.screenshot("nsh/settings_index_mobile.png");

  await mobile.press("id:settings-nav-appearance");
  await mobile.waitUntil(() => mobile.texts().some((t) => t.includes("界面语言（Language）")));
  await mobile.screenshot("nsh/settings_appearance_mobile.png");

  await mobile.press("id:settings-detail-back");
  await mobile.waitUntil(() => mobile.texts().some((t) => t.includes("设置")));
});
