/**
 * Atomic 1:1 port of `_VenireGroupHeader` (`venire_sidebar_rows.dart`).
 * Supports both EnergyUI (`energy`) and Material 3 Expressive (`calm_m3e`).
 */

import { Text, View } from "nsh";
import { Divider } from "nsh-m3";
import type { VenireThemeMode } from "../../tokens/venire_theme";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { resolveSidebarPalette, rgbaColor } from "./sidebar_theme";

export function VenireSidebarGroupHeader(props: {
  title: string;
  progress: () => number;
  isDark: () => boolean;
  themeMode?: () => VenireThemeMode;
  sideInset?: number;
}) {
  const theme = useVenireExpressiveTheme();
  const isCalm = () => (props.themeMode ? props.themeMode() !== "energy" : false);
  const palette = () => resolveSidebarPalette(isCalm(), props.isDark(), theme(), props.themeMode?.());
  const showText = () => props.progress() >= 0.35;
  const textOpacity = () =>
    Math.max(0, Math.min(1, (props.progress() - 0.35) / 0.65));
  const sideInset = props.sideInset ?? 12;

  return (
    <View class="h-[28px] justify-center overflow-hidden">
      {showText() ? (
        props.title.trim().length > 0 ? (
          <View
            accessibilityLabel={props.title}
            class="pt-[8px] pb-[4px] min-w-0"
            style={{
              paddingLeft: sideInset + 6,
              paddingRight: 12,
              opacity: textOpacity(),
              flexShrink: 1,
            }}
          >
            <Text
              class="text-[11px] font-bold tracking-[0.4px] truncate"
              style={{
                color: rgbaColor(palette().onSurfaceVariant, isCalm() ? 0.85 : 0.8),
                flexShrink: 1,
              }}
            >
              {props.title}
            </Text>
          </View>
        ) : null
      ) : (
        <View
          class="items-center justify-center"
          style={{ paddingLeft: sideInset + 10, paddingRight: sideInset + 10 }}
        >
          <Divider orientation="horizontal" thickness={1} />
        </View>
      )}
    </View>
  );
}
