import { SiteScroll } from "./MobileSiteChrome";
import { cleanup, signal, Text, View } from "nsh";
import { Button, Chip } from "nsh-m3";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive";
import { DEFAULT_STATS_WIDGET_PLACEMENTS } from "../../packages/venire-ui/src/components/widget_board";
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
import { FreyaWidgetBoard } from "./FreyaWidgetBoard";
import { dispatchRpc } from "./ptiloBackend";

interface Overview {
  overview: { totalViews: number; uniqueAuthorsViewed: number; totalBookmarks: number; activeStreakDays: number; conversionRatePercent: number };
  trendSeries: { views: number }[];
  heatmapCells: { dayIndex: number; weekIndex: number; intensity: number; count: number }[];
  topTagsByViews: { name: string; views: number }[];
  sourceBreakdown: { sourceId: string; sharePercent: number }[];
}

export function WidgetStatsPage(props: {
  bookmarkedIds: () => readonly string[];
  downloads: () => number | undefined;
  back: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const range = signal("30d");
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
        range: period, bookmarks: props.bookmarkedIds().map(id => ({ id })),
      });
      if (!data?.overview || !Array.isArray(data.trendSeries)) throw new Error("Invalid stats overview");
      if (id === seq) result.set(data);
    } catch (err) {
      if (id === seq) error.set(String(err));
    }
  };
  void load(range());
  return <SiteScroll class="flex-1">
    <View class="p-[16px] gap-[12px]">
      <View class="flex-row flex-wrap gap-[6px]">
        <Button size="small" variant="tonal" label={tr("board.me")} onPress={props.back} />
        {["7d", "30d", "90d", "180d", "365d", "all"].map(period =>
          <Chip variant="filter" selected={range() === period} label={period} onPress={() => void load(period)} />)}
      </View>
      {error() ? <View><Text style={{ color: theme().colors.error }}>{error()}</Text>
        <Button label={tr("board.retry")} onPress={() => void load(range())} /></View> : null}
      <FreyaWidgetBoard boardKey="stats" defaults={DEFAULT_STATS_WIDGET_PLACEMENTS} cellHeight={116}
        render={scope => {
          const data = result();
          if (!data) return <Metric label={tr("board." + scope.id)} value="—" />;
          const stats = data.overview;
          switch (scope.id) {
            case "stats_views": return <Metric label={tr("board.stats_views")} value={String(stats.totalViews)} />;
            case "stats_authors": return <Metric label={tr("board.stats_authors")} value={String(stats.uniqueAuthorsViewed)} />;
            case "stats_bookmarks": return <Metric label={tr("board.stats_bookmarks")} value={String(props.bookmarkedIds().length)} />;
            case "stats_downloads": return <Metric label={tr("board.stats_downloads")} value={String(props.downloads() ?? "—")} />;
            case "stats_trend": return <Trend values={data.trendSeries.map(t => t.views)} />;
            case "stats_heatmap": return <Heatmap cells={data.heatmapCells} activeCells={data.heatmapCells.filter(t => t.count > 0).length} />;
            case "stats_streak": return <Streak streakDays={stats.activeStreakDays} />;
            case "stats_persona": return <Persona personaLabel={data.topTagsByViews[0]?.name} />;
            case "stats_tags": return <Tags topTags={data.topTagsByViews.map(t => ({ tag: t.name, count: t.views }))} />;
            case "stats_conversion": return <Conversion rate={stats.conversionRatePercent / 100} />;
            case "stats_lucky_pick": return <Lucky luckyTag={data.topTagsByViews.at(-1)?.name} />;
            case "stats_source_mix": return <Sources sourceMix={data.sourceBreakdown.map(s => ({ source: s.sourceId, pct: s.sharePercent / 100 }))} />;
            default: return null;
          }
        }} />
    </View>
  </SiteScroll>;
}
