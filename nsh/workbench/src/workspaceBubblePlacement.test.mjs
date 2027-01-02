// Node-only TSX projection and callback checks. No NSH host or real Freya store.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import ts from "../../migration/ptilo_ast/audit/node_modules/typescript/lib/typescript.js";

const signal = value => Object.assign(() => value, { set: next => { value = next; } });
const jsx = (type, props, ...children) => ({ type, ...props, children });
const symbols = new Proxy({}, { get: (_, name) => name });
const modules = {
  nsh: { signal, linkedSignal: fn => signal(fn()), computed: fn => fn, effect() {}, cleanup() {} },
  expressive_theme: { useVenireExpressiveTheme: () => () => ({ colors: symbols }) },
  expressive_motion: { useVenireMotionRole: () => () => ({}), buildVenireTransitionStyle: () => ({}) },
  system_material: { SystemMaterial: () => ({ paint: (_, color) => color }) },
  nsh_i18n: { tr: key => key },
  BubbleDrag: { createBubbleDrag: () => ({}) },
  rossiContract: { ROSSI_DEFAULT_TAB: "rossi:discover" },
};
function load(path) {
  const { outputText } = ts.transpileModule(readFileSync(new URL(path, import.meta.url), "utf8"), {
    fileName: path, compilerOptions: {
      module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.React, jsxFactory: "jsx", jsxFragmentFactory: "Fragment",
    },
  });
  const exports = {};
  const resolve = name => modules[name.split("/").at(-1)] ?? symbols;
  new Function("exports", "require", "jsx", "Fragment", "If", outputText)(exports, resolve, jsx, "Fragment", "If");
  modules[path.split("/").at(-1).split(".")[0]] = exports;
  return exports;
}
function* nodes(tree) {
  if (Array.isArray(tree)) for (const child of tree) yield* nodes(child);
  else if (tree && typeof tree === "object") {
    yield tree;
    yield* nodes(tree.children);
  }
}
const find = (tree, id) => [...nodes(tree)].find(n => n.testID === id || n.type === id);
const shellPath = "../../packages/site-shell/src/shell/";
const config = load(shellPath + "ptilo_top_bar_config.ts");
const { TopBarBubblePlacement } = load(shellPath + "TopBarBubblePlacement.tsx");
const { PtiloTopBarCustomizerPanel } = load(shellPath + "ptilo_top_bar_editor.tsx");
const modes = ["inTopBar", "inBottomDock", "floatingAboveDock"];

function createShell(rossi, placement) {
  const compact = signal(false), expanded = signal(true), shown = signal(true), hidden = signal(false);
  const bar = signal("collapsed");
  const requests = [];
  const item = { id: "1", workspaceId: "1", title: "Example" };
  const snapshot = () => ({ workspaces: [item], selectedWorkspaceId: null, barState: bar(), mountedIds: [] });
  modules["venire-bubbles-nshm"] = { BubblesFacade: {
    engineCreate: () => 1, engineSnapshot: () => JSON.stringify(snapshot()),
    resolvePlacement(raw) {
      requests.push(JSON.parse(raw));
      // The Rust placement matrix is covered by venire_bubbles_core.
      return JSON.stringify({ showInBottomDock: true });
    },
  } };
  const { createAppBubblesController } = load("./appBubblesController.ts");
  load("./workspaceBubbleControls.ts");
  const { createBubbleShell } = load("./AppBubbleShell.tsx");
  const app = createAppBubblesController({ local: {}, isPhone: compact });
  const shell = createBubbleShell({
    compact, sidebarExpanded: expanded, bubbles: app, enabled: () => true, isDark: () => false,
    width: () => 960, height: () => 700, shell: { dockBottomOffset: () => 0 },
    store: {
      boolValue: () => shown(), bubblePlacement: fallback => placement ?? fallback,
      resolveTopBarConfigForPage: () => ({ topBarActions: hidden() ? [{ id: "bubble", placement: "hidden" }] : [] }),
    },
    rossi: {
      active: () => rossi, selectedNav: () => rossi ? "rossi:discover" : "following",
      pages: { ready: () => true, plugins: () => new Map(), view: () => ({ bubbles: [item], barState: bar() }) },
    },
  });
  return { shell, compact, expanded, shown, hidden, requests, stash() {
    bar.set("stashed");
    app.view.set(snapshot());
  } };
}

for (const rossi of [false, true]) {
  const site = rossi ? "Rossi" : "Ptilo";
  test(site + " always docks in both sidebar widths, without mobile placement calls", () => {
    for (const placement of [...modes, undefined]) {
      const { shell, compact, expanded, shown, requests, stash } = createShell(rossi, placement);
      for (const wide of [true, false]) {
        expanded.set(wide);
        const rail = shell.Rail();
        assert.equal(rail.when, true);
        const entries = find(rail, "VenireSidebarWorkspaceBubbles");
        assert.equal(entries.sidebarExpanded(), wide);
        assert.equal(entries.items.length, 1);
        assert.equal(shell.inlineSlot(), null);
        assert.equal(shell.dockSlot(), null);
        assert.equal(shell.chrome.bubbleTop(false), null);
        assert.equal(shell.chrome.bubbleFloating(false), null);
        assert.equal(shell.chrome.bubbleHidesDock(false), false);
        assert.equal([...nodes(shell.Stage({}))].some(n => n.type?.name === "Slot"), false);
      }
      assert.deepEqual(requests, []);
      compact.set(true);
      assert.equal(shell.Rail().when, false);
      assert.equal(!!shell.inlineSlot(), (placement ?? (rossi ? "inTopBar" : "floatingAboveDock")) === "inTopBar");
      shell.dockSlot();
      assert.equal(requests.at(-1).placement, placement ?? (rossi ? "inTopBar" : "floatingAboveDock"));
      compact.set(false);
      stash();
      assert.equal(shell.Rail().when, true);
      assert.ok([...nodes(shell.Rail())].some(n => n.type?.name === "Action"));
      shown.set(false);
      assert.equal(shell.Rail().when, false);
    }
  });
  test(site + " hidden mobile top slot falls back to the dock, then returns to the rail", () => {
    const { shell, compact, hidden, requests } = createShell(rossi, "inTopBar");
    compact.set(true);
    hidden.set(true);
    assert.equal(shell.inlineSlot(), null);
    assert.ok(shell.dockSlot());
    assert.equal(requests[0].placement, "inBottomDock");
    compact.set(false);
    assert.equal(shell.Rail().when, true);
  });
}

