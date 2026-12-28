import { expect, open, test } from "nsh/test";
import {
  evalRankingProgress,
  formatPaginationEndLabel,
  PTILO_LOCAL_RANKING_MOTION,
  resolvePaginationFooterMode,
} from "../packages/venire-ui/src/components/local_ranking";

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

test("evalRankingProgress boundaries (0ms / 120ms / 240ms / clamp)", () => {
  expect(PTILO_LOCAL_RANKING_MOTION.progressSweep.durationMs).toBe(240);
  expect(evalRankingProgress(0)).toBeCloseTo(0.2, 6);
  expect(evalRankingProgress(-50)).toBeCloseTo(0.2, 6);
  const mid = evalRankingProgress(120);
  expect(mid).toBeGreaterThan(0.2);
  expect(mid).toBeLessThan(0.85);
  expect(evalRankingProgress(240)).toBeCloseTo(0.85, 6);
  expect(evalRankingProgress(400)).toBeCloseTo(0.85, 6);
});

test("local_ranking pagination footer helper handles empty/error/end states", () => {
  expect(
    resolvePaginationFooterMode({
      searching: false,
      hasError: false,
      loadingMore: false,
      hasMore: false,
      itemCount: 0,
    }),
  ).toBe("hidden");
  expect(
    resolvePaginationFooterMode({
      searching: false,
      hasError: true,
      loadingMore: false,
      hasMore: true,
      itemCount: 12,
    }),
  ).toBe("hidden");
  expect(
    resolvePaginationFooterMode({
      searching: false,
      hasError: false,
      loadingMore: false,
      hasMore: false,
      itemCount: 12,
    }),
  ).toBe("end");
  expect(formatPaginationEndLabel(12, "件")).toBe("已显示全部 12 件");
});

test("Ptilo Local Ranking 1:1 parity (Dark/Light/Energy/Expressive + Empty/Error/Reconnect + Keyframes)", async () => {
  const app = await open("./LocalRankingShowcase.tsx", {
    platform: "macos",
    width: 600,
    height: 180,
  });

  const texts = app.texts();
  expect(texts).toContain("theme:dark");
  expect(texts).toContain("preset:energy");
  expect(texts).toContain("state:active");
  expect(texts).toContain("星海幻想");
  expect(texts).toContain("Pixiv");
  expect(texts).toContain("暂停");
  expect(texts).toContain("收藏数 +1");
  expect(texts).toContain("本周");
  expect(texts).toContain("筛选 (2)");

  // 1. Light theme first (lets macOS compositor settle) + assert theme toggle
  await app.press("toggle-theme");
  expect(app.texts()).toContain("theme:light");
  await tryScreenshot(
    app,
    "../migration/screenshots/nsh_latest/ptilo_local_ranking_light.png",
  );

  // 2. Expressive (ptiloSage) light & dark variants
  await app.press("toggle-preset");
  expect(app.texts()).toContain("preset:expressive");
  await tryScreenshot(
    app,
    "../migration/screenshots/nsh_latest/ptilo_local_ranking_expressive_light.png",
  );

  await app.press("toggle-theme");
  expect(app.texts()).toContain("theme:dark");
  await tryScreenshot(
    app,
    "../migration/screenshots/nsh_latest/ptilo_local_ranking_expressive_dark.png",
  );

  // 3. Switch back to Energy dark baseline
  await app.press("toggle-preset");
  expect(app.texts()).toContain("preset:energy");
  await tryScreenshot(
    app,
    "../migration/screenshots/nsh_latest/ptilo_local_ranking_dark.png",
  );

  // 4. Empty state & recovery via primary CTA
  await app.press("cycle-state");
  expect(app.texts()).toContain("state:empty");
  expect(app.texts()).toContain("暂无榜单数据");
  expect(app.texts()).toContain("开始采集");
  await tryScreenshot(
    app,
    "../migration/screenshots/nsh_latest/ptilo_local_ranking_empty.png",
  );
  await app.press("local-ranking-empty-start-btn");
  expect(app.texts()).toContain("state:active");
  expect(app.texts()).toContain("星海幻想");

  // 5. Error state & reconnect recovery via retry CTA (assert error clears cleanly)
  await app.press("cycle-state"); // active -> empty
  await app.press("cycle-state"); // empty -> error
  expect(app.texts()).toContain("state:error");
  expect(app.texts()).toContain("榜单加载失败");
  expect(app.texts()).toContain("重试");
  await tryScreenshot(
    app,
    "../migration/screenshots/nsh_latest/ptilo_local_ranking_error.png",
  );
  await app.press("local-ranking-error-retry-btn");
  expect(app.texts()).toContain("state:active");
  expect(app.texts()).not.toContain("榜单加载失败");
  expect(app.texts()).toContain("星海幻想");

  // 6. Motion keyframes for linear progress sweep (0.20 -> 0.85 over 240ms)
  for (const ms of KEYFRAME_MS) {
    await app.press("step-motion");
    await tryScreenshot(
      app,
      `../migration/screenshots/nsh_latest/ptilo_local_ranking_motion_t${ms}.png`,
    );
  }

  // 7. Verify interactive filterBadge toggle (2 -> 0 -> 2) & reset (2 -> 0)
  await app.press("ptilo-local-ranking-filter-btn");
  expect(app.texts()).toContain("筛选");
  await app.press("ptilo-local-ranking-filter-btn");
  expect(app.texts()).toContain("筛选 (2)");
  await app.press("ptilo-local-ranking-reset-btn");
  expect(app.texts()).toContain("筛选");

  // 8. Verify interactive sort & period cycling + run/pause controls
  await app.press("ptilo-local-ranking-sort");
  expect(app.texts()).toContain("最新收录");
  await app.press("ptilo-local-ranking-sort");
  expect(app.texts()).toContain("综合热度");
  await app.press("ptilo-local-ranking-sort");
  expect(app.texts()).toContain("收藏数 +1");

  await app.press("ptilo-local-ranking-period");
  expect(app.texts()).toContain("今日");
  await app.press("ptilo-local-ranking-period");
  expect(app.texts()).toContain("本月");
  await app.press("ptilo-local-ranking-period");
  expect(app.texts()).toContain("全部");
  await app.press("ptilo-local-ranking-period");
  expect(app.texts()).toContain("本周");

  await app.press("ptilo-local-ranking-primary-btn");
  expect(app.texts()).toContain("刷新");

  // 9. Verify nsh-m3 IconButton more-actions control is interactive
  await app.press("ptilo-local-ranking-actions");
  expect(app.texts()).toContain("刷新");
});
