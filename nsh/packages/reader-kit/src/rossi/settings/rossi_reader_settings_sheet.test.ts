import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  buildVisibleRossiSettingsTabs,
  resolveRossiReaderSettings,
  type RossiReaderSettingsCapabilities,
} from "./rossi_reader_settings_types";
import { buildRossiReaderSettingsCapabilities } from "./rossi_reader_settings_bridge";

const SETTINGS_DIR = import.meta.dir;
const VENIRE_UI_DIR = join(SETTINGS_DIR, "../../../../venire-ui/src/components");

const ZERO_COLOR_LITERAL_FILES: readonly { name: string; path: string }[] = [
  { name: "VenireExpandableSheet.tsx", path: join(VENIRE_UI_DIR, "expressive/VenireExpandableSheet.tsx") },
  { name: "VenireSettingsDisclosure.tsx", path: join(VENIRE_UI_DIR, "settings/VenireSettingsDisclosure.tsx") },
  { name: "RossiReaderSettingsSheet.tsx", path: join(SETTINGS_DIR, "RossiReaderSettingsSheet.tsx") },
  { name: "RossiSettingsReadTab.tsx", path: join(SETTINGS_DIR, "RossiSettingsReadTab.tsx") },
  { name: "RossiSettingsGestureTab.tsx", path: join(SETTINGS_DIR, "RossiSettingsGestureTab.tsx") },
  { name: "RossiSettingsScreenTab.tsx", path: join(SETTINGS_DIR, "RossiSettingsScreenTab.tsx") },
  { name: "RossiSettingsPictureTab.tsx", path: join(SETTINGS_DIR, "RossiSettingsPictureTab.tsx") },
  { name: "RossiSettingsTranslateTab.tsx", path: join(SETTINGS_DIR, "RossiSettingsTranslateTab.tsx") },
  { name: "RossiSettingsPerComicTab.tsx", path: join(SETTINGS_DIR, "RossiSettingsPerComicTab.tsx") },
];

describe("RossiReaderSettingsSheet defaults & Ptilo adaptation contract", () => {
  test("resolveRossiReaderSettings populates Flutter Rossi defaults and applies live overrides", () => {
    const defaults = resolveRossiReaderSettings(undefined);
    expect(defaults.readerBackgroundMode).toBe("adaptive");
    expect(defaults.readerAmbientDimPercent).toBe(0);
    expect(defaults.preloadImageCount).toBe(10);
    expect(defaults.preloadChapterCount).toBe(3);
    expect(defaults.imageDecodeMode).toBe("smart");
    expect(defaults.showBottomProgressBar).toBe(true);
    expect(defaults.bottomProgressBarGlow).toBe(true);
    expect(defaults.hoverTriggerAreaTop).toBe(36);
    expect(defaults.hoverHideDelayMs).toBe(500);
    expect(defaults.localReadCopyEnabled).toBe(true);

    const overridden = resolveRossiReaderSettings(
      { readerBackgroundMode: "grey", preloadImageCount: 16, localReadCopyEnabled: false },
      { readerBackgroundMode: "black", autoScroll: true },
    );
    expect(overridden.readerBackgroundMode).toBe("black");
    expect(overridden.preloadImageCount).toBe(16);
    expect(overridden.autoScroll).toBe(true);
    expect(overridden.localReadCopyEnabled).toBe(false);
  });

  test("RossiSettingsReadTab exposes 复制到内置盘后读取 switch matching i18n spec", () => {
    const src = readFileSync(join(SETTINGS_DIR, "RossiSettingsReadTab.tsx"), "utf8");
    expect(src).toContain('testID="rossi-settings-local-read-copy"');
    expect(src).toContain('title="复制到内置盘后读取"');
    expect(src).toContain("下次打开本地漫画时先复制到本机缓存，适合慢速外接盘。进度仍记在原书，退出阅读后清理副本。");
  });

  test("buildVisibleRossiSettingsTabs exposes 6 tabs for Breeze comic and adapts tab 6 to 本作 for Ptilo", () => {
    const breezeCaps: RossiReaderSettingsCapabilities = {
      sourceKind: "breezeComic",
      workKey: "breeze:jm:12345",
      workTitle: "よいお年を！",
      hasChapters: true,
      isTouchDevice: true,
      supportsTranslate: true,
      hasPerWorkOverride: false,
    };
    const breezeTabs = buildVisibleRossiSettingsTabs(breezeCaps);
    expect(breezeTabs.map((t) => `${t.id}:${t.label}`)).toEqual([
      "read:阅读",
      "gesture:操作",
      "screen:界面",
      "picture:画质",
      "translate:翻译",
      "perComic:本漫",
    ]);

    const ptiloCaps = buildRossiReaderSettingsCapabilities({
      source: {
        kind: "ptilo",
        sourceId: "pixiv",
        artworkId: "123456789",
        pages: [{ id: "0", src: "https://example.invalid/p0.jpg" }],
      },
      title: "插画合集",
      hasChapters: true, // Ptilo single artwork always forces hasChapters = false
      isTouchDevice: false,
      hasPerWorkOverride: true,
    });
    expect(ptiloCaps.sourceKind).toBe("ptilo");
    expect(ptiloCaps.workKey).toBe("ptilo:pixiv:123456789");
    expect(ptiloCaps.hasChapters).toBe(false);
    expect(ptiloCaps.hasPerWorkOverride).toBe(true);

    const ptiloTabs = buildVisibleRossiSettingsTabs(ptiloCaps);
    expect(ptiloTabs[5]?.id).toBe("perComic");
    expect(ptiloTabs[5]?.label).toBe("本作");
  });
});

describe("Zero hardcoded color literals & NSH 0.11 reactivity audit across extracted sheet & 6 tabs", () => {
  test("no extracted UI or settings tab file contains hardcoded hex, rgb/rgba/hsl, or named color literals", () => {
    const colorLiteralPattern =
      /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\s*\(|0x[0-9a-fA-F]{6,8}\b/g;
    const forbiddenNamedPattern =
      /\b(?:bg-black|text-black|border-black|bg-white|text-white|border-white|bg-green|text-green|border-green)\b/gi;

    for (const file of ZERO_COLOR_LITERAL_FILES) {
      const src = readFileSync(file.path, "utf8");
      expect(src.match(colorLiteralPattern) ?? [], `${file.name} leaked color literals`).toEqual([]);
      expect(src.match(forbiddenNamedPattern) ?? [], `${file.name} leaked named colors`).toEqual([]);
      expect(src, `${file.name} must not use deprecated numberOfLines`).not.toContain("numberOfLines");
      expect(src, `${file.name} must not use inline <svg>`).not.toContain("<svg");
    }
  });

  test("VenireExpandableSheet delegates open/detents/dismiss to nsh-m3 BottomSheet", () => {
    const src = readFileSync(join(VENIRE_UI_DIR, "expressive/VenireExpandableSheet.tsx"), "utf8");
    expect(src).not.toContain("if (!props.open) return null;");
    expect(src).toContain("<BottomSheet");
    expect(src).toContain("open={props.open}");
    expect(src).toContain("detents=");
    expect(src).toContain("onDetentChange=");
  });
});
