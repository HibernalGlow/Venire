/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_danmaku_shape_stage.dart`.
 *
 * Danmaku style/area/filter studio stage and Expressive shape target studio.
 */

import { Text, View, signal, type JSX } from "nsh";
import { Button, Switch } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { SettingsGlyph } from "./SettingsGlyph";
import type { Scope } from "../../ptiloBindings";

export type PtiloDanmakuStylePreset = "OUTLINED_TEXT" | "TRANSLUCENT_PILL" | "COMPACT_CARD";

type PtiloDanmakuArea = "TOP_QUARTER" | "TOP_HALF" | "EDGE_BANDS" | "FULL";

const DANMAKU_STYLE_LABELS: Record<PtiloDanmakuStylePreset, string> = {
  OUTLINED_TEXT: "描边纯字",
  TRANSLUCENT_PILL: "半透胶囊",
  COMPACT_CARD: "图文浮卡",
};

const DANMAKU_AREA_LABELS: Record<PtiloDanmakuArea, string> = {
  TOP_QUARTER: "顶部 25%",
  TOP_HALF: "上半屏",
  EDGE_BANDS: "避让中心",
  FULL: "全画幅",
};

const SHAPE_PRESET_LABELS: Record<string, string> = {
  COOKIE_12_SIDED: "十二瓣饼干",
  COOKIE_9_SIDED: "九瓣饼干",
  CLOVER_4_LEAF: "四叶草",
  SUNNY: "暖阳",
  FLOWER: "花簇",
  SOFT_BURST: "柔星",
};

export function Tree__DanmakuStylePreview_build(props: {
  readonly scope?: Scope;
  readonly style?: PtiloDanmakuStylePreset;
} = {}): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const mode = props.style ?? "TRANSLUCENT_PILL";
  return (
    <View
      accessibilityLabel={`弹幕样式预览：${DANMAKU_STYLE_LABELS[mode]}`}
      style={{
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: mode === "COMPACT_CARD" ? 6 : 999,
        backgroundColor:
          mode === "OUTLINED_TEXT"
            ? "transparent"
            : mode === "COMPACT_CARD"
              ? theme().colors.surfaceContainerHighest
              : theme().colors.inverseSurface,
        borderWidth: mode === "COMPACT_CARD" ? 1 : 0,
        borderColor: mode === "COMPACT_CARD" ? theme().colors.primary : "transparent",
        flexShrink: 0,
      }}
    >
      <Text
        style={{
          fontSize: 11,
          fontWeight: "800",
          color:
            mode === "TRANSLUCENT_PILL"
              ? theme().colors.onInverseSurface
              : theme().colors.primary,
        }}
      >
        Aa
      </Text>
    </View>
  );
}

export function Tree__PtiloDanmakuStudioStageState_build(props: {
  readonly scope?: Scope;
  readonly testID?: string;
} = {}): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const enabled = signal(true);
  const stylePreset = signal<PtiloDanmakuStylePreset>("TRANSLUCENT_PILL");
  const area = signal<PtiloDanmakuArea>("EDGE_BANDS");
  const emitCount = signal(0);
  const lastEvent = signal("就绪 · 可发射测试弹幕预览");

  return (
    <View
      testID={props.testID ?? "ptilo_settings_danmaku_studio_stage"}
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, minWidth: 0 }}>
        <View style={{ flex: 1, flexShrink: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 8 }}>
          <SettingsGlyph name="subtitles" size={16} color={theme().colors.primary} />
          <View style={{ flex: 1, flexShrink: 1, minWidth: 0 }}>
            <Text style={{ fontSize: 15, fontWeight: "700", color: theme().colors.onSurface, flexShrink: 1 }}>
              弹幕样式、区域与过滤工坊
            </Text>
            <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
              {lastEvent()}
            </Text>
          </View>
        </View>
        <Switch
          accessibilityLabel="启用弹幕预览"
          accessibilityState={{ checked: enabled() }}
          checked={enabled()}
          onChange={(v: boolean) => enabled.set(v)}
        />
      </View>

      <View
        style={{
          height: 112,
          borderRadius: 16,
          padding: 10,
          backgroundColor: theme().colors.primaryContainer,
          justifyContent: "space-between",
          opacity: enabled() ? 1 : 0.45,
          minWidth: 0,
        }}
      >
        <View style={{ flexDirection: "row", gap: 8, alignItems: "center", minWidth: 0 }}>
          <Tree__DanmakuStylePreview_build style={stylePreset()} />
          <View
            style={{
              paddingHorizontal: 8,
              paddingVertical: 3,
              borderRadius: 999,
              backgroundColor: theme().colors.surface,
              flexShrink: 1,
              minWidth: 0,
            }}
          >
            <Text style={{ fontSize: 11, color: theme().colors.onSurface, flexShrink: 1 }}>
              {emitCount() > 0 ? `测试弹幕 #${emitCount()} · 实时生效` : "光影层次太细腻了！"}
            </Text>
          </View>
        </View>
        <Text style={{ fontSize: 10, color: theme().colors.onPrimaryContainer, flexShrink: 1 }}>
          {`区域：${DANMAKU_AREA_LABELS[area()]} · 样式：${DANMAKU_STYLE_LABELS[stylePreset()]}`}
        </Text>
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {([
          ["OUTLINED_TEXT", DANMAKU_STYLE_LABELS.OUTLINED_TEXT],
          ["TRANSLUCENT_PILL", DANMAKU_STYLE_LABELS.TRANSLUCENT_PILL],
          ["COMPACT_CARD", DANMAKU_STYLE_LABELS.COMPACT_CARD],
        ] as const).map(([key, label]) => (
          <Button
            variant={stylePreset() === key ? "filled" : "outlined"}
            size="extraSmall"
            shape="round"
            accessibilityLabel={`选择弹幕样式：${label}`}
            accessibilityState={{ selected: stylePreset() === key }}
            onPress={() => stylePreset.set(key)}
          >
            {label}
          </Button>
        ))}
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {([
          ["TOP_QUARTER", DANMAKU_AREA_LABELS.TOP_QUARTER],
          ["TOP_HALF", DANMAKU_AREA_LABELS.TOP_HALF],
          ["EDGE_BANDS", DANMAKU_AREA_LABELS.EDGE_BANDS],
          ["FULL", DANMAKU_AREA_LABELS.FULL],
        ] as const).map(([key, label]) => (
          <Button
            variant={area() === key ? "tonal" : "outlined"}
            size="extraSmall"
            shape="round"
            accessibilityLabel={`选择弹幕区域：${label}`}
            accessibilityState={{ selected: area() === key }}
            onPress={() => area.set(key)}
          >
            {label}
          </Button>
        ))}
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        <Button
          variant="tonal"
          size="extraSmall"
          shape="round"
          accessibilityLabel="发射测试弹幕"
          onPress={() => {
            const next = emitCount() + 1;
            emitCount.set(next);
            lastEvent.set(`已发射测试弹幕 #${next}`);
          }}
        >
          发射测试弹幕
        </Button>
        <Button
          variant="outlined"
          size="extraSmall"
          shape="round"
          accessibilityLabel="注入垃圾评论并测试拦截"
          onPress={() => lastEvent.set("已注入 3 条空/垃圾评论并完成拦截")}
        >
          注入垃圾评论
        </Button>
      </View>
    </View>
  );
}

