import { open, test } from "nsh/test";

async function waitForSnippet(
  app: Awaited<ReturnType<typeof open>>,
  snippet: string,
) {
  await app.waitUntil(() => app.texts().some((t) => t.includes(snippet)));
}

async function captureFourPages(
  app: Awaited<ReturnType<typeof open>>,
  prefix: string,
) {
  await waitForSnippet(app, "1. Color Roles & 7-Step Surface Ladder");
  await app.screenshot(`../yoin_gallery/${prefix}_p1.png`);

  await app.press("id:gallery-toggle-page");
  await waitForSnippet(app, "4. Entity BackdropArtwork");
  await app.screenshot(`../yoin_gallery/${prefix}_p2.png`);

  await app.press("id:gallery-toggle-page");
  await waitForSnippet(app, "7. Desktop Player BottomBar");
  await app.screenshot(`../yoin_gallery/${prefix}_p3.png`);

  await app.press("id:gallery-toggle-page");
  await waitForSnippet(app, "10. Album Scrapbook");
  await app.screenshot(`../yoin_gallery/${prefix}_p4.png`);

  await app.press("id:gallery-toggle-page");
  await waitForSnippet(app, "1. Color Roles & 7-Step Surface Ladder");
}

test("captures Yoin Dark and Light 4-page galleries", async () => {
  const app = await open("./GalleryApp.tsx", {
    platform: "macos",
    width: 1280,
    height: 800,
  });

  await captureFourPages(app, "nsh_yoin_gallery_dark");

  await app.press("gallery-toggle-mode");
  await waitForSnippet(app, "Light");
  await captureFourPages(app, "nsh_yoin_gallery_light");
});

test("captures M3E and EnergyUI Dark 4-page galleries", async () => {
  const app = await open("./GalleryApp.tsx", {
    platform: "macos",
    width: 1280,
    height: 800,
  });

  await app.press("gallery-next-pack");
  await waitForSnippet(app, "material_3_expressive");
  await captureFourPages(app, "nsh_m3e_gallery_dark");

  await app.press("gallery-next-pack");
  await waitForSnippet(app, "venire_energy");
  await captureFourPages(app, "nsh_energy_gallery_dark");
});
