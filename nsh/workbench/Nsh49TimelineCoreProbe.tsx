import { mount, Text, View } from "nsh";
import {
  appendTimelinePageSections,
  buildTimelineSections,
  createInitialTimelineCursor,
  evaluateTimelineQuery,
  getTimelineScopeCapabilities,
  groupSearchTimeline,
  isRustTimelineCoreAvailable,
  mergeTimelinePage,
  normalizeTimelineConfig,
  type TimelineQueryItem,
} from "./src/ptiloTimelineClient";

const NOW_MS = Date.parse("2026-12-30T12:00:00Z");

function mkItem(
  id: string,
  iso: string,
  artistKey: string,
  artistLabel: string,
  popularity: number,
  opts?: { isAi?: boolean; isNovel?: boolean; tags?: string[] },
): TimelineQueryItem {
  return {
    id,
    publishedAtMs: Date.parse(iso),
    artistKey,
    artistLabel,
    sourceKey: "pixiv",
    sourceLabel: "Pixiv",
    mediaKindKey: opts?.isNovel ? "novel" : "illust",
    mediaKindLabel: opts?.isNovel ? "Novel" : "Illust",
    popularity,
    title: `Work ${id}`,
    tags: opts?.tags ?? ["sky"],
    isAi: opts?.isAi ?? false,
    isNovel: opts?.isNovel ?? false,
  };
}

/**
 * Host-app probe for `Nsh49TimelineCoreBridge.test.tsx`:
 * Runs inside the real macOS NSH app host where `PtiloTimelineFacade` executes
 * directly in Rust `venire_timeline_core`.
 */
export default function Nsh49TimelineCoreProbe() {
  const rustAvailable = isRustTimelineCoreAvailable();
  const caps = getTimelineScopeCapabilities("following");
  const clamped = normalizeTimelineConfig("artist", {
    enabled: true,
    subGroup: "artist",
    subGroupLayout: "horizontalSwimlane",
  });

  const evalRes = evaluateTimelineQuery({
    items: [
      mkItem("a1", "2026-12-30T09:00:00Z", "101", "Alice", 500, { tags: ["sky"] }),
      mkItem("a2", "2026-12-29T09:00:00Z", "102", "Bob", 1800, { isAi: true, tags: ["sky"] }),
      mkItem("a3", "2026-12-29T07:00:00Z", "101", "Alice", 950, { tags: ["sky"] }),
      mkItem("a1", "2026-12-30T09:00:00Z", "101", "Alice", 500, { tags: ["sky"] }),
    ],
    filter: { mediaLens: "illust", hideAi: true, minPopularity: 400, queryText: "SKY" },
    sort: "popularityDesc",
    config: { enabled: true, granularity: "smartRelative" },
    nowMs: NOW_MS,
    tzOffsetSeconds: 0,
  });

  const page1 = [
    mkItem("10", "2026-12-30T10:00:00Z", "1", "Alice", 100),
    mkItem("11", "2026-12-29T10:00:00Z", "2", "Bob", 200),
  ];
  const page2 = [
    mkItem("11", "2026-12-29T10:00:00Z", "2", "Bob", 200),
    mkItem("12", "2026-12-28T10:00:00Z", "3", "Carol", 300),
  ];
  const merged = mergeTimelinePage({
    existingItems: page1,
    newItems: page2,
    config: { enabled: true, granularity: "day" },
    cursor: createInitialTimelineCursor("pixiv", 1),
    advance: {
      rawCount: 2,
      nextOffset: 24,
      nextCursor: "cursor:offset=24",
      hasMore: true,
      pageSize: 24,
    },
    nowMs: NOW_MS,
    tzOffsetSeconds: 0,
  });

  const cfg = {
    enabled: true,
    granularity: "day" as const,
    subGroup: "artist" as const,
    intraSort: "preserveOrder" as const,
  };
  const initialSections = buildTimelineSections(page1, cfg, NOW_MS, 0);
  const appendedSections = appendTimelinePageSections(
    initialSections,
    page1,
    [
      mkItem("11", "2026-12-29T10:00:00Z", "2", "Bob", 200),
      mkItem("13", "2026-12-29T08:00:00Z", "2", "Bob", 250),
    ],
    cfg,
    NOW_MS,
    0,
  );

  const searchBuckets = groupSearchTimeline(
    [
      { id: "u", timestampMs: 0 },
      { id: "e", timestampMs: Date.parse("2026-11-28T00:00:00Z") },
      { id: "m", timestampMs: Date.parse("2026-12-05T00:00:00Z") },
      { id: "w", timestampMs: Date.parse("2026-12-25T00:00:00Z") },
      { id: "y", timestampMs: Date.parse("2026-12-29T10:00:00Z") },
      { id: "t", timestampMs: Date.parse("2026-12-30T08:00:00Z") },
    ],
    NOW_MS,
    0,
  );

  return (
    <View class="flex-1 p-[16px] gap-[8px]">
      <Text>{`rust_available=${rustAvailable}`}</Text>
      <Text>{`caps_artist=${Boolean(caps?.allowedSubGroups.includes("artist"))}`}</Text>
      <Text>{`clamped_subgroup=${clamped.subGroup}`}</Text>
      <Text>{`eval_matched=${evalRes.matchedIds.join(",")}`}</Text>
      <Text>{`eval_buckets=${evalRes.sections.map((s) => s.bucketKey).join(",")}`}</Text>
      <Text>{`merge_added=${merged.addedIds.join(",")}`}</Text>
      <Text>{`merge_dups=${merged.duplicateCount}`}</Text>
      <Text>{`merge_cursor=${merged.cursor.offset}:${merged.cursor.opaqueCursor}:${merged.cursor.hasMore}`}</Text>
      <Text>{`append_tail=${appendedSections[1]?.itemIds.join(",") ?? ""}`}</Text>
      <Text>{`search_buckets=${(searchBuckets ?? []).map((b) => b.key).join(",")}`}</Text>
    </View>
  );
}

mount(Nsh49TimelineCoreProbe);