export function Tree__PtiloExpressiveShapeStageState_build_surfacePreview(props: {
  readonly scope?: Scope;
  readonly label?: string;
  readonly icon?: string;
  readonly active?: boolean;
  readonly morphEnabled?: boolean;
} = {}): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const active = props.active ?? true;
  const morph = props.morphEnabled ?? true;

  return (
    <View
      accessibilityLabel={`${props.label ?? "表面"}形状预览${active ? "（已启用）" : "（未启用）"}`}
      style={{ alignItems: "center", rowGap: 4, flexShrink: 1 }}
    >
      <View
        style={{
          width: 44,
          height: 44,
          borderRadius: active && morph ? 18 : 12,
          backgroundColor: active
            ? theme().colors.primaryContainer
            : theme().colors.surfaceContainerHighest,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <SettingsGlyph
          name={props.icon ?? "interests"}
          size={18}
          color={active ? theme().colors.onPrimaryContainer : theme().colors.onSurfaceVariant}
        />
      </View>
      <Text
        style={{
          fontSize: 10,
          fontWeight: active ? "700" : "500",
          color: active ? theme().colors.primary : theme().colors.onSurfaceVariant,
          flexShrink: 1,
        }}
      >
        {props.label ?? "表面"}
      </Text>
    </View>
  );
}

export function Tree__PtiloExpressiveShapeStageState_build(props: {
  readonly scope?: Scope;
  readonly testID?: string;
} = {}): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const presets = [
    ["COOKIE_12_SIDED", SHAPE_PRESET_LABELS.COOKIE_12_SIDED],
    ["COOKIE_9_SIDED", SHAPE_PRESET_LABELS.COOKIE_9_SIDED],
    ["CLOVER_4_LEAF", SHAPE_PRESET_LABELS.CLOVER_4_LEAF],
    ["SUNNY", SHAPE_PRESET_LABELS.SUNNY],
    ["FLOWER", SHAPE_PRESET_LABELS.FLOWER],
    ["SOFT_BURST", SHAPE_PRESET_LABELS.SOFT_BURST],
  ] as const;
  const activePreset = signal<string>("COOKIE_12_SIDED");
  const morphEnabled = signal(true);

  return (
    <View
      testID={props.testID ?? "ptilo_settings_expressive_shape_stage"}
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, minWidth: 0 }}>
        <View style={{ flex: 1, flexShrink: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 8 }}>
          <SettingsGlyph name="interests" size={16} color={theme().colors.primary} />
          <View style={{ flex: 1, flexShrink: 1, minWidth: 0 }}>
            <Text style={{ fontSize: 15, fontWeight: "700", color: theme().colors.onSurface, flexShrink: 1 }}>
              Expressive 几何形状作用域与形变工坊
            </Text>
            <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
              {`当前预设：${SHAPE_PRESET_LABELS[activePreset()] ?? activePreset()}`}
            </Text>
          </View>
        </View>
        <Switch
          accessibilityLabel="启用几何形状形变"
          accessibilityState={{ checked: morphEnabled() }}
          checked={morphEnabled()}
          onChange={(v: boolean) => morphEnabled.set(v)}
        />
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-around", gap: 8 }}>
        <Tree__PtiloExpressiveShapeStageState_build_surfacePreview label="头像" icon="person" active morphEnabled={morphEnabled()} />
        <Tree__PtiloExpressiveShapeStageState_build_surfacePreview label="主视觉" icon="auto_awesome" active morphEnabled={morphEnabled()} />
        <Tree__PtiloExpressiveShapeStageState_build_surfacePreview label="空态" icon="inbox" active morphEnabled={morphEnabled()} />
        <Tree__PtiloExpressiveShapeStageState_build_surfacePreview label="徽章" icon="verified" active morphEnabled={morphEnabled()} />
        <Tree__PtiloExpressiveShapeStageState_build_surfacePreview label="媒体" icon="image" active morphEnabled={morphEnabled()} />
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {presets.map(([id, label]) => (
          <Button
            variant={activePreset() === id ? "filled" : "outlined"}
            size="extraSmall"
            shape="round"
            accessibilityLabel={`选择几何形状预设：${label}`}
            accessibilityState={{ selected: activePreset() === id }}
            onPress={() => activePreset.set(id)}
          >
            {label}
          </Button>
        ))}
      </View>
    </View>
  );
}
