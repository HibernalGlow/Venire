/**
 * Independent Lane D adapters for search history, grouping headers, and pinned pills.
 *
 * Grounded 1:1 in:
 * - `vendor/ptilo/flutter/lib/features/search/ptilo_search_grouping_widgets.dart`
 *   (`ptiloGroupSearchItemsByCategory`, `ptiloGroupSearchItemsByTimeline`,
 *    `PtiloSearchHistoryPill`)
 * - `vendor/ptilo/flutter/lib/features/search/ptilo_search_board_widgets.dart`
 *   (`PtiloSearchHistoryWidgetCard` header controls + body mode switcher)
 *
 * Reuses generated `.gen.tsx` components directly without modifying them:
 * - `PtiloSearchCategoryGroupedWrap` (which renders `PtiloSearchCategoryGroupHeader`)
 * - `PtiloSearchTimelineView` (which renders `_TimelineBucketSection`)
 * - `PtiloSearchHeaderTogglePill`
 * - `PtiloSearchMiniDockPill`
 */

import { Canvas, signal, Text, View } from "nsh";
import { detailHexAlpha, type VenireDetailScheme } from "../detail/detail_tokens";
import { VENIRE_DESKTOP_FEEL } from "../../tokens/venire_theme";
import { PtiloSearchCategoryGroupedWrap } from "./PtiloSearchCategoryGroupedWrap";
import { PtiloSearchHeaderTogglePill } from "./PtiloSearchHeaderTogglePill";
import { PtiloSearchMiniDockPill } from "./PtiloSearchMiniDockPill";
import { PtiloSearchTimelineView } from "./PtiloSearchTimelineView";
import type {
  PtiloSearchCategoryGroup,
  PtiloSearchTimelineBucket,
} from "./SearchGroupingAdapters";

/** Exact mirror of `ptiloTagCategoryDisplayOrder` (`ptilo_tag_category_badges.dart:28-47`). */
export const PTILO_TAG_CATEGORY_DISPLAY_ORDER: readonly string[] = [
  "character",
  "person",
  "copyright",
  "anime",
  "manga",
  "novel",
  "game",
  "doujin",
  "figure",
  "original",
  "artist",
  "design",
  "art",
  "music",
  "event",
  "quote",
  "meta",
  "general",
];

function categoryPriority(token: string): number {
  const idx = PTILO_TAG_CATEGORY_DISPLAY_ORDER.indexOf(token);
  return idx < 0 ? PTILO_TAG_CATEGORY_DISPLAY_ORDER.length : idx;
}

export function ptiloSortTagCategories(tokens: readonly string[]): readonly string[] {
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const raw of tokens) {
    const token = raw.trim().toLowerCase();
    if (!token || seen.has(token)) continue;
    seen.add(token);
    unique.push(token);
  }
  return unique
    .map((token, idx) => ({ token, idx }))
    .sort((a, b) => {
      const diff = categoryPriority(a.token) - categoryPriority(b.token);
      return diff !== 0 ? diff : a.idx - b.idx;
    })
    .map((entry) => entry.token);
}

/** Exact port of `ptiloGroupSearchItemsByCategory` (`ptilo_search_grouping_widgets.dart:33-61`). */
export function ptiloGroupSearchItemsByCategory<T>(
  items: readonly T[],
  categoryTokensOf: (item: T) => readonly string[],
): readonly PtiloSearchCategoryGroup<T>[] {
  const buckets = new Map<string | null, T[]>();
  for (const item of items) {
    const sorted = ptiloSortTagCategories(categoryTokensOf(item));
    const primary: string | null = sorted.length > 0 ? sorted[0] : null;
    const list = buckets.get(primary);
    if (list) list.push(item);
    else buckets.set(primary, [item]);
  }
  const orderedKeys: (string | null)[] = [];
  for (const k of PTILO_TAG_CATEGORY_DISPLAY_ORDER) {
    if (buckets.has(k)) orderedKeys.push(k);
  }
  for (const k of buckets.keys()) {
    if (k !== null && !PTILO_TAG_CATEGORY_DISPLAY_ORDER.includes(k)) {
      orderedKeys.push(k);
    }
  }
  if (buckets.has(null)) orderedKeys.push(null);
  return orderedKeys.map((token) => ({
    token,
    items: buckets.get(token)!,
  }));
}

