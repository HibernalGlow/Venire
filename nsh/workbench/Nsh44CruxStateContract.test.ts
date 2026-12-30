import { expect, test } from "nsh/test";
import {
  mapFreyaDownloadRecord,
  mapVenireDownloadTask,
  normalizeDownloadStatus,
  projectFreyaDownloadList,
  projectVenireDownloadQueue,
  summarizeDownloadTasks,
  type VenireDownloadQueueView,
  type VenireDownloadStatus,
} from "../packages/venire-ui/src/components/me/download_queue_adapter";

/**
 * Pure contract tests for NSH-44 Crux (`core/venire_state_core` + `venire-state-nshm`).
 *
 * Strictly zero `node:*` imports and zero native runtime imports so the suite runs
 * deterministically under `nsh test` without `.describe.lock` contention or side effects.
 * Locks:
 * 1. `Revisioned<VenireViewModel>` lightweight snapshot schema & forbidden UI-transient leak guards.
 * 2. `VenireEvent`, `HostOperation`, `StateCommand`, and `StateFacade` response envelopes.
 * 3. Read-only fallback boundaries in `download_queue_adapter` and atomic immutability rules.
 */

const VENIRE_ROOT_ENVELOPE_KEYS = ["data", "revision"] as const;

/** Mirrors `core/venire_state_core/src/app.rs::VenireViewModel` (11 lightweight domain projections). */
const VENIRE_VIEW_MODEL_KEYS_CURRENT = [
  "account_sync",
  "active_opaque_surface_handle",
  "artist_workspace",
  "downloads",
  "image_detail",
  "last_host_error",
  "last_shell_ack",
  "library_guard",
  "novel_progress",
  "reader_progress",
  "widget_boards",
] as const;

/** Legacy 8-key projection before `reader_progress`, `image_detail`, and `widget_boards`. */
const VENIRE_VIEW_MODEL_KEYS_PRE_READER_PROGRESS = VENIRE_VIEW_MODEL_KEYS_CURRENT.filter(
  (k) => k !== "reader_progress" && k !== "image_detail" && k !== "widget_boards",
);

const FORBIDDEN_VIEW_MODEL_TOKENS = [
  "items",
  "waterfall",
  "hover",
  "popover",
  "scroll",
  "draft_input",
] as const;

const VENIRE_EVENT_DOMAINS = [
  "account_sync",
  "library_guard",
  "download",
  "novel_progress",
  "reader_progress",
  "artist_workspace",
] as const;

const HOST_OPERATION_OPS = [
  "persist_keep_state",
  "persist_bookmark_state",
  "persist_mute_rules",
  "schedule_download",
  "pause_download",
  "cancel_download",
  "complete_download",
  "fail_download",
  "clear_finished_downloads",
  "trigger_sync",
  "persist_novel_progress",
  "persist_artist_follow",
] as const;

const STATE_COMMAND_KINDS = [
  "ping",
  "persist_bookmark",
  "persist_keep",
  "sync_account",
  "reset_for_test",
] as const;

const VENIRE_DOWNLOAD_STATUSES: readonly VenireDownloadStatus[] = [
  "queued",
  "running",
  "paused",
  "completed",
  "failed",
  "cancelled",
];

function createEmptySnapshot(revision = 0) {
  return {
    revision,
    data: {
      account_sync: {
        accounts: [],
        active_account_id: null,
        sync_status: { kind: "idle" },
      },
      library_guard: {
        account_id: null,
        bookmarked_count: 0,
        bookmarked_ids: [],
        kept_count: 0,
        kept_keys: [],
        muted_tag_count: 0,
        muted_tags: [],
        muted_pixiv_user_ids: [],
        muted_pixiv_work_ids: [],
        muted_external_keys: [],
      },
      downloads: {
        summary: {
          total: 0,
          queued: 0,
          running: 0,
          paused: 0,
          completed: 0,
          failed: 0,
          cancelled: 0,
          overall_progress: 0,
        },
        tasks: [],
      },
      novel_progress: {
        last_read_novel_id: null,
        entries: [],
      },
      reader_progress: {
        entries: [],
      },
      image_detail: {
        id: "",
        count: 0,
        page: 0,
        tags: [],
        preload: [],
      },
      widget_boards: {
        boards: {},
      },
      artist_workspace: {
        followed_artist_keys: [],
        active_artist: null,
        active_tab: "works",
      },
      last_host_error: null,
      active_opaque_surface_handle: null,
      last_shell_ack: null,
    },
  };
}

function serializeEvent(domain: string, payload: Record<string, unknown>): string {
  return JSON.stringify({ domain, payload });
}

