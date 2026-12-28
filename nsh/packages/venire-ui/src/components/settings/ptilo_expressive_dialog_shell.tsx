/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_expressive_dialog_shell.dart`.
 *
 * Shared expressive dialog shell with title, subtitle, scrollable body slot, and footer actions.
 */

import { Text, View, type JSX } from "nsh";
import { Button, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  configureVenireLayoutSpring,
  resolveM3MotionToken,
  resolveVenireMotionSpec,
  useVenireMotion,
  type VenireMotionTier,
} from "../expressive/expressive_motion";

export interface PtiloExpressiveDialogShellMotionSpec {
  readonly role: "overlayDialog";
  readonly m3Token: ReturnType<typeof resolveM3MotionToken>;
  readonly durationMs: number;
  readonly enableSpatialTransform: boolean;
  readonly isInstant: boolean;
}

export function resolveDialogShellMotionSpec(
  tier: VenireMotionTier,
  systemReducedMotion = false,
): PtiloExpressiveDialogShellMotionSpec {
  const spec = resolveVenireMotionSpec("overlayDialog", tier, systemReducedMotion);
  return {
    role: "overlayDialog",
    m3Token: resolveM3MotionToken("overlayDialog"),
    durationMs: spec.durationMs,
    enableSpatialTransform: spec.enableSpatialTransform,
    isInstant: spec.isInstant,
  };
}

export interface PtiloExpressiveDialogShellProps {
  readonly title?: string;
  readonly subtitle?: string;
  readonly children?: JSX.Element;
  readonly actions?: JSX.Element;
  readonly onClose?: () => void;
  readonly testID?: string;
}

/** Shared expressive modal dialog container shell. */
export function Tree_PtiloExpressiveDialogShell_build(
  props: PtiloExpressiveDialogShellProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const motion = useVenireMotion();
  const handleClose = () => {
    configureVenireLayoutSpring("overlayDialog", motion().tier, motion().systemReducedMotion);
    props.onClose?.();
  };

  return (
    <View
      testID={props.testID ?? "ptilo_expressive_dialog_shell"}
      accessibilityLabel={`${props.title ?? "设置"}对话框`}
      style={{
        padding: 18,
        borderRadius: 24,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 12,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <View style={{ flexShrink: 1, rowGap: 2 }}>
          <Text style={{ fontSize: 17, fontWeight: "700", color: theme().colors.onSurface }}>
            {props.title ?? "设置"}
          </Text>
          {props.subtitle ? (
            <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
              {props.subtitle}
            </Text>
          ) : null}
        </View>
        {props.onClose ? (
          <Button
            variant="text"
            size="extraSmall"
            shape="round"
            accessibilityLabel="关闭对话框"
            onPress={handleClose}
          >
            关闭
          </Button>
        ) : null}
      </View>

      <Divider />
      {props.children ?? null}
      {props.actions ? (
        <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}>
          {props.actions}
        </View>
      ) : null}
    </View>
  );
}
