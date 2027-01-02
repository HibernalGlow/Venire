import { expect, test } from "nsh/test";
import { createFreyaSharedStore, DEFAULT_ADAPTER } from "./src/freyaSharedStore";
import { normalizeWorkspaceRecord } from "./src/ptiloBackend";
import { createSidebarGroupEditor } from "./src/SidebarGroupEditor";
import { sidebarGroupsKey } from "./src/sidebarGroups";
import { buildRossiSidebarDestinations } from "./src/rossiContract";
import { buildQuillSidebarDestinations } from "./src/quillContract";

const workspace = (id: string) => normalizeWorkspaceRecord({
  id, name: id, providers: [], features: [], navigation: { visibleTabNames: [] },
});
const pixiv = workspace("ptilo");
const key = sidebarGroupsKey(pixiv);
const order = ["recommend", "discover", "following", "search", "me", "settings", "downloads"];

test("desktop groups survive settings export, hiding, adding pages and reordering", async () => {
  const writes: string[] = [];
  let saved = "";
  const store = createFreyaSharedStore({
    ...DEFAULT_ADAPTER,
    async saveSetting(k, value) { writes.push(k); saved = String(value); },
  });
  store.applySnapshot({ navigation: { dockTabOrder: order, dockHiddenTabs: [] } });
  const mobile = store.resolveMobileDockTabs(pixiv, false);
  const editor = createSidebarGroupEditor(store.sidebarCatalog(pixiv), "");
  editor.toggle();
  expect(editor.open()).toBe(true);
  expect(editor.value()).toBe("");
  editor.begin("create");
  editor.name.set("  常用  ");
  expect(editor.confirm()).toBe(true);
  expect(editor.active()?.name).toBe("常用");
  editor.toggleMember("downloads");
  editor.toggleMember("following");
  editor.begin("rename");
  editor.name.set("探索");
  expect(editor.confirm()).toBe(false);
  expect(editor.error()).toBe("duplicateName");
  editor.name.set("快捷访问");
  expect(editor.confirm()).toBe(true);
  const desktop = () => store.resolveDesktopDestinations(pixiv, false);
  expect(desktop().find(row => row.id === "downloads")?.group).toBe("工具");
  await store.setSettingValue(key, editor.value());
  expect(writes).toEqual([key]);
  expect(desktop().filter(row => row.group === "快捷访问").map(row => row.id)).toEqual(["following", "downloads"]);
  expect(store.resolveMobileDockTabs(pixiv, false)).toEqual(mobile);
  const restored = createFreyaSharedStore();
  const restore = (hidden: string[]) => restored.applySnapshot({ navigation: {
    sidebarGroups: { pixiv: JSON.parse(saved) }, dockHiddenTabs: hidden,
    dockTabOrder: ["downloads", "ranking", ...order],
  } });
  restore(["downloads"]);
  const rows = () => restored.resolveDesktopDestinations(pixiv, false);
  expect(rows().some(row => row.id === "downloads")).toBe(false);
  restore([]);
  expect(rows().filter(row => row.group === "快捷访问").map(row => row.id)).toEqual(["downloads", "following"]);
  expect(rows().find(row => row.id === "ranking")?.group).toBe("探索");
  const reopened = createSidebarGroupEditor(restored.sidebarCatalog(pixiv), restored.stringValue(key, ""));
  reopened.toggle();
  reopened.selected.set(reopened.draft()!.members.downloads);
  expect(reopened.active()?.name).toBe("快捷访问");
  reopened.toggleMember("downloads");
  expect(reopened.draft()!.members.downloads).toBe("");
  reopened.remove();
  expect(reopened.draft()!.members.following).toBe(reopened.draft()!.members.me);
  reopened.reset();
  expect(reopened.draft()!.members.downloads).toBe(reopened.draft()!.members.settings);
});

test("rename built-in group per site and keep failed saves out of the live sidebar", async () => {
  let fail = true;
  const store = createFreyaSharedStore({
    ...DEFAULT_ADAPTER,
    async saveSetting() { if (fail) throw Error("disk"); },
  });
  const ws = workspace("rossi");
  const rows = buildRossiSidebarDestinations(true);
  const editor = createSidebarGroupEditor(rows, "");
  editor.toggle();
  editor.selected.set(editor.draft()!.members.downloads);
  editor.begin("rename");
  editor.name.set("  ");
  expect(editor.confirm()).toBe(false);
  editor.name.set("文件");
  expect(editor.confirm()).toBe(true);
  const save = () => store.setSettingValue(sidebarGroupsKey(ws), editor.value());
  expect(await save().then(() => false, () => true)).toBe(true);
  expect(store.groupDesktopDestinations(rows, ws)).toEqual(rows);
  fail = false;
  await save();
  expect(store.groupDesktopDestinations(rows, ws).find(row => row.id === "downloads")?.group).toBe("文件");
  const telegram = buildQuillSidebarDestinations();
  expect(store.groupDesktopDestinations(telegram, workspace("telegram"))).toEqual(telegram);
  expect(store.stringValue(key, "")).toBe("");
});
