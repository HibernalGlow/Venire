/**
 * Pure TypeScript port of `vendor/ptilo/flutter/lib/features/discover/ptilo_shaft_rank_models.dart`.
 * Independent Group C adapter — does not modify generated files or shared exports.
 */

export type ShaftDiscoverIconName =
  | "emoji_events_rounded"
  | "auto_graph_rounded"
  | "trending_up_rounded"
  | "favorite_rounded"
  | "visibility_rounded"
  | "collections_bookmark_rounded"
  | "calendar_month_rounded"
  | "local_offer_rounded"
  | "wallpaper_rounded"
  | "auto_awesome_rounded"
  | "bolt_rounded"
  | "local_fire_department_rounded"
  | "verified_user_rounded"
  | "animation_rounded"
  | "menu_book_rounded"
  | "photo_library_outlined"
  | "layers_outlined"
  | "auto_stories_outlined"
  | "person_rounded"
  | "cloud_off_rounded";

export type PtiloShaftRankChannelId =
  | "artist_total"
  | "artist_avg"
  | "trending_artist"
  | "most_bookmarked"
  | "most_viewed"
  | "series"
  | "era"
  | "tag"
  | "wallpaper"
  | "ai"
  | "recent_works"
  | "monthly_trending"
  | "all_ages"
  | "ugoira"
  | "long_novel";

export interface PtiloShaftRankChannelSpec {
  readonly id: PtiloShaftRankChannelId;
  readonly label: string;
  readonly shortLabel: string;
  readonly subtitle: string;
  readonly icon: ShaftDiscoverIconName;
  readonly apiChannel: string;
  readonly isArtistRank: boolean;
  readonly isTrendingArtist: boolean;
  readonly isSeriesRank: boolean;
  readonly supportsTypeFilter: boolean;
  readonly supportsWindowFilter: boolean;
  readonly supportsScreenFilter: boolean;
  readonly supportsEraPicker: boolean;
  readonly supportsTagPicker: boolean;
  readonly supportsSearch: boolean;
}

