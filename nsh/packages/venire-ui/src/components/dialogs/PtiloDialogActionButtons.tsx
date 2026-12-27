/**
 * Independent Group F adapters for dialog Cancel & Confirm buttons and footer row.
 *
 * Grounded 1:1 in:
 * - `vendor/ptilo/flutter/lib/features/dialogs/ptilo_mirror_filter_dialog.dart#L78-L99`
 * - `vendor/ptilo/flutter/lib/features/reactions/ptilo_reaction_batch_dialogs.dart#L148-L163`
 *
 * Modal host & side-effect integration is owned by the coordinator; these leaf
 * adapters expose `disabled`, single-fire confirm protection, cancel-without-submit,
 * and `onRestoreFocus` callbacks.
 */

import { signal, Text, View } from "nsh";
import {
  detailHexAlpha,
  type VenireDetailScheme,
} from "../detail/detail_tokens";
import {
  createPtiloDialogSubmitGuard,
  type PtiloDialogSubmitGuard,
} from "./ptilo_dialog_models";

export interface PtiloDialogCancelButtonProps {
  readonly label: () => string;
  readonly scheme: () => VenireDetailScheme;
  readonly disabled?: () => boolean;
  readonly guard?: PtiloDialogSubmitGuard;
  readonly onCancel?: () => void;
  readonly onRestoreFocus?: () => void;
  readonly testID?: string;
}

/** Independent TextButton cancel/reset control. Never triggers confirm. */
export function PtiloDialogCancelButton(props: PtiloDialogCancelButtonProps) {
  const isDisabled = () => Boolean(props.disabled?.());
  const fg = () =>
    isDisabled()
      ? detailHexAlpha(props.scheme().onSurface, 0.38)
      : props.scheme().primary;

  const handlePress = () => {
    if (isDisabled()) return;
    if (props.guard) {
      props.guard.cancelOnce(props.onCancel, props.onRestoreFocus);
      return;
    }
    props.onCancel?.();
    props.onRestoreFocus?.();
  };

  return (
    <View
      role="button"
      testID={props.testID ?? "ptilo_dialog_cancel_btn"}
      accessibilityLabel={props.label()}
      accessibilityState={{ disabled: isDisabled() }}
      onPress={handlePress}
      style={{
        minHeight: 40,
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 999,
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        cursor: isDisabled() ? "default" : "pointer",
      }}
      hoverStyle={
        isDisabled()
          ? {}
          : { backgroundColor: detailHexAlpha(props.scheme().primary, 0.08) }
      }
      activeStyle={isDisabled() ? {} : { opacity: 0.82 }}
    >
      <Text
        style={{
          fontFamily: "PingFang SC",
          fontSize: 14,
          lineHeight: 20,
          letterSpacing: 0.1,
          fontWeight: "600",
          color: fg(),
          numberOfLines: 1,
        }}
      >
        {props.label()}
      </Text>
    </View>
  );
}

export interface PtiloDialogConfirmButtonProps {
  readonly label: () => string;
  readonly scheme: () => VenireDetailScheme;
  readonly disabled?: () => boolean;
  readonly danger?: boolean;
  /** When true (default), rapid repeated taps only fire `onConfirm` once. */
  readonly singleFire?: boolean;
  /** Optional external guard shared with a sibling Cancel button. */
  readonly guard?: PtiloDialogSubmitGuard;
  /** Incrementing token resets the internal single-fire lock when reopened. */
  readonly resetToken?: () => number;
  readonly onConfirm: () => void;
  readonly onRestoreFocus?: () => void;
  readonly testID?: string;
}

