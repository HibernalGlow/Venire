// Rewrite of vendor/ptilo/flutter/lib/features/x/ptilo_x_revoke.dart
import { signal, Text, View, type VNode } from "nsh";
import { Button, Card, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloXRevokeDialogProps {
  readonly busy?: boolean;
  readonly initialRemoveRemote?: boolean;
  readonly title?: string;
  readonly body?: string;
  readonly onCancel?: () => void;
  readonly onConfirm?: (opts: { readonly removeRemote: boolean }) => void;
}

/**
 * Confirmation dialog for revoking the active X session locally and optionally remotely.
 */
export function Tree__PtiloXRevoke__revokeSession(
  props: PtiloXRevokeDialogProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const removeRemote = signal(Boolean(props.initialRemoveRemote));

  return (
    <Card
      testID="x_revoke_session_dialog"
      variant="filled"
      shape="extraLarge"
      containerColor="surfaceContainerHigh"
      accessibilityLabel="撤销 X 会话确认对话框"
      style={{
        width: "100%",
        maxWidth: 440,
        padding: 20,
        rowGap: 12,
      }}
    >
      <Text
        style={{
          fontSize: 18,
          fontWeight: "700",
          color: scheme().onSurface,
        }}
      >
        {props.title ?? "断开 X 账号连接？"}
      </Text>

      <Text
        style={{
          fontSize: 13,
          color: scheme().onSurfaceVariant,
        }}
      >
        {props.body ??
          "将清除本地 X 会话缓存与时间线状态。你可以选择是否同时撤销远端会话令牌。"}
      </Text>

      <Chip
        variant="filter"
        testID="x_revoke_remote_checkbox"
        label={removeRemote() ? "同时注销远端会话" : "仅断开本地连接"}
        selected={removeRemote()}
        accessibilityLabel="切换是否同时注销远端 X 会话"
        onPress={() => removeRemote.update((v) => !v)}
      />

      <View
        style={{
          flexDirection: "row",
          justifyContent: "flex-end",
          columnGap: 8,
          paddingTop: 4,
        }}
      >
        <Button
          testID="x_revoke_cancel_btn"
          variant="text"
          size="small"
          label="取消"
          disabled={Boolean(props.busy)}
          accessibilityLabel="取消断开 X 账号"
          onPress={() => props.onCancel?.()}
        />
        <Button
          testID="x_revoke_confirm_btn"
          variant="filled"
          size="small"
          label={props.busy ? "断开中…" : "确认断开"}
          disabled={Boolean(props.busy)}
          accessibilityLabel="确认断开 X 账号会话"
          onPress={() => props.onConfirm?.({ removeRemote: removeRemote() })}
        />
      </View>
    </Card>
  );
}
