/**
 * Timeline grouping configuration section for `PtiloFeedDensityPanel`.
 *
 * 1:1 parity with `_TimelineConfigSection` in
 * `vendor/ptilo/flutter/lib/features/dialogs/ptilo_feed_density_popover.dart`.
 */

import { Text, View } from "nsh";
import { ButtonGroup, ButtonGroupItem, Chip, Switch } from "nsh-m3";
import { useVenireExpressiveTheme, withHexAlpha } from "../expressive";
import {
  matchTimelinePreset,
  type TimelineAxis,
  type TimelineConfig,
  type TimelineGranularity,
  type TimelineIntraSort,
  type TimelineOrder,
  type TimelinePreset,
  type TimelineSubGroup,
  type TimelineSubGroupLayout,
} from "./feedDensityTypes";

export interface PtiloFeedTimelineSectionProps {
  readonly config: () => TimelineConfig;
  readonly onChangeConfig: (next: TimelineConfig) => void;
  readonly onApplyPreset: (preset: TimelinePreset) => void;
}

// `nsh-m3` emits `#RRGGBBAA`; reuse the shared parser so the alpha byte is not
// misread as the blue channel (which rendered cards as saturated indigo).
const withAlpha = withHexAlpha;

const PRESET_OPTIONS: readonly { readonly id: TimelinePreset; readonly label: string }[] = [
  { id: "off", label: "关闭" },
  { id: "dailyFollow", label: "追更日报" },
  { id: "artistChronicle", label: "按月编年" },
  { id: "monthlyHighlights", label: "月度精选" },
];

const AXIS_OPTIONS: readonly { readonly id: TimelineAxis; readonly label: string }[] = [
  { id: "publishedAt", label: "发布时间" },
  { id: "bookmarkedAt", label: "加入时间" },
  { id: "ingestedAt", label: "收录时间" },
];

const GRANULARITY_OPTIONS: readonly { readonly id: TimelineGranularity; readonly label: string }[] = [
  { id: "smartRelative", label: "智能相对" },
  { id: "day", label: "按日" },
  { id: "week", label: "按周" },
  { id: "month", label: "按月" },
  { id: "quarter", label: "按季" },
  { id: "year", label: "按年" },
  { id: "burst", label: "爆发聚类" },
];

const ORDER_OPTIONS: readonly { readonly id: TimelineOrder; readonly label: string }[] = [
  { id: "descending", label: "最新在前" },
  { id: "ascending", label: "最早在前" },
];

const SUB_GROUP_OPTIONS: readonly { readonly id: TimelineSubGroup; readonly label: string }[] = [
  { id: "none", label: "不分组" },
  { id: "artist", label: "按画师" },
  { id: "source", label: "按来源" },
  { id: "mediaKind", label: "按类型" },
  { id: "series", label: "按系列" },
];

const SUB_GROUP_LAYOUT_OPTIONS: readonly {
  readonly id: TimelineSubGroupLayout;
  readonly label: string;
}[] = [
  { id: "inheritFeed", label: "跟随主布局" },
  { id: "horizontalSwimlane", label: "横向泳道" },
];

const COLLAPSE_OPTIONS: readonly { readonly value: number | null; readonly label: string }[] = [
  { value: null, label: "全部" },
  { value: 4, label: "4" },
  { value: 6, label: "6" },
  { value: 8, label: "8" },
];

const INTRA_SORT_OPTIONS: readonly { readonly id: TimelineIntraSort; readonly label: string }[] = [
  { id: "preserveOrder", label: "保持原序" },
  { id: "timeDesc", label: "时间倒序" },
  { id: "timeAsc", label: "时间正序" },
  { id: "popularityDesc", label: "热度优先" },
];

