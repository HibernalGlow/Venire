/**
 * NSH-58: Venire WebDAV Sync Status Card (`VenireSyncStatusCard.tsx`).
 *
 * Compatible with `nsh/workbench/src/syncCompat.ts` (CanonicalSyncConfig, SyncConflictPolicy,
 * SyncProvider, SyncMergeResult) and strictly follows `AGENTS.md`:
 * - Reuses `nsh-m3@0.3.3` (`Card`, `Button`, `Chip`, `Switch`, `Divider`)
 * - Uses `useVenireExpressiveTheme()` dynamic semantic tokens (zero hardcoded hex colors)
 * - Displays WebDAV sync status, conflict policy selector, auto-sync toggle, manual sync action,
 *   canonical `~/.freya/` root badge, and forward-compatible unknown JSON field preservation summary.
 */

import { Text, View, type JSX } from "nsh";
import { Button, Card, Chip, Divider, Switch } from "nsh-m3";
import { tr } from "../../i18n/nsh_i18n";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { VenireGlyph } from "../icons/VenireGlyph";
import { withAlpha } from "./settings_tokens";

export type VenireSyncProvider = "NONE" | "WEBDAV" | "GITHUB";
export type VenireSyncConflictPolicy = "MERGE_THREE_WAY" | "PREFER_LOCAL" | "PREFER_REMOTE";
export type VenireSyncDirection = "NO_OP" | "PUSH" | "PULL" | "MERGE";
export type VenireSyncRunState = "unconfigured" | "idle" | "syncing" | "success" | "error";

export interface VenireSyncMergeSummary {
  readonly direction: VenireSyncDirection;
  readonly localChanged: number;
  readonly remoteChanged: number;
  readonly conflictsResolved: number;
  readonly preservedUnknownKeys: readonly string[];
}

export interface VenireSyncStatusMeta {
  readonly state: VenireSyncRunState;
  readonly chipLabel: string;
  readonly title: string;
  readonly actionLabel: string;
  readonly isAccent: boolean;
  readonly isError: boolean;
}

export const VENIRE_SYNC_POLICY_OPTIONS: readonly {
  readonly value: VenireSyncConflictPolicy;
  readonly label: string;
  readonly shortHint: string;
}[] = [
  {
    value: "MERGE_THREE_WAY",
    label: "三路合并",
    shortHint: "按时间戳合并并保留未知扩展字段",
  },
  {
    value: "PREFER_LOCAL",
    label: "本地优先",
    shortHint: "冲突项以当前设备为准",
  },
  {
    value: "PREFER_REMOTE",
    label: "远端优先",
    shortHint: "冲突项以远端快照为准",
  },
];

export function resolveVenireSyncPolicyOption(policy: VenireSyncConflictPolicy): {
  readonly value: VenireSyncConflictPolicy;
  readonly label: string;
  readonly shortHint: string;
} {
  switch (policy) {
    case "PREFER_LOCAL":
      return {
        value: "PREFER_LOCAL",
        label: tr("settings.sync_policy_local"),
        shortHint: tr("settings.sync_policy_local_hint"),
      };
    case "PREFER_REMOTE":
      return {
        value: "PREFER_REMOTE",
        label: tr("settings.sync_policy_remote"),
        shortHint: tr("settings.sync_policy_remote_hint"),
      };
    case "MERGE_THREE_WAY":
    default:
      return {
        value: "MERGE_THREE_WAY",
        label: tr("settings.sync_policy_merge"),
        shortHint: tr("settings.sync_policy_merge_hint"),
      };
  }
}

