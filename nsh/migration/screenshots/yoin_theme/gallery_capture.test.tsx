import { expect, open, test } from "nsh/test";

test("captures unclipped 2-page multi-theme NSH VenireThemeGallery", async () => {
  const app = await open("./GalleryApp.tsx", {
    platform: "macos",
    width: 1280,
    height: 800,
  });

  // Yoin Dark (P1 + P2)
  expect(app.texts().some((t) => t.includes("1. Color Roles & 7-Step Surface Ladder"))).toBe(true);
  await app.screenshot("../yoin_gallery/nsh_yoin_gallery_dark_p1.png");
  await app.press("gallery-toggle-page");
  expect(app.texts().some((t) => t.includes("4. Expressive Entity Shapes"))).toBe(true);
  await app.screenshot("../yoin_gallery/nsh_yoin_gallery_dark_p2.png");

  // Yoin Light (P2 + P1)
  await app.press("gallery-toggle-mode");
  expect(app.texts().some((t) => t.includes("Light"))).toBe(true);
  await app.screenshot("../yoin_gallery/nsh_yoin_gallery_light_p2.png");
  await app.press("gallery-toggle-page");
  expect(app.texts().some((t) => t.includes("1. Color Roles"))).toBe(true);
  await app.screenshot("../yoin_gallery/nsh_yoin_gallery_light_p1.png");

  // M3E Dark (P1 + P2)
  await app.press("gallery-toggle-mode");
  await app.press("gallery-next-pack");
  expect(app.texts().some((t) => t.includes("material_3_expressive"))).toBe(true);
  await app.screenshot("../yoin_gallery/nsh_m3e_gallery_dark_p1.png");
  await app.press("gallery-toggle-page");
  expect(app.texts().some((t) => t.includes("4. Expressive Entity Shapes"))).toBe(true);
  await app.screenshot("../yoin_gallery/nsh_m3e_gallery_dark_p2.png");

  // EnergyUI Dark (P2 + P1)
  await app.press("gallery-next-pack");
  expect(app.texts().some((t) => t.includes("venire_energy"))).toBe(true);
  await app.screenshot("../yoin_gallery/nsh_energy_gallery_dark_p2.png");
  await app.press("gallery-toggle-page");
  expect(app.texts().some((t) => t.includes("1. Color Roles"))).toBe(true);
  await app.screenshot("../yoin_gallery/nsh_energy_gallery_dark_p1.png");
});
