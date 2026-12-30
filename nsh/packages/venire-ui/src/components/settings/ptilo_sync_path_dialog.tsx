/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_sync_path_dialog.dart`.
 *
 * Dialog for editing the remote/local sync directory path.
 */

import { Text, TextInput, View, signal, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloSyncPathDialogProps {
  readonly title?: string;
  readonly initialPath?: string;
  readonly onCancel?: () => void;
  readonly onConfirm?: (path: string) => void;
  readonly testID?: string;
}

export function Tree__PtiloSyncPathDialogState_build(
  props: PtiloSyncPathDialogProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const path = signal(props.initialPath ?? "");
  const errorText = signal("");

  return (
    <View
      testID={props.testID ?? "ptilo_sync_path_dialog"}
      style={{
        padding: 18,
        borderRadius: 22,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 12,
        minWidth: 0,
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
        {props.title?.trim() ? props.title : "同步目录路径"}
      </Text>
      <Text
        style={{
          fontSize: 12,
          color: theme().colors.onSurfaceVariant,
          flexShrink: 1,
        }}
      >
        请输入远端或本地同步目录路径，例如 /venire/ptilo-sync
      </Text>
      <TextInput
        value={path()}
        placeholder="/venire/ptilo-sync"
        accessibilityLabel="同步目录路径"
        onChangeText={(text) => {
          path.set(text);
          if (errorText()) errorText.set("");
        }}
      />
      {errorText() ? (
        <Text
          style={{
            fontSize: 12,
            color: theme().colors.error,
            flexShrink: 1,
          }}
        >
          {errorText()}
        </Text>
      ) : null}
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          justifyContent: "flex-end",
          gap: 8,
          minWidth: 0,
        }}
      >
        <Button
          variant="text"
          size="extraSmall"
          shape="round"
          accessibilityLabel="取消编辑同步目录路径"
          onPress={() => props.onCancel?.()}
        >
          取消
        </Button>
        <Button
          variant="filled"
          size="extraSmall"
          shape="round"
          accessibilityLabel="保存同步目录路径"
          onPress={() => {
            const trimmed = path().trim();
            if (!trimmed) {
              errorText.set("请输入有效的同步目录路径");
              return;
            }
            props.onConfirm?.(trimmed);
          }}
        >
          保存
        </Button>
      </View>
    </View>
  );
}
