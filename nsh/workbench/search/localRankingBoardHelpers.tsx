/**
 * Extracted constants, formatting helpers, glyphs, and secondary panel cards
 * for `LocalRankingBoardPane.tsx` (keeps the parent pane well under 1000 lines).
 */

import { Canvas, Text, View } from "nsh";
import { Button, Card } from "nsh-m3";
import type { PtiloOverlayArtworkData } from "../../packages/venire-ui/src/components/cards";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import type {
  LocalRankingRevisionItem,
  LocalRankingSortKey,
  LocalRankingTimeRangeKey,
  PresetItem,
} from "./searchBackend";
import { SearchIcon } from "./SearchIcons";

export const SORT_OPTIONS: readonly { key: LocalRankingSortKey; label: string }[] = [
  { key: "bookmarks", label: "收藏↓" },
  { key: "views", label: "浏览↓" },
  { key: "rate", label: "收藏率↓" },
  { key: "formula", label: "综合公式↓" },
  { key: "date", label: "最新↓" },
  { key: "date_asc", label: "最早↑" },
];

export const TIME_RANGE_OPTIONS: readonly { key: LocalRankingTimeRangeKey; label: string }[] = [
  { key: "all", label: "全部时间" },
  { key: "24h", label: "24h" },
  { key: "7d", label: "近一周" },
  { key: "1m", label: "近一月" },
  { key: "6m", label: "近半年" },
  { key: "1y", label: "近一年" },
];

export function fmtCompact(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 10_000) return `${(value / 10_000).toFixed(1)}w`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}k`;
  return String(value);
}

export function fmtDate(ms?: number | null): string {
  if (!ms || ms <= 0) return "—";
  const d = new Date(ms);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function resolveProviderLabel(providerId?: string): string {
  const key = (providerId ?? "pixiv").trim().toLowerCase();
  if (key === "pixiv" || !key) return "Pixiv";
  if (key === "danbooru") return "Danbooru";
  if (key === "gelbooru") return "Gelbooru";
  if (key === "yandere") return "Yande.re";
  if (key === "konachan") return "Konachan";
  return providerId ?? "Pixiv";
}

export function SortGlyph(props: { color: string; size?: number }) {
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

export function CalendarGlyph(props: { color: string; size?: number }) {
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

export interface LocalRankingStatsSnapshot {
  readonly count: number;
  readonly medianBookmarks: number;
  readonly totalViews: number;
  readonly avgRate: string;
}

export function LocalRankingStatsCard(props: {
  readonly stats: LocalRankingStatsSnapshot | null;
  readonly onClose: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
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
        <Button variant="text" size="extraSmall" label="关闭" onPress={props.onClose} />
      </View>
      {props.stats ? (
        <View class="flex-row flex-wrap gap-[14px]">
          <Text class="text-[12px]" style={{ color: c().onSurfaceVariant }}>
            {`已加载 ${props.stats.count} 篇`}
          </Text>
          <Text class="text-[12px]" style={{ color: c().onSurfaceVariant }}>
            {`中位收藏 ${fmtCompact(props.stats.medianBookmarks)}`}
          </Text>
          <Text class="text-[12px]" style={{ color: c().onSurfaceVariant }}>
            {`总浏览 ${fmtCompact(props.stats.totalViews)}`}
          </Text>
          <Text class="text-[12px]" style={{ color: c().onSurfaceVariant }}>
            {`平均收藏率 ${props.stats.avgRate}`}
          </Text>
        </View>
      ) : (
        <Text class="text-[12px]" style={{ color: c().onSurfaceVariant }}>
          暂无统计数据。
        </Text>
      )}
    </Card>
  );
}

export function LocalRankingRevisionsCard(props: {
  readonly revisions: readonly LocalRankingRevisionItem[];
  readonly onClose: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  return (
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
        <Button variant="text" size="extraSmall" label="关闭" onPress={props.onClose} />
      </View>
      {props.revisions.length === 0 ? (
        <Text class="text-[12px]" style={{ color: c().onSurfaceVariant }}>
          暂无历史快照。
        </Text>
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
  );
}

export function LocalRankingWorkMetricsCard(props: {
  readonly art: PtiloOverlayArtworkData;
  readonly rank: number;
  readonly views: number;
  readonly pubDate: string;
  readonly onClose: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const ratePct = () =>
    props.views > 0 ? `${((props.art.bookmarkCount / props.views) * 100).toFixed(2)}%` : "0.00%";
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
            style={{ backgroundColor: props.rank <= 3 ? c().primary : c().secondaryContainer }}
          >
            <Text
              class="text-[12px] font-extrabold"
              style={{ color: props.rank <= 3 ? c().onPrimary : c().onSecondaryContainer }}
            >
              {`#${props.rank}`}
            </Text>
          </View>
          <View class="flex-col flex-1" style={{ minWidth: 0 }}>
            <Text class="text-[14px] font-bold truncate" style={{ color: c().onSurface }}>
              {props.art.title}
            </Text>
            <Text class="text-[12px] truncate" style={{ color: c().onSurfaceVariant }}>
              {props.art.artistName}
            </Text>
          </View>
        </View>
        <Button variant="text" size="extraSmall" label="关闭" onPress={props.onClose} />
      </View>
      <View
        class="rounded-[14px] p-[12px] flex-row flex-wrap gap-[14px]"
        style={{ backgroundColor: c().surfaceContainer }}
      >
        <Text class="text-[12.5px]" style={{ color: c().onSurface }}>
          {`收藏：${props.art.bookmarkCount}`}
        </Text>
        <Text class="text-[12.5px]" style={{ color: c().onSurface }}>
          {`浏览：${props.views}`}
        </Text>
        <Text class="text-[12.5px]" style={{ color: c().onSurface }}>
          {`收藏率：${ratePct()}`}
        </Text>
        <Text class="text-[12.5px]" style={{ color: c().onSurface }}>
          {`页数：${props.art.pageCount ?? 1}P`}
        </Text>
        {props.pubDate ? (
          <Text class="text-[12.5px]" style={{ color: c().onSurface }}>
            {`发布：${props.pubDate}`}
          </Text>
        ) : null}
      </View>
    </Card>
  );
}

