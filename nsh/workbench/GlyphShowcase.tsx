/**
 * Showcase displaying ALL Flutter-ported `AppGlyphs` (292 static entries +
 * `sidebar(0/1)` + `playPause(0/0.5/1)`) in both outline (`fill = 0`) and
 * filled/cutout (`fill = 1`) states for 1:1 visual parity auditing.
 */

import { Scroll, signal, Text, View } from "nsh";
import { AppGlyphs, VenireGlyph } from "../packages/venire-ui/src/components/icons/VenireGlyph";
import type { Glyph } from "../packages/venire-ui/src/components/icons/glyph";

const ALL_STATIC_KEYS = Object.keys(AppGlyphs).filter(
  (k) => k !== "sidebar" && k !== "playPause" && k !== "backFor",
) as (keyof typeof AppGlyphs)[];

export default function GlyphShowcase() {
  const filled = signal(false);

  return (
    <View class="flex-1 bg-[#111318] p-4 gap-3">
      <View class="flex-row items-center justify-between">
        <Text class="text-[#e8eaed] text-[15px] font-semibold">
          {`AppGlyphs (${ALL_STATIC_KEYS.length} static + dynamic)`}
        </Text>
        <View
          testID="toggle-fill"
          class="px-3 py-1 rounded-full bg-[#2b303a]"
          onPress={() => filled.set(!filled())}
        >
          <Text class="text-[#e8eaed] text-[12px]">
            {filled() ? "fill: 1.0 (filled)" : "fill: 0.0 (stroke)"}
          </Text>
        </View>
      </View>

      <View class="flex-row gap-3 items-center pb-2 border-b border-[#2b303a]">
        <Text class="text-[#9aa0a6] text-[11px]">dynamic:</Text>
        <VenireGlyph name={AppGlyphs.sidebar(0)} size={24} color={() => "#e8eaed"} fill={() => (filled() ? 1 : 0)} />
        <VenireGlyph name={AppGlyphs.sidebar(1)} size={24} color={() => "#e8eaed"} fill={() => (filled() ? 1 : 0)} />
        <VenireGlyph name={AppGlyphs.playPause(0)} size={24} color={() => "#e8eaed"} fill={() => (filled() ? 1 : 0)} />
        <VenireGlyph name={AppGlyphs.playPause(0.5)} size={24} color={() => "#e8eaed"} fill={() => (filled() ? 1 : 0)} />
        <VenireGlyph name={AppGlyphs.playPause(1)} size={24} color={() => "#e8eaed"} fill={() => (filled() ? 1 : 0)} />
      </View>

      <Scroll class="flex-1">
        <View class="flex-row flex-wrap gap-2">
          {ALL_STATIC_KEYS.map((key) => {
            const g = AppGlyphs[key] as Glyph;
            return (
              <View class="w-[74px] py-2 items-center gap-1 rounded-[10px] bg-[#1a1d24]">
                <VenireGlyph
                  name={g}
                  size={24}
                  color={() => "#e8eaed"}
                  fill={() => (filled() ? 1 : 0)}
                />
                <Text class="text-[#9aa0a6] text-[9px] text-center" numberOfLines={1}>
                  {String(key)}
                </Text>
              </View>
            );
          })}
        </View>
      </Scroll>
    </View>
  );
}
