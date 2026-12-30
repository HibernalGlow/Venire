// Rewritten from vendor/ptilo/flutter/lib/features/me/ptilo_me_widgets.dart#MeTinyBadge.build
import { Text, View } from "nsh";

export interface MeTinyBadgeProps {
  readonly testID?: string;
  readonly text: () => string;
  readonly bg: () => string;
  readonly fg: () => string;
}

export function MeTinyBadge(props: MeTinyBadgeProps) {
  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.text()}
      style={{
        paddingHorizontal: 8,
        paddingVertical: 3,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 999,
        backgroundColor: props.bg(),
        maxWidth: 120,
        minWidth: 0,
        flexShrink: 0,
        overflow: "hidden",
      }}
    >
      <Text
        class="truncate"
        style={{
          fontSize: 11,
          lineHeight: 16,
          letterSpacing: 0.5,
          fontWeight: "600",
          minWidth: 0,
          color: props.fg(),
        }}
      >
        {props.text()}
      </Text>
    </View>
  );
}