export function PtiloFeedTimelineSection(props: PtiloFeedTimelineSectionProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const cfg = () => props.config();
  const active = () => cfg().enabled;
  const matchedPreset = () => matchTimelinePreset(cfg());

  const update = (patch: Partial<TimelineConfig>) => {
    props.onChangeConfig({ ...cfg(), ...patch });
  };

  return (
    <View
      testID="feed-density-timeline-section"
      style={{
        borderRadius: 16,
        padding: 12,
        gap: 8,
        backgroundColor: active()
          ? withAlpha(c().secondaryContainer, 0.42)
          : withAlpha(c().surfaceContainer, 0.7),
        borderWidth: 1,
        borderColor: active()
          ? withAlpha(c().primary, 0.35)
          : withAlpha(c().outlineVariant, 0.25),
      }}
    >
      <View class="flex-row items-center justify-between">
        <Text
          style={{
            fontSize: 12,
            fontWeight: "600",
            color: active() ? c().primary : c().onSurfaceVariant,
          }}
        >
          时间线分组
        </Text>
        <If when={active()}>
          <View
            style={{
              paddingHorizontal: 7,
              paddingVertical: 2,
              borderRadius: 999,
              backgroundColor: c().primaryContainer,
            }}
          >
            <Text style={{ fontSize: 10, fontWeight: "600", color: c().onPrimaryContainer }}>
              当前
            </Text>
          </View>
        </If>
      </View>

      <View class="flex-row items-center justify-between" style={{ gap: 8 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ fontSize: 13, fontWeight: "500", color: c().onSurface }}>
            启用时间线模式
          </Text>
          <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>
            按时间轴将作品分组浏览
          </Text>
        </View>
        <Switch
          checked={cfg().enabled}
          onChange={(e) => update({ enabled: e.checked })}
        />
      </View>

      <Text style={{ fontSize: 11, fontWeight: "500", color: c().onSurfaceVariant }}>
        快捷预设
      </Text>
      <View class="flex-row flex-wrap" style={{ gap: 6 }}>
        {PRESET_OPTIONS.map((opt) => (
          <Chip
            variant="filter"
            label={opt.label}
            selected={matchedPreset() === opt.id}
            onPress={() => props.onApplyPreset(opt.id)}
          />
        ))}
      </View>

      <If when={cfg().enabled}>
        <View style={{ gap: 8, paddingTop: 2 }}>
          <Text style={{ fontSize: 11, fontWeight: "500", color: c().onSurfaceVariant }}>
            时间轴依据
          </Text>
          <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
            {AXIS_OPTIONS.map((opt) => (
              <ButtonGroupItem
                selected={cfg().axis === opt.id}
                label={opt.label}
                onPress={() => update({ axis: opt.id })}
              />
            ))}
          </ButtonGroup>

          <Text style={{ fontSize: 11, fontWeight: "500", color: c().onSurfaceVariant }}>
            时间粒度
          </Text>
          <View class="flex-row flex-wrap" style={{ gap: 6 }}>
            {GRANULARITY_OPTIONS.map((opt) => (
              <Chip
                variant="filter"
                label={opt.label}
                selected={cfg().granularity === opt.id}
                onPress={() => update({ granularity: opt.id })}
              />
            ))}
          </View>

          <Text style={{ fontSize: 11, fontWeight: "500", color: c().onSurfaceVariant }}>
            时间方向
          </Text>
          <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
            {ORDER_OPTIONS.map((opt) => (
              <ButtonGroupItem
                selected={cfg().order === opt.id}
                label={opt.label}
                onPress={() => update({ order: opt.id })}
              />
            ))}
          </ButtonGroup>

          <Text style={{ fontSize: 11, fontWeight: "500", color: c().onSurfaceVariant }}>
            组内二次分类
          </Text>
          <View class="flex-row flex-wrap" style={{ gap: 6 }}>
            {SUB_GROUP_OPTIONS.map((opt) => (
              <Chip
                variant="filter"
                label={opt.label}
                selected={cfg().subGroup === opt.id}
                onPress={() => update({ subGroup: opt.id })}
              />
            ))}
          </View>

          <Text style={{ fontSize: 11, fontWeight: "500", color: c().onSurfaceVariant }}>
            子分组形态
          </Text>
          <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
            {SUB_GROUP_LAYOUT_OPTIONS.map((opt) => (
              <ButtonGroupItem
                selected={cfg().subGroupLayout === opt.id}
                label={opt.label}
                onPress={() => update({ subGroupLayout: opt.id })}
              />
            ))}
          </ButtonGroup>

          <Text style={{ fontSize: 11, fontWeight: "500", color: c().onSurfaceVariant }}>
            每组默认展开数
          </Text>
          <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
            {COLLAPSE_OPTIONS.map((opt) => (
              <ButtonGroupItem
                selected={cfg().collapseAfter === opt.value}
                label={opt.label}
                onPress={() => update({ collapseAfter: opt.value })}
              />
            ))}
          </ButtonGroup>

          <Text style={{ fontSize: 11, fontWeight: "500", color: c().onSurfaceVariant }}>
            组内排序
          </Text>
          <View class="flex-row flex-wrap" style={{ gap: 6 }}>
            {INTRA_SORT_OPTIONS.map((opt) => (
              <Chip
                variant="filter"
                label={opt.label}
                selected={cfg().intraSort === opt.id}
                onPress={() => update({ intraSort: opt.id })}
              />
            ))}
          </View>
        </View>
      </If>
    </View>
  );
}
