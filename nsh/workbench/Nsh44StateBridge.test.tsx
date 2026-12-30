import { expect, open, test } from "nsh/test";

async function waitForText(
  app: { texts(): string[] },
  expected: string,
  timeoutMs = 2000,
) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (app.texts().includes(expected)) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  expect(app.texts()).toContain(expected);
}

test("NSH-44: embedded Crux runtime via StateFacade runs in macOS host with revision-gated updates and UI transient isolation", async () => {
  const app = await open("./Nsh44StateBridgeHarness.tsx", {
    platform: "macos",
    width: 780,
    height: 460,
  });

  // 1. Reset runtime to clean revision 0
  await app.press("Reset Runtime");
  await waitForText(app, "account:none sync:idle");
  expect(app.texts()).toContain("bookmarks:0 keeps:0 muted:0");
  expect(app.texts()).toContain("projection:clean popover:closed action:reset");

  // 2. Reject bookmark before active account (atomic: revision stays 0)
  await app.press("Bookmark pixiv:100");
  await waitForText(app, "projection:clean popover:closed action:bookmark_no_account");
  expect(app.texts().some((t) => t.startsWith("rev:0 "))).toBe(true);
  expect(app.texts()).not.toContain("error:none");

  // 3. Register acct_a -> revision becomes 1
  await app.press("Register acct_a");
  await waitForText(app, "account:acct_a sync:idle");
  expect(app.texts().some((t) => t.startsWith("rev:1 "))).toBe(true);

  // 4. Bookmark pixiv:100 -> revision becomes 2; duplicate bookmark is no-op (revision stays 2)
  await app.press("Bookmark pixiv:100");
  await waitForText(app, "bookmarks:1 keeps:0 muted:0");
  const revAfterBm = app.texts().find((t) => t.startsWith("rev:")) ?? "";
  expect(revAfterBm.startsWith("rev:2 ")).toBe(true);

  await app.press("Bookmark pixiv:100");
  expect(app.texts().find((t) => t.startsWith("rev:"))).toBe(revAfterBm);

  // 5. Async execute persist_keep -> revision becomes 3
  await app.press("Execute Keep");
  await waitForText(app, "bookmarks:1 keeps:1 muted:0");
  expect(app.texts().some((t) => t.startsWith("rev:3 "))).toBe(true);

  // 6. Switch to acct_b -> isolated library guard (0 bookmarks, 0 keeps)
  await app.press("Switch acct_b");
  await waitForText(app, "account:acct_b sync:idle");
  expect(app.texts()).toContain("bookmarks:0 keeps:0 muted:0");

  // 7. Async sync_account acct_a -> switches back, enters syncing, preserves acct_a library
  await app.press("Sync acct_a");
  await waitForText(app, "account:acct_a sync:syncing");
  expect(app.texts()).toContain("bookmarks:1 keeps:1 muted:0");

  // 8. Dispatch download, novel_progress, and artist_workspace domains
  await app.press("Dispatch 3 Domains");
  await waitForText(app, "downloads:1 novel:novel_88 follows:1");

  // 9. Pure UI transient (popover) stays local in NSH and does NOT bump Rust revision
  const revBeforePopover = app.texts().find((t) => t.startsWith("rev:")) ?? "";
  await app.press("Toggle Local Popover");
  await waitForText(app, "projection:clean popover:open action:toggle_popover");
  expect(app.texts().find((t) => t.startsWith("rev:"))).toBe(revBeforePopover);

  // Capture isolated macOS runtime evidence screenshot (never overwriting other tasks)
  try {
    await app.screenshot("../migration/screenshots/nsh44_r234/nsh44_state_bridge_desktop.png");
  } catch (err) {
    if (!String(err).includes("needs a real platform")) throw err;
  }
});
