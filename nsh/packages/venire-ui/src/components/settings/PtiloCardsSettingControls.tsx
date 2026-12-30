/**
 * Independent NSH adapter for `vendor/ptilo/flutter/lib/features/settings/ptilo_cards_setting_controls.dart`.
 *
 * Reuses the strictly generated `PtiloMiniBadgePill` (`PtiloMiniBadgePill.tsx`)
 * and implements all sibling leaf controls with exact Dart defaults, disabled
 * guards, clamping, and single-callback semantics.
 */
import { Canvas, Text, View } from "nsh";
import { Button, Slider } from "nsh/base";
import { Badge } from "nsh-m3";
import { PtiloMiniBadgePill, type PtiloMiniBadgePillProps } from "./PtiloMiniBadgePill";
import { SettingsGlyph, type SettingsGlyphName } from "./SettingsGlyph";
import {
  SETTINGS_FONT_SANS,
  clampNum,
  withAlpha,
  type SettingsScheme,
} from "./settings_tokens";

export { PtiloMiniBadgePill, type PtiloMiniBadgePillProps };

export type PtiloCardInfoStyle = "below" | "overlay" | "minimal";

export const DEFAULT_PTILO_CARD_INFO_STYLE: PtiloCardInfoStyle = "below";

export interface PtiloExpressiveToggleChipProps {
  readonly testID?: string;
  readonly label?: () => string | null | undefined;
  readonly selected: () => boolean;
  readonly disabled?: () => boolean;
  readonly onTap: () => void;
  readonly leading?: () => JSX.Element | null;
  readonly icon?: () => SettingsGlyphName | null | undefined;
  readonly activeColor?: () => string | null | undefined;
  readonly accentColor?: () => string | null | undefined;
  readonly accessibilityLabel?: () => string | null | undefined;
  readonly scheme: () => SettingsScheme;
}

/**
 * Port of `PtiloExpressiveToggleChip` (`ptilo_cards_setting_controls.dart:5-91`).
 * Defaults: `disabled = false`, `accent = activeColor ?? accentColor ?? scheme.primary`.
 */
export function PtiloExpressiveToggleChip(props: PtiloExpressiveToggleChipProps) {
  function accent(): string {
    return props.activeColor?.() ?? props.accentColor?.() ?? props.scheme().primary;
  }
  function labelText(): string {
    return props.label?.() ?? "";
  }
  function hasLabel(): boolean {
    return labelText().length > 0;
  }
  function isDisabled(): boolean {
    return props.disabled?.() ?? false;
  }
  function hasLeading(): boolean {
    return props.leading != null || props.icon?.() != null;
  }

  return (
    <Button
      testID={props.testID}
      disabled={isDisabled()}
      selected={props.selected()}
      accessibilityLabel={props.accessibilityLabel?.() ?? (hasLabel() ? labelText() : "切换选项")}
      accessibilityState={{ checked: props.selected(), disabled: isDisabled() }}
      onPress={() => {
        if (isDisabled()) return;
        props.onTap();
      }}
      style={{
        flexDirection: "row",
        alignItems: "center",
        alignSelf: "flex-start",
        maxWidth: "100%",
        paddingHorizontal: 8,
        paddingVertical: 4.5,
        borderRadius: props.selected() ? 14 : 999,
        borderWidth: props.selected() ? 1.3 : 1,
        borderColor: props.selected()
          ? withAlpha(accent(), 0.72)
          : withAlpha(props.scheme().outlineVariant, 0.45),
        backgroundColor: props.selected()
          ? withAlpha(accent(), 0.20)
          : withAlpha(props.scheme().surfaceContainerHighest, 0.55),
        opacity: isDisabled() ? 0.45 : 1,
      }}
    >
      <If when={props.leading != null}>
        {() => props.leading?.() ?? <View />}
      </If>
      <If when={props.leading == null && props.icon?.() != null}>
        <SettingsGlyph
          name={() => props.icon?.() ?? "sparkle"}
          size={13}
          color={() => (props.selected() ? accent() : props.scheme().onSurfaceVariant)}
        />
      </If>
      <If when={hasLeading() && hasLabel()}>
        <View style={{ width: 4 }} />
      </If>
      <If when={hasLabel()}>
        <Text
          class="line-clamp-1"
          style={{
            flexShrink: 1,
            fontFamily: SETTINGS_FONT_SANS,
            fontSize: 11,
            lineHeight: 15,
            letterSpacing: 0.4,
            fontWeight: props.selected() ? "700" : "600",
            color: props.selected() ? props.scheme().onSurface : props.scheme().onSurfaceVariant,
          }}
        >
          {labelText()}
        </Text>
      </If>
      <If when={props.selected()}>
        <View style={{ width: 4 }} />
        <SettingsGlyph name={() => "check"} size={12} color={() => accent()} />
      </If>
    </Button>
  );
}

