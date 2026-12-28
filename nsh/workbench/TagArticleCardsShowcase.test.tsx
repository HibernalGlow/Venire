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

test("Ptilo Tag Cluster & Spotlight Article Cards parity (Dark/Light/Energy/Expressive + Empty/Error + Hover Lift)", async () => {
  const app = await open("./TagArticleCardsShowcase.tsx", {
    platform: "macos",
    width: 540,
    height: 380,
  });

  const texts = app.texts();
  expect(texts).toContain("theme:dark");
  expect(texts).toContain("preset:energy");
  expect(texts).toContain("state:normal");
  expect(texts).toContain("星海幻境");
  expect(texts).toContain("星海ファンタジー");
  expect(texts).toContain("薄暮光影");
  expect(texts).toContain("精选特辑");
  expect(texts).toContain("画师访谈");
  expect(texts).toContain("2026-12-20");
  expect(texts).toContain("2026-12-24");

  // 1. Light baseline first (lets macOS compositor settle)
  await app.press("toggle-theme");
  expect(app.texts()).toContain("theme:light");
  await tryScreenshot(
    app,
    "../migration/screenshots/nsh_latest/ptilo_tag_article_light.png",
  );

  // 2. Expressive (ptiloSage) light & dark variants
  await app.press("toggle-preset");
  expect(app.texts()).toContain("preset:expressive");
  await tryScreenshot(
    app,
    "../migration/screenshots/nsh_latest/ptilo_tag_article_expressive_light.png",
  );

  await app.press("toggle-theme");
  expect(app.texts()).toContain("theme:dark");
  await tryScreenshot(
    app,
    "../migration/screenshots/nsh_latest/ptilo_tag_article_expressive_dark.png",
  );

  // 3. Switch back to Energy dark baseline
  await app.press("toggle-preset");
  expect(app.texts()).toContain("preset:energy");
  await tryScreenshot(
    app,
    "../migration/screenshots/nsh_latest/ptilo_tag_article_dark.png",
  );

  // 4. Empty state & recovery via refresh CTA
  await app.press("cycle-state");
  expect(app.texts()).toContain("state:empty");
  expect(app.texts()).toContain("暂无热门标签与特辑");
  expect(app.texts()).toContain("刷新推荐");
  await tryScreenshot(
    app,
    "../migration/screenshots/nsh_latest/ptilo_tag_article_empty.png",
  );
  await app.press("tag-article-empty-refresh-btn");
  expect(app.texts()).toContain("state:normal");
  expect(app.texts()).toContain("星海幻境");

  // 5. Error state & recovery via retry CTA
  await app.press("cycle-state"); // normal -> empty
  await app.press("cycle-state"); // empty -> error
  expect(app.texts()).toContain("state:error");
  expect(app.texts()).toContain("特辑加载失败");
  expect(app.texts()).toContain("重试");
  await tryScreenshot(
    app,
    "../migration/screenshots/nsh_latest/ptilo_tag_article_error.png",
  );
  await app.press("tag-article-error-retry-btn");
  expect(app.texts()).toContain("state:normal");

  // 6. Hover lift motion keyframes (0 -> -4px over 180ms)
  for (const ms of KEYFRAME_MS) {
    await app.press("step-motion");
    await tryScreenshot(
      app,
      `../migration/screenshots/nsh_latest/ptilo_tag_article_motion_t${ms}.png`,
    );
  }
});
