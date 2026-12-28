// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_detail_expressive_follow_button.dart

import { Pressable, Show, Text, View, createSignal } from "nsh";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";

export function sanitizeFollowLabel(raw: string): string {
  return raw.trim().replace(/^\++\s*/, "");
}

export interface PtiloExpressiveFollowButtonProps {
  readonly isFollowed?: boolean;
  readonly followLabel?: string;
  readonly followingLabel?: string;
  readonly busy?: boolean;
  readonly height?: number;
  readonly onPressed?: () => void;
}

export function PtiloExpressiveFollowButton(
  props: PtiloExpressiveFollowButtonProps,
) {
  const theme = useVenireExpressiveTheme();
  const [pressed, setPressed] = createSignal(false);

  const followed = () => props.isFollowed ?? false;
  const busy = () => props.busy ?? false;
  const height = () => props.height ?? 32;
  const labelText = () => {
    if (followed()) return props.followingLabel ?? "已关注";
    return sanitizeFollowLabel(props.followLabel ?? "关注");
  };

  const backgroundColor = () =>
    followed()
      ? theme().scheme.tertiaryContainer
      : theme().scheme.primaryContainer;

  const foregroundColor = () =>
    followed()
      ? theme().scheme.onTertiaryContainer
      : theme().scheme.onPrimaryContainer;

  const borderRadius = () => {
    if (pressed()) return followed() ? 16 : 9;
    return followed() ? 999 : 12;
  };

  return (
    <Pressable
      role="button"
      disabled={busy() || !props.onPressed}
      onPress={() => {
        if (!busy()) props.onPressed?.();
      }}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={() => ({
        minHeight: height(),
        paddingHorizontal: 11,
        paddingVertical: 5,
        borderRadius: borderRadius(),
        backgroundColor: backgroundColor(),
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 4,
        opacity: pressed() ? 0.9 : busy() ? 0.72 : 1,
        transform: [{ scale: pressed() ? 0.94 : 1 }],
      })}
    >
      <Show
        when={() => busy()}
        fallback={
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <Show when={() => !followed()}>
              <Text
                style={() => ({
                  fontSize: 13,
                  fontWeight: "700",
                  color: foregroundColor(),
                })}
              >
                +
              </Text>
            </Show>
            <Text
              style={() => ({
                fontSize: 12,
                fontWeight: "700",
                color: foregroundColor(),
              })}
            >
              {labelText()}
            </Text>
            <Show when={() => followed()}>
              <DetailGlyph name="check" size={14} color={foregroundColor} />
            </Show>
          </View>
        }
      >
        <View
          style={() => ({
            width: 14,
            height: 14,
            borderRadius: 999,
            borderWidth: 2,
            borderColor: foregroundColor(),
            opacity: 0.75,
          })}
        />
      </Show>
    </Pressable>
  );
}

export function Tree__PtiloExpressiveFollowButtonState_build(
  props: PtiloExpressiveFollowButtonProps,
) {
  return <PtiloExpressiveFollowButton {...props} />;
}
