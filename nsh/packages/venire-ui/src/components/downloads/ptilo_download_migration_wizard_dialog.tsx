/**
 * PtiloDownloadMigrationWizardDialog — rewritten NSH TSX component
 * Grounded in `vendor/ptilo/flutter/lib/features/downloads/ptilo_download_migration_wizard_dialog.dart`.
 */

import { Each, If, Overlay, Text, View } from "nsh";
import { Badge, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DownloadGlyph } from "./DownloadGlyph";
import { ptiloFormatBytes } from "./ptilo_download_models";

export interface MigrationRootOption {
  readonly rootId: string;
  readonly label: string;
  readonly kind: "fsPath" | "safTree";
  readonly permissionOk: boolean;
}

export interface MigrationPlanSnapshot {
  readonly sourceDir: string;
  readonly targetDir: string;
  readonly fileCount: number;
  readonly totalBytes: number;
  readonly skippedMissingCount: number;
  readonly conflictCount: number;
}

export interface MigrationReportSnapshot {
  readonly completed: boolean;
  readonly migratedCount: number;
  readonly planFileCount: number;
  readonly bytesCopied: number;
  readonly resumedSkippedCount: number;
  readonly deletedSourceCount: number;
  readonly failedCount: number;
}

export interface PtiloDownloadMigrationWizardDialogProps {
  readonly open: () => boolean;
  readonly roots: () => readonly MigrationRootOption[];
  readonly selectedTargetRootId: () => string;
  readonly deleteSourceAfterVerify: () => boolean;
  readonly loadingPlan?: () => boolean;
  readonly executing?: () => boolean;
  readonly error?: () => string | null;
  readonly plan?: () => MigrationPlanSnapshot | null;
  readonly report?: () => MigrationReportSnapshot | null;
  readonly locale?: "zh" | "en";
  readonly onSelectTargetRoot: (rootId: string) => void;
  readonly onToggleDeleteSource: (next: boolean) => void;
  readonly onRescan: () => void;
  readonly onExecute: () => void;
  readonly onClose: () => void;
  readonly testID?: string;
}

/**
 * Dialog body matching `_PtiloDownloadMigrationWizardDialogState.build`.
 */