export interface PtiloCompactSliderProps {
  readonly testID?: string;
  readonly sliderTestID?: string;
  readonly label: () => string;
  readonly valueText: () => string;
  readonly value: () => number;
  readonly min: number;
  readonly max: number;
  readonly divisions: number;
  readonly disabled?: () => boolean;
  readonly onChanged: (value: number) => void;
  readonly scheme: () => SettingsScheme;
}

/**
 * Port of `PtiloCompactSlider` (`ptilo_cards_setting_controls.dart:94-179`).
 * Clamps `value` to `[min, max]` and guards disabled / redundant callbacks.
 */
export function PtiloCompactSlider(props: PtiloCompactSliderProps) {
  function isDisabled(): boolean {
    return props.disabled?.() ?? false;
  }
  function stepSize(): number {
    if (props.divisions <= 0 || props.max <= props.min) return 0;
    return (props.max - props.min) / props.divisions;
  }

  return (
    <View
      testID={props.testID}
      style={{
        paddingHorizontal: 4,
        flexDirection: "column",
        alignItems: "stretch",
        opacity: isDisabled() ? 0.45 : 1,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text
            class="line-clamp-1"
            style={{
              flexShrink: 1,
              fontFamily: SETTINGS_FONT_SANS,
              fontSize: 11,
              lineHeight: 15,
              fontWeight: "600",
              color: props.scheme().onSurfaceVariant,
            }}
          >
            {props.label()}
          </Text>
        </View>
        <View style={{ width: 4 }} />
        <Badge
          inline
          label={props.valueText()}
          containerColor="secondaryContainer"
          contentColor="onSecondaryContainer"
        />
      </View>
      <View style={{ height: 3 }} />
      <View style={{ height: 22, justifyContent: "center" }}>
        <Slider
          testID={props.sliderTestID ?? (props.testID ? `${props.testID}_slider` : undefined)}
          value={clampNum(props.value(), props.min, props.max)}
          min={props.min}
          max={props.max}
          step={stepSize()}
          disabled={isDisabled()}
          accessibilityLabel={props.label()}
          trackStyle={{ height: 22, justifyContent: "center" }}
          indicatorStyle={{
            height: 5,
            borderRadius: 999,
            backgroundColor: props.scheme().surfaceContainerHighest,
          }}
          rangeStyle={{
            height: 5,
            borderRadius: 999,
            backgroundColor: props.scheme().primary,
          }}
          thumbStyle={{
            width: 14,
            height: 14,
            borderRadius: 7,
            backgroundColor: props.scheme().primary,
          }}
          onChange={(event) => {
            if (isDisabled()) return;
            const raw = typeof event.value === "number" ? event.value : event.value[0];
            const next = clampNum(raw, props.min, props.max);
            if (Math.abs(next - clampNum(props.value(), props.min, props.max)) > 1e-6) {
              props.onChanged(next);
            }
          }}
        />
      </View>
    </View>
  );
}

export interface PtiloFrameStyleTileGroupProps {
  readonly testID?: string;
  readonly selected: () => PtiloCardInfoStyle;
  readonly cornerRadiusDp: () => number;
  readonly borderWidthDp: () => number;
  readonly elevationDp: () => number;
  readonly belowLabel: () => string;
  readonly overlayLabel: () => string;
  readonly minimalLabel: () => string;
  readonly disabled?: () => boolean;
  readonly onSelected: (style: PtiloCardInfoStyle) => void;
  readonly scheme: () => SettingsScheme;
}

/**
 * Port of `PtiloFrameStyleTileGroup` + `_PtiloFrameStyleTile` + `_MiniArtworkFrameGlyph`
 * (`ptilo_cards_setting_controls.dart:219-550`).
 */
export function PtiloFrameStyleTileGroup(props: PtiloFrameStyleTileGroupProps) {
  const styles: readonly PtiloCardInfoStyle[] = ["below", "overlay", "minimal"];
  function labelFor(style: PtiloCardInfoStyle): string {
    if (style === "below") return props.belowLabel();
    if (style === "overlay") return props.overlayLabel();
    return props.minimalLabel();
  }

  return (
    <View
      testID={props.testID}
      style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}
    >
      {styles.map((itemStyle) => (
        <View style={{ flex: 1, minWidth: 0 }}>
          <PtiloFrameStyleTile
            testID={props.testID ? `${props.testID}_${itemStyle}` : undefined}
            styleMode={itemStyle}
            label={() => labelFor(itemStyle)}
            selected={() => props.selected() === itemStyle}
            cornerRadiusDp={props.cornerRadiusDp}
            borderWidthDp={props.borderWidthDp}
            elevationDp={props.elevationDp}
            disabled={props.disabled}
            onTap={() => props.onSelected(itemStyle)}
            scheme={props.scheme}
          />
        </View>
      ))}
    </View>
  );
}

interface PtiloFrameStyleTileProps {
  readonly testID?: string;
  readonly styleMode: PtiloCardInfoStyle;
  readonly label: () => string;
  readonly selected: () => boolean;
  readonly cornerRadiusDp: () => number;
  readonly borderWidthDp: () => number;
  readonly elevationDp: () => number;
  readonly disabled?: () => boolean;
  readonly onTap: () => void;
  readonly scheme: () => SettingsScheme;
}

function PtiloFrameStyleTile(props: PtiloFrameStyleTileProps) {
  function isDisabled(): boolean {
    return props.disabled?.() ?? false;
  }

  return (
    <Button
      testID={props.testID}
      role="radio"
      disabled={isDisabled()}
      selected={props.selected()}
      accessibilityLabel={props.label()}
      accessibilityState={{ checked: props.selected(), disabled: isDisabled() }}
      onPress={() => {
        if (isDisabled()) return;
        props.onTap();
      }}
      style={{
        height: 44,
        paddingHorizontal: 8,
        paddingVertical: 6,
        borderRadius: props.selected() ? 14 : 10,
        borderWidth: props.selected() ? 1.4 : 1.0,
        borderColor: props.selected()
          ? withAlpha(props.scheme().primary, 0.85)
          : withAlpha(props.scheme().outlineVariant, 0.42),
        backgroundColor: props.selected()
          ? withAlpha(props.scheme().primaryContainer, 0.72)
          : withAlpha(props.scheme().surfaceContainerHighest, 0.50),
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        opacity: isDisabled() ? 0.45 : 1,
      }}
    >
      <MiniArtworkFrameGlyph
        styleMode={props.styleMode}
        selected={props.selected}
        cornerRadiusDp={props.cornerRadiusDp}
        borderWidthDp={props.borderWidthDp}
        elevationDp={props.elevationDp}
        scheme={props.scheme}
      />
      <View style={{ width: 7 }} />
      <Text
        class="line-clamp-1"
        style={{
          flexShrink: 1,
          fontFamily: SETTINGS_FONT_SANS,
          fontSize: 12,
          lineHeight: 16,
          fontWeight: props.selected() ? "800" : "600",
          color: props.selected()
            ? props.scheme().onPrimaryContainer
            : props.scheme().onSurfaceVariant,
        }}
      >
        {props.label()}
      </Text>
      <If when={props.selected()}>
        <View style={{ width: 4 }} />
        <View
          style={{
            width: 5,
            height: 5,
            borderRadius: 999,
            backgroundColor: props.scheme().primary,
          }}
        />
      </If>
    </Button>
  );
}

export interface MiniArtworkFrameGlyphProps {
  readonly styleMode: PtiloCardInfoStyle;
  readonly selected: () => boolean;
  readonly cornerRadiusDp: () => number;
  readonly borderWidthDp: () => number;
  readonly elevationDp: () => number;
  readonly scheme: () => SettingsScheme;
}

/** Port of `_MiniArtworkFrameGlyph` (`ptilo_cards_setting_controls.dart:356-550`). */
export function MiniArtworkFrameGlyph(props: MiniArtworkFrameGlyphProps) {
  function radius(): number {
    return clampNum((props.cornerRadiusDp() / 32.0) * 7.0, 1.5, 7.5);
  }
  function borderWidth(): number {
    const bw = props.borderWidthDp();
    return bw > 0 ? clampNum(0.8 + bw * 0.45, 1.0, 2.4) : 0.9;
  }
  function borderColor(): string {
    const sc = props.scheme();
    if (props.borderWidthDp() > 0) {
      return props.selected() ? sc.primary : sc.onSurfaceVariant;
    }
    return withAlpha(sc.outline, props.selected() ? 0.55 : 0.35);
  }
  function artBg(): string {
    const sc = props.scheme();
    return props.selected()
      ? withAlpha(sc.primary, 0.58)
      : withAlpha(sc.onSurfaceVariant, 0.28);
  }
  function overlayScrim(): string {
    const sc = props.scheme();
    return sc.isDark ? sc.surface : sc.inverseSurface;
  }
  function overlayInk(): string {
    const sc = props.scheme();
    return sc.isDark ? sc.onSurface : sc.onInverseSurface;
  }

  return (
    <View
      style={{
        width: 24,
        height: 30,
        borderRadius: radius(),
        borderWidth: borderWidth(),
        borderColor: borderColor(),
        backgroundColor: props.scheme().surfaceContainerLow,
        overflow: "hidden",
      }}
    >
      <If when={props.styleMode === "below"}>
        <View style={{ flex: 1, flexDirection: "column" }}>
          <View style={{ flex: 62, backgroundColor: artBg() }} />
          <View
            style={{
              flex: 38,
              backgroundColor: props.scheme().surfaceContainerHighest,
              paddingHorizontal: 3,
              paddingVertical: 2,
              justifyContent: "center",
              alignItems: "flex-start",
            }}
          >
            <View
              style={{
                height: 2,
                width: 13,
                borderRadius: 1,
                backgroundColor: withAlpha(props.scheme().onSurface, 0.72),
              }}
            />
            <View style={{ height: 1.5 }} />
            <View
              style={{
                height: 1.5,
                width: 8,
                borderRadius: 1,
                backgroundColor: withAlpha(props.scheme().onSurfaceVariant, 0.55),
              }}
            />
          </View>
        </View>
      </If>
      <If when={props.styleMode === "overlay"}>
        <View style={{ flex: 1, backgroundColor: artBg(), justifyContent: "flex-end" }}>
          <View
            style={{
              height: 12,
              paddingHorizontal: 3,
              paddingVertical: 2,
              backgroundColor: withAlpha(overlayScrim(), 0.48),
              justifyContent: "flex-end",
              alignItems: "flex-start",
            }}
          >
            <View
              style={{
                height: 2,
                width: 13,
                borderRadius: 1,
                backgroundColor: withAlpha(overlayInk(), 0.90),
              }}
            />
            <View style={{ height: 1.5 }} />
            <View
              style={{
                height: 1.5,
                width: 8,
                borderRadius: 1,
                backgroundColor: withAlpha(overlayInk(), 0.60),
              }}
            />
          </View>
        </View>
      </If>
      <If when={props.styleMode === "minimal"}>
        <View style={{ flex: 1, backgroundColor: artBg() }}>
          <View
            style={{
              position: "absolute",
              top: 3,
              right: 3,
              width: 3.5,
              height: 3.5,
              borderRadius: 999,
              backgroundColor: withAlpha(overlayInk(), 0.72),
            }}
          />
        </View>
      </If>
    </View>
  );
}

/**
 * Pure port of `_PtiloExpressiveScrubPillState._updateFromDx` snapping and
 * epsilon guard (`ptilo_cards_setting_controls.dart:593-608`).
 * Returns `null` if range is invalid or snapped value equals current value.
 */
export function computeScrubPillNextValue(
  rawFraction: number,
  min: number,
  max: number,
  divisions: number,
  currentValue: number,
): number | null {
  const range = max - min;
  if (range <= 0) return null;
  const raw = clampNum(rawFraction, 0, 1);
  const snapped = divisions > 0 ? Math.round(raw * divisions) / divisions : raw;
  const next = min + snapped * range;
  if (Math.abs(next - currentValue) <= 1e-6) return null;
  return next;
}

export interface PtiloExpressiveScrubPillProps {
  readonly testID?: string;
  readonly sliderTestID?: string;
  readonly label: () => string;
  readonly valueText: () => string;
  readonly value: () => number;
  readonly min: number;
  readonly max: number;
  readonly divisions: number;
  readonly disabled?: () => boolean;
  readonly onChanged: (value: number) => void;
  readonly leading?: () => JSX.Element | null;
  readonly accentColor?: () => string | null | undefined;
  readonly height?: number;
  readonly scheme: () => SettingsScheme;
}

/**
 * Port of `PtiloExpressiveScrubPill` (`ptilo_cards_setting_controls.dart:554-777`).
 * Default `height = 34`, renders tick dots when `0 < divisions <= 14`, fill bar,
 * leading glyph, label, tabular value capsule, and interactive `nsh/base` Slider.
 */
export function PtiloExpressiveScrubPill(props: PtiloExpressiveScrubPillProps) {
  const pillHeight = props.height ?? 34;

  function isDisabled(): boolean {
    return props.disabled?.() ?? false;
  }
  function accent(): string {
    return props.accentColor?.() ?? props.scheme().primary;
  }
  function fraction(): number {
    const range = props.max - props.min;
    if (range <= 0) return 0;
    return clampNum((props.value() - props.min) / range, 0, 1);
  }
  function stepSize(): number {
    if (props.divisions <= 0 || props.max <= props.min) return 0;
    return (props.max - props.min) / props.divisions;
  }

  return (
    <View
      testID={props.testID}
      style={{
        height: pillHeight,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: withAlpha(props.scheme().outlineVariant, 0.42),
        backgroundColor: withAlpha(props.scheme().surfaceContainerHighest, 0.56),
        overflow: "hidden",
        justifyContent: "center",
        opacity: isDisabled() ? 0.45 : 1,
      }}
    >
      {/* Progress fill + tick dots + vertical indicator bar drawn cleanly */}
      <Canvas
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
        }}
        draw={(cx, sz) => {
          const frac = fraction();
          const fillW = Math.max(0, Math.min(sz.width, sz.width * frac));
          const acc = accent();
          cx.fillStyle = withAlpha(acc, 0.22);
          cx.fillRect(0, 0, fillW, sz.height);

          if (props.divisions > 0 && props.divisions <= 14) {
            const leftPad = 10;
            const span = Math.max(0, sz.width - leftPad * 2);
            const dotY = sz.height - 4.1;
            for (let i = 0; i <= props.divisions; i += 1) {
              const t = i / props.divisions;
              const activeDot = t <= frac + 0.001;
              cx.fillStyle = activeDot
                ? withAlpha(acc, 0.55)
                : withAlpha(props.scheme().onSurfaceVariant, 0.24);
              cx.beginPath();
              cx.arc(leftPad + span * t, dotY, 1.1, 0, Math.PI * 2);
              cx.fill();
            }
          }

          const barX = clampNum(fillW - 4, 3, Math.max(3, sz.width - 7));
          const barAlpha =
            fillW > 8 && fillW < 30 ? 0.28 : frac > 0.001 ? 0.92 : 0.42;
          cx.fillStyle = withAlpha(acc, barAlpha);
          cx.fillRect(barX, 7, 3, Math.max(4, sz.height - 14));
        }}
      />

      {/* Interactive accessible Slider layer */}
      <View
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          justifyContent: "center",
        }}
      >
        <Slider
          testID={props.sliderTestID ?? (props.testID ? `${props.testID}_slider` : undefined)}
          value={clampNum(props.value(), props.min, props.max)}
          min={props.min}
          max={props.max}
          step={stepSize()}
          disabled={isDisabled()}
          accessibilityLabel={props.label()}
          trackStyle={{ height: pillHeight, justifyContent: "center", backgroundColor: withAlpha(props.scheme().surface, 0) }}
          indicatorStyle={{ height: pillHeight, backgroundColor: withAlpha(props.scheme().surface, 0) }}
          rangeStyle={{ height: pillHeight, backgroundColor: withAlpha(props.scheme().surface, 0) }}
          thumbStyle={{ width: 14, height: pillHeight, backgroundColor: withAlpha(props.scheme().surface, 0) }}
          onChange={(event) => {
            if (isDisabled()) return;
            const raw = typeof event.value === "number" ? event.value : event.value[0];
            const range = props.max - props.min;
            const frac = range > 0 ? (raw - props.min) / range : 0;
            const next = computeScrubPillNextValue(
              frac,
              props.min,
              props.max,
              props.divisions,
              props.value(),
            );
            if (next != null) {
              props.onChanged(next);
            }
          }}
        />
      </View>

      {/* Foreground label + leading glyph + valueText capsule */}
      <View
        style={{
          paddingHorizontal: 10,
          flexDirection: "row",
          alignItems: "center",
          pointerEvents: "none",
        }}
      >
        <If when={props.leading != null}>
          {() => (
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              {props.leading?.() ?? <View />}
              <View style={{ width: 6 }} />
            </View>
          )}
        </If>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text
            class="line-clamp-1"
            style={{
              flexShrink: 1,
              fontFamily: SETTINGS_FONT_SANS,
              fontSize: 11,
              lineHeight: 15,
              fontWeight: "700",
              color: props.scheme().onSurface,
            }}
          >
            {props.label()}
          </Text>
        </View>
        <View style={{ width: 6 }} />
        <View
          style={{
            paddingHorizontal: 6,
            paddingVertical: 1.5,
            borderRadius: 999,
            backgroundColor: withAlpha(props.scheme().surface, 0.72),
          }}
        >
          <Text
            style={{
              fontFamily: SETTINGS_FONT_SANS,
              fontSize: 10.5,
              lineHeight: 14,
              fontWeight: "800",
              color: accent(),
            }}
          >
            {props.valueText()}
          </Text>
        </View>
      </View>
    </View>
  );
}

