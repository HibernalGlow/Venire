/**
 * Atomic 1:1 port of `_VenireGroupHeader` (`venire_sidebar_rows.dart`).
 * Supports both EnergyUI (`energy`) and Material 3 Expressive (`calm_m3e`).
 */

import { Text, View } from "nsh";
import type { VenireThemeMode } from "../../tokens/venire_theme";

export function VenireSidebarGroupHeader(props: {
  title: string;
  progress: () => number;
  isDark: () => boolean;
  themeMode?: () => VenireThemeMode;
}) {
  const isCalm = () => (props.themeMode ? props.themeMode() === "calm_m3e" : false);
  const showText = () => props.progress() >= 0.35;
  const textOpacityPct = () =>
    Math.round(Math.max(0, Math.min(1, (props.progress() - 0.35) / 0.65)) * 100);

  return (
    <View class="h-[28px] justify-center">
      {showText() ? (
        <View class={`pl-[18px] pr-[12px] pt-[8px] pb-[4px] opacity-[${textOpacityPct()}%]`}>
          <Text
            class={`text-[11px] font-bold tracking-[0.4px] ${
              isCalm()
                ? props.isDark() ? "text-[#C4C8BA]/85" : "text-[#44483E]/85"
                : props.isDark() ? "text-[#9A9EA6]/80" : "text-[#5B606B]/80"
            }`}
          >
            {props.title}
          </Text>
        </View>
      ) : (
        <View class="px-[22px] items-center justify-center">
          <View
            class={`w-full h-[1px] ${
              isCalm()
                ? props.isDark() ? "bg-[#44483E]/60" : "bg-[#C4C8BA]/60"
                : props.isDark() ? "bg-[#26292E]/40" : "bg-[#DFE2E8]/40"
            }`}
          />
        </View>
      )}
    </View>
  );
}
