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
      }}
    >
      <Text style={{ fontSize: 14, fontWeight: "700", color: theme().colors.onSurface }}>
        同步服务凭证
      </Text>
      <TextInput
        value={endpoint()}
        placeholder="服务地址（https://...）"
        accessibilityLabel="服务地址"
        onChangeText={(text) => endpoint.set(text)}
      />
      <TextInput
        value={username()}
        placeholder="用户名"
        accessibilityLabel="用户名"
        onChangeText={(text) => username.set(text)}
      />
      <TextInput
        value={password()}
        placeholder="密码或访问令牌"
        accessibilityLabel="密码或访问令牌"
        secureTextEntry={true}
        onChangeText={(text) => password.set(text)}
      />
      {props.statusMessage ? (
        <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
          {props.statusMessage}
        </Text>
      ) : null}
      <View style={{ flexDirection: "row", justifyContent: "flex-end" }}>
        <Button
          variant="filled"
          size="extraSmall"
          shape="round"
          onPress={() =>
            props.onVerifyAndSave?.({
              endpoint: endpoint(),
              username: username(),
              password: password(),
            })
          }
        >
          {props.busy ? "验证中…" : "验证并保存"}
        </Button>
      </View>
    </View>
  );
}
