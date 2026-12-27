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
} from "./search_tokens";

export interface PtiloSearchTypeSwitcherProps {
  readonly selectedType: () => PtiloSearchTypeId;
  readonly onSelectType: (id: PtiloSearchTypeId) => void;
  readonly isDark: () => boolean;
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

  return (
    <View
      role="button"
      onPress={cycleNext}
      class="flex-row items-center rounded-full"
      style={{
        height,
        paddingLeft: 8,
        paddingRight: 6,
        backgroundColor: resolveSearchPalette(props.isDark()).surfaceBright,
      }}
    >
      <Canvas
        style={{ width: props.compact ? 14 : 16, height: props.compact ? 14 : 16 }}
        draw={(cx, sz) => {
          const p = resolveSearchPalette(props.isDark());
          drawSearchGlyph(
            cx,
            spec().glyph,
            sz.width * 0.5,
            sz.height * 0.5,
            sz.width,
            p.primary,
          );
        }}
      />
      <Text
        class={`pl-[4px] text-[12px] font-semibold ${
          props.isDark() ? "text-[#F2F3F5]" : "text-[#131518]"
        }`}
      >
        {spec().shortLabel}
      </Text>
      <Canvas
        class="ml-[2px]"
        style={{ width: 14, height: 14 }}
        draw={(cx, sz) => {
          const p = resolveSearchPalette(props.isDark());
          drawSearchGlyph(
            cx,
            "chevronDown",
            sz.width * 0.5,
            sz.height * 0.5,
            14,
            p.onSurfaceVariant,
          );
        }}
      />
    </View>
  );
}
