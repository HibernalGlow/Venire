/**
 * 1:1 NSH port of Flutter's `PtiloLocalRankingCollectedBoard`
 * (`ptilo_local_ranking_board.dart`, `ptilo_local_ranking_run_controls.dart`,
 * `ptilo_local_ranking_toolbar.dart`, `ptilo_local_ranking_preset_strip.dart`).
 *
 * Uses `VenireExpressiveThemeProvider` semantic tokens, `VenireCoverTintedBentoCard`
 * (with `cookie12Sided` `#1` badge & 4-action Connected `ButtonGroup`), and
 * `PtiloOverlayArtworkCard` with top-3 `cookie12Sided` rank badges.
 */

import { Canvas, Image, List, signal, Text, View } from "nsh";
import {
  Button,
  Card,
  CircularProgressIndicator,
  LinearProgressIndicator,
  SearchBar,
  Shape,
} from "nsh-m3";
import {
  AUTO_AWESOME,
  DOWNLOAD,
  FAVORITE,
  INFO,
} from "nsh-m3/icons/rounded";
import {
  PtiloOverlayArtworkCard,
  type PtiloOverlayArtworkData,
} from "../../packages/venire-ui/src/components/cards";
import {
  PTILO_MASONRY_MAX_COLUMNS,
  PTILO_WATERFALL_MIN_WIDTH_DEFAULT,
  PTILO_WATERFALL_SPACING_DEFAULT,
  resolvePtiloGridSpacing,
  resolvePtiloWaterfallColumns,
} from "../../packages/venire-ui/src/components/discover/PtiloMasonryGrid";
import { VenireCoverTintedBentoCard } from "../../packages/venire-ui/src/components/expressive/VenireCoverTintedBentoCard";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  createLoadMoreThrottleGuard,
  formatPaginationEndLabel,
  PtiloLocalRankingAdvancedSettingsPanel,
  resolvePaginationFooterMode,
  type PtiloLocalRankingConfig,
} from "../../packages/venire-ui/src/components/local_ranking";
import { resolveCachedImageUrl, type LivePtiloArtwork } from "../src/ptiloBackend";
import {
  classifySearchError,
  getLocalRankingConfig,
  saveLocalRankingConfig,
  type LocalRankingRevisionItem,
  type LocalRankingRunStatusSnapshot,
  type LocalRankingSortKey,
  type LocalRankingTimeRangeKey,
  type PresetGroup,
  type PresetItem,
} from "./searchBackend";
import { SearchIcon } from "./SearchIcons";

const SORT_OPTIONS: readonly { key: LocalRankingSortKey; label: string }[] = [
  { key: "bookmarks", label: "收藏↓" },
  { key: "views", label: "浏览↓" },
  { key: "rate", label: "收藏率↓" },
  { key: "formula", label: "综合公式↓" },
  { key: "date", label: "最新↓" },
  { key: "date_asc", label: "最早↑" },
];

const TIME_RANGE_OPTIONS: readonly { key: LocalRankingTimeRangeKey; label: string }[] = [
  { key: "all", label: "全部时间" },
  { key: "24h", label: "24h" },
  { key: "7d", label: "近一周" },
  { key: "1m", label: "近一月" },
  { key: "6m", label: "近半年" },
  { key: "1y", label: "近一年" },
];