/** Independent FilledButton confirm control with built-in single-fire guard. */
export function PtiloDialogConfirmButton(props: PtiloDialogConfirmButtonProps) {
  const localFired = signal(false);
  let lastResetToken = props.resetToken ? props.resetToken() : 0;

  const syncReset = () => {
    if (!props.resetToken) return;
    const current = props.resetToken();
    if (current !== lastResetToken) {
      lastResetToken = current;
      localFired.set(false);
    }
  };

  const singleFireEnabled = props.singleFire !== false;
  const isLocked = () => {
    syncReset();
    if (!singleFireEnabled) return false;
    if (props.guard) return props.guard.isSettled();
    return localFired();
  };
  const isDisabled = () => Boolean(props.disabled?.()) || isLocked();

  const bg = () => {
    if (isDisabled()) {
      return detailHexAlpha(props.scheme().onSurface, 0.12);
    }
    return props.danger ? props.scheme().error : props.scheme().primary;
  };
  const fg = () => {
    if (isDisabled()) {
      return detailHexAlpha(props.scheme().onSurface, 0.38);
    }
    return props.danger
      ? props.scheme().onErrorContainer
      : props.scheme().onPrimary;
  };

  const handlePress = () => {
    syncReset();
    if (isDisabled()) return;
    if (props.guard && singleFireEnabled) {
      props.guard.confirmOnce(props.onConfirm, props.onRestoreFocus);
      return;
    }
    if (singleFireEnabled) {
      if (localFired()) return;
      localFired.set(true);
    }
    props.onConfirm();
    props.onRestoreFocus?.();
  };

  return (
    <View
      role="button"
      testID={props.testID ?? "ptilo_dialog_confirm_btn"}
      accessibilityLabel={props.label()}
      accessibilityState={{ disabled: isDisabled() }}
      onPress={handlePress}
      style={{
        minHeight: 40,
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 999,
        backgroundColor: bg(),
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        cursor: isDisabled() ? "default" : "pointer",
      }}
      hoverStyle={isDisabled() ? {} : { opacity: 0.92 }}
      activeStyle={isDisabled() ? {} : { opacity: 0.84 }}
    >
      <Text
        style={{
          fontFamily: "PingFang SC",
          fontSize: 14,
          lineHeight: 20,
          letterSpacing: 0.1,
          fontWeight: "700",
          color: fg(),
          numberOfLines: 1,
        }}
      >
        {props.label()}
      </Text>
    </View>
  );
}

export interface PtiloDialogActionRowProps {
  readonly cancelLabel?: () => string;
  readonly confirmLabel: () => string;
  readonly scheme: () => VenireDetailScheme;
  readonly cancelDisabled?: () => boolean;
  readonly confirmDisabled?: () => boolean;
  readonly dangerConfirm?: boolean;
  readonly resetToken?: () => number;
  readonly onCancel?: () => void;
  readonly onConfirm: () => void;
  readonly onRestoreFocus?: () => void;
  readonly testID?: string;
  readonly cancelTestID?: string;
  readonly confirmTestID?: string;
}

/**
 * 1:1 port of the dialog footer action row (`TextButton` + `Spacer` + `FilledButton`).
 * Shares a single-fire guard across Cancel and Confirm so canceling prevents
 * any subsequent submit, and confirming fires at most once.
 */
export function PtiloDialogActionRow(props: PtiloDialogActionRowProps) {
  const guard = createPtiloDialogSubmitGuard();
  const settled = signal(false);
  let lastToken = props.resetToken ? props.resetToken() : 0;

  const ensureSynced = () => {
    if (!props.resetToken) return;
    const current = props.resetToken();
    if (current !== lastToken) {
      lastToken = current;
      guard.reset();
      settled.set(false);
    }
  };

  return (
    <View
      testID={props.testID ?? "ptilo_dialog_action_row"}
      style={{
        width: "100%",
        flexDirection: "row",
        alignItems: "center",
        columnGap: 10,
      }}
    >
      <PtiloDialogCancelButton
        testID={props.cancelTestID ?? "ptilo_dialog_cancel_btn"}
        label={props.cancelLabel ?? (() => "取消")}
        scheme={props.scheme}
        disabled={() => {
          ensureSynced();
          return Boolean(props.cancelDisabled?.()) || settled();
        }}
        onCancel={() => {
          ensureSynced();
          if (guard.cancelOnce(props.onCancel, props.onRestoreFocus)) {
            settled.set(true);
          }
        }}
      />
      <View style={{ flex: 1 }} />
      <PtiloDialogConfirmButton
        testID={props.confirmTestID ?? "ptilo_dialog_confirm_btn"}
        label={props.confirmLabel}
        scheme={props.scheme}
        danger={props.dangerConfirm}
        singleFire={true}
        resetToken={props.resetToken}
        disabled={() => {
          ensureSynced();
          return Boolean(props.confirmDisabled?.()) || settled();
        }}
        onConfirm={() => {
          ensureSynced();
          if (guard.confirmOnce(props.onConfirm, props.onRestoreFocus)) {
            settled.set(true);
          }
        }}
      />
    </View>
  );
}
