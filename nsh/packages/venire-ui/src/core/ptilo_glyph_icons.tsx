// Rewritten from vendor/ptilo/flutter/lib/core/ptilo_glyph_icons.dart
import { View } from "nsh";
import { Icon } from "nsh-m3";
import { useVenireExpressiveTheme } from "../components/expressive/expressive_theme";

export interface PtiloGlyphIconProps {
  readonly source: () => string;
  readonly size?: number;
  readonly color?: () => string | undefined;
  readonly accessibilityLabel?: string;
  readonly testID?: string;
}

export function Tree_PtiloGlyphIcon_build(props: PtiloGlyphIconProps) {
  const theme = useVenireExpressiveTheme();
  const tint = () => (props.color?.() ? props.color()! : theme().colors.onSurfaceVariant);

  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      role={props.accessibilityLabel ? "image" : "none"}
      class="items-center justify-center shrink-0"
    >
      <Icon source={props.source()} size={props.size ?? 20} color={tint()} />
    </View>
  );
}