/** Port of `PtiloCornerRadiusGlyph` (`ptilo_cards_setting_controls.dart:780-811`). */
export function PtiloCornerRadiusGlyph(props: {
  readonly radiusDp: () => number;
  readonly color?: () => string | null | undefined;
  readonly scheme: () => SettingsScheme;
}) {
  function c(): string {
    return props.color?.() ?? props.scheme().primary;
  }
  function r(): number {
    return clampNum((props.radiusDp() / 32.0) * 8.0, 1.0, 8.0);
  }
  return (
    <View
      style={{
        width: 15,
        height: 15,
        borderTopLeftRadius: r(),
        borderTopRightRadius: 2,
        borderBottomLeftRadius: 2,
        borderBottomRightRadius: 2,
        borderWidth: 1.7,
        borderColor: c(),
        backgroundColor: withAlpha(c(), 0.14),
      }}
    />
  );
}

/** Port of `PtiloBorderStrokeGlyph` (`ptilo_cards_setting_controls.dart:814-841`). */
export function PtiloBorderStrokeGlyph(props: {
  readonly borderDp: () => number;
  readonly color?: () => string | null | undefined;
  readonly scheme: () => SettingsScheme;
}) {
  function c(): string {
    return props.color?.() ?? props.scheme().secondary;
  }
  function stroke(): number {
    return clampNum(0.9 + props.borderDp() * 0.65, 0.9, 3.5);
  }
  return (
    <View
      style={{
        width: 15,
        height: 15,
        borderRadius: 4,
        borderWidth: stroke(),
        borderColor: props.borderDp() > 0 ? c() : withAlpha(c(), 0.45),
      }}
    />
  );
}

