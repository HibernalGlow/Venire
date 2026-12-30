/**
 * Flutter -> NSH 1:1 parity implementations for Energy widget group B:
 * - `energy_thinking_morph.dart` (`VenireEnergyThinkingMorph`, re-exported)
 * - `energy_region_scan.dart` (`VenireEnergyRegionScan`, re-exported)
 * - `energy_voice_beacon.dart` (`VenireEnergyVoiceBeacon`, re-exported)
 * - `energy_theme_style_switcher.dart` (`VenireThemeStyleOption`, `VenireThemeStyleSwitcherCard`)
 * - `energy_playground_view.dart` (`VenireEnergyPlaygroundView`)
 */

import { Canvas, Pressable, ScrollView, signal, Text, View, type JSX } from "nsh";
import { Badge, Button, Slider, Switch } from "nsh-m3";
import {
  VENIRE_ENERGY_ACCENT_FAMILIES,
  VENIRE_ENERGY_ACCENT_PALETTES,
  VenireEnergyOverlapBadge,
  VenireEnergyOverlapLab,
} from "../expressive/VenireEnergyDecorators";
import { VenireEnergyHeaderHorizon } from "./VenireEnergyHeaderHorizon";
import { hexToRgba } from "./energy_math";
import {
  ENERGY_TOKENS,
  resolveEnergyColors,
  VenireEnergyRegionScan,
  VenireEnergyThinkingMorph,
  VenireEnergyVoiceBeacon,
  type VenireEnergyScene,
  type VenireEnergyState,
} from "./energy_widgets_b_canvas_parity";

export * from "./energy_widgets_b_canvas_parity";

// 4. energy_theme_style_switcher.dart — VenireThemeStyleOption & VenireThemeStyleSwitcherCard

export interface VenireThemeStyleOption<T> {
  readonly value: T;
  readonly label: string;
  readonly description: string;
  readonly icon?: string;
  readonly isEnergy?: boolean;
}

export interface VenireThemeStyleSwitcherCardProps<T> {
  readonly selected: T;
  readonly options: readonly VenireThemeStyleOption<T>[];
  readonly onSelected: (value: T) => void;
  readonly title?: string;
  readonly subtitle?: string;
  readonly showPlaygroundButton?: boolean;
  readonly playgroundButtonKey?: string;
  readonly playgroundButtonLabel?: string;
  readonly onOpenPlayground?: () => void;
  readonly onToggleBrightnessInPlayground?: () => void;
  readonly onToggleStyleInPlayground?: () => void;
  readonly wrapInCard?: boolean;
  readonly isDark?: boolean;
}

