import { expect, open, test } from "nsh/test";

test("switching workspace replaces Pixiv content, then returns to the feed", async () => {
  const app = await open("./App.tsx", { platform: "macos", width: 1300, height: 830 });
  await app.waitFor("id:venire-sidebar");
  const select = async (id: string) => {
    await app.press("id:sidebar-workspace-switcher");
    await app.waitFor("id:venire-ws-fullscreen-stage");
    const targets = ["companion", "card", "hero"].map(kind => "id:venire-ws-" + kind + "-" + id);
    const visible = targets.filter(selector => app.count(selector) > 0);
    expect(visible.length).toBe(1);
    await app.press(visible[0]);
  };
  await select("rossi");
  await app.waitFor("id:rossi-discover-page");
  expect(app.count("id:ptilo-recommend-page")).toBe(0);
  await app.press("id:sidebar-nav-rossi:plugins");
  await app.waitFor("id:rossi-plugins-page");
  await app.press("id:sidebar-nav-rossi:search");
  await app.waitFor("id:rossi-search-page");
  await app.press("id:sidebar-nav-rossi:updates");
  await app.waitFor("id:rossi-updates-page");
  await app.press("id:sidebar-nav-rossi:bookshelf");
  await app.waitFor("id:rossi-bookshelf-page");
  await select("telegram");
  await app.waitFor("id:telegram-workspace-host");
  expect(app.count("id:rossi-workspace-host")).toBe(0);
  expect(app.count("id:ptilo-recommend-page")).toBe(0);
  await select("ptilo");
  await app.press("id:sidebar-nav-recommend");
  await app.waitFor("id:ptilo-recommend-page");
  expect(app.count("id:telegram-workspace-host")).toBe(0);
}, 60000);

test("compact workspace picker lives in the top-left title bar and navigates within Rossi", async () => {
  const app = await open("./App.tsx", { platform: "macos", width: 390, height: 844 });
  await app.waitFor("id:mobile-title-workspace-switcher");
  expect(app.count("label:切换工作区（当前 PX）")).toBe(1);
  const pxBtn = app.layout("id:mobile-title-workspace-switcher")!;
  expect(pxBtn.x).toBeLessThan(60);
  expect(pxBtn.y).toBeLessThan(120);
  await app.press("id:mobile-title-workspace-switcher");
  await app.waitFor("id:venire-ws-card-rossi");
  await app.press("id:venire-ws-card-rossi");
  await app.waitFor("id:rossi-discover-page");
  expect(app.count("id:ptilo-recommend-page")).toBe(0);
  await app.waitFor("id:mobile-title-workspace-switcher");
  expect(app.count("label:切换工作区（当前 RS）")).toBe(1);
  const rsBtn = app.layout("id:mobile-title-workspace-switcher")!;
  expect(rsBtn.x).toBeLessThan(60);
  expect(rsBtn.y).toBeLessThan(120);
  await app.press("label:搜索");
  await app.waitFor("id:rossi-search-page");
  expect(app.count("id:ptilo-recommend-page")).toBe(0);
}, 60000);
