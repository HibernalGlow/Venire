import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import {
  DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG,
  EMPTY_PTILO_TOP_BAR_CUSTOMIZATION,
  labelOfPtiloTopBarPage,
  PTILO_TOP_BAR_PAGE_IDS,
  resolveTopBarZoneForPage,
  withTopBarPageOverride,
} from "../../packages/site-shell/src/shell/ptilo_top_bar_config";

test("Rossi discover & bookshelf pages are registered in top bar customization config", () => {
  expect(PTILO_TOP_BAR_PAGE_IDS).toContain("rossi:discover");
  expect(PTILO_TOP_BAR_PAGE_IDS).toContain("rossi:bookshelf");
  expect(labelOfPtiloTopBarPage("rossi:discover")).toBe("Rossi 发现");
  expect(labelOfPtiloTopBarPage("rossi:bookshelf")).toBe("Rossi 书架");

  const next = withTopBarPageOverride(EMPTY_PTILO_TOP_BAR_CUSTOMIZATION, "rossi:discover", {
    ...DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG,
    showSearchBox: true,
    mergeHeaderRows: false,
    pageActions: [
      { id: "layout", placement: "visible", shaped: true },
      { id: "search", placement: "overflow", shaped: false },
      { id: "refresh", placement: "visible", shaped: true },
    ],
  });
  const resolved = resolveTopBarZoneForPage(next, "rossi:discover");
  expect(resolved.showSearchBox).toBe(true);
  expect(resolved.mergeHeaderRows).toBe(false);
  expect(resolved.pageActions.map((r) => r.id)).toEqual(["layout", "search", "refresh"]);
});

test("RossiDiscoverPage uses connected button groups, hoists waterfall toggle to top bar, and wires top bar customization", () => {
  const read = (file: string) => readFileSync(new URL(file, import.meta.url), "utf8");
  const discover = read("../pages/rossi/RossiDiscoverPage.tsx");
  const scene = read("../pages/rossi/RossiScene.tsx");
  const host = read("../pages/rossi/RossiWorkspaceHost.tsx");
  const navHelpers = read("./appNavHelpers.ts");
  const app = read("../App.tsx");

  // Connected ButtonGroups for tabs & nav & plugin header actions
  expect(discover).toContain('testID="rossi-nav-group"');
  expect(discover).toContain('testID="rossi-home-tabs-group"');
  expect(discover).toContain('testID="rossi-plugin-header-actions"');
  expect(discover).toContain('variant="connected"');

  // Top bar customization adapter + moved waterfall layout toggle
  expect(discover).toContain("<TopBarConfiguredActions");
  expect(discover).toContain("<TopBarInlineSearchSlot");
  expect(discover).toContain('ruleSource="pageActions"');
  expect(discover).toContain('testID: "rossi-layout-toggle"');
  expect(discover).toContain('testID="rossi-density-popover"');
  expect(discover).toContain("onOpenCustomize={props.onOpenTopBarCustomizer}");
  expect(discover).toContain("showFeedHeader={false}");

  // Feed header suppression in RossiScene / RossiScheme
  expect(scene).toContain("showHeader={props.showFeedHeader === false ? false : first}");
  expect(scene).toContain("showHeader={props.showFeedHeader}");

  // Wiring from App -> AppWorkspacePages -> RossiWorkspaceHost -> RossiDiscoverPage + pageActionMetas
  expect(host).toContain("onOpenTopBarCustomizer={props.onOpenTopBarCustomizer}");
  expect(navHelpers).toContain("ROSSI_DISCOVER_PAGE_ACTION_METAS");
  expect(navHelpers).toContain('id: "jump"');
  expect(navHelpers).toContain("resolvePageActionMetasForNav");
  expect(app).toContain("resolvePageActionMetasForNav(editorPage())");
  expect(app).toContain('page === "artist" ? page : selectedNav()');
  expect(app).toContain("liveStage");
  expect(app).toContain("sharedStore.topBarDraft.set({custom,bubble})");
  expect(app).not.toContain("ROSSI_PREVIEW_TABS");

  // Floating source pill removed; page jump hoisted to top bar
  expect(discover).not.toContain("rossi-mobile-source-pill");
  expect(discover).toContain('testID: "rossi-jump-page-toggle"');
  expect(discover).toContain('testID="rossi-jump-page-popover"');
  expect(discover).toContain('testID="rossi-jump-page-input"');
  expect(discover).toContain('testID="rossi-jump-page-submit"');
  expect(discover).toContain('testID="rossi-jump-prev"');
  expect(discover).toContain('testID="rossi-jump-next"');
});

test("four page edges and disabled inline search survive top bar save and restore", async ()=>{
  const {serializeTopBarCustomization,sanitizeTopBarCustomization}=await import("../../packages/site-shell/src/shell/ptilo_top_bar_config");
  for(const rossiPageStyle of ["cover","circle"] as const)
  for(const edge of ["top","bottom","left","right","auto"] as const){
    const draft=withTopBarPageOverride(EMPTY_PTILO_TOP_BAR_CUSTOMIZATION,"rossi:discover",{
      ...DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG,rossiPageEdge:edge,rossiPageStyle,showSearchBox:false,
    });
    const restored=sanitizeTopBarCustomization(serializeTopBarCustomization(draft));
    expect(resolveTopBarZoneForPage(restored,"rossi:discover")).toMatchObject({rossiPageEdge:edge,rossiPageStyle,showSearchBox:false});
    expect(restored.defaultConfig.rossiPageEdge).toBeUndefined();
    expect(restored.defaultConfig.rossiPageStyle).toBeUndefined();
  }
});
