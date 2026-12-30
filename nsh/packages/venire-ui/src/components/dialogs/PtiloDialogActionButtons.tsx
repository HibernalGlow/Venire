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
  detailParseHex,
  type VenireDetailScheme,
} from "../detail/detail_tokens";
import {
  createPtiloDialogSubmitGuard,
  type PtiloDialogSubmitGuard,
} from "./ptilo_dialog_models";

function channelLuminance(c: number): number {
  const s = Math.max(0, Math.min(255, c)) / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = detailParseHex(hex);
  return (
    0.2126 * channelLuminance(r) +
    0.7152 * channelLuminance(g) +
    0.0722 * channelLuminance(b)
  );
}

function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Picks the highest-contrast foreground token from the active scheme when a
 * custom dynamic palette provides a low-contrast paired token (< 4.5:1).
 */
function ensureReadableForeground(
  bgHex: string,
  preferredFgHex: string,
  scheme: VenireDetailScheme,
  minRatio = 4.5,
): string {
  if (contrastRatio(bgHex, preferredFgHex) >= minRatio) {
    return preferredFgHex;
  }
  const candidates = [
    preferredFgHex,
    scheme.onSurface,
    scheme.surface,
    scheme.onPrimary,
    scheme.onErrorContainer,
  ];
  let best = preferredFgHex;
  let bestRatio = contrastRatio(bgHex, preferredFgHex);
  for (const candidate of candidates) {
    const ratio = contrastRatio(bgHex, candidate);
    if (ratio > bestRatio) {
      best = candidate;
      bestRatio = ratio;
    }
  }
  return best;
}

function formatButtonA11yLabel(
  rawLabel: string,
  fallback: string,
  options: { busy?: boolean; danger?: boolean },
): string {
  const base = rawLabel.trim() || fallback;
  const parts: string[] = [base];
  if (options.danger && !base.includes("危险") && !base.includes("不可撤销")) {
    parts.push("危险操作");
  }
  if (options.busy && !base.includes("处理中")) {
    parts.push("处理中");
  }
  return parts.join("，");
}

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
  const isBusy = () =>
    Boolean(props.guard?.isSettled()) && !Boolean(props.disabled?.());
  const fg = () => {
    const scheme = props.scheme();
    if (isDisabled()) {
      return detailHexAlpha(scheme.onSurface, scheme.isDark ? 0.42 : 0.38);
    }
    return ensureReadableForeground(
      scheme.surfaceContainerHigh,
      scheme.primary,
      scheme,
    );
  };
  const a11yLabel = () =>
    formatButtonA11yLabel(props.label(), "取消", { busy: isBusy() });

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
      accessibilityLabel={a11yLabel()}
      accessibilityState={{ disabled: isDisabled(), busy: isBusy() }}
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
          : {
              backgroundColor: detailHexAlpha(
                props.scheme().primary,
                props.scheme().isDark ? 0.12 : 0.08,
              ),
            }
      }
      activeStyle={
        isDisabled()
          ? {}
          : {
              backgroundColor: detailHexAlpha(
                props.scheme().primary,
                props.scheme().isDark ? 0.18 : 0.14,
              ),
            }
      }
    >
      <Text
        style={{
          fontFamily: "PingFang SC",
          fontSize: 14,
          lineHeight: 20,
          letterSpacing: 0.1,
          fontWeight: "600",
          color: fg(),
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
  const isBusy = () => isLocked() && !Boolean(props.disabled?.());
  const isDisabled = () => Boolean(props.disabled?.()) || isLocked();

  const bg = () => {
    const scheme = props.scheme();
    if (isDisabled()) {
      return detailHexAlpha(scheme.onSurface, scheme.isDark ? 0.14 : 0.12);
    }
    // Pair `errorContainer` with `onErrorContainer` for WCAG AA/AAA contrast
    // across all light/dark palettes (avoiding dark-on-dark `error` + `onErrorContainer`).
    return props.danger ? scheme.errorContainer : scheme.primary;
  };
  const fg = () => {
    const scheme = props.scheme();
    if (isDisabled()) {
      return detailHexAlpha(scheme.onSurface, scheme.isDark ? 0.42 : 0.38);
    }
    const surfaceBg = bg();
    const preferredFg = props.danger
      ? scheme.onErrorContainer
      : scheme.onPrimary;
    return ensureReadableForeground(surfaceBg, preferredFg, scheme);
  };
  const borderColor = () => {
    const scheme = props.scheme();
    if (isDisabled() || !props.danger) return "transparent";
    return detailHexAlpha(scheme.error, scheme.isDark ? 0.45 : 0.32);
  };
  const a11yLabel = () =>
    formatButtonA11yLabel(props.label(), "确认", {
      busy: isBusy(),
      danger: props.danger,
    });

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
      accessibilityLabel={a11yLabel()}
      accessibilityState={{ disabled: isDisabled(), busy: isBusy() }}
      onPress={handlePress}
      style={{
        minHeight: 40,
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 999,
        backgroundColor: bg(),
        borderWidth: props.danger && !isDisabled() ? 1 : 0,
        borderColor: borderColor(),
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        cursor: isDisabled() ? "default" : "pointer",
      }}
      hoverStyle={
        isDisabled()
          ? {}
          : { opacity: props.scheme().isDark ? 0.9 : 0.92 }
      }
      activeStyle={
        isDisabled()
          ? {}
          : { opacity: props.scheme().isDark ? 0.8 : 0.84 }
      }
    >
      <Text
        style={{
          fontFamily: "PingFang SC",
          fontSize: 14,
          lineHeight: 20,
          letterSpacing: 0.1,
          fontWeight: "700",
          color: fg(),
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
