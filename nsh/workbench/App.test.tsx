import { expect, open, test } from "nsh/test";

async function shot(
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

async function ensureHomeAndSidebarExpanded(app: {
  texts(): string[];
  press(target: string): Promise<void>;
}) {
  if (app.texts().includes("搜索小组件看板")) {
    await app.press("返回首页");
  }
  if (!app.texts().includes("工作区气泡 (3)")) {
    await app.press("展开");
  }
}

test("Assembled Venire demo renders desktop shell with ~/.freya/ defaults & opens Bento detail", async () => {
  const app = await open("./App.tsx", {
    platform: "macos",
    width: 1180,
    height: 760,
  });

  await ensureHomeAndSidebarExpanded(app);
  if (!app.texts().includes("热度标签")) {
    await app.press("推荐");
  }

  const texts = app.texts();
  expect(texts).toContain("推荐");
  expect(texts).toContain("发现");
  expect(texts).toContain("热度标签");
  expect(texts).toContain("当前最热");
  expect(texts).toContain("工作区气泡 (3)");

  await shot(app, "../migration/screenshots/nsh_latest/assembled_demo_desktop_dark.png");

  // Open detail via sidebar bubble shortcut
  await app.press("WLOP");
  const detailTexts = app.texts();
  expect(detailTexts).toContain("作品详情");
  expect(detailTexts).toContain("收起详情");
  await shot(app, "../migration/screenshots/nsh_latest/assembled_demo_detail_dark.png");
});

test("Assembled Venire demo renders mobile responsive shell (390x844) & opens Bento detail", async () => {
  const app = await open("./App.tsx", {
    platform: "macos",
    width: 390,
    height: 844,
  });

  const texts = app.texts();
  expect(texts).toContain("推荐");
  expect(texts).toContain("热度标签");
  expect(texts).toContain("当前最热");
  expect(texts).toContain("PX");

  await shot(app, "../migration/screenshots/nsh_latest/assembled_demo_mobile_dark.png");

  // Toggle light mode & verify write-back toggle
  await app.press("浅色");
  expect(app.texts()).toContain("深色");
  await shot(app, "../migration/screenshots/nsh_latest/assembled_demo_mobile_light.png");

  // Toggle back to dark & open detail page via first rendered artwork card
  // (works for both live `recommendation_history.feed` items and offline fallback)
  await app.press("深色");
  const curTexts = app.texts();
  const hotIdx = curTexts.indexOf("当前最热");
  let firstCardTitle = "晨雾中的白面鸮与玻璃花房";
  if (!curTexts.includes(firstCardTitle) && hotIdx >= 0) {
    // Skip status subtitle right after "当前最热" and optional page badge ("3P", "2P", etc.)
    const candidate = curTexts
      .slice(hotIdx + 2)
      .find((t) => t.length > 1 && !/^\d+P$/.test(t) && !t.startsWith("#") && t !== "系列" && t !== "AI");
    if (candidate) firstCardTitle = candidate;
  }
  await app.press(firstCardTitle);
  const detailTexts = app.texts();
  expect(detailTexts).toContain("作品详情");
  expect(detailTexts).toContain("收起详情");
  await shot(app, "../migration/screenshots/nsh_latest/assembled_demo_mobile_detail_dark.png");
});

test("Assembled Venire demo opens Bento PtiloSearchBoardView (desktop 1180x760 & mobile 390x844)", async () => {
  // Desktop wide window
  const desk = await open("./App.tsx", {
    platform: "macos",
    width: 1180,
    height: 760,
  });
  if (!desk.texts().includes("搜索小组件看板")) {
    await desk.press("搜索");
  }
  const deskTexts = desk.texts();
  expect(deskTexts).toContain("图源");
  expect(deskTexts).toContain("Pixiv");
  expect(deskTexts).toContain("全部");
  expect(deskTexts).toContain("搜索小组件看板");
  expect(deskTexts).toContain("定制布局");
  expect(deskTexts).toContain("作品");
  expect(deskTexts).toContain("画师");
  expect(deskTexts).toContain("小说");
  expect(deskTexts).toContain("搜索历史与置顶");
  expect(deskTexts).toContain("尚未选择作品");
  await shot(desk, "../migration/screenshots/nsh_latest/assembled_demo_search_desktop_dark.png");
  // Restore home tab so ~/.freya/ session returns to recommend
  await desk.press("返回首页");

  // Narrow / mobile responsive window
  const mob = await open("./App.tsx", {
    platform: "macos",
    width: 390,
    height: 844,
  });
  if (!mob.texts().includes("搜索小组件看板")) {
    await mob.press("搜索");
  }
  const mobSearchTexts = mob.texts();
  expect(mobSearchTexts).toContain("搜索小组件看板");
  expect(mobSearchTexts).toContain("图源");
  expect(mobSearchTexts).toContain("作品");
  expect(mobSearchTexts).toContain("搜索历史与置顶");
  await shot(mob, "../migration/screenshots/nsh_latest/assembled_demo_search_mobile_dark.png");
});

test("Assembled Venire demo opens embedded Wulfperl / Skwir sidebar tab", async () => {
  const desk = await open("./App.tsx", {
    platform: "macos",
    width: 1180,
    height: 760,
  });

  await ensureHomeAndSidebarExpanded(desk);
  expect(desk.texts()).toContain("Wulfperl");
  await desk.press("Wulfperl");
  const tabTexts = desk.texts();
  expect(tabTexts).toContain("Wulfperl / Skwir");
  expect(tabTexts).toContain("WULFPERL 位置与卷");
  expect(tabTexts).toContain("SKWIR 本地标签");
  await shot(desk, "../migration/screenshots/nsh_latest/assembled_demo_wulfperl_desktop_dark.png");

  // Restore ~/.freya/ defaults (recommend tab + collapsed sidebar)
  await desk.press("推荐");
  await desk.press("收起");
});
