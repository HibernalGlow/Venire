/**
 * Extracted types, label helpers, and migration wizard dialog for `PtiloDownloadStorageAdapter.tsx`.
 */

import { Text, View } from "nsh";
import { useVenireExpressiveTheme } from "../expressive";
import { ptiloFormatBytes } from "./ptilo_download_models";

export type FreyaDownloadDeliveryMode = "direct_visible" | "private_with_one_way_publish";
export type FreyaDownloadRootKind = "fs_path" | "android_media_store" | "android_saf_tree";

export interface FreyaDownloadRootEntry {
  readonly rootId: string;
  readonly label: string;
  readonly kind: FreyaDownloadRootKind;
  readonly location: string;
  readonly isActive: boolean;
  readonly permissionOk: boolean;
}

export interface FreyaNomediaEntry {
  readonly role: string;
  readonly path: string;
  readonly hasNomedia: boolean;
  readonly locked: boolean;
}

export interface FreyaDownloadRootsSnapshot {
  readonly deliveryMode: FreyaDownloadDeliveryMode;
  readonly androidUnifiedDownloads: boolean;
  readonly androidMediaStoreTargets: Readonly<Record<string, string>>;
  readonly roots: readonly FreyaDownloadRootEntry[];
}

export interface FreyaMigrationPlan {
  readonly sourceDir: string;
  readonly targetDir: string;
  readonly fileCount: number;
  readonly totalBytes: number;
  readonly skippedMissingCount: number;
  readonly conflictCount: number;
}

export interface FreyaMigrationReport {
  readonly completed: boolean;
  readonly migratedCount: number;
  readonly planFileCount: number;
  readonly bytesCopied: number;
  readonly resumedSkippedCount: number;
  readonly deletedSourceCount: number;
  readonly failedCount: number;
}

export function rootKindBadgeLabel(kind: FreyaDownloadRootKind): string {
  switch (kind) {
    case "android_media_store":
      return "系统媒体库";
    case "android_saf_tree":
      return "系统授权目录";
    default:
      return "本地目录";
  }
}

export function nomediaRoleLabel(role: string): string {
  switch (role) {
    case "app_data":
      return "应用内部数据";
    case "downloads":
      return "可见下载目录";
    case "models":
      return "端侧模型目录";
    case "cache":
      return "临时缓存目录";
    default:
      return "其他目录";
  }
}

export interface PtiloDownloadMigrationWizardDialogProps {
  readonly open: () => boolean;
  readonly isDark: () => boolean;
  readonly eligibleTargets: () => readonly FreyaDownloadRootEntry[];
  readonly selectedTargetRootId: () => string;
  readonly deleteSourceAfterVerify: () => boolean;
  readonly loadingPlan: () => boolean;
  readonly executing: () => boolean;
  readonly error?: () => string | null;
  readonly plan?: () => FreyaMigrationPlan | null;
  readonly report?: () => FreyaMigrationReport | null;
  readonly onSelectTargetRoot: (rootId: string) => void;
  readonly onToggleDeleteSource: (enabled: boolean) => void;
  readonly onRescan: () => void;
  readonly onExecute: () => void;
  readonly onClose: () => void;
  readonly testID?: string;
}

