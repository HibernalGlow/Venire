/**
 * Atomic 1:1 port of `_SidebarToggleRow` & `_buildCustomizeRow` (`venire_sidebar_rows.dart`).
 * Supports both EnergyUI (`energy`) and Material 3 Expressive (`calm_m3e`).
 */

import { Text, View } from "nsh";
import type { VenireThemeMode } from "../../tokens/venire_theme";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { VenireGlyph, type VenireGlyphName } from "../icons/VenireGlyph";
import { resolveSidebarPalette } from "./sidebar_theme";

export function VenireSidebarFooterRow(props: {
  glyph: VenireGlyphName;
  label: string;
  progress: () => number;
  isDark: () => boolean;
  themeMode?: () => VenireThemeMode;
  verticalPadding?: boolean;
  focused?: () => boolean;
  onKeyDown?: (e: { key: string }) => void;
  onPress: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const isCalm = () => (props.themeMode ? props.themeMode() === "calm_m3e" : false);
  const palette = () => resolveSidebarPalette(isCalm(), props.isDark(), theme());
  const labelOpacity = () => Math.max(0, Math.min(1, (props.progress() - 0.4) / 0.6));
  const showLabel = () => labelOpacity() > 0.01;
  const padClass = props.verticalPadding === false ? "px-[12px]" : "px-[12px] py-[2px]";

  return (
    <View class={padClass}>
      <View
        role="button"
        accessibilityLabel={props.label}
        onPress={props.onPress}
        onKeyDown={(e) => {
          props.onKeyDown?.(e);
          if (e.key === "Enter" || e.key === " ") {
            props.onPress();
          }
        }}
        class="h-[40px] rounded-[14px] flex-row items-center pl-[8px] pr-[12px]"
        style={{
          borderWidth: props.focused?.() ? 2 : 0,
          borderColor: props.focused?.() ? palette().primary : "transparent",
        }}
      >
        <VenireGlyph
          name={props.glyph}
          size={24}
          color={() => palette().onSurfaceVariant}
        />
        {showLabel() ? (
          <View class="flex-1 min-w-0" style={{ opacity: labelOpacity() }}>
            <Text
              class="pl-[12px] text-[14px] font-medium truncate"
              style={{ color: palette().onSurface }}
            >
              {props.label}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}
