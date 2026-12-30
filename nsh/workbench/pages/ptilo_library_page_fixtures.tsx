/**
 * Extracted fixtures, pure helpers, and `LibraryArtworkCard` for `PtiloLibraryPage.tsx`.
 * Keeps `PtiloLibraryPage.tsx` concise and reuses `components/me/me_card_helpers.ts`.
 */

import { Canvas, Image, Text, View } from "nsh";
import { Badge, Card, Checkbox, Icon, IconButton, type MaterialShape } from "nsh-m3";
import {
  BOOKMARK,
  BOOKMARK as BOX,
  CHECK as CLOUD_DONE,
  CLOSE,
  FAVORITE,
  LAYERS as FOLDER,
  SCHEDULE as HISTORY,
} from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  resolveMeFallbackGradients,
  truncateMeLabel,
} from "../../packages/venire-ui/src/components/me";
import type {
  HistoryTimeFilter,
  LibraryArtworkItem,
  LibraryCurationFolder,
  LibraryCurationGroup,
  LibraryHistoryItem,
  LibraryMirrorStats,
  LibrarySectionId,
  LibrarySortKey,
  LibraryTagEntry,
} from "./PtiloLibraryPage";

const BOOKMARK_FILLED = BOOKMARK;
const BOX_FILLED = BOX;
const CLOUD_DONE_FILLED = CLOUD_DONE;
const FAVORITE_FILLED = FAVORITE;
const FOLDER_FILLED = FOLDER;
const HISTORY_FILLED = HISTORY;

export const SECTION_META: readonly {
  readonly id: LibrarySectionId;
  readonly label: string;
  readonly shortLabel: string;
  readonly headerTitle: string;
  readonly icon: string;
  readonly iconFilled: string;
  readonly badgeShape: MaterialShape;
}[] = [
  { id: "bookmarks", label: "收藏镜像", shortLabel: "收藏", headerTitle: "收藏镜像", icon: BOOKMARK, iconFilled: BOOKMARK_FILLED, badgeShape: "cookie6Sided" },
  { id: "curation", label: "策展夹", shortLabel: "策展", headerTitle: "策展画单", icon: FOLDER, iconFilled: FOLDER_FILLED, badgeShape: "cookie7Sided" },
  { id: "keep", label: "Keep 暂存", shortLabel: "Keep", headerTitle: "本地留存 Keep", icon: BOX, iconFilled: BOX_FILLED, badgeShape: "flower" },
  { id: "history", label: "历史记录", shortLabel: "历史", headerTitle: "浏览历史", icon: HISTORY, iconFilled: HISTORY_FILLED, badgeShape: "cookie6Sided" },
  { id: "cache", label: "本地缓存", shortLabel: "缓存", headerTitle: "镜像与标签库", icon: CLOUD_DONE, iconFilled: CLOUD_DONE_FILLED, badgeShape: "softBurst" },
];

export const SORT_LABELS: Readonly<Record<LibrarySortKey, string>> = {
  recent: "最近收藏",
  oldest: "最早收藏",
  bookmarks: "按热度",
  title: "按名称",
};

export const SORT_ORDER: readonly LibrarySortKey[] = ["recent", "oldest", "bookmarks", "title"];

export const HISTORY_TIME_FILTERS: readonly { readonly id: HistoryTimeFilter; readonly label: string }[] = [
  { id: "all", label: "全部时间" },
  { id: "today", label: "今天" },
  { id: "yesterday", label: "昨天" },
  { id: "week", label: "近 7 天" },
  { id: "older", label: "更早" },
];

export const EMPTY_MIRROR_STATS: LibraryMirrorStats = {
  status: "IDLE",
  totalCount: 0,
  lastSyncedText: "未同步",
  onlineCount: 0,
  crossSourceCount: 0,
};

export const DEFAULT_MIRROR_STATS: LibraryMirrorStats = {
  status: "PARTIAL",
  totalCount: 1980,
  lastSyncedText: "2026/12/13 下午 8:19",
  onlineCount: 1998,
  crossSourceCount: 142,
};

