/**
 * Standalone Settings Dynamic Stage Preview Sandbox (`SettingsStagePreviewShowcase`).
 *
 * Prepared for Neon's dynamic-stage work: validates the 3-mode stage switcher
 * (`引线 / 画布 / 列表`), live `VenireExpressiveThemeProvider` palette switching,
 * press-coordinated `VenireSettingsToggleList`, and `nsh-m3@0.3.3` `ButtonGroup` /
 * `Card` / `Badge` without modifying `App.tsx` or any shared theme/index files.
 */

import { accentColor, Canvas, mount, Scroll, signal, Text, View } from "nsh";
import { Badge, ButtonGroup, ButtonGroupItem, Card } from "nsh-m3";
import {
  VENIRE_PALETTE_PRESETS,
  VenireExpressiveThemeProvider,
  useVenireExpressiveTheme,
  type VenirePalettePreset,
} from "../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  VenireSettingsToggleList,
  type VenireSettingToggleItem,
} from "../packages/venire-ui/src/components/expressive/VenireSettingsToggleList";
import { VenireGlyph } from "../packages/venire-ui/src/components/icons/VenireGlyph";

export type StagePreviewMode = "callout" | "canvas" | "list";

const SHOWCASE_PRESETS: readonly VenirePalettePreset[] = [
  "ptiloSage",
  "fuyunjian",
  "rossiCrimson",
  "energy",
  "system",
];

