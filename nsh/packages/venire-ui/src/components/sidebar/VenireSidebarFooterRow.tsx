/**
 * Atomic 1:1 port of `_SidebarToggleRow` & `_buildCustomizeRow` (`venire_sidebar_rows.dart`).
 *
 * Exact Flutter metrics:
 * - Outer padding: `horizontal: 12px`, `vertical: 2px` (`_kSidebarItemGap / 2`)
 * - Row height: `40px`, `iconInset: 8px`, `iconSize: 24px`, `labelGap: 12px`
 * - Label opacity: `clamp((progress - 0.4) / 0.6, 0, 1)`
 */

import { Text, View } from "nsh";
import { VenireGlyph, type VenireGlyphName } from "../icons/VenireGlyph";

export function VenireSidebarFooterRow(props: {
  glyph: VenireGlyphName;
  label: string;
  progress: () => number;
  isDark: () => boolean;
  onPress: () => void;
}) {
  const labelOpacity = () => Math.max(0, Math.min(1, (props.progress() - 0.4) / 0.6));
  const showLabel = () => labelOpacity() > 0.01;

  return (
    <View class="px-[12px] py-[2px]">
      <View
        role="button"
        onPress={props.onPress}
        class="h-[40px] rounded-[14px] flex-row items-center pl-[8px] pr-[12px] overflow-hidden"
      >
        <VenireGlyph
          name={props.glyph}
          size={24}
          color={() => (props.isDark() ? "#9A9EA6" : "#5B606B")}
        />
        {showLabel() ? (
          <View style={{ opacity: labelOpacity() }}>
            <Text
              class={`pl-[12px] text-[14px] font-semibold ${
                props.isDark() ? "text-[#F2F3F5]" : "text-[#131518]"
              }`}
            >
              {props.label}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}
