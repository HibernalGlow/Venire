import { afterEach, describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import type { StateFacadePort } from "./venireStateBridge";
import { normalizeComicSummary, setBreezeFacadeForRuntime } from "./rossiBackend";
import { asArtwork, formatRossiSourceBadge } from "./rossiArtwork";
import {
  applyRossiCloudCatalog,
  closeRossiReaderSession,
  compareRossiPluginVersions,
  findDownloadChapterViaCrux,
  getRossiDownloadQueueView,
  getRossiPluginsView,
  getRossiReaderSessionView,
  hydrateRossiPluginRegistry,
  hydrateRossiReaderGlobalPreference,
  hydrateRossiShelfFolders,
  hydrateRossiSubscriptions,
  invalidateRossiPluginBytecodeCrux,
  markRossiSubscriptionReadCrux,
  mergeRossiReaderPreferences,
  openRossiReaderSession,
  projectRossiCardBadges,
  reorderRossiPluginsCrux,
  requestRossiWebLoginCrux,
  resolveRossiShelfContextMenu,
  setRossiPluginEnabledCrux,
  setRossiStateFacadeForTest,
  sortByCruxTaskOrder,
  turnRossiReaderPage,
} from "./rossiCruxBridge";
import {
  changeRossiDownload,
  pauseAllRossiDownloads,
  registerRossiDownloads,
  resumeAllRossiDownloads,
  rossiDownloadSummaries,
  setRossiDownloadPinned,
} from "./rossiDownloads";

function createMockStateFacade(opts?: {
  viewModel?: Record<string, unknown>;
  onQuery?: (req: Record<string, unknown>) => unknown;
}) {
  const dispatched: Record<string, unknown>[] = [];
  const queries: Record<string, unknown>[] = [];
  let rev = 0;
  const facade: StateFacadePort = {
    dispatch(eventJson: string) {
      const parsed = JSON.parse(eventJson) as Record<string, unknown>;
      dispatched.push(parsed);
      rev += 1;
      return JSON.stringify({ ok: true, changed: true, revision: rev, effects: [] });
    },
    subscribe(sinceRevision: number) {
      return JSON.stringify({
        revision: rev,
        changed: rev > sinceRevision,
        view_model: { revision: rev, data: opts?.viewModel ?? {} },
      });
    },
    getViewModel() {
      return JSON.stringify({ revision: rev, data: opts?.viewModel ?? {} });
    },
    async execute(commandJson: string) {
      const parsed = JSON.parse(commandJson) as { kind: string };
      return JSON.stringify({ ok: true, command: parsed.kind, revision: rev });
    },
    rossiQuery(requestJson: string) {
      const req = JSON.parse(requestJson) as Record<string, unknown>;
      queries.push(req);
      const res = opts?.onQuery ? opts.onQuery(req) : null;
      return JSON.stringify(res ?? { error: "unhandled" });
    },
  };
  return { facade, dispatched, queries };
}

afterEach(() => {
  setRossiStateFacadeForTest(undefined);
  setBreezeFacadeForRuntime(null);
});

describe("Rossi Crux NSH TSX integrations", () => {
  test("1. Discover card badges query StateFacade.rossiQuery(project_cards) and decorate artwork", () => {
    const mock = createMockStateFacade({
      onQuery(req) {
        if (req.op === "project_cards") {
          return [
            {
              showDownload: true,
              showRead: true,
              showUnread: true,
              translation: { kind: "translated", matched_text: "汉化", matched_in_title: true },
              highlights: { artist: "Alice", tags: ["witch"], labels: { witch: "魔女" } },
            },
          ];
        }
        return null;
      },
    });
    setRossiStateFacadeForTest(mock.facade);

    const book = normalizeComicSummary("bika", {
      id: "42",
      title: "[汉化] Witch Story",
      author: "Alice",
      tags: ["witch"],
      unread: true,
    });
    const projected = projectRossiCardBadges([book]);
    expect(mock.queries).toHaveLength(1);
    expect(mock.queries[0].op).toBe("project_cards");
    expect(projected).toHaveLength(1);
    expect(formatRossiSourceBadge(projected![0])).toBe("Rossi · 汉化 · 未读");

    const art = asArtwork(book, "file:///c.jpg", undefined, projected![0]);
    expect(art.sourceLabel).toBe("Rossi · 汉化 · 未读");
    expect(art.artistRelation).toBe("bookmarked");
    expect(art.tags?.[0]).toEqual({ name: "witch", label: "魔女", kind: "favorite" });
  });

  test("2. Bookshelf context menu resolves through rossiQuery(resolve_context_menu) and hydrates folders", () => {
    const mock = createMockStateFacade({
      onQuery(req) {
        if (req.op === "resolve_context_menu") {
          return {
            top_strip: [{ id: "open_detail", visibility: "normal", pin: "top", icon_only: true }],
            top_rows: [],
            list: [{ id: "link_folder", visibility: "normal", pin: "none", icon_only: false }],
            collapsed: [],
            bottom_rows: [],
            bottom_strip: [],
            ephemeral: [{ id: "search_author", visibility: "normal", pin: "none", icon_only: false }],
          };
        }
        return null;
      },
    });
    setRossiStateFacadeForTest(mock.facade);

    hydrateRossiShelfFolders([{ sync_id: "f1", name: "精选", folder_type: "favorite" }]);
    expect(mock.dispatched[0]).toMatchObject({
      domain: "rossi_shelf",
      payload: { op: "hydrate_folders" },
    });

    const plan = resolveRossiShelfContextMenu({
      scope: "bookshelf_favorites",
      entries: [
        { id: "open_detail", available: true, persistent: true },
        { id: "link_folder", available: true, persistent: true },
        { id: "search_author", available: true, persistent: false },
      ],
    });
    expect(mock.queries[0].op).toBe("resolve_context_menu");
    expect(plan.top_strip.map((e) => e.id)).toEqual(["open_detail"]);
    expect(plan.list.map((e) => e.id)).toEqual(["link_folder"]);
    expect(plan.ephemeral.map((e) => e.id)).toEqual(["search_author"]);
  });

  test("3. Reader preferences & lifecycle dispatch rossi_reader_session + ReaderActivityGate", () => {
    const mock = createMockStateFacade({
      viewModel: {
        rossi_reader_session: {
          session_epoch: 2,
          active_book_key: "bika:42",
          active_chapter_id: "ch1",
          current_page_index: 3,
          effective_preference: {
            read_mode: 2,
            double_page_mode: true,
            double_page_offset: false,
            auto_trim_enabled: true,
            trim_threshold: 16,
            sr_enabled: false,
            sr_model: "real_cugan",
            colorize_enabled: false,
            ocr_enabled: false,
            ocr_display_mode: "overlay",
          },
          original_compare: false,
        },
      },
    });
    setRossiStateFacadeForTest(mock.facade);

    hydrateRossiReaderGlobalPreference({ readMode: 0, doublePageMode: false });
    openRossiReaderSession({ uniqueKey: "bika:42", chapterId: "ch1", pageIndex: 3 });
    turnRossiReaderPage(4);
    const merged = mergeRossiReaderPreferences(
      { readMode: 0, doublePageMode: false, invertWheelDirection: true },
      getRossiReaderSessionView(),
    );
    expect(merged.readMode).toBe(2);
    expect(merged.doublePageMode).toBe(true);
    expect(merged.invertWheelDirection).toBe(true);

    closeRossiReaderSession();
    expect(mock.dispatched.map((d) => `${d.domain}:${(d.payload as { op: string }).op}`)).toEqual([
      "rossi_reader_session:set_global_preference",
      "rossi_download:set_reader_active",
      "rossi_reader_session:open_book",
      "rossi_reader_session:turn_page",
      "rossi_download:set_reader_active",
      "rossi_reader_session:close_book",
    ]);
  });

  test("4. Download center mirrors queue mutations to Crux rossi_download and respects ordered_task_ids", () => {
    const mock = createMockStateFacade({
      viewModel: {
        rossi_download: {
          active_count: 1,
          queued_count: 1,
          yielded_count: 1,
          paused_count: 0,
          completed_count: 0,
          failed_count: 0,
          cancelled_count: 0,
          effective_concurrency: 1,
          reader_active: true,
          bytes_per_sec: 1024,
          storage_summary: { total_bytes: 2048, comic_count: 1, chapter_count: 2 },
          ordered_task_ids: ["k2", "k1"],
        },
      },
      onQuery(req) {
        if (req.op === "find_download_chapter") {
          return { chapter: { id: "c1", request_id: "req_c1", order: 1 } };
        }
        return null;
      },
    });
    setRossiStateFacadeForTest(mock.facade);
    setBreezeFacadeForRuntime({
      initStorage: () => JSON.stringify({ ok: true, data: {} }),
      bookshelfMutate: () => JSON.stringify({ ok: true, data: {} }),
      bookshelfQuery: (op: string) =>
        JSON.stringify({
          ok: true,
          data:
            op === "offline.list"
              ? [
                  { key: "k1", source: "bika", comicId: "1", chapterId: "c1", title: "A", chapterTitle: "1", status: "queued", done: 0, total: 10, path: "/a", updatedAt: 1 },
                  { key: "k2", source: "bika", comicId: "2", chapterId: "c1", title: "B", chapterTitle: "1", status: "running", done: 5, total: 10, path: "/b", updatedAt: 2 },
                ]
              : [],
        }),
    } as unknown as Parameters<typeof setBreezeFacadeForRuntime>[0]);

    const matched = findDownloadChapterViaCrux(
      [{ id: "c1", request_id: "req_c1", order: 1 }],
      "req_c1",
      false,
    );
    expect(matched?.id).toBe("c1");
    expect(mock.queries[0].op).toBe("find_download_chapter");

    registerRossiDownloads();
    changeRossiDownload({ taskId: "k2", source: "bika", comicId: "2", chapterId: "c1", action: "pause" });
    changeRossiDownload({ taskId: "k2", source: "bika", comicId: "2", chapterId: "c1", action: "retry" });
    changeRossiDownload({ taskId: "k2", source: "bika", comicId: "2", chapterId: "c1", action: "cancel" });
    changeRossiDownload({ taskId: "k2", source: "bika", comicId: "2", chapterId: "c1", action: "delete" });
    pauseAllRossiDownloads();
    resumeAllRossiDownloads();
    setRossiDownloadPinned("k2", true);

    const view = getRossiDownloadQueueView();
    expect(view?.reader_active).toBe(true);
    expect(view?.yielded_count).toBe(1);
    expect(view?.cancelled_count).toBe(0);
    expect(view?.storage_summary?.total_bytes).toBe(2048);
    const summaries = rossiDownloadSummaries();
    expect(summaries.map((t) => t.taskId)).toEqual(["rossi:k2", "rossi:k1"]);
    expect(sortByCruxTaskOrder([{ taskId: "rossi:k1" }, { taskId: "rossi:k2" }], ["k2", "k1"]).map((t) => t.taskId)).toEqual([
      "rossi:k2",
      "rossi:k1",
    ]);
    expect(mock.dispatched.map((d) => (d.payload as { op: string }).op)).toEqual([
      "pause_task",
      "retry_task",
      "cancel_task",
      "delete_downloaded_comic",
      "pause_all",
      "resume_all",
      "set_task_pinned",
    ]);
  });

  test("5. Plugins, cloud catalog, bytecode cache, subscriptions & web login dispatch rossi_plugins", () => {
    const mock = createMockStateFacade({
      viewModel: {
        rossi_plugins: {
          plugins: [
            { uuid: "bika", name: "Bika", version: "1.2.0", enabled: true, sort_order: 0, available_update_version: "1.3.0" },
          ],
          updatable_count: 1,
          unread_subscription_count: 1,
          web_login: { awaiting_web_view: { plugin_id: "bika", login_url: "https://example.org/login" } },
        },
      },
      onQuery(req) {
        if (req.op === "compare_version") {
          return { ordering: req.left === "1.3.0" && req.right === "1.2.0" ? 1 : 0 };
        }
        return null;
      },
    });
    setRossiStateFacadeForTest(mock.facade);

    expect(compareRossiPluginVersions("1.3.0", "1.2.0")).toBe(1);
    expect(compareRossiPluginVersions("1.2.0", "1.2.0")).toBe(0);

    hydrateRossiPluginRegistry([
      { uuid: "bika", name: "Bika", version: "1.2.0", enabled: true, sort_order: 0 },
    ]);
    applyRossiCloudCatalog([{ uuid: "bika", version: "1.3.0", channel: "stable" }]);
    setRossiPluginEnabledCrux("bika", false);
    reorderRossiPluginsCrux(["bika"]);
    invalidateRossiPluginBytecodeCrux("bika");
    hydrateRossiSubscriptions([
      { unique_key: "bika:witch", plugin_id: "bika", keyword: "witch", has_update: true },
    ]);
    markRossiSubscriptionReadCrux("bika:witch", 12345);
    requestRossiWebLoginCrux("bika", "https://example.org/login");

    expect(getRossiPluginsView()?.updatable_count).toBe(1);
    expect(getRossiPluginsView()?.unread_subscription_count).toBe(1);
    expect(mock.dispatched.map((d) => `${d.domain}:${(d.payload as { op: string }).op}`)).toEqual([
      "rossi_plugins:hydrate_registry",
      "rossi_plugins:apply_cloud_catalog",
      "rossi_plugins:set_plugin_enabled",
      "rossi_plugins:reorder_plugins",
      "rossi_plugins:invalidate_bytecode_cache",
      "rossi_plugins:hydrate_subscriptions",
      "rossi_plugins:mark_subscription_read",
      "rossi_plugins:request_web_login",
    ]);
  });

  test("5. Full preference hydration, override, AI status & stateless queries route through Crux", () => {
    const mock = createMockStateFacade({
      viewModel: {
        rossi_reader_session: {
          session_epoch: 5,
          active_book_key: "bika:42",
          active_chapter_id: "ch1",
          current_page_index: 2,
          prev_book_key: "bika:41",
          next_book_key: "bika:43",
          effective_preference: {
            read_mode: 2,
            double_page_mode: true,
            double_page_offset: true,
            auto_trim_enabled: true,
            trim_threshold: 24,
            sr_enabled: true,
            sr_model: "realesrgan_4x",
            colorize_enabled: true,
            ocr_enabled: true,
            ocr_display_mode: "bilingual",
          },
          original_compare: true,
        },
      },
      onQuery(req) {
        if (req.op === "eval_sr_condition") return "run";
        if (req.op === "resolve_quick_read") {
          return { chapter_id: "ch2", page_index: 3, use_offline: true };
        }
        return null;
      },
    });
    setRossiStateFacadeForTest(mock.facade);

    const {
      evalRossiSuperResolutionCondition,
      resolveRossiQuickRead,
      setRossiBookPreferenceOverride,
      setRossiEnhancementPageStatus,
      setRossiOcrPageStatus,
      toBookPreferenceOverride,
      toggleRossiOriginalCompare,
      updateRossiVideoState,
    } = require("./rossiCruxBridge") as typeof import("./rossiCruxBridge");

    hydrateRossiReaderGlobalPreference({
      readMode: 2,
      doublePageMode: true,
      doublePageLeadingBlank: true,
      autoTrimPageMargins: true,
      upscaleAutoEnabled: true,
      translateAutoPage: true,
    });
    expect(mock.dispatched[0]).toMatchObject({
      domain: "rossi_reader_session",
      payload: {
        op: "set_global_preference",
        preference: {
          read_mode: 2,
          double_page_mode: true,
          double_page_offset: true,
          auto_trim_enabled: true,
          sr_enabled: true,
          ocr_enabled: true,
        },
      },
    });

    openRossiReaderSession({
      uniqueKey: "bika:42",
      chapterId: "ch1",
      pageIndex: 2,
      shelfContextKeys: ["bika:41", "bika:42", "bika:43"],
    });
    setRossiBookPreferenceOverride(
      "bika:42",
      toBookPreferenceOverride({ autoTrimPageMargins: true, upscaleAutoEnabled: true }),
    );
    setRossiOcrPageStatus(5, 2, "ready");
    setRossiEnhancementPageStatus(5, 2, "running");
    toggleRossiOriginalCompare(true);
    updateRossiVideoState({
      active: true,
      page_index: 2,
      position_ms: 1200,
      duration_ms: 8000,
      paused: false,
      muted: false,
      subtitle_track: "zh",
    });

    const merged = mergeRossiReaderPreferences(
      { readMode: 0, doublePageMode: false, autoTrimPageMargins: false },
      getRossiReaderSessionView(),
    );
    expect(merged.autoTrimPageMargins).toBe(true);
    expect(merged.doublePageLeadingBlank).toBe(true);
    expect(merged.upscaleAutoEnabled).toBe(true);
    expect(merged.translateAutoPage).toBe(true);

    expect(
      evalRossiSuperResolutionCondition(true, {
        source_width: 800,
        source_height: 1200,
        viewport_width: 1600,
        viewport_height: 2400,
        scale_factor: 2,
        force_upscale: false,
        is_animated: false,
      }),
    ).toBe("run");
    expect(
      resolveRossiQuickRead({
        lastReadChapterId: "ch2",
        lastReadPageIndex: 3,
        orderedChapterIds: ["ch1", "ch2"],
        readChapterIds: ["ch1"],
        downloadedChapterIds: ["ch2"],
      }),
    ).toEqual({ chapter_id: "ch2", page_index: 3, use_offline: true });
    expect(mock.queries.map((q) => q.op)).toEqual(["eval_sr_condition", "resolve_quick_read"]);
    expect(mock.dispatched.map((d) => `${d.domain}:${(d.payload as { op: string }).op}`)).toEqual([
      "rossi_reader_session:set_global_preference",
      "rossi_download:set_reader_active",
      "rossi_reader_session:open_book",
      "rossi_reader_session:set_book_preference_override",
      "rossi_reader_session:set_ocr_page_status",
      "rossi_reader_session:set_enhancement_page_status",
      "rossi_reader_session:toggle_original_compare",
      "rossi_reader_session:update_video_state",
    ]);
  });

  test("TSX source pages wire all integrations cleanly", () => {
    const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), "utf8");
    expect(read("../pages/rossi/RossiFeed.tsx")).toContain("projectRossiCardBadges");
    expect(read("../pages/rossi/RossiBookshelfPage.tsx")).toContain("resolveRossiShelfContextMenu");
    expect(read("./PtiloReaderHost.tsx")).toContain("openRossiReaderSession");
    expect(read("./PtiloReaderHost.tsx")).toContain("setRossiBookPreferenceOverride");
    expect(read("./PtiloReaderHost.tsx")).toContain("shelfContextKeys");
    expect(read("./rossiDownloads.ts")).toContain("sortByCruxTaskOrder");
    expect(read("./DownloadWorkspace.tsx")).toContain("findDownloadChapterViaCrux");
    expect(read("./DownloadWorkspace.tsx")).toContain("pauseAllRossiDownloads");
    expect(read("./DownloadWorkspace.tsx")).toContain("resumeAllRossiDownloads");
    expect(read("../pages/rossi/RossiPluginsPage.tsx")).toContain("compareRossiPluginVersions");
    expect(read("../pages/rossi/RossiPluginsPage.tsx")).toContain("hydrateRossiPluginRegistry");
    expect(read("../pages/rossi/RossiUpdatesPage.tsx")).toContain("hydrateRossiSubscriptions");
    expect(read("../pages/rossi/RossiUpdatesPage.tsx")).toContain("markRossiSubscriptionReadCrux");
  });
});
