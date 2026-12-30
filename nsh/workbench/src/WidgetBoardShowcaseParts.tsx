/**
 * Extracted metadata, default layouts, and widget body views for WidgetBoardShowcase.
 */

import { Text, View } from "nsh";
import { Chip, Icon, Switch } from "nsh-m3";
import {
  AUTO_AWESOME,
  AUTO_STORIES,
  LOCAL_FIRE_DEPARTMENT,
  NEW_RELEASES,
  PALETTE,
  SCHEDULE,
  SETTINGS,
  STAR,
  TAG,
  TUNE,
} from "nsh-m3/icons/rounded";
import {
  useVenireExpressiveTheme,
  VenireSuperellipseSurface,
} from "../../packages/venire-ui/src/components/expressive";
import {
  PTILO_DISCOVER_WIDGET_IDS,
  VENIRE_PREVIEW_STAGE_WIDGET_ID,
  type VenireWidgetPlacement,
  type VenireWidgetScope,
  type WidgetAccentRole,
} from "../../packages/venire-ui/src/components/widget_board";

export type ShowcaseBoardId = "discover" | "settings";

export interface WidgetMetaView {
  readonly title: string;
  readonly subtitle: string;
  readonly icon: string;
  readonly accentRole: WidgetAccentRole;
  readonly badge?: string;
}

export const DISCOVER_META: Readonly<Record<string, WidgetMetaView>> = {
  [PTILO_DISCOVER_WIDGET_IDS.hottest]: {
    title: "今日热门",
    subtitle: "24h 综合热度精选",
    icon: LOCAL_FIRE_DEPARTMENT,
    accentRole: "primary",
    badge: "TOP 12",
  },
  [PTILO_DISCOVER_WIDGET_IDS.hotTags]: {
    title: "热门标签",
    subtitle: "高频主题速览",
    icon: TAG,
    accentRole: "secondary",
    badge: "8 枚",
  },
  [PTILO_DISCOVER_WIDGET_IDS.latest]: {
    title: "最新发布",
    subtitle: "关注与推荐实时流",
    icon: NEW_RELEASES,
    accentRole: "tertiary",
    badge: "刚刚",
  },
  [PTILO_DISCOVER_WIDGET_IDS.monthly]: {
    title: "月度榜单",
    subtitle: "收藏与点赞双榜",
    icon: SCHEDULE,
    accentRole: "primary",
    badge: "12月",
  },
  [PTILO_DISCOVER_WIDGET_IDS.pixivision]: {
    title: "专题精选",
    subtitle: "编辑策展长图文",
    icon: AUTO_STORIES,
    accentRole: "secondary",
    badge: "特辑",
  },
  [PTILO_DISCOVER_WIDGET_IDS.shaftRanks]: {
    title: "连轴排名",
    subtitle: "跨站点热度趋势",
    icon: STAR,
    accentRole: "tertiary",
    badge: "4 轨",
  },
};

export const SETTINGS_META: Readonly<Record<string, WidgetMetaView>> = {
  [VENIRE_PREVIEW_STAGE_WIDGET_ID]: {
    title: "实时舞台",
    subtitle: "卡片预览区",
    icon: AUTO_AWESOME,
    accentRole: "primary",
  },
  "setting:title": {
    title: "卡片标题",
    subtitle: "标题行与收藏数显示",
    icon: TUNE,
    accentRole: "primary",
    badge: "设置项",
  },
  "setting:motion_tier": {
    title: "动效档位",
    subtitle: "临界阻尼与层级控制",
    icon: SETTINGS,
    accentRole: "secondary",
    badge: "4 档",
  },
  "setting:palette": {
    title: "主题色板",
    subtitle: "堆叠成员 A · 种子色",
    icon: PALETTE,
    accentRole: "primary",
    badge: "8 套",
  },
  "setting:shape_pool": {
    title: "形状轮换",
    subtitle: "堆叠成员 B · 35 枚图形",
    icon: AUTO_AWESOME,
    accentRole: "tertiary",
    badge: "31 池",
  },
  "setting:compact_badge": {
    title: "角标",
    subtitle: "轻量胶囊开关",
    icon: STAR,
    accentRole: "secondary",
  },
  "setting:hover_zoom": {
    title: "悬停缩放",
    subtitle: "桌面指针响应",
    icon: AUTO_AWESOME,
    accentRole: "tertiary",
  },
};

