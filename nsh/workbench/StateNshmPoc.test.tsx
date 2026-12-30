import { expect, test } from "nsh/test";
import { StateFacade } from "venire-state-nshm";

test("NSH-44: venire-state-nshm facade dispatch/subscribe/getViewModel/execute with account isolation and monotonic revision", async () => {
  const resetRes = JSON.parse(
    await StateFacade.execute(JSON.stringify({ kind: "reset_for_test" })),
  );
  expect(resetRes.ok).toBe(true);
  expect(resetRes.revision).toBe(0);

  // Reject library mutation when no account is active (atomic: revision stays 0)
  const noAccountErr = JSON.parse(
    StateFacade.dispatch(
      JSON.stringify({
        domain: "library_guard",
        payload: { type: "set_bookmarked", artwork_id: "pixiv:100", bookmarked: true },
      }),
    ),
  );
  expect(noAccountErr.ok).toBe(false);
  expect(noAccountErr.revision).toBe(0);

  // Register and activate account A
  const regA = JSON.parse(
    StateFacade.dispatch(
      JSON.stringify({
        domain: "account_sync",
        payload: {
          type: "register_account",
          profile: { account_id: "acct_a", display_name: "Alice", provider: "pixiv" },
          activate: true,
        },
      }),
    ),
  );
  expect(regA.ok).toBe(true);
  expect(regA.changed).toBe(true);
  expect(regA.revision).toBe(1);

  // Subscribe delta check: since_revision=0 returns changed + view_model
  const sub1 = JSON.parse(StateFacade.subscribe(0));
  expect(sub1.changed).toBe(true);
  expect(sub1.revision).toBe(1);
  expect(sub1.view_model.data.account_sync.active_account_id).toBe("acct_a");

  // Subscribe delta check: since_revision=1 returns changed=false and omits view_model
  const subNoChange = JSON.parse(StateFacade.subscribe(1));
  expect(subNoChange.changed).toBe(false);
  expect(subNoChange.view_model).toBeUndefined();

  // Bookmark & Keep under account A
  const bmA = JSON.parse(
    StateFacade.dispatch(
      JSON.stringify({
        domain: "library_guard",
        payload: { type: "set_bookmarked", artwork_id: "pixiv:100", bookmarked: true },
      }),
    ),
  );
  expect(bmA.ok).toBe(true);
  expect(bmA.changed).toBe(true);
  expect(bmA.revision).toBe(2);

  // Idempotent duplicate bookmark does not increment revision
  const bmDup = JSON.parse(
    StateFacade.dispatch(
      JSON.stringify({
        domain: "library_guard",
        payload: { type: "set_bookmarked", artwork_id: "pixiv:100", bookmarked: true },
      }),
    ),
  );
  expect(bmDup.ok).toBe(true);
  expect(bmDup.changed).toBe(false);
  expect(bmDup.revision).toBe(2);

  // Async execute helper persists Keep state
  const keepExec = JSON.parse(
    await StateFacade.execute(
      JSON.stringify({ kind: "persist_keep", key: "danbooru:42", kept: true }),
    ),
  );
  expect(keepExec.ok).toBe(true);
  expect(keepExec.revision).toBe(3);

  const vmA = JSON.parse(StateFacade.getViewModel());
  expect(vmA.revision).toBe(3);
  expect(vmA.data.library_guard.bookmarked_count).toBe(1);
  expect(vmA.data.library_guard.kept_count).toBe(1);
  expect(vmA.data.library_guard.bookmarked_ids).toContain("pixiv:100");
  expect(vmA.data.library_guard.kept_keys).toContain("danbooru:42");

  // Register and switch to account B -> library guard projection is isolated
  const regB = JSON.parse(
    StateFacade.dispatch(
      JSON.stringify({
        domain: "account_sync",
        payload: {
          type: "register_account",
          profile: { account_id: "acct_b", display_name: "Bob", provider: "booru" },
          activate: true,
        },
      }),
    ),
  );
  expect(regB.ok).toBe(true);
  expect(regB.revision).toBe(4);

  const vmB = JSON.parse(StateFacade.getViewModel());
  expect(vmB.data.account_sync.active_account_id).toBe("acct_b");
  expect(vmB.data.library_guard.bookmarked_count).toBe(0);
  expect(vmB.data.library_guard.kept_count).toBe(0);

  // Async sync_account switches back to account A and enters syncing state
  const syncRes = JSON.parse(
    await StateFacade.execute(
      JSON.stringify({ kind: "sync_account", account_id: "acct_a" }),
    ),
  );
  expect(syncRes.ok).toBe(true);

  const vmAfterSync = JSON.parse(StateFacade.getViewModel());
  expect(vmAfterSync.data.account_sync.active_account_id).toBe("acct_a");
  expect(vmAfterSync.data.account_sync.sync_status.kind).toBe("syncing");
  expect(vmAfterSync.data.library_guard.bookmarked_count).toBe(1);
  expect(vmAfterSync.data.library_guard.kept_count).toBe(1);
});