export const DEFAULT_BOOKMARKS: readonly LibraryArtworkItem[] = [
  { id: "illust:12400101", illustId: 12400101, authorId: 90112, title: "あっ、ギルティギア！とBL...", artistName: "アリア", artistRelation: "followed", bookmarkCount: 1900, cover: "", previewUrl: "", pageUrls: [], pagePreviewUrls: [], pageCount: 9, hasSeries: true, isR18: false, isAi: false, tags: [{ name: "ギルティギア" }, { name: "オリジナル" }], width: 1200, height: 1680, totalViews: 28400, createDate: "2026-12-13", sourceLabel: "Pixiv", isBookmarked: true, authorFollowed: true },
  { id: "illust:12400102", illustId: 12400102, authorId: 90245, title: "夕暮れの図書室", artistName: "カミ", artistRelation: "followed", bookmarkCount: 28000, cover: "", previewUrl: "", pageUrls: [], pagePreviewUrls: [], pageCount: 1, hasSeries: true, isR18: false, isAi: false, tags: [{ name: "制服" }, { name: "夕焼け" }], width: 1400, height: 1960, totalViews: 194000, createDate: "2026-12-12", sourceLabel: "Pixiv", isBookmarked: true, authorFollowed: true },
  { id: "illust:12400103", illustId: 12400103, authorId: 90318, title: "テンニンカとドクター", artistName: "ラピス", artistRelation: "followed", bookmarkCount: 4500, cover: "", previewUrl: "", pageUrls: [], pagePreviewUrls: [], pageCount: 4, hasSeries: true, isR18: false, isAi: false, tags: [{ name: "アークナイツ" }, { name: "テンニンカ" }], width: 1200, height: 1600, totalViews: 51200, createDate: "2026-12-11", sourceLabel: "Pixiv", isBookmarked: true, authorFollowed: true },
  { id: "illust:12400104", illustId: 12400104, authorId: 90421, title: "Zhuang Fangyi", artistName: "onedr", artistRelation: "neutral", bookmarkCount: 1800, cover: "", previewUrl: "", pageUrls: [], pagePreviewUrls: [], pageCount: 1, hasSeries: true, isR18: false, isAi: false, tags: [{ name: "竜娘" }, { name: "厚塗り" }], width: 1400, height: 2000, totalViews: 19300, createDate: "2026-12-10", sourceLabel: "Pixiv", isBookmarked: true, authorFollowed: false },
  { id: "illust:12400105", illustId: 12400105, authorId: 90588, title: "シロコ*テラー", artistName: "モ誰", artistRelation: "followed", bookmarkCount: 26000, cover: "", previewUrl: "", pageUrls: [], pagePreviewUrls: [], pageCount: 1, hasSeries: true, isR18: false, isAi: false, tags: [{ name: "ブルーアーカイブ" }, { name: "シロコ" }], width: 1500, height: 2100, totalViews: 245000, createDate: "2026-12-09", sourceLabel: "Pixiv", isBookmarked: true, authorFollowed: true },
  { id: "illust:12400106", illustId: 12400106, authorId: 90609, title: "翠影の回廊", artistName: "青葉", artistRelation: "neutral", bookmarkCount: 3100, cover: "", previewUrl: "", pageUrls: [], pagePreviewUrls: [], pageCount: 8, hasSeries: true, isR18: false, isAi: false, tags: [{ name: "風景" }, { name: "緑" }], width: 1200, height: 1500, totalViews: 29100, createDate: "2026-12-08", sourceLabel: "Pixiv", isBookmarked: true, authorFollowed: false },
  { id: "illust:12400107", illustId: 12400107, authorId: 90714, title: "ショコラ・ブルー", artistName: "ユズリハ", artistRelation: "followed", bookmarkCount: 9200, cover: "", previewUrl: "", pageUrls: [], pagePreviewUrls: [], pageCount: 1, hasSeries: true, isR18: false, isAi: false, tags: [{ name: "バレンタイン" }, { name: "水色髪" }], width: 1200, height: 1620, totalViews: 84000, createDate: "2026-12-07", sourceLabel: "Pixiv", isBookmarked: true, authorFollowed: true },
  { id: "illust:12400108", illustId: 12400108, authorId: 90852, title: "赤い狐のフード", artistName: "琥珀", artistRelation: "neutral", bookmarkCount: 5400, cover: "", previewUrl: "", pageUrls: [], pagePreviewUrls: [], pageCount: 2, hasSeries: true, isR18: false, isAi: false, tags: [{ name: "ケモミミ" }, { name: "赤" }], width: 1300, height: 1750, totalViews: 47200, createDate: "2026-12-06", sourceLabel: "Pixiv", isBookmarked: true, authorFollowed: false },
  { id: "illust:12400109", illustId: 12400109, authorId: 90910, title: "陽だまりのスケッチ", artistName: "ミント", artistRelation: "followed", bookmarkCount: 7800, cover: "", previewUrl: "", pageUrls: [], pagePreviewUrls: [], pageCount: 3, hasSeries: true, isR18: false, isAi: false, tags: [{ name: "オリジナル" }, { name: "光" }], width: 1180, height: 1580, totalViews: 66300, createDate: "2026-12-05", sourceLabel: "Pixiv", isBookmarked: true, authorFollowed: true },
  { id: "illust:12400110", illustId: 12400110, authorId: 91033, title: "双子星と夜のティー", artistName: "シエル", artistRelation: "followed", bookmarkCount: 15200, cover: "", previewUrl: "", pageUrls: [], pagePreviewUrls: [], pageCount: 1, hasSeries: true, isR18: false, isAi: false, tags: [{ name: "ブルーアーカイブ" }, { name: "ペア" }], width: 1440, height: 1620, totalViews: 132000, createDate: "2026-12-04", sourceLabel: "Pixiv", isBookmarked: true, authorFollowed: true },
];

