/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_sync_login.dart`.
 *
 * Sync account login credential fields (endpoint, username, password/token).
 */

import { Text, TextInput, View, signal, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloSyncLoginFieldsProps {
  readonly endpoint?: string;
  readonly username?: string;
  readonly busy?: boolean;
  readonly statusMessage?: string;
  readonly onVerifyAndSave?: (payload: {
    endpoint: string;
    username: string;
    password: string;
  }) => void;
  readonly testID?: string;
}

export function Tree__SyncLogin__loginFields(
  props: PtiloSyncLoginFieldsProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const endpoint = signal(props.endpoint ?? "");
  const username = signal(props.username ?? "");
  const password = signal("");
  const isBusy = Boolean(props.busy);
  const statusText = props.statusMessage?.trim()
    ? props.statusMessage
    : isBusy
      ? "正在验证同步服务凭证…"
      : "";
  const isError =
    statusText.includes("失败") ||
    statusText.includes("错误") ||
    statusText.includes("无效") ||
    statusText.includes("异常");

  return (
    <View
      testID={props.testID ?? "ptilo_sync_login_fields"}
      style={{
        padding: 14,
        borderRadius: 16,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
        minWidth: 0,
      }}
    >
      <Text
        style={{
          fontSize: 14,
          fontWeight: "700",
          color: theme().colors.onSurface,
          flexShrink: 1,
        }}
      >
        同步服务凭证
      </Text>
      <TextInput
        value={endpoint()}
        placeholder="服务地址（https://...）"
        accessibilityLabel="服务地址"
        accessibilityState={{ disabled: isBusy }}
        onChangeText={(text) => endpoint.set(text)}
      />
      <TextInput
        value={username()}
        placeholder="用户名"
        accessibilityLabel="用户名"
        accessibilityState={{ disabled: isBusy }}
        onChangeText={(text) => username.set(text)}
      />
      <TextInput
        value={password()}
        placeholder="密码或访问令牌"
        accessibilityLabel="密码或访问令牌"
        accessibilityState={{ disabled: isBusy }}
        secureTextEntry={true}
        onChangeText={(text) => password.set(text)}
      />
      {statusText ? (
        <Text
          style={{
            fontSize: 12,
            color: isError ? theme().colors.error : theme().colors.onSurfaceVariant,
            flexShrink: 1,
          }}
        >
          {statusText}
        </Text>
      ) : null}
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          justifyContent: "flex-end",
          gap: 6,
          minWidth: 0,
        }}
      >
        <Button
          variant="filled"
          size="extraSmall"
          shape="round"
          accessibilityLabel={isBusy ? "正在验证同步服务凭证" : "验证并保存同步服务凭证"}
          accessibilityState={{ busy: isBusy, disabled: isBusy }}
          onPress={() => {
            if (isBusy) return;
            props.onVerifyAndSave?.({
              endpoint: endpoint().trim(),
              username: username().trim(),
              password: password(),
            });
          }}
        >
          {isBusy ? "验证中…" : "验证并保存"}
        </Button>
      </View>
    </View>
  );
}