export function resolveVenireSyncStatusMeta(input: {
  readonly runState: VenireSyncRunState;
  readonly provider: VenireSyncProvider;
  readonly webDavUrl?: string;
  readonly githubRepo?: string;
}): VenireSyncStatusMeta {
  const providerLabel = input.provider === "GITHUB" ? "GitHub" : "WebDAV";
  if (input.runState === "syncing") {
    return {
      state: "syncing",
      chipLabel: tr("settings.sync_chip_syncing"),
      title: tr("settings.sync_title_syncing", { provider: providerLabel }),
      actionLabel: tr("settings.sync_action_syncing"),
      isAccent: true,
      isError: false,
    };
  }
  if (input.runState === "error") {
    return {
      state: "error",
      chipLabel: tr("settings.sync_chip_error"),
      title: tr("settings.sync_title_error", { provider: providerLabel }),
      actionLabel: tr("settings.sync_action_retry"),
      isAccent: false,
      isError: true,
    };
  }
  if (input.runState === "success") {
    return {
      state: "success",
      chipLabel: tr("settings.sync_chip_success"),
      title: tr("settings.sync_title_success", { provider: providerLabel }),
      actionLabel: tr("settings.sync_now"),
      isAccent: true,
      isError: false,
    };
  }
  const hasWebDav = input.provider === "WEBDAV" && Boolean(input.webDavUrl?.trim());
  const hasGithub = input.provider === "GITHUB" && Boolean(input.githubRepo?.trim());
  if (input.runState === "unconfigured" || (input.provider === "NONE" && !hasWebDav && !hasGithub)) {
    return {
      state: "unconfigured",
      chipLabel: tr("settings.sync_chip_unconfigured"),
      title: tr("settings.sync_title_unconfigured", { provider: providerLabel }),
      actionLabel: tr("settings.sync_now"),
      isAccent: false,
      isError: false,
    };
  }
  return {
    state: "idle",
    chipLabel: tr("settings.sync_chip_idle"),
    title: tr("settings.sync_title_idle", { provider: providerLabel }),
    actionLabel: tr("settings.sync_now"),
    isAccent: true,
    isError: false,
  };
}