export const DEFAULT_PRIVATE_BOOKMARKS: readonly LibraryArtworkItem[] = [
  DEFAULT_BOOKMARKS[2],
  DEFAULT_BOOKMARKS[5],
  DEFAULT_BOOKMARKS[8],
];

export const DEFAULT_GROUPS: readonly LibraryCurationGroup[] = [
  { groupKey: "style", name: "风格灵感", folderCount: 2 },
  { groupKey: "fandom", name: "同人企划", folderCount: 2 },
];

export const DEFAULT_FOLDERS: readonly LibraryCurationFolder[] = [
  { id: "cf-1", name: "光影与构图参考", description: "适合厚涂与逆光练习", groupKey: "style", itemCount: 48, isPinned: true },
  { id: "cf-2", name: "赛璐璐配色精选", description: "高明度清透色系", groupKey: "style", itemCount: 31 },
  { id: "cf-3", name: "明日方舟画集", description: "干员立绘与剧情插图", groupKey: "fandom", itemCount: 64, isPinned: true },
  { id: "cf-4", name: "蔚蓝档案 · 每日", description: "角色同人与Q版", groupKey: "fandom", itemCount: 52 },
  { id: "cf-5", name: "未分类待整理", description: "临时收藏待分流", groupKey: "", itemCount: 19 },
];

const NOW_MS = Date.now();
const HOUR_MS = 3600 * 1000;
const DAY_MS = 24 * HOUR_MS;