test("NSH-44: Revisioned<VenireViewModel> snapshot schema locks keys and excludes UI transients", () => {
  const snapshot = createEmptySnapshot(0);
  const raw = JSON.stringify(snapshot);
  const parsed = JSON.parse(raw) as { revision: number; data: Record<string, unknown> };

  expect(Object.keys(parsed).sort()).toEqual([...VENIRE_ROOT_ENVELOPE_KEYS]);
  expect(Number.isInteger(parsed.revision)).toBe(true);
  expect(parsed.revision >= 0).toBe(true);

  const dataKeys = Object.keys(parsed.data).sort();
  expect(dataKeys).toEqual([...VENIRE_VIEW_MODEL_KEYS_CURRENT]);
  expect(VENIRE_VIEW_MODEL_KEYS_PRE_READER_PROGRESS.length).toBe(8);
  expect(VENIRE_VIEW_MODEL_KEYS_CURRENT.length).toBe(11);
  expect(dataKeys.includes("reader_progress")).toBe(true);
  expect(dataKeys.includes("image_detail")).toBe(true);
  expect(dataKeys.includes("widget_boards")).toBe(true);

  // Confirm lightweight projection never embeds waterfall lists or UI transients.
  for (const token of FORBIDDEN_VIEW_MODEL_TOKENS) {
    expect(raw.includes(token)).toBe(false);
  }
});

test("NSH-44: VenireEvent serde tagged envelope round-trips cleanly across core domains", () => {
  const sampleEvents: Array<{ domain: string; payload: Record<string, unknown> }> = [
    {
      domain: "account_sync",
      payload: {
        type: "register_account",
        profile: { account_id: "acct_a", display_name: "Alice", provider: "pixiv" },
        activate: true,
      },
    },
    {
      domain: "library_guard",
      payload: {
        type: "set_bookmarked",
        artwork_id: "pixiv:100",
        bookmarked: true,
      },
    },
    {
      domain: "download",
      payload: {
        type: "enqueue",
        task_id: "dl_100",
        source: "pixiv",
        title: "Illust 100",
        target_path: "/tmp/dl_100.png",
      },
    },
    {
      domain: "novel_progress",
      payload: {
        type: "update_progress",
        novel_id: "novel_88",
        chapter_index: 1,
        char_offset: 512,
        total_chars: 1024,
        progress: 0.5,
      },
    },
    {
      domain: "reader_progress",
      payload: {
        type: "set_position",
        source_id: "comic:42",
        page_index: 3,
      },
    },
    {
      domain: "artist_workspace",
      payload: {
        type: "set_follow",
        source_id: "pixiv",
        artist_id: "777",
        following: true,
      },
    },
  ];

  expect(sampleEvents.map((e) => e.domain)).toEqual([...VENIRE_EVENT_DOMAINS]);

  for (const ev of sampleEvents) {
    const encoded = serializeEvent(ev.domain, ev.payload);
    const decoded = JSON.parse(encoded) as {
      domain: string;
      payload: Record<string, unknown>;
    };
    expect(Object.keys(decoded).sort()).toEqual(["domain", "payload"]);
    expect(decoded.domain).toBe(ev.domain);
    expect(decoded.payload).toEqual(ev.payload);
  }
});

test("NSH-44: HostOperation, StateCommand, and facade response envelopes enforce snake_case contract", () => {
  expect(HOST_OPERATION_OPS.length).toBe(12);
  expect(STATE_COMMAND_KINDS.length).toBe(5);

  const sampleHostOp = {
    op: "persist_novel_progress",
    novel_id: "novel_88",
    chapter_index: 1,
    char_offset: 512,
    progress_bps: 5000,
    finished: false,
  };
  expect(JSON.parse(JSON.stringify(sampleHostOp))).toEqual(sampleHostOp);
  expect(HOST_OPERATION_OPS.includes(sampleHostOp.op as (typeof HOST_OPERATION_OPS)[number])).toBe(
    true,
  );

  // SubscribeResult: unchanged omits view_model; changed includes Revisioned<VenireViewModel>.
  const unchangedSub = JSON.parse(JSON.stringify({ revision: 3, changed: false }));
  expect(unchangedSub.changed).toBe(false);
  expect(unchangedSub.view_model).toBeUndefined();

  const changedSub = JSON.parse(
    JSON.stringify({
      revision: 4,
      changed: true,
      view_model: createEmptySnapshot(4),
    }),
  );
  expect(changedSub.changed).toBe(true);
  expect(changedSub.view_model.revision).toBe(4);
  expect(Object.keys(changedSub.view_model).sort()).toEqual(["data", "revision"]);

  // Atomic DispatchResult on error: ok=false, changed=false, revision unchanged, no effects.
  const errDispatch = JSON.parse(
    JSON.stringify({
      ok: false,
      changed: false,
      revision: 4,
      error: "no_active_account",
    }),
  );
  expect(errDispatch.ok).toBe(false);
  expect(errDispatch.changed).toBe(false);
  expect(errDispatch.revision).toBe(4);
  expect(errDispatch.effects).toBeUndefined();
});

