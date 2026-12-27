/**
 * Atomic 1:1 port of `_VenireGroupHeader` (`venire_sidebar_rows.dart`).
 *
 * Exact Flutter metrics:
 * - Always height `28px`
 * - `progress >= 0.35`: text with `opacity = clamp((progress - 0.35) / 0.65, 0, 1)`,
 *   padding `fromLTRB(sideInset + 6 = 18, 8, 12, 4)`, `11px` bold `onSurfaceVariant @ 0.78`.
 * - `progress < 0.35`: centered `1px` Divider with `px-[22px]` (`sideInset + 10`),
 *   color `outlineVariant @ 0.40`.
 */

import { Text, View } from "nsh";

export function VenireSidebarGroupHeader(props: {
  title: string;
  progress: () => number;
  isDark: () => boolean;
}) {
  const showText = () => props.progress() >= 0.35;
  const textOpacity = () =>
    Math.max(0, Math.min(1, (props.progress() - 0.35) / 0.65));

  return (
    <View class="h-[28px] justify-center">
      {showText() ? (
        <View
          class="pl-[18px] pr-[12px] pt-[8px] pb-[4px]"
          style={{ opacity: textOpacity() }}
        >
          <Text
            class="text-[11px] font-bold tracking-[0.4px]"
            style={{
              color: props.isDark()
                ? "rgba(154,158,166,0.78)"
                : "rgba(91,96,107,0.78)",
            }}
          >
            {props.title}
          </Text>
        </View>
      ) : (
        <View class="px-[22px] items-center justify-center">
          <View
            class="w-full h-[1px]"
            style={{
              backgroundColor: props.isDark()
                ? "rgba(38,41,46,0.40)"
                : "rgba(223,226,232,0.40)",
            }}
          />
        </View>
      )}
    </View>
  );
}