export function formatVenireSyncTimestamp(timestampMs: number): string {
  if (!Number.isFinite(timestampMs) || timestampMs <= 0) {
    return tr("settings.sync_never");
  }
  const date = new Date(timestampMs);
  if (Number.isNaN(date.getTime())) {
    return tr("settings.sync_never");
  }
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function formatVenireSyncDirectionLabel(direction: VenireSyncDirection): string {
  switch (direction) {
    case "PUSH":
      return tr("settings.sync_dir_push");
    case "PULL":
      return tr("settings.sync_dir_pull");
    case "MERGE":
      return tr("settings.sync_dir_merge");
    case "NO_OP":
    default:
      return tr("settings.sync_dir_noop");
  }
}

export function clampVenireSyncInterval(intervalMinutes: number): number {
  if (!Number.isFinite(intervalMinutes)) return 60;
  return Math.max(15, Math.min(360, Math.trunc(intervalMinutes)));
}

export function formatVenireSyncEndpointSummary(input: {
  readonly provider: VenireSyncProvider;
  readonly webDavUrl?: string;
  readonly webDavRemotePath?: string;
  readonly githubRepo?: string;
  readonly githubBranch?: string;
  readonly githubFilePath?: string;
}): string {
  if (input.provider === "GITHUB") {
    const repo = input.githubRepo?.trim() ?? "";
    const branch = input.githubBranch?.trim() || "main";
    const filePath = input.githubFilePath?.trim() || "ptilo-sync.json";
    return repo
      ? `${repo} (${branch}) · ${filePath}`
      : tr("settings.sync_github_file_unset", { path: filePath });
  }
  const remotePath = input.webDavRemotePath?.trim() || "/Ptilo/ptilo-sync.json";
  return input.webDavUrl?.trim()
    ? `${input.webDavUrl.trim()} · ${remotePath}`
    : tr("settings.sync_remote_path_unset", { path: remotePath });
}

export function formatVenireSyncAccountSummary(input: {
  readonly provider: VenireSyncProvider;
  readonly webDavUsername?: string;
  readonly hasWebDavPassword?: boolean;
  readonly githubUseCli?: boolean;
  readonly githubUseVault?: boolean;
  readonly hasGithubToken?: boolean;
}): string {
  if (input.provider === "GITHUB") {
    if (input.githubUseCli) return tr("settings.sync_auth_gh_cli");
    if (input.githubUseVault) return tr("settings.sync_auth_vault");
    if (input.hasGithubToken) return tr("settings.sync_auth_gh_token");
    return tr("settings.sync_auth_gh_unset");
  }
  const user = input.webDavUsername?.trim() ?? "";
  if (!user) return tr("settings.sync_account_unset");
  return input.hasWebDavPassword === false
    ? tr("settings.sync_account_no_password", { user })
    : tr("settings.sync_account_masked", { user });
}

export interface VenireSyncStatusCardProps {
  readonly provider: VenireSyncProvider;
  readonly runState: VenireSyncRunState;
  readonly webDavUrl?: string;
  readonly webDavRemotePath?: string;
  readonly webDavUsername?: string;
  readonly hasWebDavPassword?: boolean;
  readonly githubRepo?: string;
  readonly githubBranch?: string;
  readonly githubFilePath?: string;
  readonly githubUseCli?: boolean;
  readonly githubUseVault?: boolean;
  readonly hasGithubToken?: boolean;
  readonly widgetBoardCount?: number;
  readonly conflictPolicy: VenireSyncConflictPolicy;
  readonly autoEnabled: boolean;
  readonly intervalMinutes: number;
  readonly lastTimestamp?: number;
  readonly lastSummary?: string;
  readonly errorMessage?: string;
  readonly dataRootPath?: string;
  readonly dataRootValid?: boolean;
  readonly lastMergeResult?: VenireSyncMergeSummary | null;
  readonly onChangeConflictPolicy?: (policy: VenireSyncConflictPolicy) => void;
  readonly onChangeAutoEnabled?: (enabled: boolean) => void;
  readonly onSyncNow?: () => void;
  readonly testID?: string;
}

export function VenireSyncStatusCard(props: VenireSyncStatusCardProps): JSX.Element {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const meta = () =>
    resolveVenireSyncStatusMeta({
      runState: props.runState,
      provider: props.provider,
      webDavUrl: props.webDavUrl,
      githubRepo: props.githubRepo,
    });

  const policyOptions = () =>
    VENIRE_SYNC_POLICY_OPTIONS.map((item) => resolveVenireSyncPolicyOption(item.value));
  const policyHint = () => resolveVenireSyncPolicyOption(props.conflictPolicy).shortHint;

  const borderColor = () => {
    const m = meta();
    if (m.isError) return withAlpha(c().error, 0.45);
    if (m.isAccent) return withAlpha(c().primary, 0.36);
    return withAlpha(c().outlineVariant, 0.28);
  };

  const endpointSummary = () =>
    formatVenireSyncEndpointSummary({
      provider: props.provider,
      webDavUrl: props.webDavUrl,
      webDavRemotePath: props.webDavRemotePath,
      githubRepo: props.githubRepo,
      githubBranch: props.githubBranch,
      githubFilePath: props.githubFilePath,
    });
  const accountSummary = () =>
    formatVenireSyncAccountSummary({
      provider: props.provider,
      webDavUsername: props.webDavUsername,
      hasWebDavPassword: props.hasWebDavPassword,
      githubUseCli: props.githubUseCli,
      githubUseVault: props.githubUseVault,
      hasGithubToken: props.hasGithubToken,
    });
  const safeIntervalMinutes = () => clampVenireSyncInterval(props.intervalMinutes);
  const dataRootPath = () => props.dataRootPath?.trim() || "~/.freya";
  const dataRootValid = () => props.dataRootValid !== false;
  const mergeResult = () => props.lastMergeResult ?? null;
  const preservedKeys = () => props.lastMergeResult?.preservedUnknownKeys ?? [];

  return (
    <Card
      testID={props.testID ?? "venire-sync-status-card"}
      variant="outlined"
      radius={20}
      containerColor="surfaceContainer"
      class="w-full"
    >
      <View
        style={{
          padding: 16,
          rowGap: 12,
          borderRadius: 20,
          borderWidth: 1,
          borderColor: borderColor(),
        }}
      >
        {/* Header: WebDAV Sync Status */}
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            columnGap: 8,
            rowGap: 6,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              columnGap: 8,
              flex: 1,
              minWidth: 0,
              flexShrink: 1,
            }}
          >
            <VenireGlyph
              name={meta().isError ? "sliders" : "sparkle"}
              size={16}
              color={() => {
                if (meta().isError) return c().error;
                if (meta().isAccent) return c().primary;
                return c().onSurfaceVariant;
              }}
            />
            <View style={{ rowGap: 2, flex: 1, minWidth: 0, flexShrink: 1 }}>
              <Text
                testID="venire-sync-status-title"
                style={{ fontSize: 14.5, fontWeight: "800", color: c().onSurface, flexShrink: 1 }}
              >
                {meta().title}
              </Text>
              <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant, flexShrink: 1 }}>
                {tr("settings.sync_last_sync", { time: formatVenireSyncTimestamp(props.lastTimestamp ?? 0) })}
              </Text>
            </View>
          </View>
          <Chip
            testID="venire-sync-status-chip"
            variant="assist"
            label={meta().chipLabel}
            accessibilityLabel={`同步状态：${meta().chipLabel}`}
            accessibilityState={{ selected: meta().state === "success" || meta().state === "syncing" }}
            selected={meta().state === "success" || meta().state === "syncing"}
          />
        </View>

        {/* WebDAV endpoint & canonical single ~/.freya/ root */}
        <View
          style={{
            padding: 10,
            borderRadius: 12,
            backgroundColor: c().surfaceContainerLow,
            borderWidth: 1,
            borderColor: withAlpha(c().outlineVariant, 0.24),
            rowGap: 4,
          }}
        >
          <Text
            testID="venire-sync-endpoint-text"
            style={{ fontSize: 12, color: c().onSurface, flexShrink: 1 }}
          >
            {endpointSummary()}
          </Text>
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 6,
            }}
          >
            <Text
              testID="venire-sync-account-text"
              style={{ fontSize: 11, color: c().onSurfaceVariant, flexShrink: 1 }}
            >
              {accountSummary()}
            </Text>
            <Chip
              testID="venire-sync-data-root-chip"
              variant="assist"
              label={dataRootValid() ? tr("settings.sync_data_root", { path: dataRootPath() }) : tr("settings.sync_nonstandard_path", { path: dataRootPath() })}
              accessibilityLabel={dataRootValid() ? tr("settings.sync_data_root", { path: dataRootPath() }) : tr("settings.sync_nonstandard_path", { path: dataRootPath() })}
              accessibilityState={{ selected: dataRootValid() }}
              selected={dataRootValid()}
            />
          </View>
        </View>

        {/* Summary or Error feedback */}
        {props.errorMessage ? (
          <View
            testID="venire-sync-error-banner"
            style={{
              padding: 10,
              borderRadius: 12,
              backgroundColor: withAlpha(c().error, 0.12),
              borderWidth: 1,
              borderColor: withAlpha(c().error, 0.35),
            }}
          >
            <Text style={{ fontSize: 12, lineHeight: 16, color: c().error, flexShrink: 1 }}>
              {props.errorMessage}
            </Text>
          </View>
        ) : props.lastSummary ? (
          <Text
            testID="venire-sync-summary-text"
            style={{ fontSize: 12, lineHeight: 16, color: c().onSurfaceVariant, flexShrink: 1 }}
          >
            {props.lastSummary}
          </Text>
        ) : null}

        <Divider />

        {/* Conflict Policy Selector */}
        <View style={{ rowGap: 6 }}>
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              columnGap: 8,
              rowGap: 4,
            }}
          >
            <Text style={{ fontSize: 13, fontWeight: "700", color: c().onSurface, flexShrink: 1 }}>
              {tr("settings.sync_conflict_policy")}
            </Text>
            <Text style={{ fontSize: 11, color: c().onSurfaceVariant, flexShrink: 1 }}>
              {policyHint()}
            </Text>
          </View>
          <View
            testID="venire-sync-conflict-policy-group"
            style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}
          >
            {policyOptions().map((option) => (
              <Button
                testID={`venire-sync-policy-${option.value}`}
                variant={props.conflictPolicy === option.value ? "filled" : "outlined"}
                size="extraSmall"
                shape="round"
                label={option.label}
                accessibilityLabel={option.label}
                accessibilityState={{ selected: props.conflictPolicy === option.value }}
                onPress={() => props.onChangeConflictPolicy?.(option.value)}
              />
            ))}
          </View>
        </View>

        <Divider />

        {/* Auto-sync toggle & Manual sync button */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
          }}
        >
          <View style={{ rowGap: 2, flex: 1, minWidth: 0, flexShrink: 1 }}>
            <Text style={{ fontSize: 13.5, fontWeight: "700", color: c().onSurface, flexShrink: 1 }}>
              {tr("settings.auto_sync")}
            </Text>
            <Text
              testID="venire-sync-interval-text"
              style={{ fontSize: 11.5, color: c().onSurfaceVariant, flexShrink: 1 }}
            >
              {tr("settings.sync_interval_desc", { minutes: safeIntervalMinutes() })}
            </Text>
          </View>
          <Switch
            testID="venire-sync-auto-switch"
            checked={props.autoEnabled}
            accessibilityLabel={tr("settings.auto_sync")}
            accessibilityState={{ checked: props.autoEnabled }}
            onChange={(event) => props.onChangeAutoEnabled?.(event.checked)}
          />
        </View>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "flex-end",
            gap: 8,
          }}
        >
          <Button
            testID="venire-sync-manual-button"
            variant={meta().isError ? "tonal" : "filled"}
            size="small"
            shape="round"
            disabled={props.runState === "syncing"}
            label={meta().actionLabel}
            accessibilityLabel={meta().actionLabel}
            accessibilityState={{ disabled: props.runState === "syncing", busy: props.runState === "syncing" }}
            onPress={() => {
              if (props.runState !== "syncing") {
                props.onSyncNow?.();
              }
            }}
          />
        </View>

        {/* Forward-compatible unknown JSON field preservation panel */}
        {mergeResult() ? (
          <View
            testID="venire-sync-merge-preservation-panel"
            style={{
              padding: 12,
              borderRadius: 14,
              backgroundColor: c().surfaceContainerLow,
              borderWidth: 1,
              borderColor: withAlpha(c().primary, 0.24),
              rowGap: 8,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 6,
              }}
            >
              <Text style={{ fontSize: 12.5, fontWeight: "700", color: c().onSurface, flexShrink: 1 }}>
                {tr("settings.sync_merge_result", { direction: formatVenireSyncDirectionLabel(mergeResult()!.direction) })}
              </Text>
              <Text
                testID="venire-sync-merge-counts"
                style={{ fontSize: 11, color: c().onSurfaceVariant, flexShrink: 1 }}
              >
                {tr("settings.sync_merge_counts", { local: mergeResult()!.localChanged, remote: mergeResult()!.remoteChanged, conflicts: mergeResult()!.conflictsResolved })}
              </Text>
            </View>
            <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant, flexShrink: 1 }}>
              {preservedKeys().length > 0
                ? tr("settings.sync_preserved_unknown_fields", { count: preservedKeys().length })
                : tr("settings.sync_no_unknown_fields")}
            </Text>
            {preservedKeys().length > 0 ? (
              <View
                testID="venire-sync-preserved-keys-wrap"
                style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}
              >
                {preservedKeys().map((keyName) => (
                  <Chip
                    testID={`venire-sync-preserved-key-${keyName}`}
                    variant="assist"
                    label={keyName}
                    accessibilityLabel={`保留未知字段：${keyName}`}
                    accessibilityState={{ selected: true }}
                    selected={true}
                  />
                ))}
              </View>
            ) : null}
          </View>
        ) : null}
      </View>
    </Card>
  );
}
