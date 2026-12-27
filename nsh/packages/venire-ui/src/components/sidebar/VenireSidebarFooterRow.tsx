/**
 * Atomic 1:1 port of `_SidebarToggleRow` & `_buildCustomizeRow` (`venire_sidebar_rows.dart`).
 * Supports both EnergyUI (`energy`) and Material 3 Expressive (`calm_m3e`).
 */

import { Text, View } from "nsh";
import type { VenireThemeMode } from "../../tokens/venire_theme";
import { VenireGlyph, type VenireGlyphName } from "../icons/VenireGlyph";

export function VenireSidebarFooterRow(props: {
  glyph: VenireGlyphName;
  label: string;
  progress: () => number;
  isDark: () => boolean;
  themeMode?: () => VenireThemeMode;
  verticalPadding?: boolean;
  onPress: () => void;
}) {
  const isCalm = () => (props.themeMode ? props.themeMode() === "calm_m3e" : false);
  const labelOpacity = () => Math.max(0, Math.min(1, (props.progress() - 0.4) / 0.6));
  const showLabel = () => labelOpacity() > 0.01;
  const opPct = () => Math.round(labelOpacity() * 100);
  const padClass = props.verticalPadding === false ? "px-[12px]" : "px-[12px] py-[2px]";

  return (
    <View class={padClass}>
      <View
        role="button"
        accessibilityLabel={props.label}
        onPress={props.onPress}
        class="h-[40px] rounded-[14px] flex-row items-center pl-[8px] pr-[12px]"
      >
        <VenireGlyph
          name={props.glyph}
          size={24}
          color={() =>
            isCalm()
              ? props.isDark() ? "#C4C8BA" : "#44483E"
              : props.isDark() ? "#9A9EA6" : "#5B606B"
          }
        />
        {showLabel() ? (
          <View class={`opacity-[${opPct()}%]`}>
            <Text
              class={`pl-[12px] text-[14px] font-medium ${
                isCalm()
                  ? props.isDark() ? "text-[#E2E3D8]" : "text-[#191D16]"
                  : props.isDark() ? "text-[#F2F3F5]" : "text-[#131518]"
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
