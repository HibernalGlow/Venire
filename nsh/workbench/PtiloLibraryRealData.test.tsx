import { expect, open, test } from "nsh/test";

test("V28-R64-NSH48 default mode never falls back to DEFAULT_BOOKMARKS or fixture data", async () => {
  const app = await open("./PtiloLibraryRealDataHarness.tsx", {
    width: 1280,
    height: 800,
  });

  await app.press("id:lib-real-mode-default");
  expect(app.shows("id:lib-bookmarks-empty-card")).toBe(true);
  expect(app.shows("id:lib-card-illust:12400101")).toBe(false);

  await app.press("id:lib-sec-curation");
  expect(app.shows("id:lib-curation-empty-card")).toBe(true);

  await app.press("id:lib-sec-keep");
  expect(app.shows("id:lib-bookmarks-empty-card")).toBe(true);

  await app.press("id:lib-sec-history");
  expect(app.shows("id:lib-history-empty-card")).toBe(true);
});

test("V28-R64-NSH48 explicit useFixtures={true} renders preview fixture data", async () => {
  const app = await open("./PtiloLibraryRealDataHarness.tsx", {
    width: 1280,
    height: 800,
  });

  await app.press("id:lib-real-mode-fixtures");
  expect(app.shows("id:lib-card-illust:12400101")).toBe(true);
  expect(app.shows("id:lib-bookmarks-empty-card")).toBe(false);

  await app.press("id:lib-sec-curation");
  expect(app.shows("id:lib-curation-empty-card")).toBe(false);

  await app.press("id:lib-sec-history");
  expect(app.shows("id:lib-history-empty-card")).toBe(false);
});

test("V28-R64-NSH48 loadState='loading' renders loading indicator card", async () => {
  const app = await open("./PtiloLibraryRealDataHarness.tsx", {
    width: 1280,
    height: 800,
  });

  await app.press("id:lib-real-mode-loading");
  expect(app.shows("id:lib-state-loading")).toBe(true);
  expect(app.shows("id:lib-state-error")).toBe(false);
  expect(app.shows("id:lib-bookmarks-empty-card")).toBe(false);
});

test("V28-R64-NSH48 loadState='error' renders error card and dispatches onRetry with active section", async () => {
  const app = await open("./PtiloLibraryRealDataHarness.tsx", {
    width: 1280,
    height: 800,
  });

  await app.press("id:lib-real-mode-error-retry");
  expect(app.shows("id:lib-state-error")).toBe(true);
  await app.press("id:lib-state-retry-btn");
  expect(app.texts("id:lib-real-log-retry")).toEqual(["history"]);
});

test("V28-R64-NSH48 loadState='error' falls back to onRefresh when onRetry is omitted", async () => {
  const app = await open("./PtiloLibraryRealDataHarness.tsx", {
    width: 1280,
    height: 800,
  });

  await app.press("id:lib-real-mode-error-refresh");
  await app.press("id:lib-state-retry-btn");
  expect(app.texts("id:lib-real-log-refresh")).toEqual(["bookmarks"]);
});

test("V28-R64-NSH48 real backend props render with useFixtures={false}", async () => {
  const app = await open("./PtiloLibraryRealDataHarness.tsx", {
    width: 1280,
    height: 800,
  });

  await app.press("id:lib-real-mode-real");
  expect(app.shows("id:lib-card-illust:9990001")).toBe(true);
  expect(app.shows("id:lib-card-illust:12400101")).toBe(false);

  await app.press("id:lib-sec-curation");
  expect(app.shows("id:lib-curation-empty-card")).toBe(false);

  await app.press("id:lib-sec-history");
  expect(app.shows("id:lib-history-empty-card")).toBe(false);
});
