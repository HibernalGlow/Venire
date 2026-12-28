// vendor/ptilo/flutter/lib/workspace/ptilo_workspace_navigation.dart
import { Text, View, type JSX } from "nsh";
import { Button, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";
import { VenireGlyph } from "../../../venire-ui/src/components/icons/VenireGlyph";

export interface PtiloWorkspaceGesturesProps {
  readonly children?: JSX.Element;
  readonly onScrollToTop?: () => void;
  readonly onNavigateBack?: () => void;
  readonly onRefreshCurrent?: () => void;
  readonly onOpenSearch?: () => void;
  readonly onOpenSettings?: () => void;
  readonly testID?: string;
}

/**
 * Wraps the active workspace shell with navigation gesture affordances.
 * Native gesture trail recognition attaches via caller-supplied handlers.
 */
export function Tree__PtiloWorkspaceNavigation__withWorkspaceGestures(
  props: PtiloWorkspaceGesturesProps,
) {
  return (
    <View
      testID={props.testID ?? "ptilo-workspace-gesture-layer"}
      style={{ flex: 1 }}
    >
      {props.children}
    </View>
  );
}

export interface PtiloConfirmExitDialogProps {
  readonly visible?: boolean;
  readonly title?: string;
  readonly message?: string;
  readonly cancelLabel?: string;
  readonly confirmLabel?: string;
  readonly onCancel?: () => void;
  readonly onConfirm?: () => void;
}

export function Tree__PtiloWorkspaceNavigation__confirmExit(
  props: PtiloConfirmExitDialogProps,
) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;

  if (props.visible === false) {
    return null;
  }

  return (
    <View
      testID="ptilo_confirm_exit_dialog"
      style={{
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
      }}
    >
      <Card variant="elevated" radius={28} containerColor="surfaceContainerHigh">
        <View style={{ padding: 22, rowGap: 14, minWidth: 280, maxWidth: 400 }}>
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 10 }}>
            <VenireGlyph name="info" size={20} color={() => c().primary} />
            <Text
              style={{
                fontSize: 17,
                fontWeight: "800",
                color: c().onSurface,
              }}
            >
              {props.title ?? "确认退出应用"}
            </Text>
          </View>
          <Text
            style={{
              fontSize: 13.5,
              lineHeight: 20,
              color: c().onSurfaceVariant,
            }}
          >
            {props.message ?? "确定要退出 Ptilo 吗？当前未保存的草稿可能会丢失。"}
          </Text>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "flex-end",
              columnGap: 8,
            }}
          >
            <Button
              testID="ptilo_confirm_exit_cancel"
              variant="text"
              size="small"
              label={props.cancelLabel ?? "取消"}
              onPress={props.onCancel}
            />
            <Button
              testID="ptilo_confirm_exit_action"
              variant="filled"
              size="small"
              label={props.confirmLabel ?? "退出"}
              onPress={props.onConfirm}
            />
          </View>
        </View>
      </Card>
    </View>
  );
}