function fmtCompact(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 10_000) return `${(value / 10_000).toFixed(1)}w`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}k`;
  return String(value);
}

function fmtDate(ms?: number | null): string {
  if (!ms || ms <= 0) return "—";
  const d = new Date(ms);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function resolveProviderLabel(providerId?: string): string {
  const key = (providerId ?? "pixiv").trim().toLowerCase();
  if (key === "pixiv" || !key) return "Pixiv";
  if (key === "danbooru") return "Danbooru";
  if (key === "gelbooru") return "Gelbooru";
  if (key === "yandere") return "Yande.re";
  if (key === "konachan") return "Konachan";
  return providerId ?? "Pixiv";
}

function SortGlyph(props: { color: string; size?: number }) {
  const s = () => props.size ?? 16;
  return (
    <Canvas
      style={{ width: s(), height: s() }}
      draw={(ctx: any, sz: { width: number; height: number }) => {
        const w = sz.width;
        const h = sz.height;
        ctx.strokeStyle = props.color;
        ctx.lineWidth = Math.max(1.5, w * 0.11);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(w * 0.16, h * 0.28);
        ctx.lineTo(w * 0.84, h * 0.28);
        ctx.moveTo(w * 0.16, h * 0.52);
        ctx.lineTo(w * 0.64, h * 0.52);
        ctx.moveTo(w * 0.16, h * 0.76);
        ctx.lineTo(w * 0.42, h * 0.76);
        ctx.stroke();
      }}
    />
  );
}

function CalendarGlyph(props: { color: string; size?: number }) {
  const s = () => props.size ?? 16;
  return (
    <Canvas
      style={{ width: s(), height: s() }}
      draw={(ctx: any, sz: { width: number; height: number }) => {
        const w = sz.width;
        const h = sz.height;
        ctx.strokeStyle = props.color;
        ctx.lineWidth = Math.max(1.4, w * 0.1);
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.roundRect(w * 0.16, h * 0.24, w * 0.68, h * 0.6, w * 0.12);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(w * 0.16, h * 0.44);
        ctx.lineTo(w * 0.84, h * 0.44);
        ctx.moveTo(w * 0.34, h * 0.14);
        ctx.lineTo(w * 0.34, h * 0.3);
        ctx.moveTo(w * 0.66, h * 0.14);
        ctx.lineTo(w * 0.66, h * 0.3);
        ctx.stroke();
      }}
    />
  );
}

export interface LocalRankingBoardPaneProps {
  readonly compact: boolean;
  readonly isDark: () => boolean;
  readonly presetGroups: readonly PresetGroup[];
  readonly activePresetId: string | null;
  readonly totalCount: number;
  readonly queryDraft: string;
  readonly sortKey: LocalRankingSortKey;
  readonly timeRange: LocalRankingTimeRangeKey;
  readonly activeFilterCount: number;
  readonly searching: boolean;
  readonly loadingMore: boolean;
  readonly searchError: string | null;
  readonly hasMore: boolean;
  readonly workResults: readonly PtiloOverlayArtworkData[];
  readonly runStatus: LocalRankingRunStatusSnapshot | null;
  readonly collecting: boolean;
  readonly revisions: readonly LocalRankingRevisionItem[];
  readonly bookmarkedIds: () => readonly string[];
  readonly mobileCardWidth: () => number;
  readonly mobileCardHeight: () => number;
  readonly cardMinWidthDp?: number;
  readonly gridSpacing?: number;
  readonly densityOffset?: number;
  readonly onSelectPreset: (presetId: string) => void;
  readonly onCollectPrimary: () => void;
  readonly onCancelRun: () => void;
  readonly onClearLocalRanking: () => void;
  readonly onLoadRevisions: () => void;
  readonly onBackToBoard: () => void;
  readonly onRefresh: () => void;
  readonly onDraftChange: (v: string) => void;
  readonly onSubmit: (v: string) => void;
  readonly onClearQuery: () => void;
  readonly onSelectSort: (sort: LocalRankingSortKey) => void;
  readonly onSelectTimeRange: (range: LocalRankingTimeRangeKey) => void;
  readonly onOpenFilter: () => void;
  readonly onResetFilters: () => void;
  readonly onLoadMore: () => void;
  readonly onOpenArtist?: (id: number, name: string, avatarUrl?: string) => void;
  readonly onOpenDetail: (id: string, page?: number) => void;
  readonly onOpenReader?: (id: string, page?: number) => void;
  readonly onPreview: (id: string, page: number) => void;
  readonly onToggleBookmark: (id: string) => void;
  readonly onQuickDownload?: (art: PtiloOverlayArtworkData) => void;
}

export function LocalRankingBoardPane(props: LocalRankingBoardPaneProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;

  const width = signal(0);
  const presetPickerOpen = signal(false);
  const sortMenuOpen = signal(false);
  const timeMenuOpen = signal(false);
  const overflowMenuOpen = signal(false);
  const statsOpen = signal(false);
  const revisionsOpen = signal(false);
  const settingsOpen = signal(false);
  const configLoading = signal(false);
  const configError = signal<string | null>(null);
  const configNotice = signal<string | null>(null);
  const loadedConfig = signal<PtiloLocalRankingConfig | undefined>(undefined);
  const loadedConfigExtra = signal<Readonly<Record<string, unknown>>>({});
  const metricsTarget = signal<{ art: PtiloOverlayArtworkData; rank: number } | null>(null);

  const loadPresetConfig = async () => {
    const presetId = props.activePresetId ?? activePreset()?.id ?? "";
    if (!presetId) return;
    configLoading.set(true);
    configError.set(null);
    configNotice.set(null);
    try {
      const env = await getLocalRankingConfig(presetId);
      loadedConfig.set(env.config);
      loadedConfigExtra.set(env.rawJsonExtra);
    } catch (err) {
      configError.set(`读取配置失败：${String(err)}`);
    } finally {
      configLoading.set(false);
    }
  };

  const loadMoreGuard = createLoadMoreThrottleGuard(400);

  const allPresets = (): PresetItem[] => {
    const out: PresetItem[] = [];
    for (const g of props.presetGroups) {
      for (const item of g.items) out.push(item);
    }
    return out;
  };

  const activePreset = (): PresetItem | null => {
    const id = props.activePresetId;
    const flat = allPresets();
    if (!id) return flat[0] ?? null;
    return flat.find((p) => p.id === id) ?? flat[0] ?? null;
  };

  const displayPresetName = (): string =>
    activePreset()?.label || props.activePresetId || "未选择预设";

  const displayCount = (): number => {
    if (props.totalCount > 0) return props.totalCount;
    const raw = activePreset()?.count ?? "";
    const parsed = Number.parseInt(raw.replace(/[^\d]/g, ""), 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : props.workResults.length;
  };

  const presetMetaText = (): string => {
    const preset = activePreset();
    const parts: string[] = [
      resolveProviderLabel(preset?.providerId),
      `${displayCount()} 篇`,
    ];
    if (preset?.unreadCount && preset.unreadCount > 0) {
      parts.push(`+${preset.unreadCount}`);
    }
    return parts.join(" · ");
  };

  const sortLabel = (): string =>
    SORT_OPTIONS.find((s) => s.key === props.sortKey)?.label ?? "收藏↓";

  const timeRangeLabel = (): string =>
    TIME_RANGE_OPTIONS.find((t) => t.key === props.timeRange)?.label ?? "全部时间";

  const spacing = () =>
    resolvePtiloGridSpacing(props.gridSpacing ?? PTILO_WATERFALL_SPACING_DEFAULT);

  const effectiveWidth = () =>
    width() || (props.compact ? Math.max(300, props.mobileCardWidth() * 2 + spacing()) : 920);

  const columns = () =>
    Math.min(
      PTILO_MASONRY_MAX_COLUMNS,
      resolvePtiloWaterfallColumns({
        width: effectiveWidth(),
        layoutMode: "masonry",
        densityOffset: props.densityOffset ?? 0,
        cardMinWidthDp: props.cardMinWidthDp ?? PTILO_WATERFALL_MIN_WIDTH_DEFAULT,
        spacing: spacing(),
      }),
    );

  const cardWidth = () => {
    if (props.compact && width() <= 0) return props.mobileCardWidth();
    const cols = columns();
    return Math.max(120, Math.floor((effectiveWidth() - spacing() * (cols - 1)) / cols));
  };

  const cardHeight = () =>
    props.compact && width() <= 0
      ? props.mobileCardHeight()
      : Math.max(168, Math.round(cardWidth() * 1.24));

  const heroCoverHeight = () => {
    const heroInnerWidth = Math.min(720, effectiveWidth()) - 24;
    return Math.max(188, Math.min(390, Math.round((heroInnerWidth * 9) / 16)));
  };

  const getViews = (art: PtiloOverlayArtworkData): number =>
    "totalViews" in art && typeof (art as LivePtiloArtwork).totalViews === "number"
      ? (art as LivePtiloArtwork).totalViews
      : 0;

  const getCreateDate = (art: PtiloOverlayArtworkData): string =>
    "createDate" in art && typeof (art as LivePtiloArtwork).createDate === "string"
      ? (art as LivePtiloArtwork).createDate
      : "";

  const metricBadgeText = (art: PtiloOverlayArtworkData): string => {
    const views = getViews(art);
    if (props.sortKey === "views") return fmtCompact(views);
    if (props.sortKey === "rate") {
      return views > 0 ? `${((art.bookmarkCount / views) * 100).toFixed(1)}%` : "0%";
    }
    return fmtCompact(art.bookmarkCount);
  };

  const runStatusLabel = (): string | null => {
    const st = props.runStatus;
    if (!st) return props.collecting ? "正在采集…" : null;
    const parts: string[] = [];
    if (st.status === "DISCOVERING" || props.collecting) parts.push("正在扫描");
    else if (st.status === "UPDATING") parts.push("正在更新");
    else if (st.status === "PAUSED") parts.push("已暂停");
    else if (st.status === "QUEUED") parts.push("排队中");
    else if (st.status === "FAILED") parts.push("采集失败");
    else if (st.status === "PARTIAL") parts.push("部分完成");
    if (st.pages > 0) parts.push(`已扫 ${st.pages} 页`);
    if (st.newWorks > 0) parts.push(`新增 ${st.newWorks} 篇`);
    if (st.updatedWorks > 0) parts.push(`更新 ${st.updatedWorks} 篇`);
    return parts.length > 0 ? parts.join(" · ") : null;
  };

  const primaryCtaLabel = (): string => {
    if (props.collecting) return "暂停";
    if (props.runStatus?.status === "PAUSED") return "继续";
    return displayCount() > 0 ? "立即更新" : "开始采集";
  };

  const paginationMode = () =>
    resolvePaginationFooterMode({
      searching: props.searching,
      hasError: Boolean(props.searchError),
      loadingMore: props.loadingMore,
      hasMore: props.hasMore,
      itemCount: props.workResults.length,
    });

  const handleLoadMore = () => {
    if (props.searching || props.loadingMore || !props.hasMore) return;
    if (!loadMoreGuard.tryAcquire()) return;
    props.onLoadMore();
  };

  const closeAllMenus = () => {
    presetPickerOpen.set(false);
    sortMenuOpen.set(false);
    timeMenuOpen.set(false);
    overflowMenuOpen.set(false);
  };

  const heroArt = () => props.workResults[0] ?? null;

  const computeStats = () => {
    const items = props.workResults;
    if (items.length === 0) return null;
    const bookmarks = items.map((i) => i.bookmarkCount).sort((a, b) => a - b);
    let totalViews = 0;
    let rateSum = 0;
    let rateSamples = 0;
    for (const art of items) {
      const v = getViews(art);
      totalViews += v;
      if (v > 0) {
        rateSum += art.bookmarkCount / v;
        rateSamples += 1;
      }
    }
    return {
      count: items.length,
      medianBookmarks: bookmarks[Math.floor(bookmarks.length / 2)] ?? 0,
      totalViews,
      avgRate: rateSamples > 0 ? `${((100 * rateSum) / rateSamples).toFixed(1)}%` : "—",
    };
  };

  const toolbarOptions = () => (
    <View
      class="flex-row items-center gap-[4px]"
      style={
        props.compact
          ? { width: "100%" }
          : { width: Math.min(430, Math.max(320, Math.round(effectiveWidth() * 0.48))), flexShrink: 0 }
      }
    >
      {/* Sort dropdown */}
      <View
        role="button"
        testID="ptilo_local_ranking_sort"
        accessibilityLabel={`排序方式：${sortLabel()}`}
        onPress={() => {
          const next = !sortMenuOpen();
          closeAllMenus();
          sortMenuOpen.set(next);
        }}
        class="flex-1 h-[38px] px-[8px] rounded-full flex-row items-center justify-center gap-[5px]"
        style={{
          backgroundColor: sortMenuOpen() ? c().surfaceContainerHigh : "transparent",
          minWidth: 0,
        }}
      >
        <SortGlyph
          size={15}
          color={props.sortKey !== "bookmarks" ? c().primary : c().onSurfaceVariant}
        />
        <Text
          class="text-[12.5px] font-semibold truncate"
          style={{
            color: props.sortKey !== "bookmarks" ? c().primary : c().onSurfaceVariant,
          }}
        >
          {sortLabel()}
        </Text>
        <SearchIcon
          kind="chevron"
          size={12}
          color={props.sortKey !== "bookmarks" ? c().primary : c().onSurfaceVariant}
        />
      </View>

      {/* Time range dropdown */}
      <View
        role="button"
        testID="ptilo_local_ranking_period"
        accessibilityLabel={`时间范围：${timeRangeLabel()}`}
        onPress={() => {
          const next = !timeMenuOpen();
          closeAllMenus();
          timeMenuOpen.set(next);
        }}
        class="flex-1 h-[38px] px-[8px] rounded-full flex-row items-center justify-center gap-[5px]"
        style={{
          backgroundColor: timeMenuOpen() ? c().surfaceContainerHigh : "transparent",
          minWidth: 0,
        }}
      >
        <CalendarGlyph
          size={14}
          color={props.timeRange !== "all" ? c().primary : c().onSurfaceVariant}
        />
        <Text
          class="text-[12.5px] font-semibold truncate"
          style={{
            color: props.timeRange !== "all" ? c().primary : c().onSurfaceVariant,
          }}
        >
          {timeRangeLabel()}
        </Text>
        <SearchIcon
          kind="chevron"
          size={12}
          color={props.timeRange !== "all" ? c().primary : c().onSurfaceVariant}
        />
      </View>

      {/* Filter button */}
      <View
        role="button"
        testID="ptilo_local_ranking_filter_btn"
        accessibilityLabel="筛选本地采集结果"
        onPress={() => {
          closeAllMenus();
          props.onOpenFilter();
        }}
        class="w-[38px] h-[38px] rounded-full items-center justify-center"
        style={{
          backgroundColor: c().secondaryContainer,
          flexShrink: 0,
        }}
      >
        <SearchIcon kind="sliders" size={16} color={c().onSecondaryContainer} />
      </View>

      {props.activeFilterCount > 0 || props.timeRange !== "all" || props.queryDraft.trim().length > 0 ? (
        <View
          role="button"
          testID="ptilo_local_ranking_reset_btn"
          accessibilityLabel="重置筛选"
          onPress={() => {
            closeAllMenus();
            props.onResetFilters();
          }}
          class="w-[40px] h-[40px] rounded-full items-center justify-center"
          style={{ backgroundColor: c().surfaceContainerHigh, flexShrink: 0 }}
        >
          <SearchIcon kind="refresh" size={15} color={c().onSurfaceVariant} />
        </View>
      ) : null}
    </View>
  );

  return (
    <View
      testID="ptilo_local_ranking_board_pane"
      class="flex-col gap-[8px]"
      onLayout={(e) => {
        if (e.bounds.size.width > 0) width.set(e.bounds.size.width);
      }}
    >
      {/* ============ ROW 1: PtiloLocalRankingRunControls ============ */}
      <View
        testID="ptilo_local_ranking_run_controls"
        class="flex-row items-center gap-[8px]"
        style={{ minWidth: 0 }}
      >
        {/* Preset Selector Strip */}
        <View
          role="button"
          testID="local_ranking_preset_strip_switch"
          accessibilityLabel={`切换预设：${displayPresetName()} · ${presetMetaText()}`}
          onPress={() => {
            const next = !presetPickerOpen();
            closeAllMenus();
            presetPickerOpen.set(next);
          }}
          class="flex-1 h-[38px] px-[13px] rounded-full flex-row items-center gap-[8px]"
          style={{
            backgroundColor: c().surfaceContainerHigh,
            minWidth: 0,
          }}
        >
          <SearchIcon kind="bookmarkFilled" size={14} color={c().primary} />
          <Text
            class="flex-1 text-[13px] font-bold truncate"
            style={{ color: c().onSurface, minWidth: 0 }}
          >
            {displayPresetName()}
          </Text>
          <Text
            class="text-[11.5px] font-medium"
            style={{ color: c().onSurfaceVariant, flexShrink: 0 }}
          >
            {presetMetaText()}
          </Text>
          <SearchIcon kind="chevron" size={13} color={c().onSurfaceVariant} />
        </View>

        {/* Primary Collect / Update CTA */}
        <View
          role="button"
          testID={props.collecting ? "ptilo_local_ranking_pause_btn" : "ptilo_local_ranking_collect_btn"}
          accessibilityLabel={primaryCtaLabel()}
          onPress={() => {
            closeAllMenus();
            props.onCollectPrimary();
          }}
          class="h-[38px] px-[16px] rounded-full flex-row items-center justify-center gap-[6px]"
          style={{
            backgroundColor: c().primary,
            flexShrink: 0,
          }}
        >
          <SearchIcon kind="refresh" size={14} color={c().onPrimary} />
          <Text class="text-[13px] font-bold" style={{ color: c().onPrimary }}>
            {primaryCtaLabel()}
          </Text>
        </View>

        {/* Overflow Menu (⋮) */}
        <View
          role="button"
          testID="ptilo_local_ranking_actions"
          accessibilityLabel="更多本地采集操作"
          onPress={() => {
            const next = !overflowMenuOpen();
            closeAllMenus();
            overflowMenuOpen.set(next);
          }}
          class="w-[38px] h-[38px] rounded-full items-center justify-center"
          style={{
            backgroundColor: overflowMenuOpen()
              ? c().secondaryContainer
              : c().surfaceContainerHigh,
            flexShrink: 0,
          }}
        >
          <SearchIcon
            kind="moreV"
            size={17}
            color={overflowMenuOpen() ? c().onSecondaryContainer : c().onSurfaceVariant}
          />
        </View>
      </View>

      {/* Run status / progress bar */}
      {runStatusLabel() ? (
        <View class="flex-col gap-[4px] px-[6px]">
          <Text
            testID="ptilo_local_ranking_status"
            class="text-[12px]"
            style={{ color: props.collecting ? c().primary : c().onSurfaceVariant }}
          >
            {runStatusLabel()}
          </Text>
          {props.collecting ? <LinearProgressIndicator /> : null}
        </View>
      ) : null}

      {/* Inline Preset Picker Popover */}
      {presetPickerOpen() ? (
        <Card
          testID="local_ranking_preset_picker_panel"
          variant="outlined"
          style={{
            backgroundColor: c().surfaceContainerHigh,
            borderColor: c().outlineVariant,
            borderRadius: 18,
            padding: 12,
            rowGap: 8,
          }}
        >
          <View class="flex-row items-center justify-between">
            <Text class="text-[13px] font-bold" style={{ color: c().onSurface }}>
              选择本地采集预设
            </Text>
            <Button
              variant="text"
              size="extraSmall"
              label="返回看板"
              onPress={() => {
                presetPickerOpen.set(false);
                props.onBackToBoard();
              }}
            />
          </View>
          {allPresets().length === 0 ? (
            <Text class="text-[12px]" style={{ color: c().onSurfaceVariant }}>
              暂无已保存的采集预设。
            </Text>
          ) : (
            <View class="flex-col gap-[6px]">
              {allPresets().map((preset) => {
                const selected = preset.id === (activePreset()?.id ?? props.activePresetId);
                return (
                  <View
                    role="button"
                    onPress={() => {
                      presetPickerOpen.set(false);
                      props.onSelectPreset(preset.id);
                    }}
                    class="px-[12px] py-[9px] rounded-[12px] flex-row items-center justify-between gap-[8px]"
                    style={{
                      backgroundColor: selected
                        ? c().secondaryContainer
                        : c().surfaceContainerLow,
                    }}
                  >
                    <View class="flex-row items-center gap-[8px] flex-1" style={{ minWidth: 0 }}>
                      <SearchIcon
                        kind="bookmarkFilled"
                        size={14}
                        color={selected ? c().onSecondaryContainer : c().primary}
                      />
                      <Text
                        class="text-[13px] font-semibold truncate flex-1"
                        style={{
                          color: selected ? c().onSecondaryContainer : c().onSurface,
                        }}
                      >
                        {preset.label}
                      </Text>
                    </View>
                    <Text
                      class="text-[11.5px]"
                      style={{
                        color: selected ? c().onSecondaryContainer : c().onSurfaceVariant,
                      }}
                    >
                      {`${resolveProviderLabel(preset.providerId)} · ${preset.count}`}
                    </Text>
                  </View>
                );
              })}
            </View>
          )}
        </Card>
      ) : null}

      {/* Inline Overflow Menu Popover */}
      {overflowMenuOpen() ? (
        <Card
          testID="local_ranking_overflow_menu"
          variant="outlined"
          style={{
            backgroundColor: c().surfaceContainerHigh,
            borderColor: c().outlineVariant,
            borderRadius: 16,
            padding: 10,
            flexDirection: "row",
            flexWrap: "wrap",
            gap: 8,
          }}
        >
          <Button
            variant="tonal"
            size="extraSmall"
            label="刷新榜单"
            onPress={() => {
              overflowMenuOpen.set(false);
              props.onRefresh();
            }}
          />
          {props.collecting || props.runStatus?.status === "PAUSED" ? (
            <Button
              variant="tonal"
              size="extraSmall"
              label="停止采集"
              onPress={() => {
                overflowMenuOpen.set(false);
                props.onCancelRun();
              }}
            />
          ) : null}
          <Button
            variant="tonal"
            size="extraSmall"
            label="榜单统计"
            onPress={() => {
              overflowMenuOpen.set(false);
              revisionsOpen.set(false);
              statsOpen.update((v) => !v);
            }}
          />
          <Button
            variant="tonal"
            size="extraSmall"
            label="版本历史"
            onPress={() => {
              overflowMenuOpen.set(false);
              statsOpen.set(false);
              revisionsOpen.update((v) => !v);
              props.onLoadRevisions();
            }}
          />
          <Button
            variant="tonal"
            size="extraSmall"
            label="采集设置"
            testID="local_ranking_open_settings_btn"
            onPress={() => {
              overflowMenuOpen.set(false);
              statsOpen.set(false);
              revisionsOpen.set(false);
              const next = !settingsOpen();
              settingsOpen.set(next);
              if (next) void loadPresetConfig();
            }}
          />
          <Button
            variant="tonal"
            size="extraSmall"
            label="全部预设"
            onPress={() => {
              overflowMenuOpen.set(false);
              props.onBackToBoard();
            }}
          />
          {displayCount() > 0 && !props.collecting ? (
            <Button
              variant="text"
              size="extraSmall"
              label="清空采集"
              onPress={() => {
                overflowMenuOpen.set(false);
                props.onClearLocalRanking();
              }}
            />
          ) : null}
        </Card>
      ) : null}

      {/* ============ ROW 2: PtiloLocalRankingToolbar ============ */}
      <View
        testID="ptilo_local_ranking_toolbar"
        class={props.compact ? "flex-col gap-[8px]" : "flex-row items-center gap-[8px]"}
      >
        <View style={{ flex: 1, minWidth: 0 }}>
          <SearchBar
            value={props.queryDraft}
            size="compact"
            placeholder="榜内搜索"
            clearable={true}
            onChange={(e) => props.onDraftChange(e.value)}
            onSubmit={(e) => props.onSubmit(e.value)}
            onClear={props.onClearQuery}
          />
        </View>
        {toolbarOptions()}
      </View>

      {/* Inline Sort Menu */}
      {sortMenuOpen() ? (
        <Card
          testID="local_ranking_sort_menu"
          variant="outlined"
          style={{
            backgroundColor: c().surfaceContainerHigh,
            borderColor: c().outlineVariant,
            borderRadius: 16,
            padding: 8,
            flexDirection: "row",
            flexWrap: "wrap",
            gap: 6,
          }}
        >
          {SORT_OPTIONS.map((opt) => (
            <Button
              variant={props.sortKey === opt.key ? "filled" : "tonal"}
              size="extraSmall"
              label={opt.label}
              onPress={() => {
                sortMenuOpen.set(false);
                props.onSelectSort(opt.key);
              }}
            />
          ))}
        </Card>
      ) : null}

      {/* Inline Time Range Menu */}
      {timeMenuOpen() ? (
        <Card
          testID="local_ranking_time_menu"
          variant="outlined"
          style={{
            backgroundColor: c().surfaceContainerHigh,
            borderColor: c().outlineVariant,
            borderRadius: 16,
            padding: 8,
            flexDirection: "row",
            flexWrap: "wrap",
            gap: 6,
          }}
        >
          {TIME_RANGE_OPTIONS.map((opt) => (
            <Button
              variant={props.timeRange === opt.key ? "filled" : "tonal"}
              size="extraSmall"
              label={opt.label}
              onPress={() => {
                timeMenuOpen.set(false);
                props.onSelectTimeRange(opt.key);
              }}
            />
          ))}
        </Card>
      ) : null}

      {/* Optional Stats Panel */}
      {statsOpen() ? (() => {
        const st = computeStats();
        return (
          <Card
            testID="local_ranking_stats_panel"
            variant="outlined"
            style={{
              backgroundColor: c().surfaceContainerLow,
              borderColor: c().outlineVariant,
              borderRadius: 16,
              padding: 14,
              rowGap: 6,
            }}
          >
            <View class="flex-row items-center justify-between">
              <Text class="text-[13.5px] font-bold" style={{ color: c().onSurface }}>
                榜单统计
              </Text>
              <Button variant="text" size="extraSmall" label="关闭" onPress={() => statsOpen.set(false)} />
            </View>
            {st ? (
              <View class="flex-row flex-wrap gap-[14px]">
                <Text class="text-[12px]" style={{ color: c().onSurfaceVariant }}>{`已加载 ${st.count} 篇`}</Text>
                <Text class="text-[12px]" style={{ color: c().onSurfaceVariant }}>{`中位收藏 ${fmtCompact(st.medianBookmarks)}`}</Text>
                <Text class="text-[12px]" style={{ color: c().onSurfaceVariant }}>{`总浏览 ${fmtCompact(st.totalViews)}`}</Text>
                <Text class="text-[12px]" style={{ color: c().onSurfaceVariant }}>{`平均收藏率 ${st.avgRate}`}</Text>
              </View>
            ) : (
              <Text class="text-[12px]" style={{ color: c().onSurfaceVariant }}>暂无统计数据。</Text>
            )}
          </Card>
        );
      })() : null}

      {/* Optional Advanced Capture Settings Panel (13 canonical ~/.freya/ keys) */}
      {settingsOpen() ? (
        <Card
          testID="local_ranking_settings_panel_card"
          variant="outlined"
          style={{
            backgroundColor: c().surfaceContainerLow,
            borderColor: c().outlineVariant,
            borderRadius: 20,
            overflow: "hidden",
            maxHeight: 520,
          }}
        >
          {configError() ? (
            <Text
              testID="local_ranking_settings_error"
              class="text-[12px] px-[14px] pt-[10px]"
              style={{ color: c().error }}
            >
              {configError()}
            </Text>
          ) : null}
          {configNotice() ? (
            <Text
              testID="local_ranking_settings_notice"
              class="text-[12px] px-[14px] pt-[10px]"
              style={{ color: c().primary }}
            >
              {configNotice()}
            </Text>
          ) : null}
          {configLoading() ? (
            <View class="py-[24px] items-center justify-center gap-[8px]">
              <CircularProgressIndicator size={24} accessibilityLabel="正在加载采集配置" />
              <Text class="text-[12px]" style={{ color: c().onSurfaceVariant }}>
                正在读取预设采集配置…
              </Text>
            </View>
          ) : (
            <PtiloLocalRankingAdvancedSettingsPanel
              presetName={displayPresetName()}
              baseCollectionConfig={loadedConfig()}
              onClose={() => settingsOpen.set(false)}
              onSave={async (_advanced, patch) => {
                const presetId = props.activePresetId ?? activePreset()?.id ?? "";
                if (!presetId) {
                  configError.set("请先选择一个采集预设");
                  return;
                }
                configError.set(null);
                configNotice.set(null);
                const previous = loadedConfig();
                const previousExtra = loadedConfigExtra();
                try {
                  const saved = await saveLocalRankingConfig(presetId, patch, previousExtra);
                  loadedConfig.set(saved.config);
                  loadedConfigExtra.set(saved.rawJsonExtra);
                  configNotice.set("已保存至预设采集配置");
                } catch (err) {
                  loadedConfig.set(previous);
                  loadedConfigExtra.set(previousExtra);
                  configError.set(`保存失败（已回滚）：${String(err)}`);
                }
              }}
            />
          )}
        </Card>
      ) : null}

      {/* Optional Revisions Panel */}
      {revisionsOpen() ? (
        <Card
          testID="local_ranking_revisions_panel"
          variant="outlined"
          style={{
            backgroundColor: c().surfaceContainerLow,
            borderColor: c().outlineVariant,
            borderRadius: 16,
            padding: 14,
            rowGap: 6,
          }}
        >
          <View class="flex-row items-center justify-between">
            <Text class="text-[13.5px] font-bold" style={{ color: c().onSurface }}>
              采集版本历史
            </Text>
            <Button variant="text" size="extraSmall" label="关闭" onPress={() => revisionsOpen.set(false)} />
          </View>
          {props.revisions.length === 0 ? (
            <Text class="text-[12px]" style={{ color: c().onSurfaceVariant }}>暂无历史快照。</Text>
          ) : (
            props.revisions.slice(0, 6).map((rev) => (
              <View class="flex-row items-center justify-between py-[2px]">
                <Text class="text-[12.5px] font-semibold" style={{ color: c().onSurface }}>
                  {rev.archivedAt ? `归档于 ${fmtDate(rev.archivedAt)}` : "当前版本"}
                </Text>
                <Text class="text-[11.5px]" style={{ color: c().onSurfaceVariant }}>
                  {`创建于 ${fmtDate(rev.createdAt)}`}
                </Text>
              </View>
            ))
          )}
        </Card>
      ) : null}

      {/* Optional Work Metrics Dialog Card */}
      {metricsTarget() ? (() => {
        const target = metricsTarget()!;
        const views = getViews(target.art);
        const ratePct =
          views > 0 ? `${((target.art.bookmarkCount / views) * 100).toFixed(2)}%` : "0.00%";
        const pubDate = getCreateDate(target.art).slice(0, 10);
        return (
          <Card
            testID="local_ranking_work_metrics_card"
            variant="outlined"
            style={{
              backgroundColor: c().surfaceContainerLow,
              borderColor: c().outlineVariant,
              borderRadius: 20,
              padding: 16,
              rowGap: 10,
            }}
          >
            <View class="flex-row items-center justify-between gap-[10px]">
              <View class="flex-row items-center gap-[8px] flex-1" style={{ minWidth: 0 }}>
                <View
                  class="px-[9px] py-[3px] rounded-full"
                  style={{ backgroundColor: target.rank <= 3 ? c().primary : c().secondaryContainer }}
                >
                  <Text
                    class="text-[12px] font-extrabold"
                    style={{ color: target.rank <= 3 ? c().onPrimary : c().onSecondaryContainer }}
                  >
                    {`#${target.rank}`}
                  </Text>
                </View>
                <View class="flex-col flex-1" style={{ minWidth: 0 }}>
                  <Text class="text-[14px] font-bold truncate" style={{ color: c().onSurface }}>
                    {target.art.title}
                  </Text>
                  <Text class="text-[12px] truncate" style={{ color: c().onSurfaceVariant }}>
                    {target.art.artistName}
                  </Text>
                </View>
              </View>
              <Button variant="text" size="extraSmall" label="关闭" onPress={() => metricsTarget.set(null)} />
            </View>
            <View
              class="rounded-[14px] p-[12px] flex-row flex-wrap gap-[14px]"
              style={{ backgroundColor: c().surfaceContainer }}
            >
              <Text class="text-[12.5px]" style={{ color: c().onSurface }}>{`收藏：${target.art.bookmarkCount}`}</Text>
              <Text class="text-[12.5px]" style={{ color: c().onSurface }}>{`浏览：${views}`}</Text>
              <Text class="text-[12.5px]" style={{ color: c().onSurface }}>{`收藏率：${ratePct}`}</Text>
              <Text class="text-[12.5px]" style={{ color: c().onSurface }}>{`页数：${target.art.pageCount ?? 1}P`}</Text>
              {pubDate ? (
                <Text class="text-[12.5px]" style={{ color: c().onSurface }}>{`发布：${pubDate}`}</Text>
              ) : null}
            </View>
          </Card>
        );
      })() : null}

      {/* ============ BODY: Loading / Error / Empty / Hero + Waterfall ============ */}
      {props.searching ? (
        <View class="py-[40px] items-center justify-center gap-[10px]">
          <CircularProgressIndicator size={32} accessibilityLabel="正在加载本地采集榜单" />
          <Text class="text-[12.5px]" style={{ color: c().onSurfaceVariant }}>
            正在加载本地采集榜单…
          </Text>
        </View>
      ) : props.searchError ? (() => {
        const errInfo = classifySearchError(props.searchError);
        return (
          <Card
            variant="outlined"
            testID={`local-ranking-error-${errInfo.kind}`}
            style={{
              backgroundColor: c().surfaceContainer,
              borderColor: c().outlineVariant,
              borderRadius: 16,
              padding: 16,
              rowGap: 10,
            }}
          >
            <View class="flex-row items-center gap-[12px]">
              <Shape
                shape={errInfo.isOffline ? "cookie7Sided" : "burst"}
                size={40}
                containerColor={errInfo.isOffline ? "secondaryContainer" : "tertiaryContainer"}
              />
              <View class="flex-col gap-[2px] flex-1" style={{ minWidth: 0 }}>
                <Text class="text-[13.5px] font-bold" style={{ color: c().onSurface }}>
                  {errInfo.title}
                </Text>
                <Text class="text-[12px]" style={{ color: c().onSurfaceVariant }}>
                  {errInfo.detail}
                </Text>
              </View>
            </View>
            <View class="flex-row gap-[8px]">
              <Button variant="tonal" size="extraSmall" label={errInfo.retryLabel} onPress={props.onRefresh} />
              <Button variant="text" size="extraSmall" label="返回看板" onPress={props.onBackToBoard} />
            </View>
          </Card>
        );
      })() : props.workResults.length === 0 ? (
        <Card
          testID="local-ranking-empty-card"
          variant="outlined"
          style={{
            backgroundColor: c().surfaceContainerLow,
            borderColor: c().outlineVariant,
            borderRadius: 20,
            paddingVertical: 32,
            paddingHorizontal: 20,
            alignItems: "center",
            rowGap: 12,
          }}
        >
          <Shape shape="cookie12Sided" size={44} containerColor="secondaryContainer" />
          <Text class="text-[14px] font-bold text-center" style={{ color: c().onSurface }}>
            当前本地预设暂无作品
          </Text>
          <Text class="text-[12px] text-center" style={{ color: c().onSurfaceVariant, maxWidth: 420 }}>
            点击上方「{primaryCtaLabel()}」开始采集，或切换其他预设。
          </Text>
          <View class="flex-row items-center gap-[8px]">
            <Button variant="filled" size="extraSmall" label={primaryCtaLabel()} onPress={props.onCollectPrimary} />
            <Button variant="tonal" size="extraSmall" label="刷新" onPress={props.onRefresh} />
          </View>
        </Card>
      ) : (
        <View class="flex-col gap-[12px]">
          {/* #1 Hero Bento Spotlight Card (1:1 Flutter VenireCoverTintedBentoCard) */}
          {heroArt() ? (() => {
            const hero = heroArt()!;
            const views = getViews(hero);
            const metrics: string[] = [
              `收藏 ${fmtCompact(hero.bookmarkCount)}`,
              ...(views > 0 ? [`浏览 ${fmtCompact(views)}`] : []),
              ...((hero.pageCount ?? 1) > 1 ? [`${hero.pageCount}P`] : []),
            ];
            return (
              <View style={{ width: "100%", alignItems: "center" }}>
                <View style={{ width: "100%", maxWidth: 720 }}>
                  <VenireCoverTintedBentoCard
                    testID="ptilo_local_ranking_hero_bento"
                    variant="rankHero"
                    rankBadgeText="#1"
                    title={hero.title}
                    subtitle={hero.artistName}
                    coverHeight={heroCoverHeight()}
                    cover={
                      <Image
                        src={hero.cover}
                        class="w-full h-full"
                        style={{ objectFit: "cover" }}
                      />
                    }
                    metrics={metrics}
                    onPress={() => {
                      if (props.compact) props.onOpenDetail(hero.id, 0);
                      else props.onPreview(hero.id, 0);
                    }}
                    actions={[
                      {
                        testID: "ptilo_ranking_hero_bookmark",
                        iconSource: FAVORITE,
                        label: "收藏",
                        selected: props.bookmarkedIds().includes(hero.id),
                        onPress: () => props.onToggleBookmark(hero.id),
                      },
                      {
                        testID: "ptilo_ranking_hero_download",
                        iconSource: DOWNLOAD,
                        onPress: () => props.onQuickDownload?.(hero),
                      },
                      {
                        testID: "ptilo_ranking_hero_bubble",
                        iconSource: AUTO_AWESOME,
                        onPress: () => props.onOpenDetail(hero.id, 0),
                      },
                      {
                        testID: "ptilo_ranking_hero_metrics",
                        iconSource: INFO,
                        label: metricBadgeText(hero),
                        onPress: () => metricsTarget.set({ art: hero, rank: 1 }),
                      },
                    ]}
                  />
                </View>
              </View>
            );
          })() : null}

          {/* Ranked Waterfall Grid (items starting from #1 with Cookie12 top-3 badges) */}
          <List
            viewport="parent"
            each={props.workResults}
            keyExtractor={(row) => row.id}
            numColumns={columns()}
            contentStyle={{ gap: spacing() }}
            estimatedItemSize={cardHeight()}
          >
            {(art) => (
              <PtiloOverlayArtworkCard
                artwork={art()}
                width={cardWidth()}
                height={cardHeight()}
                isDark={props.isDark}
                resolvePreview={resolveCachedImageUrl}
                bookmarked={() => props.bookmarkedIds().includes(art().id)}
                onToggleBookmark={() => props.onToggleBookmark(art().id)}
                onOpenArtist={() => {
                  const work = art();
                  if ("authorId" in work && typeof work.authorId === "number" && work.authorId > 0) {
                    props.onOpenArtist?.(work.authorId, work.artistName);
                  }
                }}
                onOpenDetail={(page = 0) => {
                  if (props.compact) props.onOpenDetail(art().id, page);
                  else props.onPreview(art().id, page);
                }}
                onOpenReader={props.onOpenReader ? (page = 0) => props.onOpenReader?.(art().id, page) : undefined}
              />
            )}
          </List>
        </View>
      )}

      {/* Pagination Footer */}
      {paginationMode() === "load_more" || paginationMode() === "loading_more" ? (
        <View class="items-center py-[10px]">
          <Button
            testID="local-ranking-load-more-btn"
            variant="tonal"
            label={props.loadingMore ? "加载中..." : "加载更多"}
            disabled={props.loadingMore}
            onPress={handleLoadMore}
          />
        </View>
      ) : paginationMode() === "end" ? (
        <View class="items-center py-[10px]">
          <Text
            testID="local-ranking-end-hint"
            class="text-[11.5px]"
            style={{ color: c().onSurfaceVariant }}
          >
            {formatPaginationEndLabel(props.workResults.length, "篇")}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
