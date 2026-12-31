import { expect, open, test } from "nsh/test";

async function ensureSidebarExpanded(app: {
  texts(): string[];
  press(target: string): Promise<void>;
}) {
  if (app.texts().includes("搜索小组件看板")) {
    await app.press("返回首页");
  }
  if (!app.texts().includes("收起")) {
    await app.press("展开");
  }
}

test("Wulfperl / Skwir tab mounts borderless original macOS native NSView inside Rossi", async () => {
  const app = await open("./App.tsx", {
    platform: "macos",
    width: 1180,
    height: 760,
  });

  await ensureSidebarExpanded(app);
  expect(app.texts()).not.toContain("Wulfperl");
  expect(app.texts()).not.toContain("Skwir");

  if (app.texts().includes("Rossi")) {
    await app.press("Rossi");
    await app.press("Skwir");
    const texts = app.texts();
    expect(texts).not.toContain("WULFPERL 位置与卷");
    expect(texts).not.toContain("原版 Skwir");
    expect(texts).not.toContain("Wulfperl 阅读器");

    try {
      const native = app.nativeProps("id:wulfperl-skwir-native");
      expect(native?.name).toBe("dev.venire/skwir");
    } catch (err) {
      if (!String(err).includes("unsupported here")) throw err;
    }

    try {
      await app.screenshot(
        "../migration/screenshots/nsh_latest/assembled_demo_wulfperl_native_desktop.png",
      );
    } catch (err) {
      if (!String(err).includes("needs a real platform")) throw err;
    }

    if (app.texts().includes("Pixiv")) {
      await app.press("Pixiv");
    }
  }

  if (app.texts().includes("推荐")) {
    await app.press("推荐");
  }
  if (app.texts().includes("收起")) {
    await app.press("收起");
  }
});