export const PTILO_SHAFT_RANK_CHANNELS: readonly PtiloShaftRankChannelSpec[] = [
  {
    id: "artist_total",
    label: "画师总榜",
    shortLabel: "画师总榜",
    subtitle: "全站画师累计收藏排行",
    icon: "emoji_events_rounded",
    apiChannel: "artists_total",
    isArtistRank: true,
    isTrendingArtist: false,
    isSeriesRank: false,
    supportsTypeFilter: false,
    supportsWindowFilter: false,
    supportsScreenFilter: false,
    supportsEraPicker: false,
    supportsTagPicker: false,
    supportsSearch: false,
  },
  {
    id: "artist_avg",
    label: "画师均赞榜",
    shortLabel: "画师均赞",
    subtitle: "高平均收藏率实力画师",
    icon: "auto_graph_rounded",
    apiChannel: "artists_avg",
    isArtistRank: true,
    isTrendingArtist: false,
    isSeriesRank: false,
    supportsTypeFilter: false,
    supportsWindowFilter: false,
    supportsScreenFilter: false,
    supportsEraPicker: false,
    supportsTagPicker: false,
    supportsSearch: false,
  },
  {
    id: "trending_artist",
    label: "人气画师",
    shortLabel: "人气画师",
    subtitle: "近期关注增速飙升画师",
    icon: "trending_up_rounded",
    apiChannel: "trending_artists",
    isArtistRank: false,
    isTrendingArtist: true,
    isSeriesRank: false,
    supportsTypeFilter: false,
    supportsWindowFilter: false,
    supportsScreenFilter: false,
    supportsEraPicker: false,
    supportsTagPicker: false,
    supportsSearch: false,
  },
  {
    id: "most_bookmarked",
    label: "全站收藏榜",
    shortLabel: "全站收藏",
    subtitle: "全站历史高收藏殿堂作品",
    icon: "favorite_rounded",
    apiChannel: "bookmark_rank",
    isArtistRank: false,
    isTrendingArtist: false,
    isSeriesRank: false,
    supportsTypeFilter: true,
    supportsWindowFilter: false,
    supportsScreenFilter: false,
    supportsEraPicker: false,
    supportsTagPicker: false,
    supportsSearch: true,
  },
  {
    id: "most_viewed",
    label: "浏览榜",
    shortLabel: "浏览榜",
    subtitle: "全站高浏览人气作品",
    icon: "visibility_rounded",
    apiChannel: "view_rank",
    isArtistRank: false,
    isTrendingArtist: false,
    isSeriesRank: false,
    supportsTypeFilter: true,
    supportsWindowFilter: false,
    supportsScreenFilter: false,
    supportsEraPicker: false,
    supportsTagPicker: false,
    supportsSearch: false,
  },
  {
    id: "series",
    label: "系列榜",
    shortLabel: "系列榜",
    subtitle: "热门连载漫画与小说系列",
    icon: "collections_bookmark_rounded",
    apiChannel: "series",
    isArtistRank: false,
    isTrendingArtist: false,
    isSeriesRank: true,
    supportsTypeFilter: false,
    supportsWindowFilter: false,
    supportsScreenFilter: false,
    supportsEraPicker: false,
    supportsTagPicker: false,
    supportsSearch: false,
  },
  {
    id: "era",
    label: "年代榜",
    shortLabel: "年代榜",
    subtitle: "按年份与月份回溯精选佳作",
    icon: "calendar_month_rounded",
    apiChannel: "year_rank",
    isArtistRank: false,
    isTrendingArtist: false,
    isSeriesRank: false,
    supportsTypeFilter: true,
    supportsWindowFilter: false,
    supportsScreenFilter: false,
    supportsEraPicker: true,
    supportsTagPicker: false,
    supportsSearch: false,
  },
  {
    id: "tag",
    label: "标签榜",
    shortLabel: "标签榜",
    subtitle: "按全站热门标签精选高收藏作品",
    icon: "local_offer_rounded",
    apiChannel: "tag_rank",
    isArtistRank: false,
    isTrendingArtist: false,
    isSeriesRank: false,
    supportsTypeFilter: true,
    supportsWindowFilter: false,
    supportsScreenFilter: false,
    supportsEraPicker: false,
    supportsTagPicker: true,
    supportsSearch: false,
  },
  {
    id: "wallpaper",
    label: "壁纸榜",
    shortLabel: "壁纸榜",
    subtitle: "竖屏手机与横屏桌面高画质壁纸",
    icon: "wallpaper_rounded",
    apiChannel: "wallpaper_rank",
    isArtistRank: false,
    isTrendingArtist: false,
    isSeriesRank: false,
    supportsTypeFilter: false,
    supportsWindowFilter: false,
    supportsScreenFilter: true,
    supportsEraPicker: false,
    supportsTagPicker: false,
    supportsSearch: false,
  },
  {
    id: "ai",
    label: "AI 榜",
    shortLabel: "AI 榜",
    subtitle: "高收藏 AI 辅助创作排行",
    icon: "auto_awesome_rounded",
    apiChannel: "ai_rank",
    isArtistRank: false,
    isTrendingArtist: false,
    isSeriesRank: false,
    supportsTypeFilter: true,
    supportsWindowFilter: false,
    supportsScreenFilter: false,
    supportsEraPicker: false,
    supportsTagPicker: false,
    supportsSearch: false,
  },
  {
    id: "recent_works",
    label: "新作榜",
    shortLabel: "新作榜",
    subtitle: "近期新投稿热度蹿升作品",
    icon: "bolt_rounded",
    apiChannel: "recent_hot",
    isArtistRank: false,
    isTrendingArtist: false,
    isSeriesRank: false,
    supportsTypeFilter: true,
    supportsWindowFilter: true,
    supportsScreenFilter: false,
    supportsEraPicker: false,
    supportsTagPicker: false,
    supportsSearch: false,
  },
  {
    id: "monthly_trending",
    label: "本月热门",
    shortLabel: "本月热门",
    subtitle: "按时间窗统计的站内趋势作品",
    icon: "local_fire_department_rounded",
    apiChannel: "site_recommend",
    isArtistRank: false,
    isTrendingArtist: false,
    isSeriesRank: false,
    supportsTypeFilter: true,
    supportsWindowFilter: true,
    supportsScreenFilter: false,
    supportsEraPicker: false,
    supportsTagPicker: false,
    supportsSearch: false,
  },
  {
    id: "all_ages",
    label: "全年龄榜",
    shortLabel: "全年龄榜",
    subtitle: "全年龄向精选高收藏作品",
    icon: "verified_user_rounded",
    apiChannel: "sfw_rank",
    isArtistRank: false,
    isTrendingArtist: false,
    isSeriesRank: false,
    supportsTypeFilter: true,
    supportsWindowFilter: false,
    supportsScreenFilter: false,
    supportsEraPicker: false,
    supportsTagPicker: false,
    supportsSearch: false,
  },
  {
    id: "ugoira",
    label: "动图榜",
    shortLabel: "动图榜",
    subtitle: "うごイラ 精选动态插画排行",
    icon: "animation_rounded",
    apiChannel: "ugoira_rank",
    isArtistRank: false,
    isTrendingArtist: false,
    isSeriesRank: false,
    supportsTypeFilter: false,
    supportsWindowFilter: false,
    supportsScreenFilter: false,
    supportsEraPicker: false,
    supportsTagPicker: false,
    supportsSearch: false,
  },
  {
    id: "long_novel",
    label: "长篇小说榜",
    shortLabel: "长篇小说",
    subtitle: "高口碑长篇轻小说与连载佳作",
    icon: "menu_book_rounded",
    apiChannel: "novel_length_rank",
    isArtistRank: false,
    isTrendingArtist: false,
    isSeriesRank: false,
    supportsTypeFilter: false,
    supportsWindowFilter: false,
    supportsScreenFilter: false,
    supportsEraPicker: false,
    supportsTagPicker: false,
    supportsSearch: false,
  },
];

