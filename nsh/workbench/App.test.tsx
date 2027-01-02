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
    await app.press("推荐");
  }
  if (!app.texts().includes("收起")) {
    await app.press("展开");
  }
}

test("Assembled Venire demo renders desktop shell with ~/.freya/ defaults & no fake bubbles", async () => {
  const app = await open("./App.tsx", {
    platform: "macos",
    width: 1180,
    height: 760,
  });

  await ensureHomeAndSidebarExpanded(app);
  await app.press("推荐");

  const texts = app.texts();
  expect(texts).toContain("推荐");
  expect(texts).toContain("发现");
  // Hardcoded fake bubbles must be gone
  expect(texts).not.toContain("WLOP");
  expect(texts).not.toContain("Re:Zero 第八章");
  // Must stay on the new independent PtiloRecommendPage, never old merged fallback grid
  expect(texts).not.toContain("当前最热");
  expect(texts).not.toContain("热度标签");

  await shot(app, "../migration/screenshots/nsh_latest/assembled_demo_desktop_dark.png");
});

test("Assembled Venire demo renders mobile responsive shell (390x844) without old merged grid", async () => {
  const app = await open("./App.tsx", {
    platform: "macos",
    width: 390,
    height: 844,
  });

  const texts = app.texts();
  expect(texts).toContain("推荐");
  expect(texts).toContain("PX");
  // Must stay on the new independent mobile page, never old merged fallback grid
  expect(texts).not.toContain("当前最热");
  expect(texts).not.toContain("热度标签");

  await shot(app, "../migration/screenshots/nsh_latest/assembled_demo_mobile_dark.png");
});

test("Assembled Venire demo opens Bento PtiloSearchBoardView & keeps new sidebar/dock", async () => {
  // Desktop wide window
  const desk = await open("./App.tsx", {
    platform: "macos",
    width: 1180,
    height: 760,
  });
  await ensureHomeAndSidebarExpanded(desk);
  if (!desk.texts().includes("搜索小组件看板")) {
    await desk.press("搜索 >> nth=0");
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
  expect(deskTexts).toContain("搜索预设");
  expect(deskTexts).toContain("搜索历史与置顶");
  // The workspace owns detail presentation. Search must not reserve a second pane.
  expect(deskTexts).not.toContain("尚未选择作品");
  // Search mode MUST keep VenireSidebar (no swap to old rail) and no fake bubbles
  expect(deskTexts).not.toContain("WLOP");
  expect(deskTexts).toContain("推荐");
  expect(deskTexts).toContain("发现");
  await shot(desk, "../migration/screenshots/nsh_latest/assembled_demo_search_desktop_dark.png");

  // Returning home must land on new recommend page (never old merged fallback grid)
  await desk.press("推荐");
  const backTexts = desk.texts();
  expect(backTexts).not.toContain("当前最热");
  expect(backTexts).not.toContain("热度标签");

  // Narrow / mobile responsive window
  const mob = await open("./App.tsx", {
    platform: "macos",
    width: 390,
    height: 844,
  });
  if (!mob.texts().includes("搜索小组件看板")) {
    await mob.press("搜索 >> nth=0");
  }
  const mobSearchTexts = mob.texts();
  expect(mobSearchTexts).toContain("搜索小组件看板");
  expect(mobSearchTexts).toContain("图源");
  expect(mobSearchTexts).toContain("作品");
  expect(mobSearchTexts).toContain("搜索预设");
  expect(mobSearchTexts).toContain("搜索历史与置顶");
  // Mobile search mode keeps VenireEnergyFloatingDock visible
  expect(mobSearchTexts).toContain("PX");
  await shot(mob, "../migration/screenshots/nsh_latest/assembled_demo_search_mobile_dark.png");
});

test("Assembled Venire demo hides Skwir on Pixiv and opens Skwir tab inside Rossi", async () => {
  const desk = await open("./App.tsx", {
    platform: "macos",
    width: 1180,
    height: 760,
  });

  await ensureHomeAndSidebarExpanded(desk);
  expect(desk.texts()).not.toContain("Wulfperl");
  expect(desk.texts()).not.toContain("Skwir");

  if (desk.texts().includes("Rossi")) {
    await desk.press("Rossi");
    expect(desk.texts()).toContain("Skwir");
    await desk.press("Skwir");
    const tabTexts = desk.texts();
    if (tabTexts.includes("WULFPERL 位置与卷")) {
      expect(tabTexts).toContain("Wulfperl / Skwir");
      expect(tabTexts).toContain("SKWIR 本地标签");
    } else {
      try {
        const native = desk.nativeProps("id:wulfperl-skwir-native");
        expect(native?.name).toBe("dev.venire/skwir");
      } catch (err) {
        if (!String(err).includes("unsupported here")) throw err;
      }
    }
    await shot(desk, "../migration/screenshots/nsh_latest/assembled_demo_wulfperl_desktop_dark.png");
    if (desk.texts().includes("Pixiv")) {
      await desk.press("Pixiv");
    }
  }

  // Restore ~/.freya/ defaults (recommend tab + collapsed sidebar)
  if (desk.texts().includes("推荐")) {
    await desk.press("推荐");
  }
  if (desk.texts().includes("收起")) {
    await desk.press("收起");
  }
});
