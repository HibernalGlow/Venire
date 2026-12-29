import { expect, open, test } from "nsh/test";
import {
  PtiloLibraryPage,
  type LibraryArtworkItem,
  type LibraryCurationFolder,
  type LibraryHistoryItem,
  type LibraryMirrorStats,
  type LibrarySectionId,
} from "./pages/PtiloLibraryPage";

const SAMPLE_REAL_ARTWORK: LibraryArtworkItem = {
  id: "illust:9990001",
  illustId: 9990001,
  authorId: 42,
  title: "真实后端作品",
  artistName: "真实画师",
  artistRelation: "followed",
  bookmarkCount: 1200,
  cover: "",
  previewUrl: "",
  pageUrls: [],
  pagePreviewUrls: [],
  pageCount: 1,
  width: 1200,
  height: 1600,
  totalViews: 5000,
  createDate: "2026-12-28",
  sourceLabel: "Pixiv",
  isBookmarked: true,
  authorFollowed: true,
};

const SAMPLE_REAL_FOLDER: LibraryCurationFolder = {
  id: "real-folder-1",
  name: "真实画单",
  groupKey: "",
  itemCount: 3,
};

const SAMPLE_REAL_HISTORY: LibraryHistoryItem = {
  workId: "9990001",
  title: "真实历史记录",
  authorName: "真实画师",
  sourceId: "pixiv",
  pageCount: 1,
  visitedAtMs: Date.now() - 60_000,
  tags: ["test"],
};

const SAMPLE_REAL_MIRROR: LibraryMirrorStats = {
  status: "READY",
  totalCount: 7,
  lastSyncedText: "2026/12/28 06:00",
  onlineCount: 7,
  crossSourceCount: 1,
};

test("V28-R64-NSH48 default mode never falls back to DEFAULT_BOOKMARKS or fixture data", async () => {
  const app = await open(
    () => <PtiloLibraryPage isCompact={false} viewportWidth={1280} />,
    { width: 1280, height: 800 },
  );

  expect(app.get("lib-bookmarks-empty-card")).toBeTruthy();
  expect(app.query("lib-card-illust:12400101")).toBeFalsy();

  await app.press("lib-sec-curation");
  expect(app.get("lib-curation-empty-card")).toBeTruthy();

  await app.press("lib-sec-keep");
  expect(app.get("lib-bookmarks-empty-card")).toBeTruthy();

  await app.press("lib-sec-history");
  expect(app.get("lib-history-empty-card")).toBeTruthy();
});

test("V28-R64-NSH48 explicit useFixtures={true} renders preview fixture data", async () => {
  const app = await open(
    () => <PtiloLibraryPage useFixtures={true} isCompact={false} viewportWidth={1280} />,
    { width: 1280, height: 800 },
  );

  expect(app.get("lib-card-illust:12400101")).toBeTruthy();
  expect(app.query("lib-bookmarks-empty-card")).toBeFalsy();

  await app.press("lib-sec-curation");
  expect(app.query("lib-curation-empty-card")).toBeFalsy();

  await app.press("lib-sec-history");
  expect(app.query("lib-history-empty-card")).toBeFalsy();
});

test("V28-R64-NSH48 loadState='loading' renders loading indicator card", async () => {
  const app = await open(
    () => (
      <PtiloLibraryPage
        loadState="loading"
        isCompact={false}
        viewportWidth={1280}
      />
    ),
    { width: 1280, height: 800 },
  );

  expect(app.get("lib-state-loading")).toBeTruthy();
  expect(app.query("lib-state-error")).toBeFalsy();
  expect(app.query("lib-bookmarks-empty-card")).toBeFalsy();
});

test("V28-R64-NSH48 loadState='error' renders error card and dispatches onRetry with active section", async () => {
  const retried: LibrarySectionId[] = [];
  const app = await open(
    () => (
      <PtiloLibraryPage
        loadState="error"
        errorMessage="网络超时"
        initialSection="history"
        onRetry={(section) => retried.push(section)}
        isCompact={false}
        viewportWidth={1280}
      />
    ),
    { width: 1280, height: 800 },
  );

  expect(app.get("lib-state-error")).toBeTruthy();
  await app.press("lib-state-retry-btn");
  expect(retried).toEqual(["history"]);
});

test("V28-R64-NSH48 loadState='error' falls back to onRefresh when onRetry is omitted", async () => {
  const refreshed: LibrarySectionId[] = [];
  const app = await open(
    () => (
      <PtiloLibraryPage
        loadState="error"
        initialSection="bookmarks"
        onRefresh={(section) => refreshed.push(section)}
        isCompact={false}
        viewportWidth={1280}
      />
    ),
    { width: 1280, height: 800 },
  );

  await app.press("lib-state-retry-btn");
  expect(refreshed).toEqual(["bookmarks"]);
});

test("V28-R64-NSH48 real backend props render with useFixtures={false}", async () => {
  const app = await open(
    () => (
      <PtiloLibraryPage
        useFixtures={false}
        loadState="ready"
        bookmarks={[SAMPLE_REAL_ARTWORK]}
        curationFolders={[SAMPLE_REAL_FOLDER]}
        historyItems={[SAMPLE_REAL_HISTORY]}
        mirrorStats={SAMPLE_REAL_MIRROR}
        isCompact={false}
        viewportWidth={1280}
      />
    ),
    { width: 1280, height: 800 },
  );

  expect(app.get("lib-card-illust:9990001")).toBeTruthy();
  expect(app.query("lib-card-illust:12400101")).toBeFalsy();

  await app.press("lib-sec-curation");
  expect(app.query("lib-curation-empty-card")).toBeFalsy();

  await app.press("lib-sec-history");
  expect(app.query("lib-history-empty-card")).toBeFalsy();
});