/** Port of `PtiloElevationShadowGlyph` (`ptilo_cards_setting_controls.dart:844-898`). */
export function PtiloElevationShadowGlyph(props: {
  readonly elevationDp: () => number;
  readonly color?: () => string | null | undefined;
  readonly scheme: () => SettingsScheme;
}) {
  function c(): string {
    return props.color?.() ?? props.scheme().tertiary;
  }
  function shift(): number {
    return clampNum((props.elevationDp() / 12.0) * 3.5, 0.0, 3.5);
  }
  return (
    <View style={{ width: 16, height: 16 }}>
      <View
        style={{
          position: "absolute",
          left: 2 + shift(),
          top: 2 + shift(),
          width: 10,
          height: 10,
          borderRadius: 3,
          backgroundColor: withAlpha(c(), props.elevationDp() > 0 ? 0.34 : 0.10),
        }}
      />
      <View
        style={{
          position: "absolute",
          left: 1,
          top: 1,
          width: 10,
          height: 10,
          borderRadius: 3,
          backgroundColor: withAlpha(c(), 0.22),
          borderWidth: 1.4,
          borderColor: c(),
        }}
      />
    </View>
  );
}

export interface PtiloVisualOptionTileProps {
  readonly testID?: string;
  readonly label: () => string;
  readonly selected: () => boolean;
  readonly glyph: () => JSX.Element;
  readonly onTap: () => void;
  readonly disabled?: () => boolean;
  readonly accentColor?: () => string | null | undefined;
  readonly height?: number;
  readonly scheme: () => SettingsScheme;
}

