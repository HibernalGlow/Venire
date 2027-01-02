import { expect, open, test } from "nsh/test";

const KEYFRAME_MS = [0, 40, 80, 120, 160, 200, 240] as const;

test("Group D standalone FeedCards parity (Dark/Light + Motion Keyframes)", async () => {
  const app = await open("./FeedCardsRealParity.tsx", {
    platform: "macos",
    width: 420,
    height: 420,
  });

  const texts = app.texts();
  console.log("DESKTOP_TEXTS:", JSON.stringify(texts));
  expect(texts).toContain("星海幻境");
  expect(texts).toContain("光影构图");
  expect(texts).toContain("暮色海平线");
  expect(texts).toContain("晨曦云海");
  expect(texts).toContain("GIF");
  expect(texts).toContain("4P");
  expect(texts).toContain("R-18");
  expect(texts).toContain("1");
  expect(texts).toContain("8P");
  expect(texts).toContain("AI");
  expect(texts).toContain("2.8k");
  expect(texts).toContain("1.3w");

  await app.press("id:toggle-theme");
  await app.screenshot("nsh/ptilo_feed_cards_light.png");

  await app.press("id:toggle-theme");
  await app.screenshot("nsh/ptilo_feed_cards_dark.png");

  for (const ms of KEYFRAME_MS) {
    await app.press("id:step-motion");
    await app.screenshot(`nsh/ptilo_feed_cards_motion_t${ms}.png`);
  }

  await app.press("id:artwork-card-resting-bookmark");
  expect(app.texts()).toContain("暮色海平线");
});
