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

test("Ptilo Local Ranking 1:1 parity (Dark/Light + Progress Sweep Keyframes)", async () => {
  const app = await open("./LocalRankingShowcase.tsx", {
    platform: "macos",
    width: 600,
    height: 180,
  });

  const texts = app.texts();
  expect(texts).toContain("星海幻想");
  expect(texts).toContain("Pixiv");
  expect(texts).toContain("暂停");
  expect(texts).toContain("收藏数 +1");
  expect(texts).toContain("本周");
  expect(texts).toContain("筛选 (2)");

  // 1. Light theme first (lets macOS compositor settle)
  await app.press("toggle-theme");
  await tryScreenshot(
    app,
    "../migration/screenshots/nsh_latest/ptilo_local_ranking_light.png",
  );

  // 2. Dark theme baseline
  await app.press("toggle-theme");
  await tryScreenshot(
    app,
    "../migration/screenshots/nsh_latest/ptilo_local_ranking_dark.png",
  );

  // 3. Motion keyframes for linear progress sweep (0.20 -> 0.85 over 240ms)
  for (const ms of KEYFRAME_MS) {
    await app.press("step-motion");
    await tryScreenshot(
      app,
      `../migration/screenshots/nsh_latest/ptilo_local_ranking_motion_t${ms}.png`,
    );
  }

  // 4. Verify interactive run/pause toggle
  await app.press("ptilo-local-ranking-primary-btn");
  expect(app.texts()).toContain("刷新");
});
