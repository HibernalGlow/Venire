import { expect, open, test } from "nsh/test";
import { AppGlyphs } from "../packages/venire-ui/src/components/icons/app_glyphs";

test("AppGlyphs ports all 292 static entries and dynamic builders", async () => {
  const keys = Object.keys(AppGlyphs).filter(
    (k) => k !== "sidebar" && k !== "playPause" && k !== "backFor",
  );
  expect(keys.length).toBe(292);
  expect(AppGlyphs.sidebar(0).shapes.length).toBe(5);
  expect(AppGlyphs.sidebar(1).shapes.length).toBe(5);
  expect(AppGlyphs.playPause(0).shapes.length).toBe(1);
  expect(AppGlyphs.playPause(1).shapes.length).toBe(2);

  const app = await open("./GlyphShowcase.tsx", { width: 960, height: 720 });
  expect(app.texts()).toContain("AppGlyphs (292 static + dynamic)");
  await app.screenshot("glyph_showcase_stroke.png");
  await app.press("id:toggle-fill");
  expect(app.texts()).toContain("fill: 1.0 (filled)");
  await app.screenshot("glyph_showcase_filled.png");
});