export const DEFAULT_SETTINGS_BOARD_PLACEMENTS: readonly VenireWidgetPlacement[] = [
  {
    id: VENIRE_PREVIEW_STAGE_WIDGET_ID,
    span: { cols: 2, rows: 2 },
    visible: true,
    surfaceStyle: "transparent",
    chromeMode: "ambient",
    presentation: "widget",
  },
  {
    id: "setting:title",
    span: { cols: 2, rows: 1 },
    visible: true,
    surfaceStyle: "tinted",
    chromeMode: "minimal",
    presentation: "widget",
    shapeToken: "gem",
  },
  {
    id: "setting:motion_tier",
    span: { cols: 2, rows: 1 },
    visible: true,
    surfaceStyle: "card",
    chromeMode: "header",
    presentation: "widget",
    shapeToken: "cookie7Sided",
  },
  {
    id: "setting:palette",
    span: { cols: 2, rows: 1 },
    visible: true,
    surfaceStyle: "tinted",
    chromeMode: "minimal",
    presentation: "widget",
    shapeToken: "flower",
    groupId: "stack_appearance",
  },
  {
    id: "setting:shape_pool",
    span: { cols: 2, rows: 1 },
    visible: true,
    surfaceStyle: "card",
    chromeMode: "minimal",
    presentation: "widget",
    shapeToken: "clover8Leaf",
    groupId: "stack_appearance",
  },
  {
    id: "setting:compact_badge",
    span: { cols: 1, rows: 1 },
    visible: true,
    surfaceStyle: "expressiveShape",
    chromeMode: "ambient",
    presentation: "widget",
    shapeToken: "cookie9Sided",
  },
  {
    id: "setting:hover_zoom",
    span: { cols: 1, rows: 1 },
    visible: true,
    surfaceStyle: "tinted",
    chromeMode: "ambient",
    presentation: "widget",
    shapeToken: "bun",
  },
];

export const SETTINGS_CYCLE_SPANS = [
  { cols: 1, rows: 1 },
  { cols: 2, rows: 1 },
  { cols: 2, rows: 2 },
  { cols: 4, rows: 1 },
] as const;

export function cloneDefaults(list: readonly VenireWidgetPlacement[]): VenireWidgetPlacement[] {
  return list.map((p) => ({ ...p, span: { ...p.span } }));
}

export function MiniPosterBar(props: { label: string; metric: string; bg: string; fg: string }) {
  return (
    <View
      style={{
        flex: 1,
        minWidth: 0,
        borderRadius: 16,
        backgroundColor: props.bg,
        padding: 10,
        justifyContent: "space-between",
      }}
    >
      <Text style={{ fontSize: 11, fontWeight: "700", color: props.fg }}>
        {props.label}
      </Text>
      <Text style={{ fontSize: 16, fontWeight: "800", color: props.fg }}>
        {props.metric}
      </Text>
    </View>
  );
}