/** Exact port of `ptiloHasCategorizedSearchGroups` (`ptilo_search_grouping_widgets.dart:64-66`). */
export function ptiloHasCategorizedSearchGroups<T>(
  groups: readonly PtiloSearchCategoryGroup<T>[],
): boolean {
  return groups.some((g) => g.token !== null);
}

const TIMELINE_BUCKET_META: readonly (readonly [string, string])[] = [
  ["today", "今天"],
  ["yesterday", "昨天"],
  ["last_7_days", "近 7 天"],
  ["this_month", "本月"],
  ["earlier", "更早"],
  ["unknown", "未记录时间"],
];

export interface SearchTimelineRustEntry {
  readonly id: string;
  readonly timestampMs: number;
}

export interface SearchTimelineRustBucket {
  readonly key: string;
  readonly label: string;
  readonly itemIds: readonly string[];
}

export type SearchTimelineRustGrouper = (
  entries: readonly SearchTimelineRustEntry[],
  nowMs: number,
  tzOffsetSeconds: number,
) => readonly SearchTimelineRustBucket[] | null;

let registeredSearchTimelineRustGrouper: SearchTimelineRustGrouper | null = null;

/**
 * Registers the Rust Core (`venire_timeline_core::group_search_timeline`) delegator
 * while keeping `venire-ui` decoupled from `venire-ptilo-native`.
 */
export function registerSearchTimelineRustGrouper(
  grouper: SearchTimelineRustGrouper | null,
): void {
  registeredSearchTimelineRustGrouper = grouper;
}

/**
 * Delegates rolling 7-day timeline grouping to Rust Core (`venire_timeline_core`)
 * when registered by the NSH host, falling back to exact Dart semantics only in
 * standalone/headless unit tests without a native bridge.
 */
export function ptiloGroupSearchItemsByTimeline<T>(
  items: readonly T[],
  timestampOf: (item: T) => number,
  now?: Date,
): readonly PtiloSearchTimelineBucket<T>[] {
  if (items.length === 0) return [];
  const ref = now ?? new Date();

  if (registeredSearchTimelineRustGrouper) {
    const byId = new Map<string, T>();
    const entries: SearchTimelineRustEntry[] = items.map((item, idx) => {
      const id = String(idx);
      byId.set(id, item);
      return { id, timestampMs: timestampOf(item) };
    });
    const rustBuckets = registeredSearchTimelineRustGrouper(
      entries,
      ref.getTime(),
      -ref.getTimezoneOffset() * 60,
    );
    if (rustBuckets) {
      return rustBuckets.map((bucket) => ({
        key: bucket.key,
        label: bucket.label,
        items: bucket.itemIds
          .map((id) => byId.get(id))
          .filter((item): item is T => item !== undefined),
      }));
    }
  }

  const todayStart = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate()).getTime();
  const dayMs = 24 * 60 * 60 * 1000;
  const yesterdayStart = todayStart - dayMs;
  const last7DaysStart = todayStart - 6 * dayMs;
  const monthStart = new Date(ref.getFullYear(), ref.getMonth(), 1).getTime();

  const indexed = items.map((item, index) => ({
    index,
    ts: timestampOf(item),
    item,
  }));

  indexed.sort((a, b) => {
    if (a.ts <= 0 && b.ts <= 0) return a.index - b.index;
    if (a.ts <= 0) return 1;
    if (b.ts <= 0) return -1;
    const cmp = b.ts - a.ts;
    return cmp !== 0 ? cmp : a.index - b.index;
  });

  const map = new Map<string, T[]>();
  for (const entry of indexed) {
    let key: string;
    if (entry.ts <= 0) {
      key = "unknown";
    } else if (entry.ts >= todayStart) {
      key = "today";
    } else if (entry.ts >= yesterdayStart) {
      key = "yesterday";
    } else if (entry.ts >= last7DaysStart) {
      key = "last_7_days";
    } else if (entry.ts >= monthStart) {
      key = "this_month";
    } else {
      key = "earlier";
    }
    const list = map.get(key);
    if (list) list.push(entry.item);
    else map.set(key, [entry.item]);
  }

  const result: PtiloSearchTimelineBucket<T>[] = [];
  for (const [key, label] of TIMELINE_BUCKET_META) {
    const bucketItems = map.get(key);
    if (bucketItems) {
      result.push({ key, label, items: bucketItems });
    }
  }
  return result;
}