export function Tree__PtiloDownloadMigrationWizardDialogState_build(
  props: PtiloDownloadMigrationWizardDialogProps,
) {
  const theme = useVenireExpressiveTheme();
  const isEn = () => props.locale === "en";
  const eligibleTargets = () =>
    props.roots().filter((r) => r.kind === "fsPath" && r.permissionOk);
  const busy = () => Boolean(props.executing?.());
  const scanning = () => Boolean(props.loadingPlan?.());
  const plan = () => props.plan?.() ?? null;
  const report = () => props.report?.() ?? null;
  const errorText = () => props.error?.() ?? null;
  const canExecute = () => !busy() && !scanning() && (plan()?.fileCount ?? 0) > 0;

  return (
    <Card variant="filled" radius={24} containerColor="surfaceContainerHigh">
      <View
        testID={props.testID ?? "download_migration_wizard_dialog"}
        style={{ padding: 20, rowGap: 14, maxWidth: 520, width: "100%" }}
      >
        {/* Header */}
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 12 }}>
          <View
            style={() => ({
              width: 40,
              height: 40,
              flexShrink: 0,
              borderRadius: 999,
              backgroundColor: theme().colors.primaryContainer,
              alignItems: "center",
              justifyContent: "center",
            })}
          >
            <DownloadGlyph
              name="folder"
              size={20}
              color={() => theme().colors.onPrimaryContainer}
            />
          </View>
          <View style={{ flex: 1, minWidth: 0, rowGap: 2 }}>
            <Text
              style={() => ({
                fontSize: 18,
                lineHeight: 24,
                fontWeight: "700",
                flexShrink: 1,
                color: theme().colors.onSurface,
              })}
            >
              {isEn() ? "One-Click Download Migration" : "一键迁移下载目录"}
            </Text>
            <Text
              style={() => ({
                fontSize: 12,
                lineHeight: 17,
                flexShrink: 1,
                color: theme().colors.onSurfaceVariant,
              })}
            >
              {isEn()
                ? "Atomic copy, size verification & index rewrite with resumable checkpoints"
                : "原子拷贝 + 大小校验 + 索引重写，中断后可断点续传"}
            </Text>
          </View>
        </View>

        {/* Body */}
        <If when={eligibleTargets().length === 0}>
          <Text
            style={() => ({
              fontSize: 13,
              lineHeight: 19,
              flexShrink: 1,
              color: theme().colors.error,
            })}
          >
            {isEn()
              ? "Register at least one filesystem download root before migrating."
              : "请先注册至少一个文件系统下载根目录后再执行迁移。"}
          </Text>
        </If>

        <If when={eligibleTargets().length > 0}>
          <View style={{ rowGap: 10 }}>
            <Text
              style={() => ({
                fontSize: 13,
                lineHeight: 18,
                fontWeight: "700",
                flexShrink: 1,
                color: theme().colors.onSurface,
              })}
            >
              {isEn() ? "Target Download Root" : "目标下载根目录"}
            </Text>

            <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
              <Each of={eligibleTargets()} key={(root, idx) => `${root.rootId}-${idx}`}>
                {(root) => {
                  const selected = () => props.selectedTargetRootId() === root.rootId;
                  return (
                    <View
                      role="button"
                      testID={`migration_target_${root.rootId}`}
                      accessibilityLabel={
                        isEn() ? `Target root: ${root.label}` : `目标目录：${root.label}`
                      }
                      accessibilityState={{
                        selected: selected(),
                        disabled: busy() || scanning(),
                      }}
                      onPress={() => {
                        if (!busy() && !scanning()) props.onSelectTargetRoot(root.rootId);
                      }}
                      style={() => ({
                        maxWidth: "100%",
                        paddingHorizontal: 12,
                        paddingVertical: 7,
                        borderRadius: 999,
                        borderWidth: 1,
                        opacity: busy() || scanning() ? 0.5 : 1,
                        borderColor: selected()
                          ? theme().colors.primary
                          : theme().colors.outlineVariant,
                        backgroundColor: selected()
                          ? theme().colors.primaryContainer
                          : theme().colors.surfaceContainer,
                      })}
                    >
                      <Text
                        style={() => ({
                          fontSize: 12,
                          lineHeight: 16,
                          flexShrink: 1,
                          fontWeight: selected() ? "700" : "500",
                          color: selected()
                            ? theme().colors.onPrimaryContainer
                            : theme().colors.onSurface,
                        })}
                      >
                        {root.label}
                      </Text>
                    </View>
                  );
                }}
              </Each>
            </View>

            <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 6 }}>
              <View
                role="button"
                testID="migration_delete_source_chip"
                accessibilityLabel={
                  isEn() ? "Clean source files after verification" : "校验通过后清理旧目录源文件"
                }
                accessibilityState={{
                  checked: props.deleteSourceAfterVerify(),
                  disabled: busy() || scanning(),
                }}
                onPress={() => {
                  if (!busy() && !scanning()) {
                    props.onToggleDeleteSource(!props.deleteSourceAfterVerify());
                  }
                }}
                style={() => ({
                  flexDirection: "row",
                  alignItems: "center",
                  columnGap: 6,
                  maxWidth: "100%",
                  paddingHorizontal: 12,
                  paddingVertical: 7,
                  borderRadius: 999,
                  borderWidth: 1,
                  opacity: busy() || scanning() ? 0.5 : 1,
                  borderColor: props.deleteSourceAfterVerify()
                    ? theme().colors.error
                    : theme().colors.outlineVariant,
                  backgroundColor: props.deleteSourceAfterVerify()
                    ? theme().colors.errorContainer
                    : theme().colors.surfaceContainer,
                })}
              >
                <DownloadGlyph
                  name={props.deleteSourceAfterVerify() ? "check" : "trash"}
                  size={14}
                  color={() =>
                    props.deleteSourceAfterVerify()
                      ? theme().colors.onErrorContainer
                      : theme().colors.onSurfaceVariant
                  }
                />
                <Text
                  style={() => ({
                    fontSize: 12,
                    lineHeight: 16,
                    flexShrink: 1,
                    color: props.deleteSourceAfterVerify()
                      ? theme().colors.onErrorContainer
                      : theme().colors.onSurface,
                  })}
                >
                  {isEn() ? "Clean source files after verification" : "校验通过后清理旧目录源文件"}
                </Text>
              </View>

              <View
                role="button"
                testID="migration_refresh_plan_btn"
                accessibilityLabel={isEn() ? "Rescan" : "重新扫描"}
                accessibilityState={{
                  disabled: busy() || scanning(),
                  busy: scanning(),
                }}
                onPress={() => {
                  if (!busy() && !scanning()) props.onRescan();
                }}
                style={() => ({
                  flexDirection: "row",
                  alignItems: "center",
                  columnGap: 5,
                  paddingHorizontal: 12,
                  paddingVertical: 7,
                  borderRadius: 999,
                  borderWidth: 1,
                  opacity: busy() || scanning() ? 0.5 : 1,
                  borderColor: theme().colors.outlineVariant,
                  backgroundColor: theme().colors.surfaceContainer,
                })}
              >
                <DownloadGlyph
                  name="refresh"
                  size={14}
                  color={() => theme().colors.onSurface}
                />
                <Text
                  style={() => ({
                    fontSize: 12,
                    lineHeight: 16,
                    flexShrink: 1,
                    color: theme().colors.onSurface,
                  })}
                >
                  {isEn() ? "Rescan" : "重新扫描"}
                </Text>
              </View>
            </View>

            <If when={scanning()}>
              <View style={{ paddingVertical: 14, alignItems: "center" }}>
                <Text
                  style={() => ({
                    fontSize: 13,
                    flexShrink: 1,
                    color: theme().colors.onSurfaceVariant,
                  })}
                >
                  {isEn() ? "Scanning migration plan..." : "正在预检扫描待迁移文件..."}
                </Text>
              </View>
            </If>

            <If when={Boolean(errorText()) && !scanning()}>
              <View
                style={() => ({
                  padding: 10,
                  borderRadius: 12,
                  backgroundColor: theme().colors.errorContainer,
                })}
              >
                <Text
                  style={() => ({
                    fontSize: 12,
                    lineHeight: 17,
                    flexShrink: 1,
                    color: theme().colors.onErrorContainer,
                  })}
                >
                  {errorText()!}
                </Text>
              </View>
            </If>

            <If when={Boolean(plan()) && !scanning()}>
              <View
                testID="download_migration_plan_summary"
                style={() => ({
                  padding: 12,
                  borderRadius: 14,
                  backgroundColor: theme().colors.surfaceContainer,
                  rowGap: 6,
                })}
              >
                <Text
                  style={() => ({
                    fontSize: 13,
                    lineHeight: 18,
                    fontWeight: "700",
                    flexShrink: 1,
                    color: theme().colors.onSurface,
                  })}
                >
                  {isEn() ? "Dry-Run Preview" : "预检预览"}
                </Text>
                <If when={(plan()?.fileCount ?? 0) === 0}>
                  <Text
                    style={() => ({
                      fontSize: 12,
                      flexShrink: 1,
                      color: theme().colors.onSurfaceVariant,
                    })}
                  >
                    {isEn() ? "No downloadable files found to migrate." : "未发现需要迁移的下载文件。"}
                  </Text>
                </If>
                <Text
                  style={() => ({
                    fontSize: 12,
                    lineHeight: 16,
                    flexShrink: 1,
                    color: theme().colors.onSurfaceVariant,
                  })}
                >
                  {`${plan()?.sourceDir ?? ""}  →  ${plan()?.targetDir ?? ""}`}
                </Text>
                <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
                  <Badge
                    inline
                    label={
                      isEn()
                        ? `${plan()?.fileCount ?? 0} files`
                        : `待迁移 ${plan()?.fileCount ?? 0} 个文件`
                    }
                    containerColor="primaryContainer"
                    contentColor="onPrimaryContainer"
                  />
                  <Badge
                    inline
                    label={ptiloFormatBytes(plan()?.totalBytes ?? 0)}
                    containerColor="surfaceContainerHigh"
                    contentColor="onSurfaceVariant"
                  />
                  <If when={(plan()?.skippedMissingCount ?? 0) > 0}>
                    <Badge
                      inline
                      label={
                        isEn()
                          ? `Missing ${plan()?.skippedMissingCount ?? 0}`
                          : `缺失跳过 ${plan()?.skippedMissingCount ?? 0}`
                      }
                      containerColor="surfaceContainerHigh"
                      contentColor="onSurfaceVariant"
                    />
                  </If>
                  <If when={(plan()?.conflictCount ?? 0) > 0}>
                    <Badge
                      inline
                      label={
                        isEn()
                          ? `Conflicts ${plan()?.conflictCount ?? 0}`
                          : `目标同名 ${plan()?.conflictCount ?? 0}`
                      }
                      containerColor="tertiaryContainer"
                      contentColor="onTertiaryContainer"
                    />
                  </If>
                </View>
              </View>
            </If>

            <If when={Boolean(report())}>
              <View
                testID="download_migration_report_summary"
                style={() => ({
                  padding: 12,
                  borderRadius: 14,
                  backgroundColor: report()?.completed
                    ? theme().colors.primaryContainer
                    : theme().colors.tertiaryContainer,
                  rowGap: 6,
                })}
              >
                <Text
                  style={() => ({
                    fontSize: 13,
                    lineHeight: 18,
                    fontWeight: "700",
                    flexShrink: 1,
                    color: report()?.completed
                      ? theme().colors.onPrimaryContainer
                      : theme().colors.onTertiaryContainer,
                  })}
                >
                  {report()?.completed
                    ? isEn()
                      ? "Migration Completed"
                      : "迁移已完成"
                    : isEn()
                      ? "Partially Completed (Resumable)"
                      : "迁移部分完成（可断点续传）"}
                </Text>
                <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
                  <Badge
                    inline
                    label={
                      isEn()
                        ? `Migrated ${report()?.migratedCount ?? 0}/${report()?.planFileCount ?? 0}`
                        : `已迁移 ${report()?.migratedCount ?? 0}/${report()?.planFileCount ?? 0}`
                    }
                    containerColor="surfaceContainer"
                    contentColor="onSurface"
                  />
                  <Badge
                    inline
                    label={ptiloFormatBytes(report()?.bytesCopied ?? 0)}
                    containerColor="surfaceContainer"
                    contentColor="onSurface"
                  />
                  <If when={(report()?.failedCount ?? 0) > 0}>
                    <Badge
                      inline
                      label={
                        isEn()
                          ? `Failed ${report()?.failedCount ?? 0}`
                          : `失败 ${report()?.failedCount ?? 0}`
                      }
                      containerColor="errorContainer"
                      contentColor="onErrorContainer"
                    />
                  </If>
                </View>
              </View>
            </If>
          </View>
        </If>

        {/* Footer actions */}
        <View
          style={() => ({
            flexDirection: "row",
            flexWrap: "wrap",
            justifyContent: "flex-end",
            columnGap: 8,
            rowGap: 6,
            paddingTop: 6,
            borderTopWidth: 1,
            borderTopColor: theme().colors.outlineVariant,
          })}
        >
          <View
            role="button"
            testID="download_migration_cancel_btn"
            accessibilityLabel={report() ? (isEn() ? "Done" : "完成") : isEn() ? "Cancel" : "取消"}
            accessibilityState={{ disabled: busy() }}
            onPress={() => {
              if (!busy()) props.onClose();
            }}
            style={() => ({
              paddingHorizontal: 16,
              paddingVertical: 9,
              borderRadius: 999,
              opacity: busy() ? 0.5 : 1,
            })}
          >
            <Text
              style={() => ({
                fontSize: 13,
                fontWeight: "600",
                color: theme().colors.primary,
              })}
            >
              {report() ? (isEn() ? "Done" : "完成") : isEn() ? "Cancel" : "取消"}
            </Text>
          </View>

          <If when={!report()?.completed}>
            <View
              role="button"
              testID="download_migration_execute_btn"
              accessibilityLabel={
                busy()
                  ? isEn()
                    ? "Migrating"
                    : "迁移中"
                  : report() && !report()?.completed
                    ? isEn()
                      ? "Resume Migration"
                      : "继续迁移（断点续传）"
                    : isEn()
                      ? "Start Migration"
                      : "开始迁移"
              }
              accessibilityState={{
                disabled: !canExecute(),
                busy: busy(),
              }}
              onPress={() => {
                if (canExecute()) props.onExecute();
              }}
              style={() => ({
                flexDirection: "row",
                alignItems: "center",
                columnGap: 6,
                paddingHorizontal: 16,
                paddingVertical: 9,
                borderRadius: 999,
                backgroundColor: canExecute()
                  ? theme().colors.primary
                  : theme().colors.surfaceContainer,
              })}
            >
              <DownloadGlyph
                name="play"
                size={15}
                color={() =>
                  canExecute() ? theme().colors.onPrimary : theme().colors.onSurfaceVariant
                }
              />
              <Text
                style={() => ({
                  fontSize: 13,
                  fontWeight: "700",
                  flexShrink: 1,
                  color: canExecute()
                    ? theme().colors.onPrimary
                    : theme().colors.onSurfaceVariant,
                })}
              >
                {busy()
                  ? isEn()
                    ? "Migrating..."
                    : "迁移中..."
                  : report() && !report()?.completed
                    ? isEn()
                      ? "Resume Migration"
                      : "继续迁移（断点续传）"
                    : isEn()
                      ? "Start Migration"
                      : "开始迁移"}
              </Text>
            </View>
          </If>
        </View>
      </View>
    </Card>
  );
}

/**
 * Overlay wrapper matching `showPtiloDownloadMigrationWizardDialog`.
 */
export function Tree_showPtiloDownloadMigrationWizardDialog(
  props: PtiloDownloadMigrationWizardDialogProps,
) {
  return (
    <Overlay open={props.open()} onDismiss={() => { if (!props.executing?.()) props.onClose(); }}>
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          padding: 20,
        }}
      >
        <Tree__PtiloDownloadMigrationWizardDialogState_build {...props} />
      </View>
    </Overlay>
  );
}
