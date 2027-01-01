import { SiteScroll } from "./MobileSiteChrome";
import { Canvas, cleanup, signal, Text, View } from "nsh";
import { Button } from "nsh-m3";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive";
import {
  DEFAULT_STATS_WIDGET_PLACEMENTS,
  type VenireWidgetScope,
} from "../../packages/venire-ui/src/components/widget_board";
import {
  Tree__StatsConversionWidget_build as Conversion,
  Tree__StatsExpressiveMetricWidget_build as Metric,
  Tree__StatsHeatmapWidget_build as Heatmap,
  Tree__StatsPlayfulLuckyPickWidget_build as Lucky,
  Tree__StatsPlayfulPersonaWidget_build as Persona,
  Tree__StatsPlayfulStreakWidget_build as Streak,
  Tree__StatsSourceMixWidget_build as Sources,
  Tree__StatsTagPreferenceWidget_build as Tags,
  Tree__StatsTrendWidget_build as Trend,
} from "../../packages/venire-ui/src/components/dialogs/ptilo_stats_widgets";
import { FreyaWidgetBoard, type FreyaWidgetShellMeta } from "./FreyaWidgetBoard";
import { dispatchRpc } from "./ptiloBackend";

interface Overview {
  overview: {
    totalViews: number;
    uniqueAuthorsViewed: number;
    totalBookmarks: number;
    activeStreakDays: number;
    conversionRatePercent: number;
  };
  trendSeries: { views: number }[];
  heatmapCells: { dayIndex: number; weekIndex: number; intensity: number; count: number }[];
  topTagsByViews: { name: string; views: number }[];
  sourceBreakdown: { sourceId: string; sharePercent: number }[];
}

const PERIOD_OPTIONS = [
  { id: "7d", label: "7 天" },
  { id: "30d", label: "30 天" },
  { id: "90d", label: "90 天" },
  { id: "180d", label: "半年" },
  { id: "365d", label: "全年" },
  { id: "all", label: "全部" },
] as const;

function StatsHeaderBackButton(props: { onPress: () => void }) {
  const theme = useVenireExpressiveTheme();
  return (
    <View
      role="button"
      accessibilityLabel={tr("board.me")}
      onPress={props.onPress}
      style={{
        width: 34,
        height: 34,
        borderRadius: 17,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: theme().colors.surfaceContainerHigh,
      }}
    >
      <Canvas
        style={{ width: 16, height: 16 }}
        onDraw={(ctx, w, h) => {
          ctx.clearRect(0, 0, w, h);
          ctx.strokeStyle = theme().colors.onSurface;
          ctx.lineWidth = 1.7;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.beginPath();
          ctx.moveTo(w * 0.78, h * 0.5);
          ctx.lineTo(w * 0.24, h * 0.5);
          ctx.moveTo(w * 0.46, h * 0.24);
          ctx.lineTo(w * 0.22, h * 0.5);
          ctx.lineTo(w * 0.46, h * 0.76);
          ctx.stroke();
        }}
      />
    </View>
  );
}