export function LocalRankingPresetPickerPanel(props: {
  readonly presets: readonly PresetItem[];
  readonly selectedPresetId: string | null;
  readonly onSelectPreset: (presetId: string) => void;
  readonly onBackToBoard: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  return (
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
        <Button variant="text" size="extraSmall" label="返回看板" onPress={props.onBackToBoard} />
      </View>
      {props.presets.length === 0 ? (
        <Text class="text-[12px]" style={{ color: c().onSurfaceVariant }}>
          暂无已保存的采集预设。
        </Text>
      ) : (
        <View class="flex-col gap-[6px]">
          {props.presets.map((preset) => {
            const selected = preset.id === props.selectedPresetId;
            return (
              <View
                role="button"
                onPress={() => props.onSelectPreset(preset.id)}
                class="px-[12px] py-[9px] rounded-[12px] flex-row items-center justify-between gap-[8px]"
                style={{
                  backgroundColor: selected ? c().secondaryContainer : c().surfaceContainerLow,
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
  );
}

export function LocalRankingOverflowMenu(props: {
  readonly canCancel: boolean;
  readonly canClear: boolean;
  readonly onRefresh: () => void;
  readonly onCancelRun: () => void;
  readonly onToggleStats: () => void;
  readonly onToggleRevisions: () => void;
  readonly onToggleSettings: () => void;
  readonly onBackToBoard: () => void;
  readonly onClearLocalRanking: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  return (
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
      <Button variant="tonal" size="extraSmall" label="刷新榜单" onPress={props.onRefresh} />
      {props.canCancel ? (
        <Button variant="tonal" size="extraSmall" label="停止采集" onPress={props.onCancelRun} />
      ) : null}
      <Button variant="tonal" size="extraSmall" label="榜单统计" onPress={props.onToggleStats} />
      <Button variant="tonal" size="extraSmall" label="版本历史" onPress={props.onToggleRevisions} />
      <Button
        variant="tonal"
        size="extraSmall"
        label="采集设置"
        testID="local_ranking_open_settings_btn"
        onPress={props.onToggleSettings}
      />
      <Button variant="tonal" size="extraSmall" label="全部预设" onPress={props.onBackToBoard} />
      {props.canClear ? (
        <Button variant="text" size="extraSmall" label="清空采集" onPress={props.onClearLocalRanking} />
      ) : null}
    </Card>
  );
}