function editor(layout) {
  const bubble = { id: "bubble", placement: "visible", shaped: false };
  const settings = { id: "settings", placement: "visible" };
  const saved = [], drafts = [];
  const tree = PtiloTopBarCustomizerPanel({
    pageId: "following", initialSection: "topBar", previewLayout: () => layout,
    customization: () => ({
      defaultConfig: { ...config.DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG, topBarActions: [settings, bubble] },
      pageOverrides: {},
    }),
    topBarActionMetas: [settings, { ...bubble, isSlotPlaceholder: true }],
    sampleTabs: [{ value: "all" }], bubblePlacement: () => "inTopBar",
    onDraftChange: (...args) => drafts.push(args), onSave: (...args) => saved.push(args),
  });
  const row = () => TopBarBubblePlacement(find(tree, TopBarBubblePlacement));
  return { tree, row, drafts, saved, save: () => find(tree, "topcustom-save").onPress() };
}

test("desktop edits preserve the mobile slot and do not request placement writes", () => {
  const { tree, row, saved, save } = editor("desktop");
  assert.ok(find(row(), "topcustom-bubble-sidebar"));
  assert.equal(find(row(), "topcustom-bubble-inTopBar"), undefined);
  assert.equal(find(tree, "PtiloTopBar").actions.some(m => m.id === "bubble"), false);
  const rules = find(tree, "VenireTopWorkspaceActionRuleEditor");
  assert.equal(rules.rules().some(r => r.id === "bubble"), false);
  rules.onChangeRules([{ id: "settings", placement: "hidden" }]);
  save();
  assert.deepEqual(saved[0][0].pageOverrides.following.topBarActions, [
    { id: "settings", placement: "hidden" }, { id: "bubble", placement: "visible", shaped: false },
  ]);
  assert.equal(saved[0][2], false);
});

test("device previews switch without writing and retain a mobile edit across switches", () => {
  const { tree, row, drafts, saved, save } = editor("mobile");
  const preview = find(tree, "PtiloTopBar");
  assert.ok(preview.actions.some(m => m.id === "bubble"));
  for (const mode of modes) assert.ok(find(row(), "topcustom-bubble-" + mode));
  find(row(), "topcustom-view-desktop").onPress();
  assert.equal(preview.layout(), "desktop");
  assert.ok(find(row(), "topcustom-bubble-sidebar"));
  assert.equal(drafts.length, 0);
  find(row(), "topcustom-view-mobile").onPress();
  find(row(), "topcustom-bubble-inBottomDock").onPress();
  assert.equal(preview.bubblePlacement(), "inBottomDock");
  find(row(), "topcustom-view-desktop").onPress();
  assert.equal(saved.length, 0);
  save();
  assert.deepEqual(saved[0].slice(1), ["inBottomDock", true]);
});

test("desktop save skips the mobile key and an explicit mobile change persists once", async () => {
  const writes = [];
  const store = { setSettingValue: async (key, value) => writes.push([key, value]) };
  const { row, save, saved } = editor("desktop");
  async function apply() {
    save();
    const [custom, placement, changed] = saved.at(-1);
    await config.saveTopBarCustomizationToStore(store, custom, changed ? placement : undefined);
  }
  await apply();
  assert.deepEqual(writes.map(([key]) => key), ["navigation.topBarCustomization"]);
  find(row(), "topcustom-view-mobile").onPress();
  find(row(), "topcustom-bubble-floatingAboveDock").onPress();
  find(row(), "topcustom-view-desktop").onPress();
  await apply();
  assert.deepEqual(writes.filter(([key]) => key === "navigation.mobileBubblePlacement"),
    [["navigation.mobileBubblePlacement", "floatingAboveDock"]]);
});

test("both layouts have distinct translated controls and only one selected mobile placement", () => {
  const { BUBBLES_ZH: zh, BUBBLES_EN: en } = load("../../packages/venire-ui/src/i18n/dict_bubbles.ts");
  const { row } = editor("desktop");
  assert.equal(zh["bubble.sidebarAuto"], "自动停靠在左侧栏底部");
  for (const layout of ["mobile", "desktop"]) {
    find(row(), "topcustom-view-" + layout).onPress();
    const options = [...nodes(row())].filter(n => n.type === "ButtonGroupItem");
    assert.equal(options.length, layout === "mobile" ? 5 : 2);
    assert.equal(options.filter(n => n.selected).length, layout === "mobile" ? 2 : 1);
    for (const { label } of options) {
      assert.ok(en[label] && zh[label]);
      assert.notEqual(en[label], zh[label]);
    }
  }
});