function StatsHeaderEmblem() {
  const theme = useVenireExpressiveTheme();
  return (
    <Canvas
      style={{ width: 32, height: 32 }}
      onDraw={(ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        // Subtle 1+1=3 overlapping expressive emblem matching Flutter Data Center header
        ctx.fillStyle = theme().colors.tertiaryContainer;
        ctx.beginPath();
        ctx.arc(w * 0.38, h * 0.44, 11, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = theme().colors.primary;
        ctx.beginPath();
        ctx.roundRect(w * 0.28, h * 0.26, 19, 19, 6);
        ctx.fill();

        ctx.fillStyle = theme().colors.onPrimary;
        ctx.fillRect(w * 0.41, h * 0.56, 2.6, 5.5);
        ctx.fillRect(w * 0.53, h * 0.45, 2.6, 9);
        ctx.fillRect(w * 0.65, h * 0.37, 2.6, 11.5);
      }}
    />
  );
}

export function WidgetStatsPage(props: {
  bookmarkedIds: () => readonly string[];
  downloads: () => number | undefined;
  back: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const range = signal("30d");
  const pixivOnly = signal(true);
  const editing = signal(false);
  const result = signal<Overview | null>(null);
  const error = signal("");
  let seq = 0;
  cleanup(() => { seq++; });

  const load = async (period: string) => {
    const id = ++seq;
    range.set(period);
    error.set("");
    result.set(null);
    try {
      const data = await dispatchRpc<Overview>("stats.compute_overview", {
        range: period,
        bookmarks: props.bookmarkedIds().map(bid => ({ id: bid })),
      });
      if (!data?.overview || !Array.isArray(data.trendSeries)) throw new Error("Invalid stats overview");
      if (id === seq) result.set(data);
    } catch (err) {
      if (id === seq) error.set(String(err));
    }
  };
  void load(range());

  const shellMeta = (scope: VenireWidgetScope): FreyaWidgetShellMeta | undefined => {
    const data = result();
    const streak = data?.overview.activeStreakDays ?? 0;
    const activeCells = data?.heatmapCells.filter(c => c.count > 0).length ?? 0;
    switch (scope.id) {
      case "stats_views":
        return { accentRole: "primary", padding: 10 };
      case "stats_bookmarks":
        return { accentRole: "secondary", padding: 10 };
      case "stats_authors":
        return { accentRole: "tertiary", padding: 10 };
      case "stats_downloads":
        return { accentRole: "primary", padding: 10 };
      case "stats_trend":
        return {
          title: "活动趋势",
          accentRole: "primary",
          badgeText: streak > 0 ? `连续 ${streak} 天` : undefined,
          padding: 16,
        };
      case "stats_heatmap":
        return {
          title: "活动日历",
          accentRole: "tertiary",
          badgeText: activeCells > 0 ? "最近活跃 · 今天" : "暂无活跃",
          padding: 16,
        };
      case "stats_streak":
        return { accentRole: "tertiary", padding: 14 };
      case "stats_persona":
        return { accentRole: "secondary", padding: 14 };
      case "stats_tags":
        return { title: "偏好标签", accentRole: "secondary", padding: 16 };
      case "stats_conversion":
        return { title: "浏览转收藏率", accentRole: "primary", padding: 16 };
      case "stats_lucky_pick":
        return { accentRole: "primary", padding: 14 };
      case "stats_source_mix":
        return { title: "站点来源分布", accentRole: "tertiary", padding: 16 };
      default:
        return undefined;
    }
  };

  return (
    <SiteScroll class="flex-1">
      <View class="p-[16px] gap-[14px]">
        {/* Row 1: Flutter Data Center header */}
        <View class="flex-row items-center gap-[10px]">
          <StatsHeaderBackButton onPress={props.back} />
          <StatsHeaderEmblem />
          <View class="flex-col" style={{ flex: 1, minWidth: 0 }}>
            <Text class="text-[20px] font-bold" style={{ color: theme().colors.onSurface, lineHeight: 24 }}>
              数据中心
            </Text>
            <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
              数据统计与性能监控中心
            </Text>
          </View>
          <Button
            size="extraSmall"
            variant={editing() ? "filled" : "tonal"}
            label={editing() ? "完成编辑" : "定制布局"}
            onPress={() => editing.update(v => !v)}
          />
        </View>

        {/* Row 2: Source filter pill + connected Chinese period selector */}
        <View class="flex-row flex-wrap items-center gap-[8px]">
          <View
            role="button"
            accessibilityLabel={pixivOnly() ? "仅看 Pixiv" : "全部来源"}
            onPress={() => pixivOnly.update(v => !v)}
            style={{
              height: 32,
              paddingHorizontal: 14,
              borderRadius: 16,
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              backgroundColor: pixivOnly()
                ? theme().colors.secondaryContainer
                : theme().colors.surfaceContainerHigh,
            }}
          >
            <Text
              class="text-[12px] font-medium"
              style={{
                color: pixivOnly()
                  ? theme().colors.onSecondaryContainer
                  : theme().colors.onSurfaceVariant,
              }}
            >
              {pixivOnly() ? "▽ 仅看 Pixiv" : "▽ 全部来源"}
            </Text>
          </View>

          <View class="flex-row items-center gap-[3px]">
            {PERIOD_OPTIONS.map((period, idx) => {
              const selected = range() === period.id;
              const isFirst = idx === 0;
              const isLast = idx === PERIOD_OPTIONS.length - 1;
              return (
                <View
                  role="button"
                  accessibilityLabel={period.label}
                  onPress={() => void load(period.id)}
                  style={{
                    height: 32,
                    paddingHorizontal: 12,
                    alignItems: "center",
                    justifyContent: "center",
                    borderTopLeftRadius: selected || isFirst ? 16 : 6,
                    borderBottomLeftRadius: selected || isFirst ? 16 : 6,
                    borderTopRightRadius: selected || isLast ? 16 : 6,
                    borderBottomRightRadius: selected || isLast ? 16 : 6,
                    borderWidth: selected ? 0 : 1,
                    borderColor: theme().colors.outlineVariant,
                    backgroundColor: selected
                      ? theme().colors.secondaryContainer
                      : theme().colors.surfaceContainerLow,
                  }}
                >
                  <Text
                    class="text-[12px] font-medium"
                    style={{
                      color: selected
                        ? theme().colors.onSecondaryContainer
                        : theme().colors.onSurfaceVariant,
                    }}
                  >
                    {period.label}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        {error() ? (
          <View class="flex-row items-center gap-[8px]">
            <Text style={{ flex: 1, color: theme().colors.error }}>{error()}</Text>
            <Button size="small" variant="tonal" label={tr("board.retry")} onPress={() => void load(range())} />
          </View>
        ) : null}

        <FreyaWidgetBoard
          boardKey="stats"
          title="数据中心小组件 · 总览"
          defaults={DEFAULT_STATS_WIDGET_PLACEMENTS}
          editing={editing}
          toggleEditing={() => editing.update(v => !v)}
          cellHeight={156}
          shellMeta={shellMeta}
          render={scope => {
            const data = result();
            if (!data) {
              return (
                <Metric
                  embedded
                  accentRole={shellMeta(scope)?.accentRole === "secondary" || shellMeta(scope)?.accentRole === "tertiary" ? shellMeta(scope)?.accentRole as "secondary" | "tertiary" : "primary"}
                  label={tr("board." + scope.id)}
                  value="—"
                />
              );
            }
            const stats = data.overview;
            const todayViews = data.trendSeries.at(-1)?.views ?? 0;
            const bookmarkTotal = props.bookmarkedIds().length || stats.totalBookmarks;
            switch (scope.id) {
              case "stats_views":
                return (
                  <Metric
                    embedded
                    icon="views"
                    accentRole="primary"
                    value={String(stats.totalViews)}
                    subtitle={`浏览作品 · 独立 ${stats.totalViews} 件`}
                  />
                );
              case "stats_bookmarks":
                return (
                  <Metric
                    embedded
                    icon="bookmarks"
                    accentRole="secondary"
                    value={String(bookmarkTotal)}
                    subtitle={`收藏作品 · 转化 ${Math.round(stats.conversionRatePercent)}%`}
                  />
                );
              case "stats_authors":
                return (
                  <Metric
                    embedded
                    icon="authors"
                    accentRole="tertiary"
                    value={String(stats.uniqueAuthorsViewed)}
                    subtitle={`浏览画师 · 标签 ${data.topTagsByViews.length} 个`}
                  />
                );
              case "stats_downloads":
                return (
                  <Metric
                    embedded
                    icon="downloads"
                    accentRole="primary"
                    value={String(props.downloads() ?? "—")}
                    subtitle="下载作品 · 本地归档"
                  />
                );
              case "stats_trend":
                return (
                  <Trend
                    embedded
                    summaryText={`今日 ${todayViews} · 本期 ${stats.totalViews} · 收藏 ${bookmarkTotal}`}
                    values={data.trendSeries.map(t => t.views)}
                  />
                );
              case "stats_heatmap":
                return (
                  <Heatmap
                    embedded
                    cells={data.heatmapCells}
                    activeCells={data.heatmapCells.filter(t => t.count > 0).length}
                  />
                );
              case "stats_streak":
                return <Streak embedded streakDays={stats.activeStreakDays} />;
              case "stats_persona":
                return <Persona embedded personaLabel={data.topTagsByViews[0]?.name} />;
              case "stats_tags":
                return <Tags embedded topTags={data.topTagsByViews.map(t => ({ tag: t.name, count: t.views }))} />;
              case "stats_conversion":
                return <Conversion embedded rate={stats.conversionRatePercent / 100} />;
              case "stats_lucky_pick":
                return <Lucky embedded luckyTag={data.topTagsByViews.at(-1)?.name} />;
              case "stats_source_mix":
                return <Sources embedded sourceMix={data.sourceBreakdown.map(s => ({ source: s.sourceId, pct: s.sharePercent / 100 }))} />;
              default:
                return null;
            }
          }}
        />
      </View>
    </SiteScroll>
  );
}
