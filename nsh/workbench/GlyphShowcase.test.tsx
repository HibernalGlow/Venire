import { expect, test } from "nsh/test";
import GlyphShowcase from "./GlyphShowcase";
import { AppGlyphs } from "../packages/venire-ui/src/components/icons/app_glyphs";

test("AppGlyphs ports all 292 static entries and dynamic builders", async ({ open }) => {
  const keys = Object.keys(AppGlyphs).filter(
    (k) => k !== "sidebar" && k !== "playPause" && k !== "backFor",
  );
  expect(keys.length).toBe(292);
  expect(AppGlyphs.sidebar(0).shapes.length).toBe(5);
  expect(AppGlyphs.sidebar(1).shapes.length).toBe(5);
  expect(AppGlyphs.playPause(0).shapes.length).toBe(1);
  expect(AppGlyphs.playPause(1).shapes.length).toBe(2);

  const app = await open(GlyphShowcase, { size: [960, 720] });
  await app.expect(app.find("AppGlyphs (292 static + dynamic)")).toBeVisible();
  await app.screenshot("glyph_showcase_stroke.png");
  await app.find("id:toggle-fill").press();
  await app.expect(app.find("fill: 1.0 (filled)")).toBeVisible();
  await app.screenshot("glyph_showcase_filled.png");
});
