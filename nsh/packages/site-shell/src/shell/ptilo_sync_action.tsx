// Hand-rewritten NSH TSX component from vendor/ptilo/flutter/lib/shell/ptilo_sync_action.dart (R44).
// Preserves legacy `Tree_*` exports while exposing typed `PtiloSyncActionGlyph` & `PendingBadge`.

import { Text, View } from "nsh";
import { Icon, LoadingIndicator } from "nsh-m3";
import { CHECK_CIRCLE } from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";
import { AppGlyphs, VenireGlyph } from "../../../venire-ui/src/components/icons/VenireGlyph";

export type PtiloSyncPhase = "idle" | "syncing" | "success" | "failure";

export interface PtiloSyncStatus {
  readonly phase: PtiloSyncPhase;
  readonly pendingCount: number;
}

export function formatPtiloSyncSemanticsLabel(status: PtiloSyncStatus): string {
  const pending = Math.max(0, Math.floor(status.pendingCount));
  if (pending > 0 && status.phase !== "syncing") {
    return `云同步（待上传 ${pending} 项）`;
  }
  switch (status.phase) {
    case "syncing":
      return "正在同步";
    case "success":
      return "同步成功";
    case "failure":
      return "同步失败";
    default:
      return "云同步";
  }
}

export interface PendingBadgeProps {
  readonly count?: number;
  readonly testID?: string;
}

export function PendingBadge(props: PendingBadgeProps) {
  const theme = useVenireExpressiveTheme();
  const safeCount = () => Math.max(0, Math.floor(props.count ?? 0));
  const label = () => (safeCount() > 99 ? "99+" : `${safeCount()}`);

  if (safeCount() <= 0) return null;
  return (
    <View
      testID={props.testID ?? "ptilo_sync_pending_badge"}
      accessibilityLabel={`待同步 ${safeCount()} 项`}
      style={{
        minWidth: 14,
        height: 14,
        paddingHorizontal: 3,
        borderRadius: 999,
        backgroundColor: theme().colors.primary,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text
        style={{
          fontSize: 9,
          lineHeight: 11,
          fontWeight: "800",
          color: theme().colors.onPrimary,
        }}
      >
        {label()}
      </Text>
    </View>
  );
}

export interface PtiloSyncActionGlyphProps {
  readonly phase?: PtiloSyncPhase;
  readonly pendingCount?: number;
  readonly size?: number;
  readonly onPress?: () => void;
  readonly testID?: string;
}

export function PtiloSyncActionGlyph(props: PtiloSyncActionGlyphProps) {
  const theme = useVenireExpressiveTheme();
  const size = () => Math.max(16, props.size ?? 17);
  const phase = (): PtiloSyncPhase => props.phase ?? "idle";
  const pendingCount = () => Math.max(0, Math.floor(props.pendingCount ?? 0));

  return (
    <View
      testID={props.testID ?? "ptilo_sync_action_glyph"}
      role={props.onPress ? "button" : undefined}
      onPress={props.onPress}
      accessibilityLabel={formatPtiloSyncSemanticsLabel({
        phase: phase(),
        pendingCount: pendingCount(),
      })}
      style={{
        width: size() + 6,
        height: size() + 6,
        alignItems: "center",
        justifyContent: "center",
        position: "relative",
      }}
    >
      {phase() === "syncing" ? (
        <LoadingIndicator size={Math.max(16, size())} />
      ) : phase() === "success" ? (
        <Icon source={CHECK_CIRCLE} size={size()} color="primary" />
      ) : phase() === "failure" ? (
        <VenireGlyph name={AppGlyphs.error} size={size()} color={() => theme().colors.error} />
      ) : (
        <VenireGlyph name="cloudSync" size={size()} color={() => theme().colors.onSurfaceVariant} />
      )}
      {pendingCount() > 0 ? (
        <View
          style={{
            position: "absolute",
            top: -3,
            right: -5,
            backgroundColor: theme().colors.surface,
            borderRadius: 999,
          }}
        >
          <PendingBadge count={pendingCount()} />
        </View>
      ) : null}
    </View>
  );
}

export function Tree__PtiloSyncActionGlyphState__buildSyncingIndicator(
  props: { readonly size?: number } = {},
) {
  return <LoadingIndicator size={Math.max(16, props.size ?? 18)} />;
}

export function Tree__PtiloSyncActionGlyphState_build(
  props: PtiloSyncActionGlyphProps = {},
) {
  return <PtiloSyncActionGlyph {...props} />;
}

export function Tree__PendingBadge_build(props: PendingBadgeProps = {}) {
  return <PendingBadge {...props} />;
}
