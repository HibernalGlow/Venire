import { describe, expect, test } from "bun:test";
import {
  ROSSI_DEFAULT_TAB,
  ROSSI_WORKSPACE_ID,
  buildRossiMobileDockTabs,
  buildRossiSidebarDestinations,
  isHiddenLegacyBreezeWorkspace,
  isRossiNavId,
  isRossiWorkspaceId,
  normalizeRossiNavId,
} from "./rossiContract";
import {
  buildComicDetailData,
  encodeBreezeCoverUrl,
  normalizeComicSummary,
} from "./rossiBackend";
import { breezeComicReaderLaunch } from "./ptilo/readerLaunch";
import {
  dispatchResolvedAction,
  formatInputDescriptor,
  getNineGridActionMap,
  setNineGridCellAction,
  type OperationBindingEntry,
} from "../../packages/reader-kit/src/rossi/rossi_operation_binding";
import { VenireBreezePictureUrl } from "./flutter_parity/venire_source_contracts/breeze_plugin_bridge";

describe("Rossi aggregator site contract (NSH-95)", () => {
  test("exposes single rossi workspace and hides legacy breeze.* workspaces", () => {
    expect(isRossiWorkspaceId(ROSSI_WORKSPACE_ID)).toBe(true);
    expect(isRossiWorkspaceId("breeze.jmcomic")).toBe(false);
    expect(isHiddenLegacyBreezeWorkspace("breeze.jmcomic")).toBe(true);
    expect(isHiddenLegacyBreezeWorkspace("breeze.copymanga")).toBe(true);
    expect(isHiddenLegacyBreezeWorkspace("rossi")).toBe(false);
    expect(isHiddenLegacyBreezeWorkspace("ptilo")).toBe(false);
  });

  test("desktop sidebar has 3 groups with Discover, Search, Updates, Bookshelf, Skwir, Plugins, Downloads, Settings", () => {
    const withWulfperl = buildRossiSidebarDestinations(true);
    expect(withWulfperl.map((d) => d.id)).toEqual([
      "rossi:discover",
      "rossi:search",
      "rossi:updates",
      "rossi:bookshelf",
      "wulfperl",
      "rossi:plugins",
      "downloads",
      "settings",
    ]);
    expect(withWulfperl.find((d) => d.id === "wulfperl")?.label).toBe("Skwir");
    const withoutWulfperl = buildRossiSidebarDestinations(false);
    expect(withoutWulfperl.some((d) => d.id === "wulfperl")).toBe(false);
    expect(isRossiNavId(ROSSI_DEFAULT_TAB)).toBe(true);
    expect(normalizeRossiNavId("unknown")).toBe(ROSSI_DEFAULT_TAB);
    expect(normalizeRossiNavId("wulfperl", true)).toBe("wulfperl");
    expect(normalizeRossiNavId("wulfperl", false)).toBe(ROSSI_DEFAULT_TAB);
  });

  test("mobile dock keeps 5 core slots and exposes Skwir when enabled", () => {
    const tabs = buildRossiMobileDockTabs();
    expect(tabs.map((t) => t.id)).toEqual([
      "rossi:discover",
      "rossi:bookshelf",
      "rossi:search",
      "rossi:updates",
      "rossi:plugins",
    ]);
    const withSkwir = buildRossiMobileDockTabs(true);
    expect(withSkwir.map((t) => t.id)).toEqual([
      "rossi:discover",
      "rossi:bookshelf",
      "wulfperl",
      "rossi:search",
      "rossi:updates",
    ]);
    expect(withSkwir.find((t) => t.id === "wulfperl")?.label).toBe("Skwir");
  });
});