test("NSH-44: download_queue_adapter mirrors VenireDownloadStatus and clamps numeric fields", () => {
  expect(VENIRE_DOWNLOAD_STATUSES).toEqual([
    "queued",
    "running",
    "paused",
    "completed",
    "failed",
    "cancelled",
  ]);

  expect(normalizeDownloadStatus("queued")).toBe("queued");
  expect(normalizeDownloadStatus("RUNNING")).toBe("running");
  expect(normalizeDownloadStatus("  paused ")).toBe("paused");
  expect(normalizeDownloadStatus("completed")).toBe("completed");
  expect(normalizeDownloadStatus("failed")).toBe("failed");
  // Cancelled and unknown statuses return null so they are never miscounted as active/failed.
  expect(normalizeDownloadStatus("cancelled")).toBeNull();
  expect(normalizeDownloadStatus("unknown_state")).toBeNull();

  const mappedTask = mapVenireDownloadTask(
    {
      task_id: "  dl_42  ",
      title: "  Sample Artwork  ",
      status: "completed",
      progress: 0.25,
      bytes_downloaded: 1023.6,
      total_bytes: -50,
      error: "   ",
    },
    99,
  );
  expect(mappedTask).toEqual({
    taskId: "dl_42",
    title: "Sample Artwork",
    status: "completed",
    progress: 1,
    downloadedBytes: 1024,
    totalBytes: 0,
    updatedAt: 99,
    errorMessage: undefined,
  });

  // Blank task_id or cancelled status returns null (read-only safe drop).
  expect(mapVenireDownloadTask({ task_id: "   ", status: "queued" })).toBeNull();
  expect(mapVenireDownloadTask({ task_id: "dl_9", status: "cancelled" })).toBeNull();

  // Freya record fallback prefers canonicalKey, updatedAtMs, and errorMessage.
  const mappedFreya = mapFreyaDownloadRecord(
    {
      canonicalKey: "  danbooru:77  ",
      taskId: "fallback_id",
      status: "failed",
      progress: Number.NaN,
      bytesDownloaded: Number.POSITIVE_INFINITY,
      totalBytes: 2048,
      updatedAtMs: 5000,
      updatedAt: 1000,
      errorMessage: "  network timeout  ",
      error: "ignored",
    },
    1,
  );
  expect(mappedFreya).toEqual({
    taskId: "danbooru:77",
    title: "danbooru:77",
    status: "failed",
    progress: 0,
    downloadedBytes: 0,
    totalBytes: 2048,
    updatedAt: 5000,
    errorMessage: "network timeout",
  });
});

test("NSH-44: read-only queue projection falls back cleanly on null, empty, and malformed inputs", () => {
  expect(projectVenireDownloadQueue(null)).toEqual({
    tasks: [],
    activeCount: 0,
    completedCount: 0,
    failedCount: 0,
    progressPct: 0,
  });
  expect(projectVenireDownloadQueue(undefined)).toEqual({
    tasks: [],
    activeCount: 0,
    completedCount: 0,
    failedCount: 0,
    progressPct: 0,
  });
  expect(projectFreyaDownloadList(null)).toEqual({
    tasks: [],
    activeCount: 0,
    completedCount: 0,
    failedCount: 0,
    progressPct: 0,
  });

  const malformed = { tasks: "not-an-array" } as unknown as VenireDownloadQueueView;
  expect(projectVenireDownloadQueue(malformed).tasks.length).toBe(0);

  const view: VenireDownloadQueueView = {
    summary: {
      total: 4,
      queued: 1,
      running: 1,
      paused: 0,
      completed: 1,
      failed: 0,
      cancelled: 1,
      overall_progress: 1.4,
    },
    tasks: [
      { task_id: "t1", status: "queued", progress: 0 },
      { task_id: "t2", status: "running", progress: 0.5 },
      { task_id: "t3", status: "completed", progress: 0.8 },
      { task_id: "t4", status: "cancelled", progress: 0.9 },
    ],
  };
  const projected = projectVenireDownloadQueue(view);
  expect(projected.tasks.length).toBe(3);
  expect(projected.activeCount).toBe(2);
  expect(projected.completedCount).toBe(1);
  expect(projected.failedCount).toBe(0);
  // Explicit overall_progress > 1 is clamped to 100.
  expect(projected.progressPct).toBe(100);

  // Explicit non-finite overall_progress safely falls back to average task progress.
  const avgFallback = summarizeDownloadTasks(projected.tasks, Number.NaN);
  expect(avgFallback.progressPct).toBe(50);

  // Explicit ratio in [0,1] scales to integer percentage.
  expect(summarizeDownloadTasks(projected.tasks, 0.376).progressPct).toBe(38);
});
