/**
 * Atomic 1:1 port of `PtiloSearchTypeSwitcher`
 * (`vendor/ptilo/flutter/lib/features/search/ptilo_search_type_controls.dart`).
 *
 * Leading 6-mode capsule pill inside `PtiloSearchBar` (`height = 32` / `28` compact).
 */

import { Canvas, Text, View } from "nsh";
import {
  drawSearchGlyph,
  PTILO_SEARCH_TYPES,
  resolveSearchPalette,
  type PtiloSearchTypeId,
  type VenireThemeMode,
} from "./search_tokens";

export interface PtiloSearchTypeSwitcherProps {
  readonly selectedType: () => PtiloSearchTypeId;
  readonly onSelectType: (id: PtiloSearchTypeId) => void;
  readonly isDark: () => boolean;
  readonly themeMode?: () => VenireThemeMode;
  readonly compact?: boolean;
}

export function PtiloSearchTypeSwitcher(props: PtiloSearchTypeSwitcherProps) {
  const height = props.compact ? 28 : 32;
  const spec = () =>
    PTILO_SEARCH_TYPES.find((t) => t.id === props.selectedType()) ??
    PTILO_SEARCH_TYPES[0];

  const cycleNext = () => {
    const idx = PTILO_SEARCH_TYPES.findIndex((t) => t.id === props.selectedType());
    const next = PTILO_SEARCH_TYPES[(idx + 1) % PTILO_SEARCH_TYPES.length];
    props.onSelectType(next.id);
  };

  const mode = () => (props.themeMode ? props.themeMode() : "energy");
  const palette = () => resolveSearchPalette(props.isDark(), mode());

  return (
    <View
      role="button"
      onPress={cycleNext}
      class="flex-row items-center rounded-full"
      style={{
        height,
        paddingLeft: 8,
        paddingRight: 6,
        backgroundColor: palette().surfaceBright,
      }}
    >
      <Canvas
        style={{ width: props.compact ? 14 : 16, height: props.compact ? 14 : 16 }}
        draw={(cx, sz) => {
          drawSearchGlyph(
            cx,
            spec().glyph,
            sz.width * 0.5,
            sz.height * 0.5,
            sz.width,
            palette().primary,
          );
        }}
      />
      <Text
        class="pl-[4px] text-[12px] font-semibold"
        style={{ color: palette().onSurface }}
      >
        {spec().shortLabel}
      </Text>
      <Canvas
        class="ml-[2px]"
        style={{ width: 14, height: 14 }}
        draw={(cx, sz) => {
          drawSearchGlyph(
            cx,
            "chevronDown",
            sz.width * 0.5,
            sz.height * 0.5,
            14,
            palette().onSurfaceVariant,
          );
        }}
      />
    </View>
  );
}