test("NSH-44: bookmark/keep trim, remove_account fallback, sync_status clamping, and lightweight projection schema", async () => {
  const resetRes = JSON.parse(
    await StateFacade.execute(JSON.stringify({ kind: "reset_for_test" })),
  );
  expect(resetRes.ok).toBe(true);
  expect(resetRes.revision).toBe(0);

  // Register A (auto-activates) and B (inactive)
  JSON.parse(
    StateFacade.dispatch(
      JSON.stringify({
        domain: "account_sync",
        payload: {
          type: "register_account",
          profile: { account_id: "acct_1", display_name: "One", provider: "pixiv" },
          activate: false,
        },
      }),
    ),
  );
  JSON.parse(
    StateFacade.dispatch(
      JSON.stringify({
        domain: "account_sync",
        payload: {
          type: "register_account",
          profile: { account_id: "acct_2", display_name: "Two", provider: "booru" },
          activate: false,
        },
      }),
    ),
  );
  const vmInit = JSON.parse(StateFacade.getViewModel());
  expect(vmInit.revision).toBe(2);
  expect(vmInit.data.account_sync.active_account_id).toBe("acct_1");

  // Blank bookmark/keep rejected atomically without incrementing revision
  const blankBm = JSON.parse(
    StateFacade.dispatch(
      JSON.stringify({
        domain: "library_guard",
        payload: { type: "set_bookmarked", artwork_id: "   ", bookmarked: true },
      }),
    ),
  );
  expect(blankBm.ok).toBe(false);
  expect(blankBm.revision).toBe(2);

  const blankKeep = JSON.parse(
    StateFacade.dispatch(
      JSON.stringify({
        domain: "library_guard",
        payload: { type: "set_kept", key: " ", kept: true },
      }),
    ),
  );
  expect(blankKeep.ok).toBe(false);
  expect(blankKeep.revision).toBe(2);

  // Whitespace-trimmed bookmark, keep, and lowercased muted tag
  const bmTrim = JSON.parse(
    StateFacade.dispatch(
      JSON.stringify({
        domain: "library_guard",
        payload: { type: "set_bookmarked", artwork_id: "  pixiv:99  ", bookmarked: true },
      }),
    ),
  );
  expect(bmTrim.ok).toBe(true);
  expect(bmTrim.revision).toBe(3);

  const keepTrim = JSON.parse(
    StateFacade.dispatch(
      JSON.stringify({
        domain: "library_guard",
        payload: { type: "set_kept", key: "  yandere:7  ", kept: true },
      }),
    ),
  );
  expect(keepTrim.ok).toBe(true);
  expect(keepTrim.revision).toBe(4);

  const muteRes = JSON.parse(
    StateFacade.dispatch(
      JSON.stringify({
        domain: "library_guard",
        payload: { type: "add_muted_tag", tag: "  SPOILER  " },
      }),
    ),
  );
  expect(muteRes.ok).toBe(true);
  expect(muteRes.revision).toBe(5);

  // Clamped sync status progress
  const statusRes = JSON.parse(
    StateFacade.dispatch(
      JSON.stringify({
        domain: "account_sync",
        payload: { type: "update_sync_status", status: { kind: "syncing", progress: 2.5 } },
      }),
    ),
  );
  expect(statusRes.ok).toBe(true);
  expect(statusRes.revision).toBe(6);

  const vm1 = JSON.parse(StateFacade.getViewModel());
  expect(Object.keys(vm1).sort()).toEqual(["data", "revision"]);
  expect(Object.keys(vm1.data).sort()).toEqual([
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
  ]);
  expect(vm1.data.account_sync.sync_status.progress).toBe(1);
  expect(vm1.data.library_guard.bookmarked_ids).toEqual(["pixiv:99"]);
  expect(vm1.data.library_guard.kept_keys).toEqual(["yandere:7"]);
  expect(vm1.data.library_guard.muted_tags).toEqual(["spoiler"]);

  const rawJson = StateFacade.getViewModel();
  for (const forbidden of ["items", "waterfall", "hover", "popover", "scroll", "draft_input"]) {
    expect(rawJson.includes(forbidden)).toBe(false);
  }

  // Removing active account falls back to remaining account with clean library guard
  const rmRes = JSON.parse(
    StateFacade.dispatch(
      JSON.stringify({
        domain: "account_sync",
        payload: { type: "remove_account", account_id: "acct_1" },
      }),
    ),
  );
  expect(rmRes.ok).toBe(true);
  expect(rmRes.revision).toBe(7);

  const subDelta = JSON.parse(StateFacade.subscribe(6));
  expect(subDelta.changed).toBe(true);
  expect(subDelta.view_model.data.account_sync.active_account_id).toBe("acct_2");
  expect(subDelta.view_model.data.account_sync.sync_status.kind).toBe("idle");
  expect(subDelta.view_model.data.library_guard.bookmarked_count).toBe(0);
  expect(subDelta.view_model.data.library_guard.kept_count).toBe(0);
  expect(subDelta.view_model.data.library_guard.muted_tag_count).toBe(0);

  // Removing non-existent account is no-op
  const rmNoop = JSON.parse(
    StateFacade.dispatch(
      JSON.stringify({
        domain: "account_sync",
        payload: { type: "remove_account", account_id: "acct_missing" },
      }),
    ),
  );
  expect(rmNoop.ok).toBe(true);
  expect(rmNoop.changed).toBe(false);
  expect(rmNoop.revision).toBe(7);
});

