/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_pawchive_account_card.dart`.
 *
 * Pawchive account login fields, action row, and card container.
 */

import { Text, TextInput, View, type JSX } from "nsh";
import { Button, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloPawchiveAccountCardProps {
  readonly endpoint?: string;
  readonly username?: string;
  readonly signedIn?: boolean;
  readonly busy?: boolean;
  readonly onChangeEndpoint?: (next: string) => void;
  readonly onChangeUsername?: (next: string) => void;
  readonly onSignIn?: () => void;
  readonly onSignOut?: () => void;
  readonly testID?: string;
}

/** Login form fields for Pawchive account card. */
export function Tree__PtiloPawchiveAccountCardState__loginFields(
  props: PtiloPawchiveAccountCardProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View style={{ rowGap: 8 }}>
      <TextInput
        value={props.endpoint ?? ""}
        placeholder="服务地址（URL）"
        accessibilityLabel="Pawchive 服务地址"
        onChange={(val) => props.onChangeEndpoint?.(val)}
        style={{
          height: 38,
          paddingHorizontal: 10,
          borderRadius: 10,
          borderWidth: 1,
          borderColor: theme().colors.outlineVariant,
          backgroundColor: theme().colors.surfaceContainerLowest,
          color: theme().colors.onSurface,
          fontSize: 13,
        }}
      />
      <TextInput
        value={props.username ?? ""}
        placeholder="用户名 / 令牌"
        accessibilityLabel="Pawchive 用户名或令牌"
        onChange={(val) => props.onChangeUsername?.(val)}
        style={{
          height: 38,
          paddingHorizontal: 10,
          borderRadius: 10,
          borderWidth: 1,
          borderColor: theme().colors.outlineVariant,
          backgroundColor: theme().colors.surfaceContainerLowest,
          color: theme().colors.onSurface,
          fontSize: 13,
        }}
      />
    </View>
  );
}

/** Action buttons row for signing in or out. */
export function Tree__PtiloPawchiveAccountCardState__actions(
  props: PtiloPawchiveAccountCardProps = {},
): JSX.Element {
  return (
    <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}>
      {props.signedIn && props.onSignOut ? (
        <Button
          variant="outlined"
          size="extraSmall"
          shape="round"
          disabled={Boolean(props.busy)}
          accessibilityLabel="退出 Pawchive 登录"
          onPress={() => props.onSignOut?.()}
        >
          退出登录
        </Button>
      ) : null}
      {props.onSignIn ? (
        <Button
          variant="filled"
          size="extraSmall"
          shape="round"
          disabled={Boolean(props.busy)}
          accessibilityLabel="登录 Pawchive"
          onPress={() => props.onSignIn?.()}
        >
          {props.busy ? "处理中…" : props.signedIn ? "重新连接" : "登录"}
        </Button>
      ) : null}
    </View>
  );
}

/** Complete Pawchive account card. */
export function Tree__PtiloPawchiveAccountCardState_build(
  props: PtiloPawchiveAccountCardProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      testID={props.testID ?? "ptilo_pawchive_account_card"}
      style={{
        padding: 14,
        borderRadius: 18,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text style={{ fontSize: 14, fontWeight: "700", color: theme().colors.onSurface }}>
          Pawchive 账号
        </Text>
        <Text
          style={{
            fontSize: 12,
            fontWeight: "600",
            color: props.signedIn ? theme().colors.primary : theme().colors.onSurfaceVariant,
          }}
        >
          {props.signedIn ? "已连接" : "未登录"}
        </Text>
      </View>
      <Divider />
      <Tree__PtiloPawchiveAccountCardState__loginFields {...props} />
      <Tree__PtiloPawchiveAccountCardState__actions {...props} />
    </View>
  );
}
