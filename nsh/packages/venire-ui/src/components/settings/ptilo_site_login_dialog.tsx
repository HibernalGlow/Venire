/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_site_login_dialog.dart`.
 *
 * Site API / credential login dialog and reusable field helper.
 */

import { Text, TextInput, View, signal, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloSiteLoginDialogProps {
  readonly siteName?: string;
  readonly hint?: string;
  readonly username?: string;
  readonly onVerifyAndSave?: (payload: {
    username: string;
    apiKey: string;
    cookie: string;
  }) => void;
  readonly onLogout?: () => void;
  readonly onCancel?: () => void;
  readonly testID?: string;
}

export function Tree_showPtiloSiteApiDialog(
  props: PtiloSiteLoginDialogProps = {},
): JSX.Element {
  return Tree__PtiloSiteLoginBodyState_build(props);
}

export function Tree__PtiloSiteLoginBodyState__field(
  props: {
    readonly label?: string;
    readonly value?: string;
    readonly secret?: boolean;
    readonly onChangeText?: (text: string) => void;
  } = {},
): JSX.Element {
  return (
    <TextInput
      value={props.value ?? ""}
      placeholder={props.label ?? "请输入"}
      accessibilityLabel={props.label ?? "输入项"}
      secureTextEntry={Boolean(props.secret)}
      onChangeText={(text) => props.onChangeText?.(text)}
    />
  );
}

export function Tree__PtiloSiteLoginBodyState_build(
  props: PtiloSiteLoginDialogProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const username = signal(props.username ?? "");
  const apiKey = signal("");
  const cookie = signal("");

  return (
    <View
      testID={props.testID ?? "ptilo_site_login_dialog"}
      accessibilityLabel={`${props.siteName ?? "站点"} 登录对话框`}
      style={{
        padding: 18,
        borderRadius: 22,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <Text
        style={{
          fontSize: 16,
          fontWeight: "700",
          color: theme().colors.onSurface,
          flexShrink: 1,
        }}
      >
        {`登录 ${props.siteName ?? "站点"}`}
      </Text>
      <Text
        style={{
          fontSize: 12,
          color: theme().colors.onSurfaceVariant,
          flexShrink: 1,
        }}
      >
        {props.hint ??
          "在站点「My Account → API Key」生成 API Key；登录后可突破匿名 2 标签搜索限制。"}
      </Text>

      <Tree__PtiloSiteLoginBodyState__field
        label="用户名"
        value={username()}
        onChangeText={(text) => username.set(text)}
      />
      <Tree__PtiloSiteLoginBodyState__field
        label="API Key"
        value={apiKey()}
        secret={true}
        onChangeText={(text) => apiKey.set(text)}
      />
      <Tree__PtiloSiteLoginBodyState__field
        label="Cookie（可选，过盾用）"
        value={cookie()}
        secret={true}
        onChangeText={(text) => cookie.set(text)}
      />

      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <Button
          variant="text"
          size="extraSmall"
          shape="round"
          accessibilityLabel={`退出 ${props.siteName ?? "站点"} 登录`}
          onPress={() => props.onLogout?.()}
        >
          退出登录
        </Button>
        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
          <Button
            variant="text"
            size="extraSmall"
            shape="round"
            accessibilityLabel="取消登录"
            onPress={() => props.onCancel?.()}
          >
            取消
          </Button>
          <Button
            variant="filled"
            size="extraSmall"
            shape="round"
            accessibilityLabel={`验证并保存 ${props.siteName ?? "站点"} 登录凭据`}
            onPress={() =>
              props.onVerifyAndSave?.({
                username: username(),
                apiKey: apiKey(),
                cookie: cookie(),
              })
            }
          >
            验证并保存
          </Button>
        </View>
      </View>
    </View>
  );
}
