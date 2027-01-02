import { expect, test } from "nsh/test";
import { createAppBubblesController } from "./appBubblesController";

test("Flutter restore, artist jump and single-step return retain search", () => {
  const b = createAppBubblesController({ accountId: () => 42, local: { state: {
    workspaces: [{workspaceId:"ws-2",displayTitle:"Search",kind:"specialPanel",specialPanelKind:"search"}],
    selectedWorkspaceId:"ws-2",focusStack:["ws-2"],windowMode:"fullscreen",barState:"collapsed",
  }}});
  try {
    expect(b.activeItem()?.route).toBe("search");
    b.openArtist(1001, "Artist");
    const id = b.activeBubbleId()!;
    expect(b.items().length).toBe(2);
    expect(b.view().mountedIds).toEqual([id, "ws-2"]);
    b.openLocalDetail(id, "illust:2");
    b.toggleBarExpanded();
    b.navigateBackInWorkspace();
    expect(b.view().detailId).toBe("illust:2");
    b.navigateBackInWorkspace();
    expect(b.activeBubbleId()).toBe(id);
    b.navigateBackInWorkspace();
    expect(b.activeBubbleId()).toBe("ws-2");
    b.navigateBackInWorkspace();
    expect(b.activeBubbleId()).toBeNull();
    expect(b.items().length).toBe(2);
    b.clear();
    expect(b.items()).toEqual([]);
  } finally { b.dispose(); }
});

test("multi-instance ordinals, pressure eviction and mobile placement use the native core", () => {
  const b = createAppBubblesController({accountId: () => 0, local: {}, isPhone: () => true,
    singleInstance: () => false, mobilePlacementSetting: () => "IN_TOP_BAR"});
  try {
    expect(b.items()).toEqual([]);
    b.openSpecialPanel("search");
    b.openSpecialPanel("search");
    expect(b.items().map(item => item.ordinal)).toEqual([1,2]);
    b.setWindowMode("collapsed");
    b.setBarState("stashed");
    expect(b.barState()).toBe("stashed");
    expect(b.resolvePlacement().showInTopBar).toBe(true);
    expect(b.resolvePlacement(true).showFloatingCapsule).toBe(true);
    b.toggleBarExpanded();
    expect(b.barState()).toBe("expanded");
    b.select(b.items()[0].workspaceId);
    b.toggleFloating();
    expect(b.windowMode()).toBe("floating");
    expect(b.trimUnderMemoryPressure({usedBytes:95,maxBytes:100})).toBe(1);
    expect(b.view().mountedIds.length).toBe(2);
    b.cycle(1);
    expect(b.activeItem()?.dormant).toBe(false);
  } finally { b.dispose(); }
});

test("artist tab, chapters and page cursor survive the nested reader", () => {
  const b = createAppBubblesController({ accountId: () => 0, local: {} });
  try {
    b.openArtist(71, "A");
    const id = b.activeBubbleId()!;
    b.selectTab(id, "novels");
    b.page(id, 30);
    b.openNovel("novel:88", "N");
    expect(b.activeItem()?.contentId).toBe(88);
    b.openNovelSeries("17","S");
    expect(b.activeItem()?.contentId).toBe(17);
    b.navigateBackInWorkspace();
    b.navigateBackInWorkspace();
    expect(b.activeItem()?.tab).toBe("novels");
    expect(b.activeItem()?.offset).toBe(30);
    b.page(id);
    expect(b.activeItem()?.offset).toBe(0);
  } finally { b.dispose(); }
});

test("island gesture cannot close the next workspace after cycling", () => {
  const b = createAppBubblesController({accountId: () => 7, local: {}});
  try {
    b.openTag(" #猫 ");
    const search = b.activeBubbleId()!;
    expect(b.activeItem()?.searchQuery).toBe("猫");
    b.openArtist(123, "Ada");
    const origin = b.activeBubbleId()!;
    b.island(origin);
    const move = (dx: number,dy: number,release: boolean) => b.island(origin,{dx,dy,vx:0,vy:0,release});
    expect(move(-28,1,false).haptic).toBe("selection");
    expect(b.activeBubbleId()).toBe(search);
    move(-32,-80,true);
    expect(b.activeBubbleId()).toBe(search);
    expect(b.items().length).toBe(2);
    b.island(search);
    b.island(search,{dx:1,dy:40,vx:0,vy:0,release:true});
    expect(b.activeBubbleId()).toBeNull();
    expect(b.items().length).toBe(2);
  } finally { b.dispose(); }
});

test("controller exposes batch dismiss and wakeup message consumption", () => {
  const b = createAppBubblesController({ accountId: () => 9, local: {} });
  try {
    b.openArtist(201, "A");
    const a = b.activeBubbleId()!;
    b.openArtist(202, "B");
    const mid = b.activeBubbleId()!;
    b.openArtist(203, "C");
    const c = b.activeBubbleId()!;

    expect(b.dismissBefore(mid)).toBe(true);
    expect(b.items().map(i => i.workspaceId)).toEqual([mid, c]);
    expect(b.dismissAfter(mid)).toBe(true);
    expect(b.items().map(i => i.workspaceId)).toEqual([mid]);

    b.openArtist(204, "D");
    const d = b.activeBubbleId()!;
    expect(b.dismissOther(d)).toBe(true);
    expect(b.items().map(i => i.workspaceId)).toEqual([d]);

    b.dismissDormant(d);
    b.consumeWakeupMessage();
    expect(b.lastWakeupMessage()).toBeNull();

    expect(b.dismissWorkspaces([d])).toBe(true);
    expect(b.items()).toEqual([]);
    expect(b.barState()).toBe("collapsed");
    expect(a).not.toBe(d);
  } finally { b.dispose(); }
});
