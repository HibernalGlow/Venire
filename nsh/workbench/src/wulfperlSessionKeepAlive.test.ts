import { describe, expect, test } from "bun:test";
import {
  SKWIR_MAX_PAUSED_FALLBACK_ENTRIES,
  resolveSkwirPauseCacheAction,
} from "./skwirSessionCache";

interface MiniEntry {
  readonly name: string;
  readonly tags: readonly string[];
}

function filterMini(entries: readonly MiniEntry[], query: string, tag: string | null) {
  const q = query.trim().toLowerCase();
  return entries.filter((item) => {
    if (tag && !item.tags.includes(tag)) return false;
    if (q && !item.name.toLowerCase().includes(q) && !item.tags.some((t) => t.toLowerCase().includes(q))) {
      return false;
    }
    return true;
  });
}

describe("Skwir sidebar switch keep-alive cache policy (NSH-120)", () => {
  test("preserves fallback entries, tag index, and booted state while hidden within budget", () => {
    expect(
      resolveSkwirPauseCacheAction({
        nativeMode: false,
        suspended: true,
        hasReaderLaunch: false,
        entryCount: 120,
        currentDir: "/library",
        pendingDirectory: null,
      }),
    ).toEqual({
      keepEntries: true,
      keepTagIndex: true,
      keepBooted: true,
      nextPendingDirectory: null,
    });
  });

  test("clears fallback cache and pending directory when native Skwir owns viewport", () => {
    expect(
      resolveSkwirPauseCacheAction({
        nativeMode: true,
        suspended: false,
        hasReaderLaunch: false,
        entryCount: 20,
        currentDir: "/library",
        pendingDirectory: "/library/sub",
      }),
    ).toEqual({
      keepEntries: false,
      keepTagIndex: false,
      keepBooted: false,
      nextPendingDirectory: null,
    });
  });

  test("evicts oversized fallback list when hidden without reader but preserves booted and currentDir", () => {
    expect(
      resolveSkwirPauseCacheAction({
        nativeMode: false,
        suspended: true,
        hasReaderLaunch: false,
        entryCount: SKWIR_MAX_PAUSED_FALLBACK_ENTRIES + 1,
        currentDir: "/library/huge",
        pendingDirectory: null,
      }),
    ).toEqual({
      keepEntries: false,
      keepTagIndex: false,
      keepBooted: true,
      nextPendingDirectory: "/library/huge",
    });
  });

  test("keeps oversized sibling list when reader overlay is open", () => {
    expect(
      resolveSkwirPauseCacheAction({
        nativeMode: false,
        suspended: true,
        hasReaderLaunch: true,
        entryCount: SKWIR_MAX_PAUSED_FALLBACK_ENTRIES + 200,
        currentDir: "/library/huge",
        pendingDirectory: null,
      }),
    ).toEqual({
      keepEntries: true,
      keepTagIndex: true,
      keepBooted: true,
      nextPendingDirectory: null,
    });
  });

  test("100 sidebar round-trips preserve filtered search results with zero extra root/dir fetches", () => {
    const entries: MiniEntry[] = [
      { name: "item-1.cbz", tags: ["landscape"] },
      { name: "item-2.cbz", tags: ["portrait"] },
      { name: "item-3.cbz", tags: ["landscape"] },
    ];
    let rootsFetches = 1;
    let dirFetches = 1;
    let booted = true;
    let cachedEntries = entries;
    let pendingDir: string | null = null;
    const searchQuery = "item-";
    const selectedTag = "landscape";

    for (let i = 0; i < 100; i++) {
      const pause = resolveSkwirPauseCacheAction({
        nativeMode: false,
        suspended: true,
        hasReaderLaunch: false,
        entryCount: cachedEntries.length,
        currentDir: "/library",
        pendingDirectory: pendingDir,
      });
      if (!pause.keepEntries) cachedEntries = [];
      booted = pause.keepBooted;
      pendingDir = pause.nextPendingDirectory;

      if (!booted) {
        rootsFetches++;
        dirFetches++;
        booted = true;
        cachedEntries = entries;
      } else if (pendingDir) {
        dirFetches++;
        cachedEntries = entries;
        pendingDir = null;
      }
      expect(filterMini(cachedEntries, searchQuery, selectedTag).map((e) => e.name)).toEqual([
        "item-1.cbz",
        "item-3.cbz",
      ]);
    }

    expect(rootsFetches).toBe(1);
    expect(dirFetches).toBe(1);
  });

  test("preserves pendingDirectory while hidden within budget so resume finishes interrupted scan", () => {
    expect(
      resolveSkwirPauseCacheAction({
        nativeMode: false,
        suspended: true,
        hasReaderLaunch: false,
        entryCount: 0,
        currentDir: "/library",
        pendingDirectory: "/library/sub",
      }),
    ).toEqual({
      keepEntries: true,
      keepTagIndex: true,
      keepBooted: true,
      nextPendingDirectory: "/library/sub",
    });
  });
});
