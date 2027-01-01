import { expect, test } from "bun:test";
import {
  deriveSkwirInputIsolationView,
  isIgnoredArchiveEntry,
  naturalCompareArchivePath,
  parseArchivePages,
} from "./skwirArchiveIsolation";

test("parseArchivePages filters macOS/unsafe/non-image entries and applies natural sort", () => {
  const pages = parseArchivePages([
    { entryPath: "vol/page10.WEBP", sizeBytes: 500 },
    { entryPath: "vol\\page2.png", sizeBytes: 300 },
    { entryPath: "vol/page01.avif", sizeBytes: 200 },
    { entryPath: "__MACOSX/vol/._page01.avif", sizeBytes: 10 },
    { entryPath: "vol/._page2.png", sizeBytes: 10 },
    { entryPath: "vol/.DS_Store", sizeBytes: 64 },
    { entryPath: "vol/Thumbs.db", sizeBytes: 64 },
    { entryPath: "vol/info.txt", sizeBytes: 32 },
    { entryPath: "vol/", isDir: true },
    { entryPath: "../evil.png", sizeBytes: 99 },
    { entryPath: "null\0.png", sizeBytes: 99 },
  ]);

  expect(pages.map((p) => p.fileName)).toEqual([
    "page01.avif",
    "page2.png",
    "page10.WEBP",
  ]);
  expect(pages.map((p) => p.index)).toEqual([0, 1, 2]);
  expect(pages[2]!.ext).toBe("webp");
  expect(isIgnoredArchiveEntry({ entryPath: "__MACOSX/a.png" })).toBe(true);
  expect(naturalCompareArchivePath("p2.png", "p10.png")).toBeLessThan(0);
});

test("deriveSkwirInputIsolationView enforces AC #2 input isolation and AC #3 sidebar invariants", () => {
  const normalCollapsed = deriveSkwirInputIsolationView({
    readerActive: false,
    sidebarSuspended: false,
    sidebarCollapsed: true,
  });
  expect(normalCollapsed.suspended).toBe(false);
  expect(normalCollapsed.allowContextMenu).toBe(true);
  expect(normalCollapsed.allowLongPress).toBe(true);
  expect(normalCollapsed.allowFileDrag).toBe(true);
  expect(normalCollapsed.showSidebarExpandFab).toBe(false);
  expect(normalCollapsed.showTopbarExpandAction).toBe(true);

  const reading = deriveSkwirInputIsolationView({
    readerActive: true,
    sidebarSuspended: false,
    sidebarCollapsed: true,
  });
  expect(reading.suspended).toBe(true);
  expect(reading.allowBrowserPress).toBe(false);
  expect(reading.allowContextMenu).toBe(false);
  expect(reading.allowLongPress).toBe(false);
  expect(reading.allowFileDrag).toBe(false);
  expect(reading.allowScroll).toBe(false);
  expect(reading.allowSearchEdit).toBe(false);
  expect(reading.allowKeyNav).toBe(false);
  expect(reading.showSidebarExpandFab).toBe(false);
  expect(reading.showTopbarExpandAction).toBe(false);
});
