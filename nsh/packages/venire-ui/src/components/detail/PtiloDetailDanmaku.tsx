// _InspectorDanmaku._wrapDetailDanmaku and PtiloDanmakuOverlay in Flutter.
// The original lanes are static and clipped. Never capture pager/reader input.
import { computed, Text, View } from "nsh";
import { tr } from "../../i18n/nsh_i18n";
import { detailHexAlpha, type VenireDetailScheme } from "./detail_tokens";

export interface DetailDanmakuLine {
  readonly source: "comments" | "tags";
  readonly text: string;
}

export interface DetailDanmakuPaint {
  readonly topFraction?: number;
  readonly opacity?: number;
  readonly fontScale?: number;
  readonly maxLanes?: number;
  readonly maxOnScreen?: number;
  readonly stylePreset?: "TRANSLUCENT_PILL" | "OUTLINED_TEXT" | "COMPACT_CARD";
  readonly colorMode?: "SOURCE_ACCENT" | "THEME" | "CUSTOM";
}

export function PtiloDetailDanmaku(props: {
  scheme: () => VenireDetailScheme;
  items: readonly DetailDanmakuLine[];
  paint?: DetailDanmakuPaint;
  bottomInset?: number;
}) {
  const lanes = computed(() => {
    const count = Math.max(1, Math.min(3, Math.floor(props.paint?.maxLanes ?? 3)));
    const limit = Math.max(0, Math.min(48, props.paint?.maxOnScreen ?? 18, props.items.length));
    const rows = Array.from({length: Math.min(count, limit)}, (): DetailDanmakuLine[] => []);
    for (let i = 0; i < limit; i++) rows[i % count].push(props.items[i]);
    return rows;
  });
  const s = props.scheme;
  const accent = (source: DetailDanmakuLine["source"]) => props.paint?.colorMode === "CUSTOM"
    ? s().tertiary : props.paint?.colorMode === "THEME" || source === "comments" ? s().primary : s().secondary;
  const card = () => props.paint?.stylePreset === "COMPACT_CARD";
  const outlined = () => props.paint?.stylePreset === "OUTLINED_TEXT";
  return (
    <View testID="ptilo_danmaku_overlay" accessibilityLabel={tr("detail.danmaku")}
      class="absolute left-0 right-0 overflow-hidden gap-[4px] px-[10px] py-[6px]"
      style={{pointerEvents: "none", bottom: props.bottomInset ?? 0,
        top: `${Math.max(0, Math.min(0.86, props.paint?.topFraction ?? 0)) * 100}%` as `${number}%`}}>
      {lanes().map(row => (
        <View class="flex-row items-center gap-[12px]">
          {row.map(item => (
            <View class="flex-row items-center gap-[6px] shrink-0"
              style={{borderRadius: card() ? 10 : 99, paddingHorizontal: outlined() ? 4 : 10,
                paddingVertical: card() ? 4 : outlined() ? 2 : 3,
                borderWidth: outlined() ? 0 : 1, borderColor: detailHexAlpha(accent(item.source), card() ? 0.65 : 0.55),
                backgroundColor: card() ? detailHexAlpha(s().surfaceContainerHighest, 0.9) : s().mediaScrim,
                opacity: Math.max(0.2, Math.min(1, props.paint?.opacity ?? 0.88))}}>
              {card() ? <View class="w-[6px] h-[6px] rounded-full" style={{backgroundColor: accent(item.source)}}/> : null}
              <Text class="line-clamp-1" style={{color: card() ? s().onSurface : s().onMediaScrim, fontWeight: outlined() ? "800" : card() ? "700" : "600",
                fontSize: 12 * Math.max(0.75, Math.min(1.5, props.paint?.fontScale ?? 1))}}>{item.text}</Text>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}
