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

test("Ptilo Tag Cluster & Spotlight Article Cards parity (Dark/Light + Hover Lift)", async () => {
  const app = await open("./TagArticleCardsShowcase.tsx", {
    platform: "macos",
    width: 540,
    height: 380,
  });

  const texts = app.texts();
  expect(texts).toContain("星海幻境");
  expect(texts).toContain("星海ファンタジー");
  expect(texts).toContain("薄暮光影");
  expect(texts).toContain("精选特辑");
  expect(texts).toContain("画师访谈");
  expect(texts).toContain("2026-12-20");
  expect(texts).toContain("2026-12-24");

  // 1. Light baseline first (lets macOS compositor settle)
  await app.press("toggle-theme");
  await tryScreenshot(
    app,
    "../migration/screenshots/nsh_latest/ptilo_tag_article_light.png",
  );

  // 2. Dark baseline
  await app.press("toggle-theme");
  await tryScreenshot(
    app,
    "../migration/screenshots/nsh_latest/ptilo_tag_article_dark.png",
  );

  // 3. Hover lift motion keyframes (0 -> -4px over 180ms)
  for (const ms of KEYFRAME_MS) {
    await app.press("step-motion");
    await tryScreenshot(
      app,
      `../migration/screenshots/nsh_latest/ptilo_tag_article_motion_t${ms}.png`,
    );
  }
});
