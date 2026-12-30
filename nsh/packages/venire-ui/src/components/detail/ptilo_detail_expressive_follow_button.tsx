// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_detail_expressive_follow_button.dart

import { Pressable, Show, Text, View, createSignal } from "nsh";
import {
  buildVenireTransitionStyle,
  useVenireExpressiveTheme,
  useVenireMotionRole,
} from "../expressive";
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
  const motion = useVenireMotionRole("microEffect");
  const [pressed, setPressed] = createSignal(false);

  const followed = () => props.isFollowed ?? false;
  const busy = () => props.busy ?? false;
  const isDisabled = () => busy() || !props.onPressed;
  const height = () => props.height ?? 32;

  const followText = () => sanitizeFollowLabel(props.followLabel ?? "关注") || "关注";
  const followingText = () => props.followingLabel?.trim() || "已关注";
  const labelText = () => (followed() ? followingText() : followText());

  const a11yLabel = () => {
    if (busy()) {
      return followed() ? "正在取消关注" : "正在关注";
    }
    return followed()
      ? `${followingText()}，点击取消关注`
      : `${followText()}，点击关注`;
  };

  const colors = () => theme().colors;
  const isDark = () => theme().isDark;

  const backgroundColor = () =>
    followed()
      ? colors().tertiaryContainer
      : colors().primaryContainer;

  const foregroundColor = () =>
    followed()
      ? colors().onTertiaryContainer
      : colors().onPrimaryContainer;

  const borderColor = () =>
    isDark() || followed()
      ? colors().outlineVariant
      : colors().primaryContainer;

  const borderRadius = () => {
    if (pressed()) return followed() ? 16 : 9;
    return followed() ? 999 : 12;
  };

  return (
    <Pressable
      role="button"
      accessibilityLabel={a11yLabel()}
      accessibilityState={{
        selected: followed(),
        busy: busy(),
        disabled: isDisabled(),
      }}
      disabled={isDisabled()}
      onPress={() => {
        if (!busy()) props.onPressed?.();
      }}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={() => ({
        ...buildVenireTransitionStyle(
          motion(),
          "transform, border-radius, background-color, opacity",
        ),
        minHeight: height(),
        paddingHorizontal: 11,
        paddingVertical: 5,
        borderRadius: borderRadius(),
        borderWidth: isDark() ? 1 : 0.5,
        borderColor: borderColor(),
        backgroundColor: backgroundColor(),
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 4,
        opacity: pressed() ? 0.9 : busy() ? (isDark() ? 0.78 : 0.72) : isDisabled() ? 0.58 : 1,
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
            opacity: isDark() ? 0.85 : 0.75,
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
