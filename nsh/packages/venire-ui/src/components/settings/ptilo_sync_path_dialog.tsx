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
      }}
    >
      <Text style={{ fontSize: 16, fontWeight: "700", color: theme().colors.onSurface }}>
        {props.title ?? "同步目录路径"}
      </Text>
      <TextInput
        value={path()}
        placeholder="/venire/ptilo-sync"
        accessibilityLabel="同步目录路径"
        onChangeText={(text) => path.set(text)}
      />
      <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}>
        <Button variant="text" size="extraSmall" shape="round" onPress={() => props.onCancel?.()}>
          取消
        </Button>
        <Button
          variant="filled"
          size="extraSmall"
          shape="round"
          onPress={() => props.onConfirm?.(path())}
        >
          保存
        </Button>
      </View>
    </View>
  );
}