function VenireThemeStyleSwitcherCardImpl<T>(props: VenireThemeStyleSwitcherCardProps<T>): JSX.Element {
  const isDark = props.isDark !== false;
  const colors = resolveEnergyColors(isDark);
  const title = props.title ?? "界面设计风格（Expressive / EnergyUI）";
  const subtitle = props.subtitle ?? "在原版动态配色风格与固定官方配色的 Venire EnergyUI 之间切换";
  const showPlaygroundButton = props.showPlaygroundButton ?? true;
  const playgroundButtonLabel = props.playgroundButtonLabel ?? "打开内置 EnergyUI 光学实验台 (Playground)";
  const wrapInCard = props.wrapInCard ?? true;

  const active = props.options.find((opt) => opt.value === props.selected) ?? props.options[0];
  const isEnergyActive = Boolean(active?.isEnergy);
  const inlinePlaygroundOpen = signal(false);

  const body = (
    <View style={{ flexDirection: "column", gap: 12, minWidth: 0 }}>
      {title.length > 0 ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, minWidth: 0 }}>
          {isEnergyActive ? (
            <VenireEnergyOverlapBadge family="blue" size={28} isDark={isDark} accessibilityLabel="EnergyUI 主题徽标" />
          ) : null}
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <Text style={{ fontSize: 14, fontWeight: "800", color: isEnergyActive ? colors.onSurface : colors.accentPrimary }}>
              {title}
            </Text>
            {subtitle.length > 0 ? (
              <Text style={{ fontSize: 12, color: colors.onSurfaceVariant }}>{subtitle}</Text>
            ) : null}
          </View>
        </View>
      ) : null}

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {props.options.map((opt) => {
          const isSelected = opt.value === props.selected;
          return (
            <Pressable
              role="button"
              accessibilityLabel={`切换设计风格：${opt.label}`}
              accessibilityState={{ selected: isSelected }}
              onPress={() => props.onSelected(opt.value)}
              style={{
                paddingHorizontal: 14,
                paddingVertical: 8,
                borderRadius: 999,
                backgroundColor: isSelected ? colors.primary : colors.surfaceLow,
                borderWidth: 1,
                borderColor: isSelected ? colors.primary : colors.border,
              }}
            >
              <Text style={{ fontSize: 12.5, fontWeight: isSelected ? "700" : "500", color: isSelected ? "#FFFFFF" : colors.onSurface }}>
                {opt.icon ? `${opt.icon} ${opt.label}` : opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {active && active.description.length > 0 ? (
        <Text style={{ fontSize: 12, color: colors.onSurfaceVariant }}>{active.description}</Text>
      ) : null}

      {isEnergyActive ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
          {VENIRE_ENERGY_ACCENT_FAMILIES.map((family) => {
            const pal = VENIRE_ENERGY_ACCENT_PALETTES[family];
            return (
              <View
                accessibilityElementsHidden
                style={{ width: 18, height: 8, borderRadius: 999, backgroundColor: pal.midColor }}
              />
            );
          })}
          <Text style={{ fontSize: 11, fontWeight: "600", color: colors.onSurfaceVariant }}>
            4 官方主色 + 2 辅色多色能量家族
          </Text>
        </View>
      ) : null}

      {showPlaygroundButton ? (
        <View style={{ alignSelf: "flex-start" }}>
          <Button
            testID={props.playgroundButtonKey ?? "energy_playground_open_btn"}
            variant="outlined"
            size="small"
            shape="round"
            label={playgroundButtonLabel}
            accessibilityLabel={playgroundButtonLabel}
            accessibilityState={{ expanded: inlinePlaygroundOpen() }}
            onPress={() => {
              if (props.onOpenPlayground) props.onOpenPlayground();
              else inlinePlaygroundOpen.update((v) => !v);
            }}
          />
        </View>
      ) : null}

      {!props.onOpenPlayground && inlinePlaygroundOpen() ? (
        <View style={{ marginTop: 6, borderRadius: 20, borderWidth: 1, borderColor: colors.border, overflow: "hidden" }}>
          <VenireEnergyPlaygroundView
            brightness={isDark ? "dark" : "light"}
            isEnergyStyle={isEnergyActive}
            onToggleBrightness={props.onToggleBrightnessInPlayground}
            onToggleThemeStyle={props.onToggleStyleInPlayground}
          />
        </View>
      ) : null}
    </View>
  );

  if (!wrapInCard) {
    return <View style={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 16 }}>{body}</View>;
  }
  return (
    <View style={{ padding: 16, borderRadius: 20, backgroundColor: colors.surfaceContainer, borderWidth: 1, borderColor: colors.border }}>
      {body}
    </View>
  );
}

export const VenireThemeStyleSwitcherCard = Object.assign(VenireThemeStyleSwitcherCardImpl, {
  standard(props: Omit<VenireThemeStyleSwitcherCardProps<string>, "selected" | "options"> & {
    readonly activeThemePackId: string;
    readonly expressiveDescription?: string;
    readonly energyDescription?: string;
  }): JSX.Element {
    const expressiveDesc =
      props.expressiveDescription ?? "当前：Material 3 Expressive（原版表现力色板、动态取色、超椭圆形状与物理弹簧动效）";
    const energyDesc =
      props.energyDescription ?? "当前：Venire EnergyUI（固定官方配色，不接受动态取色；纯中性灰度基底 + 中性墨色常规控件 + 官方四色多色导航）";
    return VenireThemeStyleSwitcherCardImpl<string>({
      selected: props.activeThemePackId,
      onSelected: props.onSelected,
      title: props.title,
      subtitle: props.subtitle,
      showPlaygroundButton: props.showPlaygroundButton,
      playgroundButtonKey: props.playgroundButtonKey,
      playgroundButtonLabel: props.playgroundButtonLabel,
      onOpenPlayground: props.onOpenPlayground,
      onToggleBrightnessInPlayground: props.onToggleBrightnessInPlayground,
      onToggleStyleInPlayground: props.onToggleStyleInPlayground,
      wrapInCard: props.wrapInCard,
      isDark: props.isDark,
      options: [
        { value: "expressive", label: "Material 3 Expressive", icon: "🎨", description: expressiveDesc },
        { value: "energy", label: "Venire EnergyUI", icon: "✦", description: energyDesc, isEnergy: true },
      ],
    });
  },
});

// 5. energy_playground_view.dart — VenireEnergyPlaygroundView

const PLAYGROUND_SCENES: readonly (readonly [VenireEnergyScene, string, string])[] = [
  ["spectrumShiftRibbon", "1. Spectrum Shift", "全光谱锐利光脊"],
  ["concentratedBlueHorizon", "2. Blue Horizon", "集中蓝白语音前沿"],
  ["radialVoiceBeacon", "3. Voice Beacon", "三层径向语音弧+棱镜边"],
  ["borealisNavyDome", "4. Borealis Dome", "深蓝夜空紫蓝穹顶"],
  ["thinkingMorphPolygons", "5. M3E Thinking", "清晰多边形思考变形"],
  ["recededRest", "6. Receded Rest", "完成即退场归还内容"],
];

export interface VenireEnergyPlaygroundViewProps {
  readonly brightness: "light" | "dark";
  readonly onToggleBrightness?: () => void;
  readonly isEnergyStyle?: boolean;
  readonly onToggleThemeStyle?: () => void;
  readonly trailingAction?: JSX.Element;
  readonly animate?: boolean;
  readonly testID?: string;
}

export function VenireEnergyPlaygroundView(props: VenireEnergyPlaygroundViewProps): JSX.Element {
  const isDark = props.brightness === "dark";
  const isEnergyStyle = props.isEnergyStyle ?? true;
  const colors = resolveEnergyColors(isDark);

  const scene = signal<VenireEnergyScene>("spectrumShiftRibbon");
  const intensity = signal(0.85);
  const lowPower = signal(false);
  const aiMode = signal(true);
  const hueShiftEnabled = signal(true);
  const monochromeIcons = signal(false);
  const aiState = signal<VenireEnergyState>("thinking");

  const activeAi = () => aiState() !== "completed";

  const drawStage = (ctx: any, dim: { width: number; height: number }) => {
    const w = dim.width;
    const h = dim.height;
    if (w <= 0 || h <= 0) return;

    ctx.fillStyle = ENERGY_TOKENS.darkCanvas;
    ctx.fillRect(0, 0, w, h);
    const activeScene = scene();
    if (activeScene === "recededRest") return;

    const power = Math.max(0.2, Math.min(1.4, intensity()));
    const alpha = Math.min(1, 0.72 * power);
    const grad = ctx.createLinearGradient(0, h, w, 0);
    if (activeScene === "borealisNavyDome") {
      grad.addColorStop(0, hexToRgba("#1A2968", alpha));
      grad.addColorStop(0.55, hexToRgba(ENERGY_TOKENS.blueHighlight, alpha * 0.6));
      grad.addColorStop(1, "rgba(0,0,0,0)");
    } else if (activeScene === "thinkingMorphPolygons") {
      grad.addColorStop(0, hexToRgba("#8C7DFF", alpha * 0.75));
      grad.addColorStop(0.5, hexToRgba("#22D48A", alpha * 0.65));
      grad.addColorStop(1, hexToRgba("#FF7A42", alpha * 0.55));
    } else {
      grad.addColorStop(0, hexToRgba(ENERGY_TOKENS.blueBase, alpha));
      grad.addColorStop(0.42, hexToRgba(ENERGY_TOKENS.blueHighlight, alpha * 0.72));
      grad.addColorStop(0.74, hexToRgba(ENERGY_TOKENS.redHighlight, alpha * 0.45));
      grad.addColorStop(1, "rgba(0,0,0,0)");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  };

  return (
    <View testID={props.testID ?? "venire_energy_playground_view"} style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ paddingHorizontal: 18, paddingVertical: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flex: 1, minWidth: 0 }}>
          <VenireEnergyOverlapBadge family="blue" size={28} isDark={isDark} accessibilityLabel="光学实验台徽标" />
          <Text style={{ fontSize: 16, fontWeight: "700", color: colors.onSurface, flexShrink: 1 }}>
            Venire EnergyUI · 内置光学实验台
          </Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          {props.onToggleThemeStyle ? (
            <Button
              testID="energy_playground_toggle_style"
              variant="outlined"
              size="extraSmall"
              shape="round"
              label={isEnergyStyle ? "当前：EnergyUI" : "当前：Expressive"}
              accessibilityLabel="切换当前设计风格"
              accessibilityState={{ selected: isEnergyStyle }}
              onPress={props.onToggleThemeStyle}
            />
          ) : null}
          {props.trailingAction ?? null}
          {props.onToggleBrightness ? (
            <Button
              testID="energy_playground_toggle_brightness"
              variant="tonal"
              size="extraSmall"
              shape="round"
              label={isDark ? "切换浅色" : "切换深色"}
              accessibilityLabel={isDark ? "切换浅色模式" : "切换深色模式"}
              accessibilityState={{ selected: isDark }}
              onPress={props.onToggleBrightness}
            />
          ) : null}
        </View>
      </View>

      <VenireEnergyHeaderHorizon height={2.5} isDark={() => isDark} accessibilityLabel="光学实验台地平线光带" />

      <ScrollView style={{ flex: 1 }}>
        <View style={{ padding: 20, gap: 18, maxWidth: 1180, width: "100%", alignSelf: "center" }}>
          <View style={{ position: "relative", height: 220, borderRadius: 24, overflow: "hidden", borderWidth: 1, borderColor: colors.border }}>
            <Canvas class="w-full h-full" draw={drawStage} />
            <View style={{ position: "absolute", top: 12, right: 14 }}>
              <Badge
                inline
                label={lowPower() ? "Canvas Fallback · low power" : scene() === "recededRest" ? "Canvas · idle" : "Canvas · live"}
                containerColor="secondaryContainer"
                contentColor="onSecondaryContainer"
              />
            </View>
          </View>

          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {PLAYGROUND_SCENES.map(([key, label, desc]) => {
              const selected = scene() === key;
              return (
                <Pressable
                  role="button"
                  accessibilityLabel={`选择场景：${label} ${desc}`}
                  accessibilityState={{ selected }}
                  onPress={() => scene.set(key)}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 7,
                    borderRadius: 999,
                    backgroundColor: selected ? colors.primary : colors.surfaceLow,
                    borderWidth: 1,
                    borderColor: selected ? colors.primary : colors.border,
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: selected ? "700" : "500", color: selected ? "#FFFFFF" : colors.onSurface }}>
                    {`${label} · ${desc}`}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={{ padding: 14, borderRadius: 18, backgroundColor: colors.surfaceLow, borderWidth: 1, borderColor: colors.border, flexDirection: "row", alignItems: "center", gap: 12 }}>
            <Text style={{ fontSize: 12.5, fontWeight: "600", color: colors.onSurface }}>
              {`Intensity ${Math.round(intensity() * 100)}%`}
            </Text>
            <View style={{ flex: 1 }}>
              <Slider
                value={intensity()}
                min={0.2}
                max={1.4}
                accessibilityLabel="调节光学强度"
                onValueChange={(v: number) => intensity.set(Math.max(0.2, Math.min(1.4, v)))}
              />
            </View>
            <Text style={{ fontSize: 12, color: colors.onSurfaceVariant }}>Low Power</Text>
            <Switch
              checked={lowPower()}
              accessibilityLabel="切换低功耗回退模式"
              accessibilityState={{ checked: lowPower() }}
              onChange={(e) => lowPower.set(e.checked)}
            />
          </View>

          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
            <Text style={{ fontSize: 14, fontWeight: "700", color: colors.onSurface }}>
              AI 触点组件 · 有机思考变形 × 径向语音弧 × 局部光刃扫描
            </Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Text style={{ fontSize: 12, color: colors.onSurfaceVariant }}>
                {activeAi() ? "激活态（Thinking）" : "完成退场（Receded）"}
              </Text>
              <Switch
                checked={activeAi()}
                accessibilityLabel="切换 AI 激活与退场状态"
                accessibilityState={{ checked: activeAi() }}
                onChange={(e) => aiState.set(e.checked ? "thinking" : "completed")}
              />
            </View>
          </View>

          <View style={{ padding: 14, borderRadius: 20, backgroundColor: colors.surfaceLow, borderWidth: 1, borderColor: colors.border, gap: 12 }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              {[0, 1, 2, 3, 4, 5].map((p) => (
                <VenireEnergyThinkingMorph size={44} state={aiState()} animate={false} phase={p} />
              ))}
            </View>
            <VenireEnergyVoiceBeacon state={aiState()} height={92} animate={props.animate} phase={0.35} label="Voice Beacon · 三层径向语音弧" isDark={isDark} />
          </View>

          <VenireEnergyRegionScan state={aiState()} animate={props.animate} progress={0.48} borderRadius={20} isDark={isDark}>
            <View style={{ padding: 16, borderRadius: 20, backgroundColor: isDark ? "#0C1E26" : "#E6F3F0", borderWidth: 1, borderColor: colors.border, gap: 8 }}>
              <Text style={{ fontSize: 13, fontWeight: "700", color: colors.onSurface }}>Rossi OCR / Ptilo 局部光刃扫描</Text>
              <Text style={{ fontSize: 12, color: colors.onSurfaceVariant }}>
                锐利前沿光刃 + 指数扩散尾迹 + 四角聚焦框；识别完成即在 480ms 内彻底退场归还画面内容。
              </Text>
            </View>
          </VenireEnergyRegionScan>

          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Text style={{ fontSize: 14, fontWeight: "700", color: colors.onSurface }}>Hue-Shifting 色柱 &「1 + 1 = 3」透明交叠</Text>
            <Switch
              checked={hueShiftEnabled()}
              accessibilityLabel="切换色相偏移演示"
              accessibilityState={{ checked: hueShiftEnabled() }}
              onChange={(e) => hueShiftEnabled.set(e.checked)}
            />
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-evenly", padding: 16, borderRadius: 20, backgroundColor: "#000000", borderWidth: 1, borderColor: "#202227" }}>
            {([
              ["Blue", ENERGY_TOKENS.blueBase, ENERGY_TOKENS.blueHighlight, "#98C2FF"],
              ["Red", ENERGY_TOKENS.redBase, ENERGY_TOKENS.redHighlight, "#FFA39E"],
              ["Yellow", ENERGY_TOKENS.yellowBase, ENERGY_TOKENS.yellowHighlight, "#FFF0A6"],
              ["Green", ENERGY_TOKENS.greenBase, ENERGY_TOKENS.greenHighlight, "#99E8BC"],
            ] as const).map(([label, top, shifted, flat]) => {
              const bottom = hueShiftEnabled() ? shifted : flat;
              return (
                <View style={{ alignItems: "center", gap: 6 }}>
                  <View style={{ width: 52, height: 84, borderRadius: 999, backgroundColor: top, borderWidth: 3, borderColor: bottom }} />
                  <Text style={{ fontSize: 11.5, fontWeight: "600", color: "#E2E4E9" }}>{label}</Text>
                </View>
              );
            })}
          </View>

          <VenireEnergyOverlapLab height={190} isDark={isDark} />

          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Text style={{ fontSize: 14, fontWeight: "700", color: colors.onSurface }}>单主色生物发光图标（五色家族 × 黑白轮廓校验）</Text>
            <Switch
              checked={monochromeIcons()}
              accessibilityLabel="切换黑白轮廓校验模式"
              accessibilityState={{ checked: monochromeIcons() }}
              onChange={(e) => monochromeIcons.set(e.checked)}
            />
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
            {([
              ["Rossi 阅读器", "blue"],
              ["Ptilo 图库", "red"],
              ["Venire Notes", "yellow"],
              ["Agent Sync", "green"],
              ["Venire Studio", "violet"],
            ] as const).map(([label, family]) => (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, backgroundColor: colors.surfaceLow, borderWidth: 1, borderColor: colors.border }}>
                <VenireEnergyOverlapBadge family={family} size={28} isDark={isDark} accessibilityLabel={label} />
                <Text style={{ fontSize: 12, fontWeight: "600", color: monochromeIcons() ? colors.onSurfaceVariant : colors.onSurface }}>{label}</Text>
              </View>
            ))}
          </View>
          <Button
            variant={aiMode() ? "filled" : "outlined"}
            size="small"
            shape="round"
            label={aiMode() ? "AI Mode：已开启" : "AI Mode：已关闭"}
            accessibilityLabel="切换 AI Mode 胶囊状态"
            accessibilityState={{ selected: aiMode() }}
            onPress={() => aiMode.update((v) => !v)}
          />
        </View>
      </ScrollView>
    </View>
  );
}
