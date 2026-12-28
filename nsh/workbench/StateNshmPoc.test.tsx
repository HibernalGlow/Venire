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
