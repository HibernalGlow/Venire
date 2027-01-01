import { expect, test } from "nsh/test";
import {
  createDetailDynamicColorController,
  DEFAULT_DETAIL_FALLBACK_SEED,
  detailMediaKindLabel,
  detailSeedSourceLabel,
  extractDetailCoverSeed,
  resolveDetailDynamicTheme,
} from "./detail_dynamic_color";
import {
  DetailDynamicColorScope,
  DetailDynamicColorSectionFrame,
  DetailDynamicColorSwatchBar,
} from "./DetailDynamicColorScope";

test("extractDetailCoverSeed picks dominant chromatic hue and ignores neutral gray", () => {
  const blueCover = extractDetailCoverSeed([
    "#2B6CB0",
    "#2C6EB3",
    "#3182CE",
    "#808080",
    "#E53E3E",
  ]);
  expect(blueCover).not.toBeNull();
  expect(blueCover!.seedHex).toMatch(/^#[0-9A-F]{6}$/);
  expect(blueCover!.swatches.length).toBeGreaterThan(0);

  const grayCover = extractDetailCoverSeed(["#111111", "#777777", "#EEEEEE"]);
  expect(grayCover).toBeNull();
});

test("resolveDetailDynamicTheme switches cleanly across comic, illust, video and AMOLED", () => {
  const comic = resolveDetailDynamicTheme({
    coverSamples: ["#C53030", "#E53E3E", "#FC8181"],
    enabled: true,
    isDark: true,
    amoledBlack: false,
  });
  const base = resolveDetailDynamicTheme({
    coverSamples: [],
    enabled: true,
    isDark: true,
    amoledBlack: false,
  });
  const disabled = resolveDetailDynamicTheme({
    coverSamples: ["#C53030", "#E53E3E"],
    enabled: false,
    isDark: true,
    amoledBlack: false,
  });
  const amoled = resolveDetailDynamicTheme({
    coverSamples: ["#2B6CB0", "#3182CE"],
    enabled: true,
    isDark: true,
    amoledBlack: true,
  });
  const light = resolveDetailDynamicTheme({
    coverSamples: ["#2B6CB0", "#3182CE"],
    enabled: true,
    isDark: false,
    amoledBlack: true,
  });

  expect(comic.source).toBe("cover");
  expect(base.source).toBe("fallback");
  expect(disabled.source).toBe("disabled");
  expect(comic.scheme.primary).not.toBe(base.scheme.primary);
  expect(amoled.scheme.surface).toBe("#000000");
  expect(amoled.scheme.surfaceContainerLow).toBe("#0A0C0E");
  expect(light.scheme.surface).not.toBe("#000000");
});

test("createDetailDynamicColorController enforces item scoping and revision monotonicity", () => {
  const ctrl = createDetailDynamicColorController();
  const r0 = ctrl.state().revision;

  ctrl.open({
    itemId: "video:101",
    mediaKind: "video",
    fallbackSeedHex: "#3E5BA9",
  });
  expect(ctrl.state().mediaKind).toBe("video");
  expect(ctrl.state().source).toBe("fallback");
  expect(ctrl.state().seedHex).toBe("#3E5BA9");
  const r1 = ctrl.state().revision;
  expect(r1).toBeGreaterThan(r0);

  // Stale item_id update must be ignored
  ctrl.applyCoverSamples("video:999", ["#2F855A", "#38A169"]);
  expect(ctrl.state().revision).toBe(r1);
  expect(ctrl.state().source).toBe("fallback");

  // Matching item_id promotes to cover seed
  ctrl.applyCoverSamples("video:101", ["#2F855A", "#38A169"]);
  expect(ctrl.state().source).toBe("cover");
  expect(ctrl.state().revision).toBeGreaterThan(r1);

  ctrl.setEnabled(false);
  expect(ctrl.state().source).toBe("disabled");
  expect(ctrl.state().seedHex).toBe("#3E5BA9");

  ctrl.clearCover();
  ctrl.setEnabled(true);
  expect(ctrl.state().source).toBe("fallback");
  expect(ctrl.state().coverSeedHex).toBeNull();

  // Default fallback sanity
  ctrl.open({ itemId: "illust:1", mediaKind: "illust" });
  expect(ctrl.state().seedHex).toBe(DEFAULT_DETAIL_FALLBACK_SEED);
});

test("detail media kind and seed source labels are localized", () => {
  expect(detailMediaKindLabel("comic")).toBe("漫画");
  expect(detailMediaKindLabel("illust")).toBe("插画");
  expect(detailMediaKindLabel("video")).toBe("视频");
  expect(detailSeedSourceLabel("cover")).toBe("封面取色");
  expect(detailSeedSourceLabel("fallback")).toBe("预设回退");
  expect(detailSeedSourceLabel("disabled")).toBe("已关闭");
});

test("DetailDynamicColor TSX components export cleanly without hardcoded hex", () => {
  const fns = [
    DetailDynamicColorScope,
    DetailDynamicColorSwatchBar,
    DetailDynamicColorSectionFrame,
  ];
  for (const fn of fns) {
    expect(typeof fn).toBe("function");
    expect(fn.toString()).not.toMatch(/#[0-9a-fA-F]{6}/);
  }
});
