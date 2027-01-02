import { expect, open, test } from "nsh/test";

test("captures multi-theme NSH VenireThemeGallery (Yoin dark/light, M3E dark, Energy dark)", async () => {
  const app = await open("./GalleryApp.tsx", {
    platform: "macos",
    width: 1280,
    height: 1520,
  });

  expect(app.texts().some((t) => t.includes("1. Color Roles & 7-Step Surface Ladder"))).toBe(true);
  await app.screenshot("../yoin_gallery/nsh_yoin_gallery_dark.png");

  await app.press("gallery-toggle-mode");
  expect(app.texts().some((t) => t.includes("Light"))).toBe(true);
  await app.screenshot("../yoin_gallery/nsh_yoin_gallery_light.png");

  // Switch back to Dark and cycle to M3E
  await app.press("gallery-toggle-mode");
  await app.press("gallery-next-pack");
  expect(app.texts().some((t) => t.includes("material_3_expressive"))).toBe(true);
  await app.screenshot("../yoin_gallery/nsh_m3e_gallery_dark.png");

  // Cycle to EnergyUI
  await app.press("gallery-next-pack");
  expect(app.texts().some((t) => t.includes("venire_energy"))).toBe(true);
  await app.screenshot("../yoin_gallery/nsh_energy_gallery_dark.png");
});