const FEATURED_IDS: readonly PtiloShaftRankChannelId[] = [
  "artist_total",
  "artist_avg",
  "trending_artist",
  "most_bookmarked",
  "series",
  "era",
  "tag",
  "wallpaper",
  "ai",
  "ugoira",
];

export const K_FEATURED_SHAFT_RANK_CHANNELS: readonly PtiloShaftRankChannelSpec[] =
  FEATURED_IDS.map((id) => getShaftRankChannel(id)!);

export function getShaftRankChannel(
  id: string | null | undefined,
): PtiloShaftRankChannelSpec | undefined {
  if (!id) return undefined;
  return PTILO_SHAFT_RANK_CHANNELS.find((ch) => ch.id === id);
}

export function isShaftArtistHighlight(ch: PtiloShaftRankChannelSpec): boolean {
  return ch.isArtistRank || ch.isTrendingArtist;
}

export function isShaftWorkFeed(ch: PtiloShaftRankChannelSpec): boolean {
  return !ch.isArtistRank && !ch.isTrendingArtist && !ch.isSeriesRank;
}

/** Exact port of `PtiloShaft*.artistKey`. */
export function shaftArtistKey(userId: number): string {
  return `artist:${userId}`;
}

/** Exact port of `formatShaftCompactCount` (`ptilo_shaft_rank_models.dart#L429`). */
export function formatShaftCompactCount(value: number): string {
  if (value >= 10000) {
    const w = value / 10000;
    return w >= 100 ? `${w.toFixed(0)}万` : `${w.toFixed(1)}万`;
  }
  if (value >= 1000) {
    return `${(value / 1000).toFixed(1)}k`;
  }
  return `${value}`;
}

/** Exact empty-state copy from `_PtiloShaftRankViewState._buildBodySliver`. */
export function shaftRankEmptyMessage(ch: PtiloShaftRankChannelSpec): string {
  if (ch.isArtistRank) return "暂无画师榜单数据";
  if (ch.isTrendingArtist) return "暂无人气画师数据";
  if (ch.isSeriesRank) return "暂无系列榜单数据";
  return "暂无榜单作品";
}

export function shaftHexAlpha(hex: string, alpha: number): string {
  const clean = hex.replace("#", "").trim();
  const full = clean.length === 3
    ? clean.split("").map((c) => c + c).join("")
    : clean.slice(0, 6);
  const n = Number.parseInt(full, 16);
  if (Number.isNaN(n)) return hex;
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const a = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${a.toFixed(4)})`;
}

export interface PtiloShaftPreviewWorkEntry {
  readonly id: string;
  readonly thumbnailUrl: string;
  readonly fallbackColor: string;
  readonly bookmarkCount: number;
}

export interface PtiloShaftArtistRankEntry {
  readonly userId: number;
  readonly name: string;
  readonly account: string;
  readonly avatarUrl: string;
  readonly totalBookmarks: number;
  readonly workCount: number;
  readonly previewWorks: readonly PtiloShaftPreviewWorkEntry[];
}

export interface PtiloShaftTrendingArtistEntry {
  readonly userId: number;
  readonly name: string;
  readonly account: string;
  readonly avatarUrl: string;
  readonly followCount: number;
}

export interface PtiloShaftSeriesRankEntry<TWork = PtiloShaftPreviewWorkEntry> {
  readonly seriesId: number;
  readonly title: string;
  readonly type: "manga" | "novel" | string;
  readonly workCount: number;
  readonly totalBookmarks: number;
  readonly userId: number;
  readonly userName: string;
  readonly avatarUrl: string;
  readonly coverUrl: string;
  readonly coverWork?: TWork | null;
}

export function shaftArtistAverageBookmarks(
  item: Pick<PtiloShaftArtistRankEntry, "totalBookmarks" | "workCount">,
): number {
  return item.workCount > 0 ? item.totalBookmarks / item.workCount : 0;
}

export function shaftArtistDisplayName(
  userId: number,
  name: string,
): string {
  return name.length > 0 ? name : `ID ${userId}`;
}

export function shaftSeriesDisplayTitle(
  seriesId: number,
  title: string,
): string {
  return title.length > 0 ? title : `系列 #${seriesId}`;
}