/** 1:1 port of `_PtiloDownloadMigrationWizardDialog` (`ptilo_download_migration_wizard_dialog.dart`). */
export function PtiloDownloadMigrationWizardDialogAdapter(props: PtiloDownloadMigrationWizardDialogProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const busy = () => props.executing() || props.loadingPlan();
  const canExecute = () => !busy() && (props.plan?.()?.fileCount ?? 0) > 0;

  return (
    <If when={props.open()}>
      <View
        testID={props.testID ?? "download_migration_wizard_dialog"}
        style={{
          width: "100%",
          minWidth: 0,
          padding: 16,
          borderRadius: 22,
          backgroundColor: c().surfaceContainer,
          borderWidth: 1,
          borderColor: c().outlineVariant,
          rowGap: 10,
          maxWidth: 520,
        }}
      >
        <View style={{ rowGap: 2 }}>
          <Text style={{ fontSize: 15, fontWeight: "800", color: c().onSurface, flexShrink: 1 }}>一键迁移下载目录</Text>
          <Text style={{ fontSize: 11, color: c().onSurfaceVariant, flexShrink: 1 }}>
            原子拷贝 + 大小校验 + 索引重写，中断后可断点续传
          </Text>
        </View>

        {props.eligibleTargets().length === 0 ? (
          <Text testID="migration_no_targets_error" style={{ fontSize: 12, color: c().error, flexShrink: 1 }}>
            请先注册至少一个文件系统下载根目录后再执行迁移。
          </Text>
        ) : (
          <View style={{ rowGap: 10 }}>
            <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
              <Each of={props.eligibleTargets()} key={(r) => r.rootId}>
                {(root) => {
                  const sel = () => props.selectedTargetRootId() === root().rootId;
                  return (
                    <View
                      testID={`migration_target_${root().rootId}`}
                      role="button"
                      accessibilityLabel={`选择迁移目标：${root().label}`}
                      accessibilityState={{ selected: sel(), disabled: busy() }}
                      onPress={() => {
                        if (!busy()) props.onSelectTargetRoot(root().rootId);
                      }}
                      style={{
                        paddingHorizontal: 10,
                        paddingVertical: 5,
                        borderRadius: 999,
                        backgroundColor: sel() ? c().primaryContainer : c().surfaceContainerHigh,
                        flexShrink: 1,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: "700",
                          color: sel() ? c().onPrimaryContainer : c().onSurface,
                          flexShrink: 1,
                        }}
                      >
                        {root().label}
                      </Text>
                    </View>
                  );
                }}
              </Each>
            </View>

            <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 6 }}>
              <View
                testID="migration_delete_source_chip"
                role="button"
                accessibilityLabel="校验通过后清理旧目录源文件"
                accessibilityState={{ selected: props.deleteSourceAfterVerify(), disabled: busy() }}
                onPress={() => {
                  if (!busy()) props.onToggleDeleteSource(!props.deleteSourceAfterVerify());
                }}
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 10,
                  borderWidth: 1,
                  borderColor: props.deleteSourceAfterVerify() ? c().primary : c().outlineVariant,
                  backgroundColor: props.deleteSourceAfterVerify()
                    ? c().secondaryContainer
                    : c().surfaceContainerLow,
                  flexShrink: 1,
                }}
              >
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: "700",
                    color: props.deleteSourceAfterVerify()
                      ? c().onSecondaryContainer
                      : c().onSurface,
                    flexShrink: 1,
                  }}
                >
                  校验通过后清理旧目录源文件
                </Text>
              </View>
              <View
                testID="migration_refresh_plan_btn"
                role="button"
                accessibilityLabel="重新扫描待迁移文件"
                accessibilityState={{ disabled: busy() }}
                onPress={() => {
                  if (!busy()) props.onRescan();
                }}
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 999,
                  borderWidth: 1,
                  borderColor: c().outlineVariant,
                  flexShrink: 0,
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: "700", color: c().onSurface }}>重新扫描</Text>
              </View>
            </View>

            <If when={Boolean(props.error?.())}>
              <View style={{ padding: 10, borderRadius: 12, backgroundColor: c().error }}>
                <Text style={{ fontSize: 11, color: c().onError, flexShrink: 1 }}>{props.error?.() ?? ""}</Text>
              </View>
            </If>

            <If when={!props.loadingPlan() && !props.error?.() && Boolean(props.plan?.())}>
              <View
                testID="download_migration_plan_summary"
                style={{ padding: 12, borderRadius: 14, backgroundColor: c().surfaceContainerHigh, rowGap: 6 }}
              >
                <Text style={{ fontSize: 12, fontWeight: "800", color: c().onSurface }}>预检预览</Text>
                {(props.plan?.()?.fileCount ?? 0) === 0 ? (
                  <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>当前没有可迁移的历史文件</Text>
                ) : null}
                <Text style={{ fontSize: 10, color: c().onSurfaceVariant, flexShrink: 1 }}>
                  {`${props.plan?.()?.sourceDir ?? ""}  →  ${props.plan?.()?.targetDir ?? ""}`}
                </Text>
                <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 4 }}>
                  <Text style={{ fontSize: 11, fontWeight: "700", color: c().primary }}>
                    {`待迁移 ${props.plan?.()?.fileCount ?? 0} 个文件`}
                  </Text>
                  <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>
                    {ptiloFormatBytes(props.plan?.()?.totalBytes ?? 0)}
                  </Text>
                  {(props.plan?.()?.skippedMissingCount ?? 0) > 0 ? (
                    <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>
                      {`缺失跳过 ${props.plan?.()?.skippedMissingCount}`}
                    </Text>
                  ) : null}
                  {(props.plan?.()?.conflictCount ?? 0) > 0 ? (
                    <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>
                      {`目标同名 ${props.plan?.()?.conflictCount}`}
                    </Text>
                  ) : null}
                </View>
              </View>
            </If>

            <If when={Boolean(props.report?.())}>
              <View
                testID="download_migration_report_summary"
                style={{
                  padding: 12,
                  borderRadius: 14,
                  backgroundColor: props.report?.()?.completed
                    ? c().primaryContainer
                    : c().tertiaryContainer,
                  rowGap: 4,
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "800",
                    color: props.report?.()?.completed
                      ? c().onPrimaryContainer
                      : c().onTertiaryContainer,
                  }}
                >
                  {props.report?.()?.completed ? "迁移已完成" : "迁移部分完成（可断点续传）"}
                </Text>
                <Text
                  style={{
                    fontSize: 11,
                    color: props.report?.()?.completed
                      ? c().onPrimaryContainer
                      : c().onTertiaryContainer,
                    flexShrink: 1,
                  }}
                >
                  {`已迁移 ${props.report?.()?.migratedCount ?? 0}/${props.report?.()?.planFileCount ?? 0} · ${ptiloFormatBytes(props.report?.()?.bytesCopied ?? 0)}`}
                </Text>
              </View>
            </If>
          </View>
        )}

        {/* Footer */}
        <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end", columnGap: 8, rowGap: 8 }}>
          <View
            testID="download_migration_close_btn"
            role="button"
            accessibilityLabel={props.report?.() ? "完成并关闭迁移向导" : "取消迁移"}
            accessibilityState={{ disabled: props.executing() }}
            onPress={() => {
              if (!props.executing()) props.onClose();
            }}
            style={{
              paddingHorizontal: 14,
              paddingVertical: 7,
              borderRadius: 999,
              backgroundColor: c().surfaceContainerHigh,
              opacity: props.executing() ? 0.45 : 1,
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: "700", color: c().onSurface }}>
              {props.report?.() ? "完成" : "取消"}
            </Text>
          </View>

          {!props.report?.()?.completed ? (
            <View
              testID="download_migration_execute_btn"
              role="button"
              accessibilityLabel={props.report?.() && !props.report?.()?.completed ? "继续断点续传迁移" : "开始迁移"}
              accessibilityState={{ disabled: !canExecute() }}
              onPress={() => {
                if (canExecute()) props.onExecute();
              }}
              style={{
                paddingHorizontal: 14,
                paddingVertical: 7,
                borderRadius: 999,
                backgroundColor: c().primary,
                opacity: canExecute() ? 1 : 0.45,
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: "800", color: c().onPrimary }}>
                {props.report?.() && !props.report?.()?.completed ? "继续迁移（断点续传）" : "开始迁移"}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </If>
  );
}