test("NSH-44: Crux Event -> Model -> Effect -> ViewModel wiring covers download, novel_progress, and artist_workspace", async () => {
  const resetRes = JSON.parse(
    await StateFacade.execute(JSON.stringify({ kind: "reset_for_test" })),
  );
  expect(resetRes.ok).toBe(true);
  expect(resetRes.revision).toBe(0);

  // Download enqueue emits ScheduleDownload effect
  const dlRes = JSON.parse(
    StateFacade.dispatch(
      JSON.stringify({
        domain: "download",
        payload: {
          type: "enqueue",
          task_id: "dl_100",
          source: "pixiv",
          title: "Illust 100",
          target_path: "/tmp/dl_100.png",
        },
      }),
    ),
  );
  expect(dlRes.ok).toBe(true);
  expect(dlRes.changed).toBe(true);
  expect(dlRes.revision).toBe(1);
  expect(dlRes.effects).toEqual([
    {
      op: "schedule_download",
      task_id: "dl_100",
      source: "pixiv",
      target_path: "/tmp/dl_100.png",
    },
  ]);

  // NovelProgress update emits PersistNovelProgress effect
  const novelRes = JSON.parse(
    StateFacade.dispatch(
      JSON.stringify({
        domain: "novel_progress",
        payload: {
          type: "update_progress",
          novel_id: "novel_88",
          chapter_index: 1,
          char_offset: 512,
          total_chars: 1024,
          progress: 0.5,
        },
      }),
    ),
  );
  expect(novelRes.ok).toBe(true);
  expect(novelRes.changed).toBe(true);
  expect(novelRes.revision).toBe(2);
  expect(novelRes.effects).toEqual([
    {
      op: "persist_novel_progress",
      novel_id: "novel_88",
      chapter_index: 1,
      char_offset: 512,
      progress_bps: 5000,
      finished: false,
    },
  ]);

  // ArtistWorkspace follow emits PersistArtistFollow effect
  const artistRes = JSON.parse(
    StateFacade.dispatch(
      JSON.stringify({
        domain: "artist_workspace",
        payload: {
          type: "set_follow",
          source_id: "Pixiv",
          artist_id: "777",
          following: true,
        },
      }),
    ),
  );
  expect(artistRes.ok).toBe(true);
  expect(artistRes.changed).toBe(true);
  expect(artistRes.revision).toBe(3);
  expect(artistRes.effects).toEqual([
    {
      op: "persist_artist_follow",
      source_id: "pixiv",
      artist_id: "777",
      following: true,
    },
  ]);

  const vm = JSON.parse(StateFacade.getViewModel());
  expect(vm.revision).toBe(3);
  expect(vm.data.downloads.summary.total).toBe(1);
  expect(vm.data.novel_progress.last_read_novel_id).toBe("novel_88");
  expect(vm.data.artist_workspace.followed_artist_keys).toEqual(["pixiv:777"]);
});
