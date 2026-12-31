import { expect, open, test } from "nsh/test";

async function waitForText(
  app: { texts(): string[] },
  expected: string,
  timeoutMs = 2500,
) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (app.texts().includes(expected)) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  expect(app.texts()).toContain(expected);
}

test("NSH-44 r237n: typed domain adapters drive full Crux Event->Model->Effect->ViewModel cycles in macOS host", async () => {
  const app = await open("./Nsh44DomainAdaptersHarness.tsx", {
    platform: "macos",
    width: 820,
    height: 440,
  });

  // 1. Clean reset
  await app.press("Reset");
  await waitForText(app, "sync:idle account:none");
  expect(app.texts()).toContain("dl:t0/q0/r0/p0/c0/f0/x0");
  expect(app.texts()).toContain("artist:none");

  // 2. AccountSync: register -> requestSync -> updateSyncStatus (clamped) -> succeeded
  await app.press("Run AccountSync");
  await waitForText(app, "sync:succeeded account:acct_hel");
  expect(app.texts()).toContain("error:none");

  // 3. LibraryGuard: hydrateAccountLibrary + Pixiv/External mute isolation
  await app.press("Run MuteGuard");
  await waitForText(app, "mute:tag=spoiler pu=2 pw=0 ext=2");
  expect(app.texts()).toContain("error:none");

  // 4. DownloadQueue: Enqueue -> MarkRunning -> UpdateProgress -> Pause -> Resume -> Complete + Fail -> Retry -> ClearFinished
  await app.press("Run Downloads");
  await waitForText(app, "dl:t1/q1/r0/p0/c0/f0/x0");
  expect(app.texts()).toContain("error:none");

  // 5. NovelProgress: UpdateProgress -> MarkFinished + ResetProgress
  await app.press("Run Novel");
  await waitForText(app, "novel:last=none tracked=1 done=1");
  expect(app.texts()).toContain("error:none");

  // 6. ArtistWorkspace: OpenArtist -> SelectTab -> SetTagFilter -> SetFollow
  await app.press("Run Artist");
  await waitForText(app, "artist:pixiv:1234 tab:manga filter:landscape follow:true");
  expect(app.texts()).toContain("error:none");

  // Capture isolated macOS runtime evidence screenshot for r237n
  try {
    await app.screenshot("../migration/screenshots/nsh44_r237n/nsh44_domain_adapters_desktop.png");
  } catch (err) {
    if (!String(err).includes("needs a real platform")) throw err;
  }

  // 7. CloseArtist clears active summary cleanly
  await app.press("Close Artist");
  await waitForText(app, "artist:none");
});
