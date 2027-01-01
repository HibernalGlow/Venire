// vendor/ptilo/flutter/lib/features/dialogs/ptilo_stats_widgets.dart
// Rewritten from AST stub into a real typed NSH component ([V28-GEN-REWRITE-DIALOGS-1-R45]).

import { Canvas, signal, Text, View } from "nsh";
import { Button, Card, Chip, LinearProgressIndicator } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface StatsBoardProps {
  bookmarkCount?: number;
  downloadCount?: number;
  readingMinutes?: number;
  streakDays?: number;
  personaLabel?: string;
  luckyTag?: string;
  conversionRate?: number;
  topTags?: readonly { tag: string; count: number }[];
  sourceMix?: readonly { source: string; pct: number }[];
  onPickLuckyTag?: (tag: string) => void;
}

export type StatsAccentRole = "primary" | "secondary" | "tertiary";
export type StatsMetricIcon = "views" | "bookmarks" | "authors" | "downloads";

function accentColors(
  colors: ReturnType<ReturnType<typeof useVenireExpressiveTheme>>["colors"],
  role: StatsAccentRole = "primary",
) {
  if (role === "secondary") {
    return {
      fg: colors.onSecondaryContainer,
      badgeBg: colors.onSecondaryContainer,
      badgeFg: colors.secondaryContainer,
      accent: colors.secondary,
    };
  }
  if (role === "tertiary") {
    return {
      fg: colors.onTertiaryContainer,
      badgeBg: colors.onTertiaryContainer,
      badgeFg: colors.tertiaryContainer,
      accent: colors.tertiary,
    };
  }
  return {
    fg: colors.onPrimaryContainer,
    badgeBg: colors.onPrimaryContainer,
    badgeFg: colors.primaryContainer,
    accent: colors.primary,
  };
}