export function DiscoverWidgetBody(props: { scope: VenireWidgetScope; meta: WidgetMetaView }) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const { scope, meta } = props;

  if (scope.id === PTILO_DISCOVER_WIDGET_IDS.hottest) {
    return (
      <View style={{ flex: 1, justifyContent: "space-between", gap: 10 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Text style={{ fontSize: 18, fontWeight: "800", color: c().onSurface }}>
            {meta.title}
          </Text>
          <Chip variant="suggestion" label="24h 精选" />
        </View>
        <View style={{ flex: 1, flexDirection: "row", gap: 8 }}>
          <MiniPosterBar label="插画" metric="1.8k" bg={c().primaryContainer} fg={c().onPrimaryContainer} />
          <MiniPosterBar label="漫画" metric="642" bg={c().secondaryContainer} fg={c().onSecondaryContainer} />
        </View>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>
            点击「定制布局」可调节外观、跨度与堆叠
          </Text>
        </View>
      </View>
    );
  }

  if (scope.id === PTILO_DISCOVER_WIDGET_IDS.hotTags) {
    return (
      <View style={{ flex: 1, justifyContent: "space-between", gap: 8 }}>
        <Text style={{ fontSize: 14, fontWeight: "800", color: c().onSecondaryContainer }}>
          {meta.title}
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          <Chip variant="assist" label="#赛博风" />
          <Chip variant="assist" label="#光影" />
          <Chip variant="assist" label="#白发" />
        </View>
      </View>
    );
  }

  if (scope.id === PTILO_DISCOVER_WIDGET_IDS.latest) {
    return (
      <View style={{ flex: 1, justifyContent: "space-between" }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Text style={{ fontSize: 14, fontWeight: "800", color: c().onTertiaryContainer }}>
            {meta.title}
          </Text>
          <Text style={{ fontSize: 11, fontWeight: "700", color: c().onTertiaryContainer }}>
            +28
          </Text>
        </View>
        <View style={{ flexDirection: "row", gap: 6 }}>
          <View style={{ flex: 1, height: 10, borderRadius: 999, backgroundColor: c().tertiary }} />
          <View style={{ flex: 0.65, height: 10, borderRadius: 999, backgroundColor: c().surface }} />
        </View>
        <Text style={{ fontSize: 11, color: c().onTertiaryContainer }}>
          3 分钟前更新 · 关注画师动态
        </Text>
      </View>
    );
  }

  if (scope.id === PTILO_DISCOVER_WIDGET_IDS.monthly) {
    return (
      <View style={{ flex: 1, justifyContent: "space-between", gap: 8 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Text style={{ fontSize: 16, fontWeight: "800", color: c().onPrimaryContainer }}>
            {meta.title}
          </Text>
          <Text style={{ fontSize: 11, fontWeight: "700", color: c().onPrimaryContainer }}>
            12 月
          </Text>
        </View>
        <View style={{ flex: 1, justifyContent: "flex-end", gap: 6 }}>
          <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 8, height: 84 }}>
            {[0.58, 0.92, 0.72, 0.45, 0.81].map((h) => (
              <View
                style={{
                  flex: 1,
                  height: Math.round(h * 84),
                  borderRadius: 10,
                  backgroundColor: c().primary,
                  opacity: 0.3 + h * 0.55,
                }}
              />
            ))}
          </View>
        </View>
        <Text style={{ fontSize: 11, color: c().onPrimaryContainer }}>
          收藏转化率 +18.4%
        </Text>
      </View>
    );
  }

  if (scope.id === PTILO_DISCOVER_WIDGET_IDS.pixivision) {
    return (
      <View style={{ flex: 1, justifyContent: "space-between", gap: 8 }}>
        <Text style={{ fontSize: 16, fontWeight: "800", color: c().onSurface }}>
          {meta.title}
        </Text>
        <VenireSuperellipseSurface
          radius={20}
          fillColor={c().surfaceContainerHigh}
          borderColor={c().outlineVariant}
          borderWidth={1}
          style={{ flex: 1, padding: 12, justifyContent: "space-between" }}
        >
          <Text style={{ fontSize: 13, fontWeight: "700", color: c().onSurface }}>
            冬季雪景与光斑构图特辑
          </Text>
          <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>
            精选 14 幅高对比度冷暖色调作品
          </Text>
        </VenireSuperellipseSurface>
      </View>
    );
  }

  // shaft_ranks
  return (
    <View style={{ flex: 1, flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
      <View style={{ gap: 2 }}>
        <Text style={{ fontSize: 15, fontWeight: "800", color: c().onTertiaryContainer }}>
          {meta.title}
        </Text>
        <Text style={{ fontSize: 11, color: c().onTertiaryContainer }}>
          跨站热度联排 · 实时归并
        </Text>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {["综合 #1", "插画 #2", "漫画 #4", "热搜 #3"].map((item) => (
          <Chip variant="suggestion" label={item} />
        ))}
      </View>
    </View>
  );
}

export function SettingsWidgetBody(props: {
  scope: VenireWidgetScope;
  meta: WidgetMetaView;
  titleToggle: () => boolean;
  badgeToggle: () => boolean;
  onTitleToggleChange: (checked: boolean) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const { scope, meta } = props;

  if (scope.id === VENIRE_PREVIEW_STAGE_WIDGET_ID) {
    return (
      <VenireSuperellipseSurface
        radius={24}
        fillColor={c().surfaceContainerHigh}
        borderColor={c().outlineVariant}
        borderWidth={1}
        style={{ flex: 1, padding: 14, justifyContent: "space-between" }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Text style={{ fontSize: 14, fontWeight: "800", color: c().onSurface }}>
            实时预览舞台
          </Text>
          <Chip variant="suggestion" label={props.badgeToggle() ? "角标已开" : "角标已关"} />
        </View>
        <View
          style={{
            flex: 1,
            marginTop: 10,
            borderRadius: 18,
            backgroundColor: c().primaryContainer,
            padding: 14,
            justifyContent: "flex-end",
            gap: 4,
          }}
        >
          {() =>
            props.titleToggle() ? (
              <Text style={{ fontSize: 15, fontWeight: "800", color: c().onPrimaryContainer }}>
                示例作品标题 · 苍蓝星夜
              </Text>
            ) : (
              <Text style={{ fontSize: 12, color: c().onPrimaryContainer }}>
                （标题已隐藏）
              </Text>
            )
          }
          <Text style={{ fontSize: 11, color: c().onPrimaryContainer }}>
            双层堆叠 · 实时同步 Bento 参数
          </Text>
        </View>
      </VenireSuperellipseSurface>
    );
  }

  if (scope.id === "setting:title") {
    return (
      <View style={{ flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ fontSize: 13, fontWeight: "800", color: c().onPrimaryContainer }}>
            {() => (scope.presentation === "native" ? "卡片标题（原样）" : "卡片标题")}
          </Text>
          <Text style={{ fontSize: 11, color: c().onPrimaryContainer }}>
            {() => (scope.presentation === "native" ? "表单编辑器形态" : "小组件紧凑形态")}
          </Text>
        </View>
        <Switch
          accessibilityLabel="卡片标题开关"
          checked={props.titleToggle()}
          onChange={(e) => props.onTitleToggleChange(e.checked)}
        />
      </View>
    );
  }

  if (scope.id === "setting:motion_tier") {
    return (
      <View style={{ flex: 1, justifyContent: "center" }}>
        <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>
          当前：标准临界阻尼 · 无过冲弹簧
        </Text>
      </View>
    );
  }

  if (scope.id === "setting:palette" || scope.id === "setting:shape_pool") {
    return (
      <View style={{ flex: 1, justifyContent: "center", gap: 4 }}>
        <Text style={{ fontSize: 13, fontWeight: "700", color: c().onSurface }}>
          {meta.title}
        </Text>
        <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>
          {meta.subtitle}
        </Text>
      </View>
    );
  }

  if (scope.id === "setting:compact_badge") {
    return (
      <View style={{ alignItems: "center", justifyContent: "center", gap: 4 }}>
        <Icon source={STAR} size={18} color={c().onSecondaryContainer} />
        <Text style={{ fontSize: 11, fontWeight: "800", color: c().onSecondaryContainer }}>
          {() => (props.badgeToggle() ? "角标开" : "角标关")}
        </Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, justifyContent: "flex-end", gap: 4 }}>
      <Text style={{ fontSize: 13, fontWeight: "800", color: c().onTertiaryContainer }}>
        悬停缩放
      </Text>
      <Text style={{ fontSize: 11, color: c().onTertiaryContainer }}>
        桌面指针响应
      </Text>
    </View>
  );
}
