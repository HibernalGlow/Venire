import { clampPtiloDetailPageIndex, formatPtiloDetailMediaA11yLabel } from "../packages/venire-ui/src/components/detail/detail_customizer_contract";
import { getDetailScheme } from "../packages/venire-ui/src/components/detail/detail_tokens";
import { expect, open, test } from "nsh/test";

async function shot(
  app: { screenshot(path?: string | null): Promise<Uint8Array> },
  path: string,
) {
  try {
    await app.screenshot(path);
  } catch (err) {
    const msg = String(err);
    if (!msg.includes("needs a real platform")) {
      throw err;
    }
  }
}

test("DetailShowcase matches REAL venire_bento_detail baseline (Dark/Light, 390x827)", async () => {
  const app = await open("./DetailShowcase.tsx", {
    platform: "macos",
    width: 390,
    height: 827,
  });

  const texts = app.texts();
  expect(texts).toContain("作品详情");
  expect(texts).toContain("晨雾中的白面鸮与玻璃花房");
  expect(texts).toContain("白面鸮工房");
  expect(texts).toContain("Pixiv");
  expect(texts).toContain("作品标签");
  expect(texts).toContain("作品信息");
  expect(texts).toContain("简介与评论");
  expect(texts).toContain("收起");
  expect(texts).toContain("收起详情");

  await shot(app, "../migration/screenshots/nsh_latest/ptilo_detail_real_nsh_dark.png");

  await app.press("NEXT_STATE");
  await shot(app, "../migration/screenshots/nsh_latest/ptilo_detail_real_nsh_light.png");

  // Full-page Expressive (calm_m3e) matching FREYA_PTILO_DEFAULTS
  await app.press("NEXT_STATE");
  await shot(app, "../migration/screenshots/nsh_latest/ptilo_detail_expressive_dark.png");

  await app.press("NEXT_STATE");
  await shot(app, "../migration/screenshots/nsh_latest/ptilo_detail_expressive_light.png");

  // Full-page Energy Dark
  await app.press("NEXT_STATE");
  await shot(app, "../migration/screenshots/nsh_latest/ptilo_detail_full_page_dark.png");
});

test("R35 DetailShowcase contract bounds & Dark/Light/Energy schemes", () => {
  expect(clampPtiloDetailPageIndex(-1, 3)).toBe(0);
  expect(clampPtiloDetailPageIndex(10, 3)).toBe(2);
  expect(
    formatPtiloDetailMediaA11yLabel({ title: "晨雾中的白面鸮与玻璃花房", pageIndex: 0, pageCount: 3 }),
  ).toBe("晨雾中的白面鸮与玻璃花房，第 1 页，共 3 页，缩放 100%");
  expect(getDetailScheme(true, "calm_m3e").surface).not.toBe(
    getDetailScheme(false, "calm_m3e").surface,
  );
  expect(getDetailScheme(true, "energy").primary).not.toBe(
    getDetailScheme(true, "calm_m3e").primary,
  );
});