/**
 * Port of `PtiloVisualOptionTile` (`ptilo_cards_setting_controls.dart:901-975`).
 * Default `height = 38`, `radius = selected ? 13 : 9`.
 */
export function PtiloVisualOptionTile(props: PtiloVisualOptionTileProps) {
  function accent(): string {
    return props.accentColor?.() ?? props.scheme().primary;
  }
  function isDisabled(): boolean {
    return props.disabled?.() ?? false;
  }

  return (
    <Button
      testID={props.testID}
      disabled={isDisabled()}
      selected={props.selected()}
      accessibilityLabel={props.label()}
      accessibilityState={{ checked: props.selected(), disabled: isDisabled() }}
      onPress={() => {
        if (isDisabled()) return;
        props.onTap();
      }}
      style={{
        height: props.height ?? 38,
        paddingHorizontal: 8,
        paddingVertical: 5,
        borderRadius: props.selected() ? 13 : 9,
        borderWidth: props.selected() ? 1.4 : 1.0,
        borderColor: props.selected()
          ? withAlpha(accent(), 0.82)
          : withAlpha(props.scheme().outlineVariant, 0.42),
        backgroundColor: props.selected()
          ? withAlpha(accent(), 0.20)
          : withAlpha(props.scheme().surfaceContainerHighest, 0.50),
        flexDirection: "row",
        alignItems: "center",
        alignSelf: "flex-start",
        maxWidth: "100%",
        opacity: isDisabled() ? 0.45 : 1,
      }}
    >
      {props.glyph()}
      <View style={{ width: 6 }} />
      <Text
        class="line-clamp-1"
        style={{
          flexShrink: 1,
          fontFamily: SETTINGS_FONT_SANS,
          fontSize: 11,
          lineHeight: 15,
          fontWeight: props.selected() ? "800" : "600",
          color: props.selected() ? props.scheme().onSurface : props.scheme().onSurfaceVariant,
        }}
      >
        {props.label()}
      </Text>
      <If when={props.selected()}>
        <View style={{ width: 4 }} />
        <View
          style={{
            width: 5,
            height: 5,
            borderRadius: 999,
            backgroundColor: accent(),
          }}
        />
      </If>
    </Button>
  );
}
