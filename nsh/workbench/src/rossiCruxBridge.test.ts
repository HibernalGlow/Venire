import { afterEach, describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import type { StateFacadePort } from "./venireStateBridge";
import { normalizeComicSummary, setBreezeFacadeForRuntime } from "./rossiBackend";
import { asArtwork, formatRossiSourceBadge } from "./rossiArtwork";
import {
  closeRossiReaderSession,
  getRossiDownloadQueueView,
  getRossiReaderSessionView,
  hydrateRossiReaderGlobalPreference,
  hydrateRossiShelfFolders,
  mergeRossiReaderPreferences,
  openRossiReaderSession,
  projectRossiCardBadges,
  resolveRossiShelfContextMenu,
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
          paused_count: 0,
          completed_count: 0,
          failed_count: 0,
          effective_concurrency: 1,
          reader_active: true,
          bytes_per_sec: 1024,
          ordered_task_ids: ["k2", "k1"],
        },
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

    registerRossiDownloads();
    changeRossiDownload({ taskId: "k2", source: "bika", comicId: "2", chapterId: "c1", action: "pause" });
    pauseAllRossiDownloads();
    resumeAllRossiDownloads();
    setRossiDownloadPinned("k2", true);

    expect(getRossiDownloadQueueView()?.reader_active).toBe(true);
    const summaries = rossiDownloadSummaries();
    expect(summaries.map((t) => t.taskId)).toEqual(["rossi:k2", "rossi:k1"]);
    expect(sortByCruxTaskOrder([{ taskId: "rossi:k1" }, { taskId: "rossi:k2" }], ["k2", "k1"]).map((t) => t.taskId)).toEqual([
      "rossi:k2",
      "rossi:k1",
    ]);
    expect(mock.dispatched.map((d) => (d.payload as { op: string }).op)).toEqual([
      "pause_task",
      "pause_all",
      "resume_all",
      "set_task_pinned",
    ]);
  });

  test("TSX source pages wire all four integrations cleanly", () => {
    const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), "utf8");
    expect(read("../pages/rossi/RossiFeed.tsx")).toContain("projectRossiCardBadges");
    expect(read("../pages/rossi/RossiBookshelfPage.tsx")).toContain("resolveRossiShelfContextMenu");
    expect(read("./PtiloReaderHost.tsx")).toContain("openRossiReaderSession");
    expect(read("./rossiDownloads.ts")).toContain("sortByCruxTaskOrder");
  });
});
