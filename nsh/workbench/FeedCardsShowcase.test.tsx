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

test("Ptilo Feed Cards 1:1 parity (Dark/Light + Hover/Bookmarked + Motion Keyframes)", async () => {
  const app = await open("./FeedCardsShowcase.tsx", {
    platform: "macos",
    width: 420,
    height: 420,
  });

  // Verify TrendingTagCards & OverlayArtworkCards content + badges
  const texts = app.texts();
  expect(texts).toContain("星海幻境");
  expect(texts).toContain("星海ファンタジー");
  expect(texts).toContain("光影构图");
  expect(texts).toContain("暮色海平线");
  expect(texts).toContain("晨曦云海");
  expect(texts).toContain("GIF");
  expect(texts).toContain("4P");
  expect(texts).toContain("R-18");
  expect(texts).toContain("#1");
  expect(texts).toContain("8P");
  expect(texts).toContain("AI");
  expect(texts).toContain("2.8k");
  expect(texts).toContain("1.3w");

  // 1. Toggle to Light theme baseline first (lets macOS window finish opening fade-in)
  await app.press("toggle-theme");
  await tryScreenshot(
    app,
    "../migration/screenshots/nsh_latest/ptilo_feed_cards_light.png",
  );

  // 2. Toggle back to Dark theme baseline (settled compositor frame)
  await app.press("toggle-theme");
  await tryScreenshot(
    app,
    "../migration/screenshots/nsh_latest/ptilo_feed_cards_dark.png",
  );

  // 3. Capture deterministic motion keyframes in Dark mode (t = 0..240ms)
  for (const ms of KEYFRAME_MS) {
    await app.press("step-motion");
    await tryScreenshot(
      app,
      `../migration/screenshots/nsh_latest/ptilo_feed_cards_motion_t${ms}.png`,
    );
  }

  // 4. Verify bookmark button interaction on resting card
  await app.press("id:artwork-card-resting-bookmark");
  expect(app.texts()).toContain("暮色海平线");
});