function hexWithAlpha(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return hex;
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Curved Bezier leader lines shown only in `callout` (引线) mode. */
function StageCalloutLines(props: {
  readonly visible: () => boolean;
  readonly primary: () => string;
  readonly tertiary: () => string;
  readonly secondary: () => string;
}) {
  return (
    <Canvas
      class="absolute inset-0"
      style={{ pointerEvents: "none" }}
      draw={(cx, sz) => {
        if (!props.visible() || sz.width < 460 || sz.height < 180) return;
        const w = sz.width;
        const h = sz.height;
        const x0 = w * 0.49;
        const x1 = w * 0.525;
        const routes: readonly { y0: number; y1: number; color: string }[] = [
          { y0: h * 0.22, y1: h * 0.16, color: props.primary() },
          { y0: h * 0.46, y1: h * 0.44, color: props.tertiary() },
          { y0: h * 0.72, y1: h * 0.72, color: props.secondary() },
        ];
        for (const r of routes) {
          cx.save();
          cx.strokeStyle = hexWithAlpha(r.color, 0.76);
          cx.lineWidth = 1.6;
          cx.beginPath();
          cx.moveTo(x0, r.y0);
          cx.bezierCurveTo(
            x0 + (x1 - x0) * 0.55,
            r.y0,
            x1 - (x1 - x0) * 0.45,
            r.y1,
            x1,
            r.y1,
          );
          cx.stroke();
          cx.fillStyle = r.color;
          cx.beginPath();
          cx.arc(x0, r.y0, 3.2, 0, Math.PI * 2);
          cx.fill();
          cx.beginPath();
          cx.arc(x1, r.y1, 3.2, 0, Math.PI * 2);
          cx.fill();
          cx.restore();
        }
      }}
    />
  );
}

interface StageShowcaseInnerProps {
  readonly preset: () => VenirePalettePreset;
  readonly onSelectPreset: (next: VenirePalettePreset) => void;
  readonly isDark: () => boolean;
  readonly onToggleDark: () => void;
  readonly amoled: () => boolean;
  readonly onToggleAmoled: () => void;
}

function StageShowcaseInner(props: StageShowcaseInnerProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;

  const mode = signal<StagePreviewMode>("callout");
  const showOverlayBadge = signal(true);
  const shapeMorphEnabled = signal(true);
  const danmakuFilter = signal(true);
  const highRefresh = signal(true);

  const toggleItems = (): readonly VenireSettingToggleItem[] => [
    {
      id: "overlay-badge",
      title: "画框角标与叠层信息",
      description: "实时联动左侧预览舞台中的 3P / AI 角标显示",
      leading: (
        <VenireGlyph name="dashboard" size={16} color={() => c().primary} />
      ),
      value: showOverlayBadge(),
      onChange: (next) => showOverlayBadge.set(next),
    },
    {
      id: "shape-morph",
      title: "MD3E 形状形变动效",
      description: "按下设置项时联动邻项圆角 16dp / 12dp / 4dp 过渡",
      leading: (
        <VenireGlyph name="sparkle" size={16} color={() => c().tertiary} />
      ),
      value: shapeMorphEnabled(),
      onChange: (next) => shapeMorphEnabled.set(next),
    },
    {
      id: "danmaku-filter",
      title: "弹幕与非文字评论过滤",
      description: "自动折叠低质量噪声评论，保持详情阅读舞台干净",
      leading: (
        <VenireGlyph name="comment" size={16} color={() => c().secondary} />
      ),
      value: danmakuFilter(),
      onChange: (next) => danmakuFilter.set(next),
    },
    {
      id: "high-refresh",
      title: "120 Hz 高帧率舞台",
      description: "开启后优先使用流畅弹簧节奏渲染动态舞台切换",
      leading: (
        <VenireGlyph name="speed" size={16} color={() => c().primary} />
      ),
      value: highRefresh(),
      onChange: (next) => highRefresh.set(next),
    },
  ];

  const renderLiveStageCard = () => (
    <Card variant="filled" radius={20} containerColor="surfaceContainer">
      <View
        testID="stage-preview-card"
        style={{
          padding: 16,
          rowGap: 12,
          borderRadius: 20,
          borderWidth: 1,
          borderColor: hexWithAlpha(c().primary, theme().isDark ? 0.34 : 0.24),
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
            <VenireGlyph name="palette" size={16} color={() => c().primary} />
            <Text style={{ fontSize: 13.5, fontWeight: "800", color: c().onSurface }}>
              实时动态舞台预览
            </Text>
          </View>
          <Badge
            inline
            label={highRefresh() ? "120 Hz" : "60 Hz"}
            containerColor="primaryContainer"
            contentColor="onPrimaryContainer"
          />
        </View>

        <View
          style={{
            height: 168,
            borderRadius: shapeMorphEnabled() ? 20 : 10,
            backgroundColor: c().surfaceContainerHigh,
            borderWidth: 1,
            borderColor: hexWithAlpha(c().primary, 0.35),
            padding: 14,
            justifyContent: "space-between",
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <View
              style={{
                paddingHorizontal: 10,
                paddingVertical: 4,
                borderRadius: 999,
                backgroundColor: hexWithAlpha(c().surface, 0.72),
              }}
            >
              <Text style={{ fontSize: 10.5, fontWeight: "700", color: c().onSurfaceVariant }}>
                {`${VENIRE_PALETTE_PRESETS[props.preset()].label} · ${theme().seed}`}
              </Text>
            </View>
            {showOverlayBadge() ? (
              <View style={{ flexDirection: "row", columnGap: 6 }}>
                <Badge
                  inline
                  label="3P"
                  containerColor="secondaryContainer"
                  contentColor="onSecondaryContainer"
                />
                <Badge
                  inline
                  label="AI"
                  containerColor="tertiaryContainer"
                  contentColor="onTertiaryContainer"
                />
              </View>
            ) : null}
          </View>

          <View style={{ rowGap: 4 }}>
            <Text style={{ fontSize: 16, fontWeight: "800", color: c().onSurface }}>
              夏夜星轨与海风
            </Text>
            <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant }}>
              {danmakuFilter()
                ? "已过滤噪声评论 · 动态主题色实时同步"
                : "显示全部弹幕 · 动态主题色实时同步"}
            </Text>
          </View>

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <View style={{ flexDirection: "row", columnGap: 6 }}>
              <View
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: 999,
                  backgroundColor: c().primary,
                }}
              />
              <View
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: 999,
                  backgroundColor: c().secondary,
                }}
              />
              <View
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: 999,
                  backgroundColor: c().tertiary,
                }}
              />
            </View>
            <Badge
              inline
              label={
                mode() === "callout"
                  ? "引线模式"
                  : mode() === "canvas"
                    ? "画布模式"
                    : "列表模式"
              }
              containerColor="primaryContainer"
              contentColor="onPrimaryContainer"
            />
          </View>
        </View>
      </View>
    </Card>
  );

  const renderToggleStageCard = () => (
    <Card variant="filled" radius={20} containerColor="surfaceContainer">
      <View style={{ padding: 14, rowGap: 10 }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Text style={{ fontSize: 13.5, fontWeight: "800", color: c().onSurface }}>
            分段设置控制列表
          </Text>
          <Badge
            inline
            label={`${toggleItems().filter((i) => i.value).length}/${toggleItems().length} 开启`}
            containerColor="secondaryContainer"
            contentColor="onSecondaryContainer"
          />
        </View>
        <VenireSettingsToggleList
          testID="stage-showcase-toggle-list"
          items={toggleItems()}
        />
      </View>
    </Card>
  );

  return (
    <View
      testID="settings-stage-preview-showcase"
      style={{ flex: 1, backgroundColor: c().surface }}
    >
      <Scroll class="flex-1">
        <View style={{ padding: 20, rowGap: 16 }}>
          {/* Header + 3-mode stage switcher */}
          <Card variant="filled" radius={22} containerColor="surfaceContainerLow">
            <View style={{ padding: 16, rowGap: 12 }}>
              <View
                style={{
                  flexDirection: "row",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 10,
                }}
              >
                <View style={{ rowGap: 2 }}>
                  <Text style={{ fontSize: 20, fontWeight: "800", color: c().onSurface }}>
                    设置动态舞台验证沙盒
                  </Text>
                  <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>
                    VenireExpressiveThemeProvider · VenireSettingsToggleList · nsh-m3@0.3.3
                  </Text>
                </View>

                <ButtonGroup variant="connected" size="small">
                  <ButtonGroupItem
                    testID="stage-mode-callout"
                    label="引线"
                    selected={mode() === "callout"}
                    onPress={() => mode.set("callout")}
                  />
                  <ButtonGroupItem
                    testID="stage-mode-canvas"
                    label="画布"
                    selected={mode() === "canvas"}
                    onPress={() => mode.set("canvas")}
                  />
                  <ButtonGroupItem
                    testID="stage-mode-list"
                    label="列表"
                    selected={mode() === "list"}
                    onPress={() => mode.set("list")}
                  />
                </ButtonGroup>
              </View>

              {/* Live theme palette & brightness controls */}
              <View
                style={{
                  flexDirection: "row",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 10,
                }}
              >
                <ButtonGroup variant="connected" size="extraSmall">
                  {SHOWCASE_PRESETS.map((id) => (
                    <ButtonGroupItem
                      testID={`stage-preset-${id}`}
                      label={VENIRE_PALETTE_PRESETS[id].label}
                      selected={props.preset() === id}
                      onPress={() => props.onSelectPreset(id)}
                    />
                  ))}
                </ButtonGroup>

                <ButtonGroup variant="connected" size="extraSmall">
                  <ButtonGroupItem
                    testID="stage-brightness-toggle"
                    label={props.isDark() ? "深色" : "浅色"}
                    selected={props.isDark()}
                    onPress={props.onToggleDark}
                  />
                  <ButtonGroupItem
                    testID="stage-amoled-toggle"
                    label="AMOLED 纯黑"
                    selected={props.amoled()}
                    onPress={props.onToggleAmoled}
                  />
                </ButtonGroup>
              </View>
            </View>
          </Card>

          {/* 3-mode dynamic stage body */}
          {mode() === "list" ? (
            <View testID="stage-layout-list" style={{ rowGap: 14 }}>
              {renderLiveStageCard()}
              {renderToggleStageCard()}
            </View>
          ) : (
            <View
              testID={mode() === "callout" ? "stage-layout-callout" : "stage-layout-canvas"}
              style={{
                position: "relative",
                flexDirection: "row",
                alignItems: "flex-start",
                columnGap: 32,
              }}
            >
              <View style={{ flex: 1 }}>{renderLiveStageCard()}</View>
              <View style={{ flex: 1 }}>{renderToggleStageCard()}</View>
              <StageCalloutLines
                visible={() => mode() === "callout"}
                primary={() => c().primary}
                tertiary={() => c().tertiary}
                secondary={() => c().secondary}
              />
            </View>
          )}
        </View>
      </Scroll>
    </View>
  );
}

export function SettingsStagePreviewShowcase() {
  const preset = signal<VenirePalettePreset>("ptiloSage");
  const isDark = signal(true);
  const amoled = signal(false);

  // Read system accent reactively so the "system" preset tracks OS changes live.
  const systemAccentLabel = () => accentColor();

  return (
    <VenireExpressiveThemeProvider
      preset={preset()}
      amoledBlack={amoled()}
      appearanceOverride={isDark() ? "dark" : "light"}
      containerColor="surface"
    >
      <View
        accessibilityLabel={`设置舞台验证沙盒 (${systemAccentLabel() ?? "default"})`}
        style={{ flex: 1 }}
      >
        <StageShowcaseInner
          preset={preset}
          onSelectPreset={(next) => preset.set(next)}
          isDark={isDark}
          onToggleDark={() => isDark.set(!isDark())}
          amoled={amoled}
          onToggleAmoled={() => amoled.set(!amoled())}
        />
      </View>
    </VenireExpressiveThemeProvider>
  );
}

mount(SettingsStagePreviewShowcase);
