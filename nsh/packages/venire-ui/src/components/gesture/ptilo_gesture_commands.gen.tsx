// Hand-rewritten NSH TSX component from vendor/ptilo/flutter/lib/features/gesture/ptilo_gesture_commands.dart (R45).
// Preserves legacy `Tree_PtiloGestureCommandLayer_build` export while exposing typed `PtiloGestureCommandLayer`.

import { Text, View } from "nsh";
import { Icon } from "nsh-m3";
import { PLAY_ARROW } from "nsh-m3/icons/rounded";
import type { JSX } from "nsh/jsx-runtime";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloGestureCommandSpec {
  readonly id: string;
  readonly label: string;
  readonly hint?: string;
  readonly onTrigger?: () => void;
}

export interface PtiloGestureCommandLayerProps {
  readonly enabled?: boolean;
  readonly activeHint?: string | null;
  readonly commands?: readonly PtiloGestureCommandSpec[];
  readonly onTriggerCommand?: (commandId: string) => void;
  readonly children?: JSX.Element;
  readonly testID?: string;
}

export function PtiloGestureCommandLayer(props: PtiloGestureCommandLayerProps) {
  const theme = useVenireExpressiveTheme();
  const enabled = () => props.enabled !== false;

  return (
    <View
      testID={props.testID ?? "ptilo-gesture-command-layer"}
      style={{ flex: 1, position: "relative" }}
    >
      {props.children ?? null}
      {enabled() && props.activeHint ? (
        <View
          accessibilityLabel={props.activeHint}
          style={{
            position: "absolute",
            top: 12,
            alignSelf: "center",
            paddingHorizontal: 12,
            paddingVertical: 6,
            borderRadius: 999,
            backgroundColor: theme().colors.secondaryContainer,
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
          }}
        >
          <Icon source={PLAY_ARROW} size={14} color="onSecondaryContainer" />
          <Text
            style={{
              fontSize: 12,
              lineHeight: 16,
              fontWeight: "700",
              color: theme().colors.onSecondaryContainer,
            }}
          >
            {props.activeHint}
          </Text>
        </View>
      ) : null}
      {enabled() && props.commands?.length ? (
        <View
          style={{
            position: "absolute",
            right: 12,
            bottom: 12,
            flexDirection: "row",
            flexWrap: "wrap",
            gap: 6,
          }}
        >
          {props.commands.map((cmd) => (
            <View
              testID={`ptilo-gesture-cmd-${cmd.id}`}
              role="button"
              accessibilityLabel={cmd.hint ? `${cmd.label}：${cmd.hint}` : cmd.label}
              onPress={() => {
                cmd.onTrigger?.();
                props.onTriggerCommand?.(cmd.id);
              }}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
                backgroundColor: theme().colors.surfaceContainerHigh,
                borderWidth: 1,
                borderColor: theme().colors.outlineVariant,
              }}
            >
              <Text
                style={{
                  fontSize: 11,
                  lineHeight: 15,
                  fontWeight: "600",
                  color: theme().colors.onSurface,
                }}
              >
                {cmd.label}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

export function Tree_PtiloGestureCommandLayer_build(
  props: PtiloGestureCommandLayerProps = {},
) {
  return <PtiloGestureCommandLayer {...props} />;
}
