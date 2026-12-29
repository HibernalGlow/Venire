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
      chipLabel: "同步中",
      title: `正在同步 ${providerLabel} 快照`,
      actionLabel: "同步中…",
      isAccent: true,
      isError: false,
    };
  }
  if (input.runState === "error") {
    return {
      state: "error",
      chipLabel: "同步失败",
      title: `${providerLabel} 同步遇到错误`,
      actionLabel: "重试同步",
      isAccent: false,
      isError: true,
    };
  }
  if (input.runState === "success") {
    return {
      state: "success",
      chipLabel: "已同步",
      title: `${providerLabel} 同步已完成`,
      actionLabel: "立即同步",
      isAccent: true,
      isError: false,
    };
  }
  const hasWebDav = input.provider === "WEBDAV" && Boolean(input.webDavUrl?.trim());
  const hasGithub = input.provider === "GITHUB" && Boolean(input.githubRepo?.trim());
  if (input.runState === "unconfigured" || (input.provider === "NONE" && !hasWebDav && !hasGithub)) {
    return {
      state: "unconfigured",
      chipLabel: "未配置",
      title: `尚未配置 ${providerLabel} 同步`,
      actionLabel: "立即同步",
      isAccent: false,
      isError: false,
    };
  }
  return {
    state: "idle",
    chipLabel: "就绪",
    title: `${providerLabel} 同步就绪`,
    actionLabel: "立即同步",
    isAccent: true,
    isError: false,
  };
}

export function formatVenireSyncTimestamp(timestampMs: number): string {
  if (!Number.isFinite(timestampMs) || timestampMs <= 0) {
    return "尚未同步";
  }
  const date = new Date(timestampMs);
  if (Number.isNaN(date.getTime())) {
    return "尚未同步";
  }
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function formatVenireSyncDirectionLabel(direction: VenireSyncDirection): string {
  switch (direction) {
    case "PUSH":
      return "推送本地";
    case "PULL":
      return "拉取远端";
    case "MERGE":
      return "双向合并";
    case "NO_OP":
    default:
      return "无变更";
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
      : `远端文件：${filePath}（未填 GitHub 仓库）`;
  }
  const remotePath = input.webDavRemotePath?.trim() || "/Ptilo/ptilo-sync.json";
  return input.webDavUrl?.trim()
    ? `${input.webDavUrl.trim()} · ${remotePath}`
    : `远端路径：${remotePath}（未填服务地址）`;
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
    if (input.githubUseCli) return "认证：GitHub CLI（凭证已安全剥离）";
    if (input.githubUseVault) return "认证：Vault 密钥库（凭证已安全剥离）";
    if (input.hasGithubToken) return "认证：GitHub Token（凭证已安全剥离）";
    return "认证：未配置 GitHub 凭证";
  }
  const user = input.webDavUsername?.trim() ?? "";
  if (!user) return "账号：未设置";
  return input.hasWebDavPassword === false
    ? `账号：${user}（未设置密码）`
    : `账号：${user}（凭证已安全剥离）`;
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

  const policyHint = () =>
    VENIRE_SYNC_POLICY_OPTIONS.find((item) => item.value === props.conflictPolicy)?.shortHint ??
    VENIRE_SYNC_POLICY_OPTIONS[0].shortHint;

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
            alignItems: "center",
            justifyContent: "space-between",
            columnGap: 8,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8, flex: 1 }}>
            <VenireGlyph
              name={meta().isError ? "sliders" : "sparkle"}
              size={16}
              color={() => {
                if (meta().isError) return c().error;
                if (meta().isAccent) return c().primary;
                return c().onSurfaceVariant;
              }}
            />
            <View style={{ rowGap: 2, flex: 1 }}>
              <Text
                testID="venire-sync-status-title"
                style={{ fontSize: 14.5, fontWeight: "800", color: c().onSurface }}
              >
                {meta().title}
              </Text>
              <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant }}>
                {`上次同步：${formatVenireSyncTimestamp(props.lastTimestamp ?? 0)}`}
              </Text>
            </View>
          </View>
          <Chip
            testID="venire-sync-status-chip"
            variant="assist"
            label={meta().chipLabel}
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
            style={{ fontSize: 12, color: c().onSurface }}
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
              style={{ fontSize: 11, color: c().onSurfaceVariant }}
            >
              {accountSummary()}
            </Text>
            <Chip
              testID="venire-sync-data-root-chip"
              variant="assist"
              label={dataRootValid() ? `数据根 ${dataRootPath()}` : `非标准路径 ${dataRootPath()}`}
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
            <Text style={{ fontSize: 12, lineHeight: 16, color: c().error }}>
              {props.errorMessage}
            </Text>
          </View>
        ) : props.lastSummary ? (
          <Text
            testID="venire-sync-summary-text"
            style={{ fontSize: 12, lineHeight: 16, color: c().onSurfaceVariant }}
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
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
            }}
          >
            <Text style={{ fontSize: 13, fontWeight: "700", color: c().onSurface }}>
              冲突策略
            </Text>
            <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>
              {policyHint()}
            </Text>
          </View>
          <View
            testID="venire-sync-conflict-policy-group"
            style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}
          >
            {VENIRE_SYNC_POLICY_OPTIONS.map((option) => (
              <Button
                testID={`venire-sync-policy-${option.value}`}
                variant={props.conflictPolicy === option.value ? "filled" : "outlined"}
                size="extraSmall"
                shape="round"
                label={option.label}
                accessibilityLabel={option.label}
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
          <View style={{ rowGap: 2, flex: 1 }}>
            <Text style={{ fontSize: 13.5, fontWeight: "700", color: c().onSurface }}>
              自动同步
            </Text>
            <Text
              testID="venire-sync-interval-text"
              style={{ fontSize: 11.5, color: c().onSurfaceVariant }}
            >
              {`同步间隔：每 ${safeIntervalMinutes()} 分钟（范围 15–360）`}
            </Text>
          </View>
          <Switch
            testID="venire-sync-auto-switch"
            checked={props.autoEnabled}
            accessibilityLabel="自动同步"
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
              <Text style={{ fontSize: 12.5, fontWeight: "700", color: c().onSurface }}>
                {`合并结果：${formatVenireSyncDirectionLabel(mergeResult()!.direction)}`}
              </Text>
              <Text
                testID="venire-sync-merge-counts"
                style={{ fontSize: 11, color: c().onSurfaceVariant }}
              >
                {`本地 +${mergeResult()!.localChanged} · 远端 +${mergeResult()!.remoteChanged} · 冲突 ${mergeResult()!.conflictsResolved}`}
              </Text>
            </View>
            <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant }}>
              {preservedKeys().length > 0
                ? `已原样保留 ${preservedKeys().length} 个额外未知扩展字段：`
                : "本次合并无额外未知扩展字段"}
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
