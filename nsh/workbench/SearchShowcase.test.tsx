import { expect, open, test } from "nsh/test";

const KEYFRAME_MS = [0, 40, 80, 120, 160, 200, 240] as const;

async function tryScreenshot(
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

test("Ptilo Search Workspace 1:1 parity (Dark/Light + Focus Halo + Motion Keyframes)", async () => {
  const app = await open("./SearchShowcase.tsx", {
    platform: "macos",
    width: 560,
    height: 260,
  });

  const texts = app.texts();
  expect(texts).toContain("星海幻境");
  expect(texts).toContain("智能");
  expect(texts).toContain("作品");
  expect(texts).toContain("画师");
  expect(texts).toContain("小说");
  expect(texts).toContain("图源");
  expect(texts).toContain("跨源统一");
  expect(texts).toContain("MD5去重");
  expect(texts).toContain("插画");

  // 1. Light theme first (lets macOS compositor finish window open fade-in)
  await app.press("toggle-theme");
  await tryScreenshot(
    app,
    "../migration/screenshots/nsh_latest/ptilo_search_light.png",
  );

  // 2. Dark theme baseline
  await app.press("toggle-theme");
  await tryScreenshot(
    app,
    "../migration/screenshots/nsh_latest/ptilo_search_dark.png",
  );

  // 3. Motion keyframes (Search bar focus halo 0 -> 1 over 240ms)
  for (const ms of KEYFRAME_MS) {
    await app.press("step-motion");
    await tryScreenshot(
      app,
      `../migration/screenshots/nsh_latest/ptilo_search_motion_t${ms}.png`,
    );
  }

  // 4. Verify interactive tab switching
  await app.press("ptilo-search-mode-1");
  await app.press("ptilo-search-media-manga");
  expect(app.texts()).toContain("漫画");
});
