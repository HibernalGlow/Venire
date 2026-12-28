import { expect, test } from "nsh/test";
import {
  chipsFromSearchQuery,
  commitDraftIntoChips,
  parsePtiloSmartRoute,
  resolvePtiloSmartSuggestions,
  searchTypePlaceholderForMode,
  searchTypeSupportsTagChips,
} from "../../packages/venire-ui/src/components/search_workspace/PtiloSearchSmartRouter";
import {
  deleteSearchPreset,
  fetchSearchAutocomplete,
  filterWorksLocalV3,
  markSearchPresetRead,
  reorderSearchPresets,
  saveSearchPreset,
} from "./searchBackend";

test("parsePtiloSmartRoute parses prefixes, tags, pure digits, and blank inputs", () => {
  expect(parsePtiloSmartRoute("")).toBeNull();
  expect(parsePtiloSmartRoute("   ")).toBeNull();

  expect(parsePtiloSmartRoute("illust:1001")).toEqual({ kind: "artwork", id: "1001" });
  expect(parsePtiloSmartRoute("artwork:1002")).toEqual({ kind: "artwork", id: "1002" });
  expect(parsePtiloSmartRoute("uid:2002")).toEqual({ kind: "artist", id: "2002" });
  expect(parsePtiloSmartRoute("artist:2003")).toEqual({ kind: "artist", id: "2003" });
  expect(parsePtiloSmartRoute("novel:3003")).toEqual({ kind: "novel", id: "3003" });
  expect(parsePtiloSmartRoute("series:4004")).toEqual({ kind: "novelSeries", id: "4004" });
  expect(parsePtiloSmartRoute("vision:5005")).toEqual({ kind: "pixivision", id: "5005" });
  expect(parsePtiloSmartRoute("#blue_archive")).toEqual({ kind: "tag", id: "blue_archive" });
  expect(parsePtiloSmartRoute("123456")).toEqual({ kind: "artwork", id: "123456" });
  expect(parsePtiloSmartRoute("plain keyword")).toBeNull();
});

test("resolvePtiloSmartSuggestions handles pure digits, prefixed routes, and empty strings", () => {
  expect(resolvePtiloSmartSuggestions("   ")).toEqual([]);
  expect(resolvePtiloSmartSuggestions("plain keyword")).toEqual([]);

  const digitHints = resolvePtiloSmartSuggestions("654321");
  expect(digitHints.map((h) => h.kind)).toEqual(["artwork", "artist", "novel", "keyword"]);

  const artistHints = resolvePtiloSmartSuggestions("uid:7777");
  expect(artistHints.length).toBe(1);
  expect(artistHints[0].kind).toBe("artist");
  expect(artistHints[0].value).toBe("7777");
});

test("chipsFromSearchQuery and commitDraftIntoChips deduplicate whitespace-separated tokens", () => {
  expect(chipsFromSearchQuery("  miku   blue_archive  miku ")).toEqual([
    "miku",
    "blue_archive",
  ]);
  expect(commitDraftIntoChips(["miku"], "blue_archive miku   vocaloid")).toEqual([
    "miku",
    "blue_archive",
    "vocaloid",
  ]);
});

test("searchTypeSupportsTagChips and searchTypePlaceholderForMode follow search mode rules", () => {
  expect(searchTypeSupportsTagChips("smart")).toBe(true);
  expect(searchTypeSupportsTagChips("keyword")).toBe(true);
  expect(searchTypeSupportsTagChips("illustId")).toBe(false);
  expect(searchTypeSupportsTagChips("artistId")).toBe(false);
  expect(searchTypeSupportsTagChips("novelId")).toBe(false);
  expect(searchTypeSupportsTagChips("urlJump")).toBe(false);

  expect(searchTypePlaceholderForMode("smart", 0)).toContain("标签");
  expect(searchTypePlaceholderForMode("smart", 1)).toContain("画师");
  expect(searchTypePlaceholderForMode("smart", 2)).toContain("小说");
});

test("autocomplete, preset CRUD, and local filter V3 short-circuit empty inputs without mock fallback", async () => {
  expect(await fetchSearchAutocomplete("   ")).toEqual({ items: [] });
  expect(await filterWorksLocalV3({ items: [] })).toEqual({ items: [] });

  const emptySave = await saveSearchPreset({ name: "  ", query: "  " });
  expect(emptySave.ok).toBe(false);

  const emptyDel = await deleteSearchPreset("   ");
  expect(emptyDel.ok).toBe(false);

  const emptyReorder = await reorderSearchPresets(["  ", ""]);
  expect(emptyReorder.ok).toBe(false);

  const emptyRead = await markSearchPresetRead("");
  expect(emptyRead.ok).toBe(false);
});