export const DEFAULT_HISTORY: readonly LibraryHistoryItem[] = [
  { workId: "12400101", title: "あっ、ギルティギア！とBL...", authorName: "アリア", sourceId: "pixiv", pageCount: 9, visitedAtMs: NOW_MS - 18 * 60 * 1000, tags: ["ギルティギア", "オリジナル"] },
  { workId: "12400104", title: "Zhuang Fangyi", authorName: "onedr", sourceId: "pixiv", pageCount: 1, visitedAtMs: NOW_MS - 3 * HOUR_MS, tags: ["竜娘", "厚塗り"] },
  { workId: "12400105", title: "シロコ*テラー", authorName: "モ誰", sourceId: "pixiv", pageCount: 1, visitedAtMs: NOW_MS - DAY_MS - 2 * HOUR_MS, tags: ["ブルーアーカイブ", "シロコ"] },
  { workId: "12400107", title: "ショコラ・ブルー", authorName: "ユズリハ", sourceId: "pixiv", pageCount: 1, visitedAtMs: NOW_MS - 4 * DAY_MS, tags: ["バレンタイン", "水色髪"] },
  { workId: "12400110", title: "双子星と夜のティー", authorName: "シエル", sourceId: "pixiv", pageCount: 1, visitedAtMs: NOW_MS - 14 * DAY_MS, tags: ["ブルーアーカイブ", "ペア"] },
];

export const DEFAULT_SITE_TAGS: readonly LibraryTagEntry[] = [
  { sourceId: "pixiv", tag: "ブルーアーカイブ", mode: "favorite", enabled: true },
  { sourceId: "pixiv", tag: "アークナイツ", mode: "favorite", enabled: true },
  { sourceId: "pixiv", tag: "オリジナル", mode: "favorite", enabled: true },
  { sourceId: "pixiv", tag: "厚塗り", mode: "favorite", enabled: true },
  { sourceId: "danbooru", tag: "landscape", mode: "favorite", enabled: true },
  { sourceId: "pixiv", tag: "AI生成", mode: "muted", enabled: true },
  { sourceId: "pixiv", tag: "落書き", mode: "muted", enabled: true },
  { sourceId: "pixiv", tag: ".*官方.*|.*official.*", mode: "allowlist", isRegex: true, enabled: true },
];

// ---------------------------------------------------------------------------
// Pure Helpers
// ---------------------------------------------------------------------------