function MetricGlyphBadge(props: { icon: StatsMetricIcon; bg: string; fg: string }) {
  return (
    <Canvas
      style={{ width: 26, height: 26 }}
      onDraw={(ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        const cx = w / 2;
        const cy = h / 2;
        const r = Math.min(w, h) / 2 - 1;
        ctx.fillStyle = props.bg;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = props.fg;
        ctx.fillStyle = props.fg;
        ctx.lineWidth = 1.6;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        if (props.icon === "views") {
          // Stacked bars / gallery icon
          ctx.fillRect(cx - 4.5, cy - 3.5, 9, 2.2);
          ctx.fillRect(cx - 4.5, cy + 1.2, 9, 2.2);
        } else if (props.icon === "bookmarks") {
          // Heart icon
          ctx.beginPath();
          ctx.moveTo(cx, cy + 4.2);
          ctx.bezierCurveTo(cx - 6, cy + 0.5, cx - 5.5, cy - 4.5, cx - 2.2, cy - 4.2);
          ctx.bezierCurveTo(cx - 0.5, cy - 4.0, cx, cy - 2.2, cx, cy - 1.8);
          ctx.bezierCurveTo(cx, cy - 2.2, cx + 0.5, cy - 4.0, cx + 2.2, cy - 4.2);
          ctx.bezierCurveTo(cx + 5.5, cy - 4.5, cx + 6, cy + 0.5, cx, cy + 4.2);
          ctx.fill();
        } else if (props.icon === "authors") {
          // Person icon
          ctx.beginPath();
          ctx.arc(cx, cy - 2.4, 2.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(cx, cy + 5.2, 4.6, Math.PI * 1.15, Math.PI * 1.85);
          ctx.stroke();
        } else {
          // Download arrow icon
          ctx.beginPath();
          ctx.moveTo(cx, cy - 4.5);
          ctx.lineTo(cx, cy + 2.2);
          ctx.moveTo(cx - 3.2, cy - 0.6);
          ctx.lineTo(cx, cy + 2.6);
          ctx.lineTo(cx + 3.2, cy - 0.6);
          ctx.moveTo(cx - 4, cy + 4.5);
          ctx.lineTo(cx + 4, cy + 4.5);
          ctx.stroke();
        }
      }}
    />
  );
}

export function Tree__StatsExpressiveMetricWidget_build(props: {
  label?: string;
  value?: string;
  subtitle?: string;
  icon?: StatsMetricIcon;
  accentRole?: StatsAccentRole;
  embedded?: boolean;
}) {
  const theme = useVenireExpressiveTheme();
  if (props.embedded) {
    const palette = accentColors(theme().colors, props.accentRole);
    return (
      <View
        style={{
          flex: 1,
          width: "100%",
          alignItems: "center",
          justifyContent: "center",
          gap: 4,
          paddingHorizontal: 8,
          paddingVertical: 6,
        }}
      >
        {props.icon ? (
          <MetricGlyphBadge icon={props.icon} bg={palette.badgeBg} fg={palette.badgeFg} />
        ) : null}
        <Text
          class="text-[28px] font-bold"
          style={{ color: palette.fg, textAlign: "center", lineHeight: 32 }}
        >
          {props.value ?? "—"}
        </Text>
        <Text
          class="text-[11px]"
          style={{ color: palette.fg, opacity: 0.86, textAlign: "center" }}
        >
          {props.subtitle ?? props.label ?? "核心指标"}
        </Text>
      </View>
    );
  }
  return (
    <Card variant="outlined" radius={16} containerColor="surfaceContainerLow" style={{ flex: 1, minWidth: 120 }}>
      <View class="p-[12px] gap-[4px]">
        <Text class="text-[11px]" style={{ color: theme().colors.onSurfaceVariant }}>
          {props.label ?? "核心指标"}
        </Text>
        <Text class="text-[20px] font-bold" style={{ color: theme().colors.primary }}>
          {props.value ?? "—"}
        </Text>
        {props.subtitle ? (
          <Text class="text-[10px]" style={{ color: theme().colors.onSurfaceVariant }}>
            {props.subtitle}
          </Text>
        ) : null}
      </View>
    </Card>
  );
}

export function Tree__StatsTrendWidget_build(props: {
  label?: string;
  summaryText?: string;
  values?: readonly number[];
  embedded?: boolean;
}) {
  const theme = useVenireExpressiveTheme();
  const vals = props.values ?? [];
  const maxVal = Math.max(1, ...vals);

  const body = (
    <View style={{ flex: 1, width: "100%", gap: 10 }}>
      {!props.embedded ? (
        <Text class="text-[13px] font-semibold" style={{ color: theme().colors.onSurface }}>
          {props.label ?? "活动趋势"}
        </Text>
      ) : null}
      {props.summaryText ? (
        <Text
          class="text-[12px]"
          style={{ color: props.embedded ? theme().colors.onPrimaryContainer : theme().colors.onSurfaceVariant, opacity: 0.82 }}
        >
          {props.summaryText}
        </Text>
      ) : null}
      {vals.length === 0 ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", minHeight: 96 }}>
          <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>暂无趋势数据</Text>
        </View>
      ) : (
        <View style={{ flex: 1, minHeight: 112, gap: 6 }}>
          <Canvas
            style={{ width: "100%", flex: 1, minHeight: 96 }}
            onDraw={(ctx, w, h) => {
              ctx.clearRect(0, 0, w, h);
              const padTop = 10;
              const padBottom = 10;
              const padX = 8;
              const plotW = Math.max(1, w - padX * 2);
              const plotH = Math.max(1, h - padTop - padBottom);
              const strokeColor = theme().colors.primary;
              const gridColor = theme().colors.onPrimaryContainer;

              // Subtle horizontal guide lines
              ctx.save();
              ctx.strokeStyle = gridColor;
              ctx.globalAlpha = 0.14;
              ctx.lineWidth = 1;
              for (let i = 0; i < 4; i++) {
                const y = padTop + (plotH * i) / 3;
                ctx.beginPath();
                ctx.moveTo(padX, y);
                ctx.lineTo(w - padX, y);
                ctx.stroke();
              }
              ctx.restore();

              const pts = vals.map((v, idx) => {
                const x = vals.length === 1 ? padX + plotW / 2 : padX + (plotW * idx) / (vals.length - 1);
                const ratio = Math.max(0, Math.min(1, v / maxVal));
                const y = padTop + plotH * (1 - ratio * 0.88) - plotH * 0.06;
                return { x, y };
              });

              // Area fill under curve
              ctx.save();
              ctx.beginPath();
              ctx.moveTo(pts[0].x, padTop + plotH);
              ctx.lineTo(pts[0].x, pts[0].y);
              for (let i = 0; i < pts.length - 1; i++) {
                const xc = (pts[i].x + pts[i + 1].x) / 2;
                const yc = (pts[i].y + pts[i + 1].y) / 2;
                ctx.quadraticCurveTo(pts[i].x, pts[i].y, xc, yc);
              }
              const last = pts[pts.length - 1];
              ctx.lineTo(last.x, last.y);
              ctx.lineTo(last.x, padTop + plotH);
              ctx.closePath();
              ctx.fillStyle = strokeColor;
              ctx.globalAlpha = 0.22;
              ctx.fill();
              ctx.restore();

              // Smooth line stroke
              ctx.save();
              ctx.beginPath();
              ctx.moveTo(pts[0].x, pts[0].y);
              for (let i = 0; i < pts.length - 1; i++) {
                const xc = (pts[i].x + pts[i + 1].x) / 2;
                const yc = (pts[i].y + pts[i + 1].y) / 2;
                ctx.quadraticCurveTo(pts[i].x, pts[i].y, xc, yc);
              }
              ctx.lineTo(last.x, last.y);
              ctx.strokeStyle = strokeColor;
              ctx.lineWidth = 2.4;
              ctx.lineCap = "round";
              ctx.lineJoin = "round";
              ctx.stroke();

              // End marker dot
              ctx.fillStyle = strokeColor;
              ctx.beginPath();
              ctx.arc(last.x, last.y, 4, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }}
          />
          <View class="flex-row items-center justify-between" style={{ paddingHorizontal: 4 }}>
            <Text class="text-[11px]" style={{ color: theme().colors.onPrimaryContainer, opacity: 0.72 }}>D1</Text>
            <Text class="text-[11px]" style={{ color: theme().colors.onPrimaryContainer, opacity: 0.72 }}>
              {`D${Math.max(2, Math.ceil(vals.length / 2))}`}
            </Text>
            <Text class="text-[11px]" style={{ color: theme().colors.onPrimaryContainer, opacity: 0.72 }}>
              {`D${Math.max(1, vals.length)}`}
            </Text>
          </View>
        </View>
      )}
    </View>
  );

  if (props.embedded) return body;
  return (
    <Card variant="outlined" radius={16} containerColor="surfaceContainerLow">
      <View class="p-[12px]">{body}</View>
    </Card>
  );
}

const WEEKDAY_LABELS = ["一", "二", "三", "四", "五", "六", "日"] as const;
const HEATMAP_TABS = [
  { id: "views", label: "浏览" },
  { id: "bookmarks", label: "收藏" },
  { id: "downloads", label: "下载" },
  { id: "searches", label: "搜索" },
] as const;

export function Tree__StatsHeatmapWidget_build(props: {
  title?: string;
  activeCells?: number;
  cells?: { dayIndex: number; weekIndex: number; intensity: number; count: number }[];
  embedded?: boolean;
}) {
  const theme = useVenireExpressiveTheme();
  const activeTab = signal<string>("views");
  const cells = props.cells ?? [];

  const body = (
    <View style={{ flex: 1, width: "100%", gap: 10 }}>
      {!props.embedded ? (
        <View class="flex-row items-center justify-between">
          <Text class="text-[13px] font-semibold" style={{ color: theme().colors.onSurface }}>
            {props.title ?? "活动日历"}
          </Text>
          <Text class="text-[11px]" style={{ color: theme().colors.onSurfaceVariant }}>
            {`活跃格子 ${props.activeCells ?? 0} 个`}
          </Text>
        </View>
      ) : (
        <View class="flex-row items-center gap-[4px]">
          {HEATMAP_TABS.map((tab, idx) => {
            const selected = activeTab() === tab.id;
            const isFirst = idx === 0;
            const isLast = idx === HEATMAP_TABS.length - 1;
            return (
              <View
                role="button"
                accessibilityLabel={tab.label}
                onPress={() => activeTab.set(tab.id)}
                style={{
                  flex: 1,
                  height: 30,
                  alignItems: "center",
                  justifyContent: "center",
                  borderTopLeftRadius: selected || isFirst ? 15 : 6,
                  borderBottomLeftRadius: selected || isFirst ? 15 : 6,
                  borderTopRightRadius: selected || isLast ? 15 : 6,
                  borderBottomRightRadius: selected || isLast ? 15 : 6,
                  backgroundColor: selected
                    ? theme().colors.secondaryContainer
                    : theme().colors.surfaceContainerHigh,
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
                  {tab.label}
                </Text>
              </View>
            );
          })}
        </View>
      )}
      {cells.length > 0 ? (
        <View style={{ flex: 1, minHeight: 140, gap: 4 }}>
          {WEEKDAY_LABELS.map((dayLabel, day) => {
            const rowCells = cells.filter(cell => cell.dayIndex === day);
            return (
              <View class="flex-row items-center" style={{ flex: 1, gap: 4 }}>
                <Text
                  class="text-[10px]"
                  style={{ width: 14, textAlign: "center", color: theme().colors.onSurfaceVariant }}
                >
                  {dayLabel}
                </Text>
                <View class="flex-row" style={{ flex: 1, height: "100%", gap: 4 }}>
                  {rowCells.map(cell => (
                    <View
                      accessibilityLabel={`${dayLabel} · ${cell.count}`}
                      style={{
                        flex: 1,
                        minHeight: 14,
                        borderRadius: 5,
                        backgroundColor: cell.count > 0
                          ? theme().colors.primary
                          : theme().colors.surfaceContainerHigh,
                        opacity: cell.count > 0 ? Math.min(1, 0.3 + cell.intensity * 0.18) : 0.75,
                      }}
                    />
                  ))}
                </View>
              </View>
            );
          })}
        </View>
      ) : (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", minHeight: 96 }}>
          <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
            {`活跃格子 ${props.activeCells ?? 0} 个`}
          </Text>
        </View>
      )}
    </View>
  );

  if (props.embedded) return body;
  return (
    <Card variant="outlined" radius={16} containerColor="surfaceContainerLow">
      <View class="p-[12px]">{body}</View>
    </Card>
  );
}

export function Tree__StatsTagPreferenceWidget_build(props: {
  topTags?: readonly { tag: string; count: number }[];
  embedded?: boolean;
}) {
  const theme = useVenireExpressiveTheme();
  const tags = props.topTags ?? [];
  const body = (
    <View style={{ flex: 1, width: "100%", gap: 8 }}>
      {!props.embedded ? (
        <Text class="text-[13px] font-semibold" style={{ color: theme().colors.onSurface }}>
          偏好标签
        </Text>
      ) : null}
      <View class="flex-row flex-wrap gap-[6px]">
        {tags.length === 0 ? (
          <Text class="text-[11px]" style={{ color: theme().colors.onSurfaceVariant }}>暂无标签偏好数据</Text>
        ) : (
          tags.map(item => <Chip variant="assist" label={`${item.tag} · ${item.count}`} />)
        )}
      </View>
    </View>
  );
  if (props.embedded) return body;
  return (
    <Card variant="outlined" radius={16} containerColor="surfaceContainerLow">
      <View class="p-[12px]">{body}</View>
    </Card>
  );
}

export function Tree__StatsConversionWidget_build(props: { rate?: number; embedded?: boolean }) {
  const theme = useVenireExpressiveTheme();
  const r = Math.max(0, Math.min(1, props.rate ?? 0));
  const body = (
    <View style={{ flex: 1, width: "100%", justifyContent: "center", gap: 10 }}>
      <View class="flex-row items-baseline justify-between">
        <Text class="text-[12px]" style={{ color: props.embedded ? theme().colors.onPrimaryContainer : theme().colors.onSurface }}>
          {props.embedded ? "当前转化效率" : "浏览转收藏率"}
        </Text>
        <Text class="text-[22px] font-bold" style={{ color: props.embedded ? theme().colors.onPrimaryContainer : theme().colors.primary }}>
          {`${Math.round(r * 100)}%`}
        </Text>
      </View>
      <LinearProgressIndicator value={r} />
    </View>
  );
  if (props.embedded) return body;
  return (
    <Card variant="outlined" radius={16} containerColor="surfaceContainerLow">
      <View class="p-[12px]">{body}</View>
    </Card>
  );
}

export function Tree__StatsPlayfulStreakWidget_build(props: { streakDays?: number; embedded?: boolean }) {
  const theme = useVenireExpressiveTheme();
  if (props.embedded) {
    return (
      <View style={{ flex: 1, width: "100%", justifyContent: "center", gap: 4 }}>
        <Text class="text-[12px]" style={{ color: theme().colors.onTertiaryContainer, opacity: 0.82 }}>
          连续活跃
        </Text>
        <Text class="text-[24px] font-bold" style={{ color: theme().colors.onTertiaryContainer }}>
          {`${props.streakDays ?? 0} 天`}
        </Text>
      </View>
    );
  }
  return (
    <Card variant="filled" radius={16} containerColor="secondaryContainer" style={{ flex: 1, minWidth: 120 }}>
      <View class="p-[12px] gap-[4px]">
        <Text class="text-[11px]" style={{ color: theme().colors.onSecondaryContainer }}>连续活跃</Text>
        <Text class="text-[18px] font-bold" style={{ color: theme().colors.onSecondaryContainer }}>
          {`${props.streakDays ?? 0} 天`}
        </Text>
      </View>
    </Card>
  );
}

export function Tree__StatsPlayfulPersonaWidget_build(props: { personaLabel?: string; embedded?: boolean }) {
  const theme = useVenireExpressiveTheme();
  if (props.embedded) {
    return (
      <View style={{ flex: 1, width: "100%", justifyContent: "center", gap: 4 }}>
        <Text class="text-[12px]" style={{ color: theme().colors.onSecondaryContainer, opacity: 0.82 }}>
          鉴赏画像
        </Text>
        <Text class="text-[18px] font-bold truncate" style={{ color: theme().colors.onSecondaryContainer }}>
          {props.personaLabel ?? "待生成"}
        </Text>
      </View>
    );
  }
  return (
    <Card variant="outlined" radius={16} containerColor="surfaceContainerLow" style={{ flex: 1, minWidth: 120 }}>
      <View class="p-[12px] gap-[4px]">
        <Text class="text-[11px]" style={{ color: theme().colors.onSurfaceVariant }}>鉴赏画像</Text>
        <Text class="text-[14px] font-bold truncate" style={{ color: theme().colors.onSurface }}>
          {props.personaLabel ?? "待生成"}
        </Text>
      </View>
    </Card>
  );
}

export function Tree__StatsPlayfulLuckyPickWidget_build(props: {
  luckyTag?: string;
  onPick?: (tag: string) => void;
  embedded?: boolean;
}) {
  const theme = useVenireExpressiveTheme();
  const tag = props.luckyTag ?? "";
  const body = (
    <View class="flex-row items-center justify-between gap-[8px]" style={{ flex: 1, width: "100%" }}>
      <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
        <Text
          class="text-[12px]"
          style={{ color: props.embedded ? theme().colors.onPrimaryContainer : theme().colors.onSurfaceVariant, opacity: 0.82 }}
        >
          今日灵感标签
        </Text>
        <Text
          class="text-[16px] font-bold truncate"
          style={{ color: props.embedded ? theme().colors.onPrimaryContainer : theme().colors.onSurface }}
        >
          {tag || "等待同步"}
        </Text>
      </View>
      {tag && props.onPick ? (
        <Button variant="tonal" size="small" label="探索" onPress={() => props.onPick?.(tag)} />
      ) : null}
    </View>
  );
  if (props.embedded) return body;
  return (
    <Card variant="outlined" radius={16} containerColor="surfaceContainerLow">
      <View class="p-[12px]">{body}</View>
    </Card>
  );
}

export function Tree__StatsSourceMixWidget_build(props: {
  sourceMix?: readonly { source: string; pct: number }[];
  embedded?: boolean;
}) {
  const theme = useVenireExpressiveTheme();
  const mix = props.sourceMix ?? [];
  const body = (
    <View style={{ flex: 1, width: "100%", gap: 8 }}>
      {!props.embedded ? (
        <Text class="text-[13px] font-semibold" style={{ color: theme().colors.onSurface }}>
          站点来源分布
        </Text>
      ) : null}
      {mix.length === 0 ? (
        <Text class="text-[11px]" style={{ color: theme().colors.onSurfaceVariant }}>暂无来源统计</Text>
      ) : (
        <View class="flex-col gap-[6px]">
          {mix.map(item => (
            <View class="flex-col gap-[2px]">
              <View class="flex-row justify-between">
                <Text class="text-[11px]" style={{ color: theme().colors.onSurface }}>{item.source}</Text>
                <Text class="text-[11px]" style={{ color: theme().colors.onSurfaceVariant }}>{`${Math.round(item.pct * 100)}%`}</Text>
              </View>
              <LinearProgressIndicator value={Math.max(0, Math.min(1, item.pct))} />
            </View>
          ))}
        </View>
      )}
    </View>
  );
  if (props.embedded) return body;
  return (
    <Card variant="outlined" radius={16} containerColor="surfaceContainerLow">
      <View class="p-[12px]">{body}</View>
    </Card>
  );
}

export function Tree_buildPtiloStatsBoardWidget(props: StatsBoardProps = {}) {
  return (
    <View testID="ptilo-stats-board-widget" class="w-full flex-col gap-[10px]">
      <View class="flex-row flex-wrap gap-[8px]">
        <Tree__StatsExpressiveMetricWidget_build label="累计收藏" value={String(props.bookmarkCount ?? 0)} />
        <Tree__StatsExpressiveMetricWidget_build label="已完成下载" value={String(props.downloadCount ?? 0)} />
        <Tree__StatsPlayfulStreakWidget_build streakDays={props.streakDays} />
        <Tree__StatsPlayfulPersonaWidget_build personaLabel={props.personaLabel} />
      </View>
      <Tree__StatsConversionWidget_build rate={props.conversionRate} />
      <Tree__StatsTagPreferenceWidget_build topTags={props.topTags} />
      <Tree__StatsSourceMixWidget_build sourceMix={props.sourceMix} />
      <Tree__StatsPlayfulLuckyPickWidget_build luckyTag={props.luckyTag} onPick={props.onPickLuckyTag} />
    </View>
  );
}