function HistoryPillIcon(props: {
  readonly kind: () => "bookmark_filled" | "bookmark_outline" | "close" | "schedule";
  readonly size: number;
  readonly color: () => string;
}) {
  return (
    <Canvas
      style={{ width: props.size, height: props.size }}
      draw={(cx, sz) => {
        const u = Math.min(sz.width, sz.height) / 24;
        cx.strokeStyle = props.color();
        cx.fillStyle = props.color();
        cx.lineWidth = 2 * u;
        cx.lineCap = "round";
        cx.lineJoin = "round";
        const kind = props.kind();
        if (kind === "bookmark_filled" || kind === "bookmark_outline") {
          cx.beginPath();
          cx.moveTo(6 * u, 4 * u);
          cx.lineTo(18 * u, 4 * u);
          cx.lineTo(18 * u, 20 * u);
          cx.lineTo(12 * u, 15.5 * u);
          cx.lineTo(6 * u, 20 * u);
          cx.closePath();
          if (kind === "bookmark_filled") cx.fill();
          else cx.stroke();
        } else if (kind === "schedule") {
          cx.beginPath();
          cx.arc(12 * u, 12 * u, 8.5 * u, 0, Math.PI * 2);
          cx.stroke();
          cx.beginPath();
          cx.moveTo(12 * u, 7.5 * u);
          cx.lineTo(12 * u, 12.2 * u);
          cx.lineTo(15.5 * u, 14.5 * u);
          cx.stroke();
        } else {
          cx.beginPath();
          cx.moveTo(6.5 * u, 6.5 * u);
          cx.lineTo(17.5 * u, 17.5 * u);
          cx.moveTo(17.5 * u, 6.5 * u);
          cx.lineTo(6.5 * u, 17.5 * u);
          cx.stroke();
        }
      }}
    />
  );
}

export interface PtiloSearchHistoryPillProps {
  readonly testID?: string;
  readonly term: string;
  readonly displayLabel?: string;
  readonly pinned: () => boolean;
  readonly matchesQuery: () => boolean;
  readonly scheme: () => VenireDetailScheme;
  readonly onTap: () => void;
  readonly onTogglePin: () => void;
  readonly onRemove: () => void;
  readonly onInspectTag?: () => void;
  readonly timeLabel?: string;
}

/**
 * 1:1 port of `PtiloSearchHistoryPill` (`ptilo_search_grouping_widgets.dart:467-573`).
 * Hit targets for term tap, pin toggle, and remove are sibling buttons so
 * pressing pin/remove never bubbles to `onTap`.
 */