export function formatCount(n: number): string {
  if (n >= 10000) return `${(n / 1000).toFixed(0)}k`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

export function formatVisitedLabel(visitedAtMs: number): string {
  if (visitedAtMs <= 0) return "";
  const diffMs = Math.max(0, Date.now() - visitedAtMs);
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "刚刚";
  if (mins < 60) return `${mins} 分钟前`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} 小时前`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "昨天";
  if (days < 7) return `${days} 天前`;
  const d = new Date(visitedAtMs);
  return `${d.getMonth() + 1}月${d.getDate()}日`;
}

export function matchesHistoryTime(visitedAtMs: number, filter: HistoryTimeFilter): boolean {
  if (filter === "all") return true;
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startYesterday = startToday - DAY_MS;
  const startWeek = startToday - 7 * DAY_MS;
  if (filter === "today") return visitedAtMs >= startToday;
  if (filter === "yesterday") return visitedAtMs >= startYesterday && visitedAtMs < startToday;
  if (filter === "week") return visitedAtMs >= startWeek;
  return visitedAtMs < startWeek;
}

// ---------------------------------------------------------------------------
// Domain Artwork Card (wraps `nsh-m3` Card, Badge, Checkbox, Icon, IconButton)
// ---------------------------------------------------------------------------

export function LibraryArtworkCard(props: {
  readonly artwork: LibraryArtworkItem;
  readonly index: number;
  readonly radius: number;
  readonly isSelected: boolean;
  readonly isHighlighted: boolean;
  readonly selecting: boolean;
  readonly isKept: boolean;
  readonly isBookmarked: boolean;
  readonly isCompact?: boolean;
  readonly heightOverride?: number | null;
  readonly onPress: () => void;
  readonly onToggleBookmark: () => void;
  readonly onRemoveKeep?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const art = props.artwork;
  const tones = resolveMeFallbackGradients(theme().colors);
  const tone = tones[props.index % tones.length];
  const ratio =
    art.width > 0 && art.height > 0
      ? Math.max(0.62, Math.min(0.88, art.width / art.height))
      : 0.72;
  const hasHeightOverride =
    props.heightOverride != null &&
    Number.isFinite(props.heightOverride) &&
    props.heightOverride > 0;
  const cardHeight = hasHeightOverride
    ? Math.round(props.heightOverride as number)
    : Math.round((props.isCompact ? 150 : 186) / ratio);
  const borderColor = props.isSelected
    ? theme().colors.primary
    : props.isHighlighted
      ? theme().colors.tertiary
      : theme().colors.outlineVariant;

  return (
    <Card
      variant="filled"
      radius={props.radius}
      testID={`lib-card-${art.id}`}
      style={{
        overflow: "hidden",
        borderWidth: props.isSelected || props.isHighlighted ? 2 : 1,
        borderColor,
        height: cardHeight,
      }}
    >
      <View
        role="button"
        accessibilityLabel={`${art.title}，画师 ${art.artistName}${props.isSelected ? "（已选中）" : ""}`}
        accessibilityState={{ selected: props.isSelected }}
        onPress={props.onPress}
        style={{ width: "100%", height: "100%", position: "relative", backgroundColor: tone[1] }}
      >
        {art.cover ? (
          <Image
            src={art.cover}
            style={{ width: "100%", height: "100%", position: "absolute", top: 0, left: 0, objectFit: "cover" }}
          />
        ) : (
          <Canvas
            style={{ width: "100%", height: "100%", position: "absolute", top: 0, left: 0 }}
            draw={(cx, sz) => {
              const g = cx.createLinearGradient(0, 0, sz.width, sz.height);
              g.addColorStop(0, tone[0]);
              g.addColorStop(1, tone[1]);
              cx.fillStyle = g;
              cx.fillRect(0, 0, sz.width, sz.height);
            }}
          />
        )}

        {/* Top corner M3 Badges + selection Checkbox / Keep remove */}
        <View
          class="flex-row items-center justify-between"
          style={{ position: "absolute", top: 6, left: 6, right: 6, gap: 4 }}
        >
          <View class="flex-row flex-wrap items-center" style={{ gap: 4, flex: 1, minWidth: 0 }}>
            {(art.pageCount ?? 1) > 1 ? (
              <Badge inline label={`${art.pageCount}P`} containerColor={theme().colors.inverseSurface} contentColor={theme().colors.inverseOnSurface} />
            ) : null}
            {art.hasSeries ? (
              <Badge inline label="系列" containerColor={theme().colors.secondaryContainer} contentColor={theme().colors.onSecondaryContainer} />
            ) : null}
            {art.isR18 ? (
              <Badge inline label="R-18" containerColor={theme().colors.error} contentColor={theme().colors.onError} />
            ) : null}
            {art.isAi ? (
              <Badge inline label="AI" containerColor={theme().colors.tertiaryContainer} contentColor={theme().colors.onTertiaryContainer} />
            ) : null}
          </View>

          <View style={{ flexShrink: 0 }}>
            {props.selecting ? (
              <Checkbox
                checked={props.isSelected}
                accessibilityLabel={`选择 ${art.title}`}
                accessibilityState={{ checked: props.isSelected }}
                onChange={() => props.onPress()}
              />
            ) : props.onRemoveKeep ? (
              <IconButton
                accessibilityLabel="移出 Keep"
                variant="tonal"
                size="extraSmall"
                onPress={props.onRemoveKeep}
              >
                <Icon source={CLOSE} size={14} />
              </IconButton>
            ) : props.isKept ? (
              <View
                class="items-center justify-center"
                style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: theme().colors.surfaceContainerHigh }}
              >
                <Icon source={BOX_FILLED} size={12} color={theme().colors.primary} />
              </View>
            ) : null}
          </View>
        </View>

        {/* Bottom dark scrim gradient + title + tags + artist + bookmark toggle */}
        <View
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            paddingTop: props.isCompact ? 26 : 28,
            paddingBottom: props.isCompact ? 5 : 6,
            paddingHorizontal: props.isCompact ? 6 : 7,
          }}
        >
          <Canvas
            style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}
            draw={(cx, sz) => {
              const g = cx.createLinearGradient(0, 0, 0, sz.height);
              g.addColorStop(0, "rgba(0,0,0,0)");
              g.addColorStop(0.45, "rgba(0,0,0,0.65)");
              g.addColorStop(1, "rgba(0,0,0,0.90)");
              cx.fillStyle = g;
              cx.fillRect(0, 0, sz.width, sz.height);
            }}
          />
          <Text class="text-[11.5px] font-bold truncate" style={{ color: "rgba(255,255,255,0.95)", marginBottom: 2 }}>
            {art.title}
          </Text>
          {(art.tags?.length ?? 0) > 0 ? (
            <View class="flex-row flex-wrap" style={{ gap: 3, marginBottom: 3 }}>
              {(art.tags ?? []).slice(0, props.isCompact ? 1 : 2).map((t) => (
                <Badge inline label={`#${truncateMeLabel(t.name, props.isCompact ? 10 : 14)}`} containerColor={theme().colors.secondaryContainer} contentColor={theme().colors.onSecondaryContainer} />
              ))}
            </View>
          ) : null}
          <View class="flex-row items-center justify-between" style={{ gap: 4 }}>
            <View
              class="flex-row items-center"
              style={{ gap: props.isCompact ? 3 : 5, flex: 1, minWidth: 0, overflow: "hidden" }}
            >
              <View
                class="flex-row items-center"
                style={{
                  borderRadius: 999,
                  paddingHorizontal: props.isCompact ? 4 : 6,
                  paddingVertical: 2,
                  backgroundColor: art.artistRelation === "followed" ? theme().colors.primaryContainer : theme().colors.surfaceContainerHighest,
                  gap: 3,
                  flexShrink: 1,
                  minWidth: 0,
                  overflow: "hidden",
                }}
              >
                <View
                  class="items-center justify-center"
                  style={{
                    width: 13,
                    height: 13,
                    borderRadius: 6.5,
                    flexShrink: 0,
                    backgroundColor: art.artistRelation === "followed" ? theme().colors.primary : theme().colors.tertiary,
                  }}
                >
                  <Text class="text-[8.5px] font-bold" style={{ color: art.artistRelation === "followed" ? theme().colors.onPrimary : theme().colors.onTertiary }}>
                    {Array.from(art.artistName)[0] ?? "画"}
                  </Text>
                </View>
                <Text class="text-[9.5px] font-semibold truncate" style={{ color: art.artistRelation === "followed" ? theme().colors.onPrimaryContainer : theme().colors.onSurface, flexShrink: 1 }}>
                  {art.artistName}
                </Text>
              </View>
              {!props.isCompact ? (
                <View class="flex-row items-center" style={{ gap: 2, flexShrink: 0 }}>
                  <Icon source={FAVORITE_FILLED} size={10} color={theme().colors.error} />
                  <Text class="text-[9.5px] font-semibold" style={{ color: theme().colors.error }}>
                    {formatCount(art.bookmarkCount)}
                  </Text>
                </View>
              ) : null}
            </View>

            <View style={{ flexShrink: 0, marginLeft: 2 }}>
              <IconButton
                accessibilityLabel={props.isBookmarked ? "取消收藏" : "收藏"}
                accessibilityState={{ selected: props.isBookmarked }}
                variant="text"
                size="extraSmall"
                selected={props.isBookmarked}
                onPress={props.onToggleBookmark}
              >
                <Icon
                  source={props.isBookmarked ? FAVORITE_FILLED : FAVORITE}
                  size={props.isCompact ? 14 : 15}
                  color={props.isBookmarked ? theme().colors.primary : "rgba(255,255,255,0.78)"}
                />
              </IconButton>
            </View>
          </View>
        </View>
      </View>
    </Card>
  );
}

