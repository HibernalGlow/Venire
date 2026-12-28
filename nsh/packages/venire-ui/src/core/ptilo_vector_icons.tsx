// Rewritten from vendor/ptilo/flutter/lib/core/ptilo_vector_icons.dart
import { Text, View } from "nsh";
import { Icon } from "nsh-m3";
import { useVenireExpressiveTheme } from "../components/expressive/expressive_theme";

export interface PtiloVectorIconProps {
  readonly source: () => string;
  readonly size?: number;
  readonly color?: () => string | undefined;
  readonly accessibilityLabel?: string;
  readonly testID?: string;
}

export function Tree_PtiloVectorIcon_build(props: PtiloVectorIconProps) {
  const theme = useVenireExpressiveTheme();
  const tint = () => (props.color?.() ? props.color()! : theme().colors.onSurface);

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

export interface PtiloBrandLogoProps {
  readonly label?: () => string;
  readonly iconSource?: () => string | undefined;
  readonly size?: number;
}

export function Tree_PtiloBrandLogo_build(props: PtiloBrandLogoProps) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;
  const dim = props.size ?? 28;
  const icon = () => props.iconSource?.();

  return (
    <View
      accessibilityLabel={props.label ? props.label() : "Ptilo"}
      class="flex-row items-center gap-[8px]"
    >
      <View
        class="rounded-[10px] items-center justify-center shrink-0"
        style={{
          width: dim,
          height: dim,
          backgroundColor: colors().primaryContainer,
        }}
      >
        {icon() ? (
          <Icon source={icon()!} size={Math.round(dim * 0.62)} color={colors().onPrimaryContainer} />
        ) : (
          <Text
            class="font-extrabold"
            style={{ fontSize: Math.round(dim * 0.5), color: colors().onPrimaryContainer }}
          >
            P
          </Text>
        )}
      </View>
      {props.label ? (
        <Text class="text-[15px] font-bold truncate" style={{ color: colors().onSurface }}>
          {props.label()}
        </Text>
      ) : null}
    </View>
  );
}