export function PtiloSearchHistoryPill(props: PtiloSearchHistoryPillProps) {
  const bg = () => {
    const s = props.scheme();
    if (props.pinned() && props.matchesQuery()) return s.primary;
    if (props.pinned()) return s.primaryContainer;
    if (props.matchesQuery()) return s.tertiaryContainer;
    return s.surfaceContainerHigh;
  };
  const fg = () => {
    const s = props.scheme();
    if (props.pinned() && props.matchesQuery()) return s.onPrimary;
    if (props.pinned()) return s.onPrimaryContainer;
    if (props.matchesQuery()) return s.onTertiaryContainer;
    return s.onSurface;
  };
  const baseId = props.testID ?? `search_history_pill_${props.term}`;
  const label = props.displayLabel ?? props.term;

  return (
    <View
      testID={baseId}
      style={{
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: bg(),
        borderRadius: props.pinned() ? 12 : 999,
        overflow: "hidden",
        paddingLeft: 10,
        paddingRight: 6,
        paddingTop: 6,
        paddingBottom: 6,
      }}
    >
      <View
        role="button"
        testID={`${baseId}_tap`}
        accessibilityLabel={label}
        onPress={props.onTap}
        style={{
          flexDirection: "row",
          alignItems: "center",
          cursor: "pointer",
        }}
        hoverStyle={{ opacity: 1 - VENIRE_DESKTOP_FEEL.hoverAlpha }}
        activeStyle={{ opacity: 1 - VENIRE_DESKTOP_FEEL.pressAlpha }}
      >
        {props.pinned() ? (
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <HistoryPillIcon kind={() => "bookmark_filled"} size={13} color={fg} />
            <View style={{ width: 5 }} />
          </View>
        ) : null}
        <Text
          style={{
            fontFamily: "PingFang SC",
            fontSize: 12,
            lineHeight: 16,
            fontWeight: "500",
            color: fg(),
          }}
        >
          {label}
        </Text>
        {props.timeLabel && props.timeLabel.length > 0 ? (
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <View style={{ width: 5 }} />
            <Text
              style={{
                fontFamily: "PingFang SC",
                fontSize: 11,
                lineHeight: 16,
                color: detailHexAlpha(fg(), 0.68),
              }}
            >
              {props.timeLabel ?? ""}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={{ width: 5 }} />

      <View
        role="button"
        testID={`${baseId}_pin`}
        accessibilityLabel={props.pinned() ? `取消置顶 ${label}` : `置顶 ${label}`}
        onPress={props.onTogglePin}
        style={{
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
        }}
        hoverStyle={{ opacity: 0.7 }}
      >
        <HistoryPillIcon
          kind={() => (props.pinned() ? "close" : "bookmark_outline")}
          size={14}
          color={() => detailHexAlpha(fg(), 0.72)}
        />
      </View>

      {!props.pinned() ? (
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <View style={{ width: 4 }} />
          <View
            role="button"
            testID={`${baseId}_remove`}
            accessibilityLabel={`移除历史 ${label}`}
            onPress={props.onRemove}
            style={{
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
            }}
            hoverStyle={{ opacity: 0.7 }}
          >
            <HistoryPillIcon
              kind={() => "close"}
              size={14}
              color={() => detailHexAlpha(fg(), 0.72)}
            />
          </View>
        </View>
      ) : null}
    </View>
  );
}

export interface PtiloSearchHistoryEntry {
  readonly term: string;
  readonly displayLabel?: string;
  readonly pinned: boolean;
  readonly timestampMs: number;
  readonly categories?: readonly string[];
}

export interface PtiloSearchHistoryCardAdapterProps {
  readonly testID?: string;
  readonly pinnedKeywords: () => readonly string[];
  readonly searchHistory: () => readonly string[];
  readonly searchQuery: () => string;
  readonly timestamps?: () => Readonly<Record<string, number>>;
  readonly categoriesOf?: (term: string) => readonly string[];
  readonly displayTermOf?: (term: string) => string;
  readonly isCompact?: () => boolean;
  readonly initialGroupByCategory?: boolean;
  readonly initialTimelineMode?: boolean;
  readonly scheme: () => VenireDetailScheme;
  readonly now?: () => Date | undefined;
  readonly onSearchTerm: (term: string) => void;
  readonly onTogglePinKeyword: (term: string) => void;
  readonly onRemoveHistoryItem: (term: string) => void;
  readonly onClearSearchHistory: () => void;
  readonly onOpenVisibilitySettings: () => void;
}

/**
 * 1:1 port of `PtiloSearchHistoryWidgetCard` (`ptilo_search_board_widgets.dart:647-887`).
 * Composes generated `PtiloSearchHeaderTogglePill`, `PtiloSearchMiniDockPill`,
 * `PtiloSearchCategoryGroupedWrap` (`PtiloSearchCategoryGroupHeader`), and
 * `PtiloSearchTimelineView` (`_TimelineBucketSection`).
 */
export function PtiloSearchHistoryCardAdapter(
  props: PtiloSearchHistoryCardAdapterProps,
) {
  const groupByCategory = signal(props.initialGroupByCategory ?? true);
  const timelineMode = signal(props.initialTimelineMode ?? false);
  const confirmClearOpen = signal(false);

  const pinned = () => props.pinnedKeywords();
  const recent = () => {
    const pinnedSet = new Set(pinned());
    return props.searchHistory().filter((item) => !pinnedSet.has(item));
  };
  const trimmedQuery = () => props.searchQuery().trim();
  const needle = () => trimmedQuery().toLowerCase();
  const isCompact = () => (props.isCompact ? props.isCompact() : false);

  const entries = (): readonly PtiloSearchHistoryEntry[] => {
    const tsMap = props.timestamps ? props.timestamps() : {};
    const limit = timelineMode() ? 24 : 12;
    const out: PtiloSearchHistoryEntry[] = [];
    for (const term of pinned()) {
      out.push({
        term,
        displayLabel: props.displayTermOf ? props.displayTermOf(term) : term,
        pinned: true,
        timestampMs: tsMap[term] ?? 0,
        categories: props.categoriesOf ? props.categoriesOf(term) : [],
      });
    }
    for (const term of recent().slice(0, limit)) {
      out.push({
        term,
        displayLabel: props.displayTermOf ? props.displayTermOf(term) : term,
        pinned: false,
        timestampMs: tsMap[term] ?? 0,
        categories: props.categoriesOf ? props.categoriesOf(term) : [],
      });
    }
    return out;
  };

  const groups = () =>
    !timelineMode() && groupByCategory()
      ? ptiloGroupSearchItemsByCategory(entries(), (e) => e.categories ?? [])
      : [];

  const renderGrouped = () =>
    !timelineMode() &&
    groupByCategory() &&
    ptiloHasCategorizedSearchGroups(groups());

  const timelineBuckets = () =>
    timelineMode()
      ? ptiloGroupSearchItemsByTimeline(entries(), (e) => e.timestampMs, props.now?.())
      : [];

  const toggleCategory = () => {
    // Exact Dart mutual exclusion (`ptilo_search_board_widgets.dart:830-837`)
    if (timelineMode()) {
      timelineMode.set(false);
      groupByCategory.set(true);
    } else {
      groupByCategory.set(!groupByCategory());
    }
  };

  const toggleTimeline = () => {
    timelineMode.set(!timelineMode());
  };

  const renderPill = (entry: PtiloSearchHistoryEntry, timeLabel?: string) => (
    <PtiloSearchHistoryPill
      term={entry.term}
      displayLabel={entry.displayLabel}
      pinned={() => entry.pinned}
      matchesQuery={() =>
        needle().length > 0 && entry.term.toLowerCase().includes(needle())
      }
      scheme={props.scheme}
      timeLabel={timeLabel}
      onTap={() => props.onSearchTerm(entry.term)}
      onTogglePin={() => props.onTogglePinKeyword(entry.term)}
      onRemove={() =>
        entry.pinned
          ? props.onTogglePinKeyword(entry.term)
          : props.onRemoveHistoryItem(entry.term)
      }
    />
  );

  return (
    <View
      testID={props.testID ?? "search_widget_search_history_pinned"}
      style={{
        padding: 14,
        borderRadius: 20,
        backgroundColor: props.scheme().tertiaryContainer,
        rowGap: 8,
      }}
    >
      {/* Card header: icon + title + subtitle + pinned badge */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 8,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8, flexShrink: 1 }}>
          <HistoryPillIcon
            kind={() => "schedule"}
            size={18}
            color={() => props.scheme().onTertiaryContainer}
          />
          <View style={{ flexDirection: "column", flexShrink: 1 }}>
            <Text
              style={{
                fontFamily: "PingFang SC",
                fontSize: 14,
                lineHeight: 20,
                fontWeight: "700",
                color: props.scheme().onTertiaryContainer,
              }}
            >
              {"搜索历史与置顶"}
            </Text>
            {!isCompact() ? (
              <Text
                style={{
                  fontFamily: "PingFang SC",
                  fontSize: 11,
                  lineHeight: 16,
                  color: detailHexAlpha(props.scheme().onTertiaryContainer, 0.78),
                }}
              >
                {`置顶 ${pinned().length} 条 · 历史 ${recent().length} 条`}
              </Text>
            ) : null}
          </View>
        </View>
        {pinned().length > 0 ? (
          <View
            testID="search_history_pinned_badge"
            style={{
              paddingHorizontal: 8,
              paddingVertical: 3,
              borderRadius: 999,
              backgroundColor: detailHexAlpha(props.scheme().onTertiaryContainer, 0.14),
            }}
          >
            <Text
              style={{
                fontFamily: "PingFang SC",
                fontSize: 11,
                lineHeight: 14,
                fontWeight: "700",
                color: props.scheme().onTertiaryContainer,
              }}
            >
              {`${pinned().length} 置顶`}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Grouping & dock controls row (reuses generated PtiloSearchHeaderTogglePill & PtiloSearchMiniDockPill) */}
      <View
        testID="search_history_controls_row"
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          columnGap: 6,
          rowGap: 4,
        }}
      >
        <PtiloSearchHeaderTogglePill
          testID="search_history_category_toggle"
          scheme={props.scheme}
          icon="category_outlined"
          label={() => (groupByCategory() && !timelineMode() ? "分类中" : "按分类")}
          active={() => groupByCategory() && !timelineMode()}
          onTap={toggleCategory}
          tooltip="按词典分类折叠搜索历史"
        />
        <PtiloSearchHeaderTogglePill
          testID="search_history_timeline_toggle"
          scheme={props.scheme}
          icon="timeline_rounded"
          label={() => "时间线"}
          active={timelineMode}
          onTap={toggleTimeline}
          tooltip="按搜索时间分桶查看"
        />
        {needle().length > 0 ? (
          <PtiloSearchMiniDockPill
            testID="search_history_pin_current_btn"
            label={() =>
              pinned().includes(trimmedQuery()) ? "已置顶" : "置顶当前词"
            }
            bg={() => props.scheme().primaryContainer}
            fg={() => props.scheme().onPrimaryContainer}
            onTap={() => props.onTogglePinKeyword(props.searchQuery())}
          />
        ) : null}
        <PtiloSearchMiniDockPill
          testID="search_history_visibility_btn"
          label={() => "显隐"}
          bg={() => props.scheme().surfaceContainerHigh}
          fg={() => props.scheme().onSurfaceVariant}
          onTap={props.onOpenVisibilitySettings}
        />
        {recent().length > 0 ? (
          <PtiloSearchMiniDockPill
            testID="search_history_clear_btn"
            label={() => (confirmClearOpen() ? "取消清空" : "清空")}
            bg={() =>
              confirmClearOpen()
                ? detailHexAlpha(props.scheme().error, 0.16)
                : props.scheme().surfaceContainerHigh
            }
            fg={() =>
              confirmClearOpen()
                ? props.scheme().error
                : props.scheme().onSurfaceVariant
            }
            onTap={() => confirmClearOpen.update((v) => !v)}
          />
        ) : null}
      </View>

      {confirmClearOpen() && recent().length > 0 ? (
        <View
          testID="search_history_clear_confirm_bar"
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            columnGap: 8,
            paddingHorizontal: 10,
            paddingVertical: 8,
            borderRadius: 12,
            backgroundColor: detailHexAlpha(props.scheme().error, 0.16),
          }}
        >
          <Text
            style={{
              fontFamily: "PingFang SC",
              fontSize: 12,
              lineHeight: 16,
              fontWeight: "500",
              color: props.scheme().error,
              flexShrink: 1,
            }}
          >
            {`确认清空全部 ${recent().length} 条搜索历史？置顶词条会保留。`}
          </Text>
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}>
            <View
              role="button"
              testID="search_history_clear_cancel_btn"
              accessibilityLabel="取消清空搜索历史"
              onPress={() => confirmClearOpen.set(false)}
              style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, cursor: "pointer" }}
            >
              <Text style={{ fontFamily: "PingFang SC", fontSize: 12, color: props.scheme().error }}>
                {"取消"}
              </Text>
            </View>
            <View
              role="button"
              testID="search_history_clear_confirm_btn"
              accessibilityLabel="确认清空全部搜索历史"
              onPress={() => {
                confirmClearOpen.set(false);
                props.onClearSearchHistory();
              }}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 4,
                borderRadius: 999,
                backgroundColor: props.scheme().error,
                cursor: "pointer",
              }}
            >
              <Text style={{ fontFamily: "PingFang SC", fontSize: 12, fontWeight: "600", color: props.scheme().onPrimary }}>
                {"确认清空"}
              </Text>
            </View>
          </View>
        </View>
      ) : null}

      {/* Body: Empty / Timeline / CategoryGrouped / Flat */}
      {entries().length === 0 ? (
        <View testID="search_history_empty_state" style={{ paddingVertical: 6 }}>
          <Text
            style={{
              fontFamily: "PingFang SC",
              fontSize: 12,
              lineHeight: 18,
              color: props.scheme().onSurfaceVariant,
            }}
          >
            {"暂无历史记录，搜索过的标签或关键词会自动按当前站点保存在这里。"}
          </Text>
        </View>
      ) : null}

      {entries().length > 0 && timelineMode() ? (
        <PtiloSearchTimelineView
          testID="search_history_timeline_body"
          buckets={timelineBuckets}
          scheme={props.scheme}
          timestampOf={(e) => e.timestampMs}
          itemKey={(e, idx) => `${e.pinned ? "p" : "r"}:${e.term}:${idx}`}
          itemBuilder={(e, timeLabel) => renderPill(e, timeLabel)}
          now={props.now}
        />
      ) : null}

      {entries().length > 0 && !timelineMode() && renderGrouped() ? (
        <PtiloSearchCategoryGroupedWrap
          testID="search_history_grouped_body"
          groups={groups}
          scheme={props.scheme}
          itemKey={(e, idx) => `${e.pinned ? "p" : "r"}:${e.term}:${idx}`}
          itemBuilder={(e) => renderPill(e)}
        />
      ) : null}

      {entries().length > 0 && !timelineMode() && !renderGrouped() ? (
        <View
          testID="search_history_flat_body"
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            columnGap: 8,
            rowGap: 8,
          }}
        >
          {entries().map((entry) => renderPill(entry))}
        </View>
      ) : null}
    </View>
  );
}
