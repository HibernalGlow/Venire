/**
 * Independent NSH adapter for `vendor/ptilo/flutter/lib/features/settings/ptilo_cards_setting_controls.dart`.
 *
 * Reuses the strictly generated `PtiloMiniBadgePill` (`PtiloMiniBadgePill.tsx`)
 * and implements all sibling leaf controls with exact Dart defaults, disabled
 * guards, clamping, and single-callback semantics.
 */
import { Text, View } from "nsh";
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
export {
  computeScrubPillNextValue,
  PtiloExpressiveScrubPill,
  type PtiloExpressiveScrubPillProps,
  PtiloCornerRadiusGlyph,
  PtiloBorderStrokeGlyph,
  PtiloElevationShadowGlyph,
  PtiloVisualOptionTile,
  type PtiloVisualOptionTileProps,
} from "./PtiloCardsSettingControlsParts";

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
      {props.leading != null ? (props.leading?.() ?? <View />) : null}
      {props.leading == null && props.icon?.() != null ? (
        <SettingsGlyph
          name={() => props.icon?.() ?? "sparkle"}
          size={13}
          color={() => (props.selected() ? accent() : props.scheme().onSurfaceVariant)}
        />
      ) : null}
      {hasLeading() && hasLabel() ? <View style={{ width: 4 }} /> : null}
      {hasLabel() ? (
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
      ) : null}
      {props.selected() ? (
        <>
          <View style={{ width: 4 }} />
          <SettingsGlyph name={() => "check"} size={12} color={() => accent()} />
        </>
      ) : null}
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
          containerColor={props.scheme().secondaryContainer}
          contentColor={props.scheme().onSecondaryContainer}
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
      {props.selected() ? (
        <>
          <View style={{ width: 4 }} />
          <View
            style={{
              width: 5,
              height: 5,
              borderRadius: 999,
              backgroundColor: props.scheme().primary,
            }}
          />
        </>
      ) : null}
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
      {props.styleMode === "below" ? (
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
      ) : null}
      {props.styleMode === "overlay" ? (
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
      ) : null}
      {props.styleMode === "minimal" ? (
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
      ) : null}
    </View>
  );
}