describe("Rossi backend adapters & reader launch (NSH-93 / NSH-96)", () => {
  test("encodes Breeze picture cover objects into venire-breeze:// URLs", () => {
    const url = encodeBreezeCoverUrl("bika", { url: "https://cdn.example.com/1.jpg", path: "1.jpg" }, "c1");
    expect(url.startsWith("venire-breeze://")).toBe(true);
    const decoded = VenireBreezePictureUrl.tryDecode(url);
    expect(decoded?.pluginId).toBe("bika");
    expect(decoded?.cartoonId).toBe("c1");
  });

  test("maps comic summary + chapters into unified PtiloArtworkDetailData", () => {
    const summary = normalizeComicSummary("jm", {
      comicId: "123",
      title: "Sample Manga",
      author: "Author A",
      tags: ["热血", "奇幻"],
      cover: "https://cdn.example.com/cover.webp",
    });
    const detail = buildComicDetailData(
      summary,
      [{ chapterId: "ch1", title: "第1话" }],
      { lastReadChapterId: "ch1", lastReadPageIndex: 3, readChapterIds: ["ch1"] },
    );
    expect(detail.id).toBe("breeze:jm:123");
    expect(detail.breezePluginId).toBe("jm");
    expect(detail.chapters?.length).toBe(1);
    expect(detail.lastReadPageIndex).toBe(3);
  });

  test("builds breezeComic ReaderLaunch preserving venire-breeze:// slots", () => {
    const breezeUrl = encodeBreezeCoverUrl("jm", { url: "https://cdn.example.com/p1.webp" }, "123");
    const launch = breezeComicReaderLaunch({
      title: "Sample Manga",
      pluginId: "jm",
      comicId: "123",
      chapterId: "ch1",
      chapterTitle: "第1话",
      chapterOrder: 0,
      chapters: [{ chapterId: "ch1", title: "第1话" }],
      pages: [breezeUrl],
      requested: 0,
    });
    expect(launch?.source.kind).toBe("breezeComic");
    expect(launch?.count).toBe(1);
  });
});

describe("Operation binding & nine-grid helpers (NSH-94)", () => {
  test("updates nine-grid cells and dispatches direction-resolved actions", () => {
    let list: readonly OperationBindingEntry[] = [];
    list = setNineGridCellAction(list, "top-left", "reader.toggle-bookmark", "mouse");
    list = setNineGridCellAction(list, "middle-right", "reader.page-right", "mouse");
    const map = getNineGridActionMap(list, "mouse");
    expect(map["top-left"]).toBe("reader.toggle-bookmark");
    expect(map["middle-right"]).toBe("reader.page-right");
    expect(formatInputDescriptor(list[0].input)).toContain("左上");

    let called = "";
    const ok = dispatchResolvedAction(
      { matched: true, action: "reader.page-right", pageTurn: "previous" },
      {
        onNextPage: () => { called = "next"; },
        onPrevPage: () => { called = "prev"; },
        onToggleControls: () => { called = "menu"; },
        onZoomIn: () => { called = "zin"; },
        onZoomOut: () => { called = "zout"; },
        onResetView: () => { called = "reset"; },
      },
    );
    expect(ok).toBe(true);
    expect(called).toBe("prev");
  });
});

test("reader grid keeps global defaults and ignores video, modal and secondary clicks", () => {
  const base = setNineGridCellAction([], "middle-right", "reader.page-right")[0];
  const global = {...base, context: "global"};
  const video = {...base, context: "video", action:"video.seek-forward"};
  const modal = {...base, context: "modal", action:"modal.close"};
  const secondary = {...base, input:{...base.input,button:2}, action:"reader.open-settings"};
  const defaults = [global, video, modal, secondary];
  expect(getNineGridActionMap(defaults)["middle-right"]).toBe("reader.page-right");
  const edited = setNineGridCellAction(defaults,"middle-right","reader.toggle-controls");
  expect(getNineGridActionMap(edited)["middle-right"]).toBe("reader.toggle-controls");
  expect(edited).toContain(secondary);
  expect(getNineGridActionMap(edited,"touch")["middle-right"]).toBeNull();
  const touch = setNineGridCellAction(edited,"middle-right","reader.page-left","touch");
  expect(getNineGridActionMap(touch,"touch")["middle-right"]).toBe("reader.page-left");
});
