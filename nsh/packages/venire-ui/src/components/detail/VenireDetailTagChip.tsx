/**
 * Atomic `VenireDetailTagChip` component.
 * Ported 1:1 from `flutter/packages/venire_bento_detail/lib/src/venire_detail_tag_chip.dart`.
 *
 * - Semantic radius per tone (`favorite`: 18/12, `accent`: 16/10, `normal`: 10/6, `blocked`: 6/3)
 * - Pressed corner morph (`baseRadius - 2`) clamped to `[2, 18]`
 * - Selected `2px` foreground border + check glyph
 */

import { Text, View } from "nsh";
import type { VenireThemeMode } from "../../tokens/venire_theme";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { DetailGlyph } from "./DetailGlyph";
import {
  applyDetailAmoledOverride,
  detailAlphaBlend,
  detailSchemeFromExpressiveColors,
  getDetailScheme,
  type VenireDetailPalette,
  type VenireDetailTagTone,
} from "./detail_tokens";

export interface VenireDetailTagChipProps {
  readonly label: string;
  readonly tone?: VenireDetailTagTone;
  readonly prefixText?: string;
  readonly selectable?: boolean;
  readonly selected?: () => boolean;
  readonly hovered?: () => boolean;
  readonly pressed?: () => boolean;
  readonly isDark: () => boolean;
  readonly themeMode?: () => VenireThemeMode;
  readonly palette?: VenireDetailPalette;
  readonly onPress?: () => void;
}

export function VenireDetailTagChip(props: VenireDetailTagChipProps) {
  const theme = useVenireExpressiveTheme();
  const tone = props.tone ?? "normal";
  const isChecked = () => (props.selectable ? (props.selected?.() ?? false) : false);
  const isHovered = () => props.hovered?.() ?? false;
  const isPressed = () => props.pressed?.() ?? false;
  const mode = () => (props.themeMode ? props.themeMode() : theme().isEnergy ? "energy" : "calm_m3e");

  const baseRadius = () => {
    const checked = isChecked();
    switch (tone) {
      case "favorite":
        return checked ? 12 : 18;
      case "accent":
        return checked ? 10 : 16;
      case "blocked":
        return checked ? 3 : 6;
      case "normal":
      default:
        return checked ? 6 : 10;
    }
  };

  const radius = () =>
    isPressed() ? Math.max(2, Math.min(18, baseRadius() - 2)) : baseRadius();

  const colors = () => {
    const rawScheme =
      props.palette === "ptilo_sage"
        ? getDetailScheme(props.isDark(), mode(), "ptilo_sage")
        : detailSchemeFromExpressiveColors(theme().colors, props.isDark(), theme().amoledBlack);
    const s = applyDetailAmoledOverride(rawScheme, props.isDark(), theme().amoledBlack);
    const checked = isChecked();
    let baseBg = s.surfaceContainerHigh;
    let fg = s.onSurfaceVariant;
    let accent = s.primary;

    if (tone === "favorite") {
      baseBg = s.tertiaryContainer;
      fg = s.onTertiaryContainer;
      accent = s.tertiary;
    } else if (tone === "accent") {
      baseBg = s.secondaryContainer;
      fg = s.onSecondaryContainer;
      accent = s.secondary;
    } else if (tone === "blocked") {
      baseBg = s.errorContainer;
      fg = s.onErrorContainer;
      accent = s.error;
    } else if (checked) {
      baseBg = s.primaryContainer;
      fg = s.onPrimaryContainer;
      accent = s.primary;
    }

    const bg = isHovered() ? detailAlphaBlend(fg, 0.08, baseBg) : baseBg;
    const borderWidth = checked ? 2 : tone === "blocked" || props.selectable ? 1 : 0;
    const borderColor = checked
      ? fg
      : tone === "blocked"
        ? accent
        : props.selectable
          ? s.outlineVariant
          : "transparent";

    return { bg, fg, borderWidth, borderColor };
  };

  const bold = () => tone !== "normal" || isChecked();

  return (
    <View
      role="button"
      onPress={() => props.onPress?.()}
      class="flex-row items-center px-[11px] py-[6px]"
      style={{
        minHeight: props.selectable ? 40 : 32,
        maxWidth: "100%",
        borderRadius: radius(),
        backgroundColor: colors().bg,
        borderWidth: colors().borderWidth,
        borderColor: colors().borderColor,
      }}
    >
      {props.prefixText ? (
        <Text
          class={`text-[12px] leading-[16px] mr-[2px] ${
            bold() ? "font-bold" : "font-semibold"
          }`}
          style={{ color: colors().fg, flexShrink: 0 }}
        >
          {props.prefixText}
        </Text>
      ) : null}

      <Text
        class={`text-[12px] leading-[16px] truncate ${
          bold() ? "font-bold" : "font-semibold"
        }`}
        style={{ color: colors().fg, flexShrink: 1, minWidth: 0 }}
      >
        {props.label}
      </Text>

      {isChecked() ? (
        <View class="ml-[4px]">
          <DetailGlyph name="check" size={13} color={() => colors().fg} />
        </View>
      ) : null}
    </View>
  );
}
