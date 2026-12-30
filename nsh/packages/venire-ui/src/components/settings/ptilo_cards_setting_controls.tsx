/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_cards_setting_controls.dart`.
 *
 * Expressive cards setting controls: toggle chips, compact slider, mini badge pill,
 * frame style selector tiles/glyphs, corner radius / border / elevation glyphs, and scrub pill.
 */

import { Each, Text, View, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloFrameStyleOption {
  readonly id: string;
  readonly label: string;
  readonly description?: string;
}

export interface PtiloExpressiveToggleChipProps {
  readonly label?: string;
  readonly selected?: boolean;
  readonly disabled?: boolean;
  readonly onToggle?: (next: boolean) => void;
  readonly testID?: string;
}

export interface PtiloCompactSliderProps {
  readonly label?: string;
  readonly value?: number;
  readonly min?: number;
  readonly max?: number;
  readonly step?: number;
  readonly unit?: string;
  readonly onChange?: (next: number) => void;
  readonly testID?: string;
}

export interface PtiloMiniBadgePillProps {
  readonly label?: string;
  readonly active?: boolean;
  readonly testID?: string;
}

export interface PtiloFrameStyleTileGroupProps {
  readonly options?: readonly PtiloFrameStyleOption[];
  readonly selectedId?: string;
  readonly onSelect?: (id: string) => void;
  readonly testID?: string;
}

export interface PtiloVisualOptionTileProps {
  readonly label?: string;
  readonly subtitle?: string;
  readonly selected?: boolean;
  readonly preview?: JSX.Element;
  readonly onPress?: () => void;
  readonly testID?: string;
}

export interface PtiloGlyphMetricProps {
  readonly value?: number;
  readonly active?: boolean;
}

/** Expressive toggle chip for card setting options. */
export function Tree_PtiloExpressiveToggleChip_build(
  props: PtiloExpressiveToggleChipProps = {},
): JSX.Element {
  const selected = () => Boolean(props.selected);
  const label = () => props.label ?? "选项";

  return (
    <Button
      testID={props.testID ?? "ptilo_expressive_toggle_chip"}
      variant={selected() ? "filled" : "outlined"}
      size="extraSmall"
      shape="round"
      disabled={Boolean(props.disabled)}
      accessibilityLabel={label()}
      accessibilityState={{ checked: selected(), disabled: Boolean(props.disabled) }}
      onPress={() => props.onToggle?.(!selected())}
    >
      {selected() ? `✓ ${label()}` : label()}
    </Button>
  );
}

/** Compact stepped numeric slider control with min/max clamping. */
export function Tree_PtiloCompactSlider_build(
  props: PtiloCompactSliderProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const min = () => (Number.isFinite(props.min ?? 0) ? (props.min ?? 0) : 0);
  const max = () => (Number.isFinite(props.max ?? 100) ? (props.max ?? 100) : 100);
  const step = () => (Number.isFinite(props.step ?? 1) && (props.step ?? 1) > 0 ? (props.step ?? 1) : 1);
  const clamped = () => {
    const raw = props.value ?? min();
    if (!Number.isFinite(raw)) return min();
    return Math.max(min(), Math.min(max(), raw));
  };
  const ratio = () => (max() > min() ? (clamped() - min()) / (max() - min()) : 0);

  return (
    <View testID={props.testID ?? "ptilo_compact_slider"} style={{ rowGap: 6 }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <Text style={{ flexShrink: 1, fontSize: 13, fontWeight: "600", color: theme().colors.onSurface }}>
          {props.label ?? "数值"}
        </Text>
        <Text style={{ flexShrink: 0, fontSize: 12, fontWeight: "700", color: theme().colors.primary }}>
          {`${clamped()}${props.unit ?? ""}`}
        </Text>
      </View>

      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Button
          variant="tonal"
          size="extraSmall"
          shape="round"
          disabled={clamped() <= min()}
          accessibilityLabel={`减少${props.label ?? "数值"}`}
          accessibilityState={{ disabled: clamped() <= min() }}
          onPress={() => props.onChange?.(Math.max(min(), clamped() - step()))}
        >
          −
        </Button>

        <View
          style={{
            flexGrow: 1,
            flexShrink: 1,
            minWidth: 40,
            height: 8,
            borderRadius: 999,
            backgroundColor: theme().colors.surfaceContainerHighest,
            overflow: "hidden",
          }}
        >
          <View
            style={{
              width: `${Math.round(ratio() * 100)}%`,
              height: 8,
              borderRadius: 999,
              backgroundColor: theme().colors.primary,
            }}
          />
        </View>

        <Button
          variant="tonal"
          size="extraSmall"
          shape="round"
          disabled={clamped() >= max()}
          accessibilityLabel={`增加${props.label ?? "数值"}`}
          accessibilityState={{ disabled: clamped() >= max() }}
          onPress={() => props.onChange?.(Math.min(max(), clamped() + step()))}
        >
          +
        </Button>
      </View>
    </View>
  );
}

/** Mini status badge pill used inside card setting previews. */
export function Tree_PtiloMiniBadgePill_build(
  props: PtiloMiniBadgePillProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const active = () => Boolean(props.active);

  return (
    <View
      testID={props.testID ?? "ptilo_mini_badge_pill"}
      style={{
        paddingHorizontal: 7,
        paddingVertical: 2,
        borderRadius: 999,
        backgroundColor: active()
          ? theme().colors.primaryContainer
          : theme().colors.surfaceContainerHighest,
      }}
    >
      <Text
        style={{
          flexShrink: 1,
          fontSize: 10,
          lineHeight: 14,
          fontWeight: "700",
          color: active()
            ? theme().colors.onPrimaryContainer
            : theme().colors.onSurfaceVariant,
        }}
      >
        {props.label ?? "预览"}
      </Text>
    </View>
  );
}

/** Miniature artwork frame glyph reflecting style selection. */
export function Tree__MiniArtworkFrameGlyph_build(
  props: { readonly styleId?: string; readonly active?: boolean } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const radius = () => (props.styleId === "pure" ? 4 : props.styleId === "overlay" ? 10 : 8);

  return (
    <View
      style={{
        width: 38,
        height: 28,
        borderRadius: radius(),
        borderWidth: 1.5,
        borderColor: props.active ? theme().colors.primary : theme().colors.outline,
        backgroundColor: theme().colors.surfaceContainerHigh,
        justifyContent: "flex-end",
        padding: 3,
      }}
    >
      {props.styleId !== "pure" ? (
        <View
          style={{
            height: 5,
            borderRadius: 999,
            backgroundColor: props.active
              ? theme().colors.primary
              : theme().colors.onSurfaceVariant,
          }}
        />
      ) : null}
    </View>
  );
}

/** Single selectable frame style tile. */
export function Tree__PtiloFrameStyleTile_build(
  props: {
    readonly option?: PtiloFrameStyleOption;
    readonly selected?: boolean;
    readonly onSelect?: (id: string) => void;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const opt = () => props.option ?? { id: "overlay", label: "浮层" };
  const selected = () => Boolean(props.selected);

  return (
    <View
      role="button"
      accessibilityLabel={opt().label}
      accessibilityState={{ selected: selected() }}
      onPress={() => props.onSelect?.(opt().id)}
      style={{
        minWidth: 88,
        padding: 10,
        borderRadius: 14,
        alignItems: "center",
        rowGap: 6,
        borderWidth: selected() ? 2 : 1,
        borderColor: selected()
          ? theme().colors.primary
          : theme().colors.outlineVariant,
        backgroundColor: selected()
          ? theme().colors.primaryContainer
          : theme().colors.surfaceContainerLow,
      }}
    >
      <Tree__MiniArtworkFrameGlyph_build styleId={opt().id} active={selected()} />
      <Text
        style={{
          flexShrink: 1,
          fontSize: 12,
          fontWeight: "600",
          color: selected()
            ? theme().colors.onPrimaryContainer
            : theme().colors.onSurface,
        }}
      >
        {opt().label}
      </Text>
    </View>
  );
}

const DEFAULT_FRAME_OPTIONS: readonly PtiloFrameStyleOption[] = [
  { id: "below", label: "底栏" },
  { id: "overlay", label: "浮层" },
  { id: "pure", label: "纯净" },
];

/** Horizontal group of artwork card frame style tiles. */
export function Tree_PtiloFrameStyleTileGroup_build(
  props: PtiloFrameStyleTileGroupProps = {},
): JSX.Element {
  const options = () => props.options ?? DEFAULT_FRAME_OPTIONS;

  return (
    <View
      testID={props.testID ?? "ptilo_frame_style_tile_group"}
      style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}
    >
      <Each
        items={options()}
        key={(opt, idx) => `frame_opt_${opt.id}_${idx}`}
      >
        {(opt) => (
          <Tree__PtiloFrameStyleTile_build
            option={opt}
            selected={props.selectedId === opt.id}
            onSelect={props.onSelect}
          />
        )}
      </Each>
    </View>
  );
}

/** Expressive scrubbable value pill displaying live numeric feedback. */
export function Tree__PtiloExpressiveScrubPillState_build(
  props: PtiloCompactSliderProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const min = () => props.min ?? 0;
  const max = () => props.max ?? 100;
  const step = () => props.step ?? 1;
  const val = () => Math.max(min(), Math.min(max(), props.value ?? min()));

  return (
    <View
      testID={props.testID ?? "ptilo_expressive_scrub_pill"}
      style={{
        flexDirection: "row",
        alignItems: "center",
        columnGap: 6,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 999,
        backgroundColor: theme().colors.secondaryContainer,
      }}
    >
      <Button
        variant="text"
        size="extraSmall"
        disabled={val() <= min()}
        accessibilityLabel="减小"
        accessibilityState={{ disabled: val() <= min() }}
        onPress={() => props.onChange?.(Math.max(min(), val() - step()))}
      >
        −
      </Button>
      <Text style={{ flexShrink: 1, fontSize: 12, fontWeight: "700", color: theme().colors.onSecondaryContainer }}>
        {`${props.label ? `${props.label} ` : ""}${val()}${props.unit ?? ""}`}
      </Text>
      <Button
        variant="text"
        size="extraSmall"
        disabled={val() >= max()}
        accessibilityLabel="增大"
        accessibilityState={{ disabled: val() >= max() }}
        onPress={() => props.onChange?.(Math.min(max(), val() + step()))}
      >
        +
      </Button>
    </View>
  );
}

/** Visual glyph previewing card corner radius. */
export function Tree_PtiloCornerRadiusGlyph_build(
  props: PtiloGlyphMetricProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const r = () => Math.max(0, Math.min(14, Math.round(props.value ?? 8)));

  return (
    <View
      style={{
        width: 28,
        height: 28,
        borderRadius: r(),
        borderWidth: 2,
        borderColor: props.active ? theme().colors.primary : theme().colors.outline,
        backgroundColor: theme().colors.surfaceContainerHigh,
      }}
    />
  );
}

/** Visual glyph previewing card border stroke width. */
export function Tree_PtiloBorderStrokeGlyph_build(
  props: PtiloGlyphMetricProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const w = () => Math.max(0, Math.min(4, props.value ?? 1));

  return (
    <View
      style={{
        width: 28,
        height: 28,
        borderRadius: 8,
        borderWidth: w(),
        borderColor: props.active ? theme().colors.primary : theme().colors.outline,
        backgroundColor: theme().colors.surfaceContainerHigh,
      }}
    />
  );
}

/** Visual glyph previewing card elevation depth. */
export function Tree_PtiloElevationShadowGlyph_build(
  props: PtiloGlyphMetricProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      style={{
        width: 28,
        height: 28,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: props.active ? theme().colors.primary : theme().colors.outlineVariant,
        backgroundColor:
          (props.value ?? 1) > 2
            ? theme().colors.surfaceContainerHighest
            : theme().colors.surfaceContainerLow,
      }}
    />
  );
}

/** Generic visual option tile pairing a glyph preview with label & subtitle. */
export function Tree_PtiloVisualOptionTile_build(
  props: PtiloVisualOptionTileProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const selected = () => Boolean(props.selected);

  return (
    <View
      role="button"
      testID={props.testID ?? "ptilo_visual_option_tile"}
      accessibilityLabel={props.label ?? "选项"}
      accessibilityState={{ selected: selected() }}
      onPress={() => props.onPress?.()}
      style={{
        padding: 10,
        borderRadius: 14,
        borderWidth: selected() ? 2 : 1,
        borderColor: selected()
          ? theme().colors.primary
          : theme().colors.outlineVariant,
        backgroundColor: selected()
          ? theme().colors.primaryContainer
          : theme().colors.surfaceContainerLow,
        flexDirection: "row",
        alignItems: "center",
        columnGap: 10,
      }}
    >
      {props.preview ?? null}
      <View style={{ flexShrink: 1, minWidth: 0, rowGap: 2 }}>
        <Text
          style={{
            flexShrink: 1,
            fontSize: 13,
            fontWeight: "600",
            color: selected()
              ? theme().colors.onPrimaryContainer
              : theme().colors.onSurface,
          }}
        >
          {props.label ?? "选项"}
        </Text>
        {props.subtitle ? (
          <Text
            style={{
              flexShrink: 1,
              fontSize: 11,
              color: selected()
                ? theme().colors.onPrimaryContainer
                : theme().colors.onSurfaceVariant,
            }}
          >
            {props.subtitle}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
