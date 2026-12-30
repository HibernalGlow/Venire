/**
 * PtiloDownloadMigrationWizardDialog — extracted step & summary sub-views.
 * Split from `ptilo_download_migration_wizard_dialog.tsx` to keep both files under limits.
 */

import { Text, View } from "nsh";
import { Badge } from "nsh-m3";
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

export function MigrationWizardHeader(props: { readonly isEn: () => boolean }) {
  const theme = useVenireExpressiveTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", columnGap: 12 }}>
      <View
        style={{
          width: 40,
          height: 40,
          flexShrink: 0,
          borderRadius: 999,
          backgroundColor: theme().colors.primaryContainer,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <DownloadGlyph
          name="folder"
          size={20}
          color={() => theme().colors.onPrimaryContainer}
        />
      </View>
      <View style={{ flex: 1, minWidth: 0, rowGap: 2 }}>
        <Text
          style={{
            fontSize: 18,
            lineHeight: 24,
            fontWeight: "700",
            flexShrink: 1,
            color: theme().colors.onSurface,
          }}
        >
          {props.isEn() ? "One-Click Download Migration" : "一键迁移下载目录"}
        </Text>
        <Text
          style={{
            fontSize: 12,
            lineHeight: 17,
            flexShrink: 1,
            color: theme().colors.onSurfaceVariant,
          }}
        >
          {props.isEn()
            ? "Atomic copy, size verification & index rewrite with resumable checkpoints"
            : "原子拷贝 + 大小校验 + 索引重写，中断后可断点续传"}
        </Text>
      </View>
    </View>
  );
}

export function MigrationTargetSelector(props: {
  readonly isEn: () => boolean;
  readonly eligibleTargets: () => readonly MigrationRootOption[];
  readonly selectedTargetRootId: () => string;
  readonly deleteSourceAfterVerify: () => boolean;
  readonly busy: () => boolean;
  readonly scanning: () => boolean;
  readonly onSelectTargetRoot: (rootId: string) => void;
  readonly onToggleDeleteSource: (next: boolean) => void;
  readonly onRescan: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <View style={{ rowGap: 10 }}>
      <Text
        style={{
          fontSize: 13,
          lineHeight: 18,
          fontWeight: "700",
          flexShrink: 1,
          color: theme().colors.onSurface,
        }}
      >
        {props.isEn() ? "Target Download Root" : "目标下载根目录"}
      </Text>

      <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
        {props.eligibleTargets().map((root) => {
          {(root) => {
            const selected = () => props.selectedTargetRootId() === root.rootId;
            return (
              <View
                role="button"
                testID={`migration_target_${root.rootId}`}
                accessibilityLabel={
                  props.isEn() ? `Target root: ${root.label}` : `目标目录：${root.label}`
                }
                accessibilityState={{
                  selected: selected(),
                  disabled: props.busy() || props.scanning(),
                }}
                onClick={() => {
                  if (!props.busy() && !props.scanning()) {
                    props.onSelectTargetRoot(root.rootId);
                  }
                }}
                style={{
                  cursor: props.busy() || props.scanning() ? "default" : "pointer",
                  maxWidth: "100%",
                  paddingHorizontal: 12,
                  paddingVertical: 7,
                  borderRadius: 999,
                  borderWidth: 1,
                  opacity: props.busy() || props.scanning() ? 0.5 : 1,
                  borderColor: selected()
                    ? theme().colors.primary
                    : theme().colors.outlineVariant,
                  backgroundColor: selected()
                    ? theme().colors.primaryContainer
                    : theme().colors.surfaceContainer,
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    lineHeight: 16,
                    flexShrink: 1,
                    fontWeight: selected() ? "700" : "500",
                    color: selected()
                      ? theme().colors.onPrimaryContainer
                      : theme().colors.onSurface,
                  }}
                >
                  {root.label}
                </Text>
              </View>
            );
          })}
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 6 }}>
        <View
          role="button"
          testID="migration_delete_source_chip"
          accessibilityLabel={
            props.isEn()
              ? "Clean source files after verification"
              : "校验通过后清理旧目录源文件"
          }
          accessibilityState={{
            checked: props.deleteSourceAfterVerify(),
            disabled: props.busy() || props.scanning(),
          }}
          onClick={() => {
            if (!props.busy() && !props.scanning()) {
              props.onToggleDeleteSource(!props.deleteSourceAfterVerify());
            }
          }}
          style={{
            cursor: props.busy() || props.scanning() ? "default" : "pointer",
            flexDirection: "row",
            alignItems: "center",
            columnGap: 6,
            maxWidth: "100%",
            paddingHorizontal: 12,
            paddingVertical: 7,
            borderRadius: 999,
            borderWidth: 1,
            opacity: props.busy() || props.scanning() ? 0.5 : 1,
            borderColor: props.deleteSourceAfterVerify()
              ? theme().colors.error
              : theme().colors.outlineVariant,
            backgroundColor: props.deleteSourceAfterVerify()
              ? theme().colors.error
              : theme().colors.surfaceContainer,
          }}
        >
          <DownloadGlyph
            name={props.deleteSourceAfterVerify() ? "check" : "trash"}
            size={14}
            color={() =>
              props.deleteSourceAfterVerify()
                ? theme().colors.onError
                : theme().colors.onSurfaceVariant
            }
          />
          <Text
            style={{
              fontSize: 12,
              lineHeight: 16,
              flexShrink: 1,
              color: props.deleteSourceAfterVerify()
                ? theme().colors.onError
                : theme().colors.onSurface,
            }}
          >
            {props.isEn()
              ? "Clean source files after verification"
              : "校验通过后清理旧目录源文件"}
          </Text>
        </View>

        <View
          role="button"
          testID="migration_refresh_plan_btn"
          accessibilityLabel={props.isEn() ? "Rescan" : "重新扫描"}
          accessibilityState={{
            disabled: props.busy() || props.scanning(),
            busy: props.scanning(),
          }}
          onClick={() => {
            if (!props.busy() && !props.scanning()) props.onRescan();
          }}
          style={{
            cursor: props.busy() || props.scanning() ? "default" : "pointer",
            flexDirection: "row",
            alignItems: "center",
            columnGap: 5,
            paddingHorizontal: 12,
            paddingVertical: 7,
            borderRadius: 999,
            borderWidth: 1,
            opacity: props.busy() || props.scanning() ? 0.5 : 1,
            borderColor: theme().colors.outlineVariant,
            backgroundColor: theme().colors.surfaceContainer,
          }}
        >
          <DownloadGlyph
            name="refresh"
            size={14}
            color={() => theme().colors.onSurface}
          />
          <Text
            style={{
              fontSize: 12,
              lineHeight: 16,
              flexShrink: 1,
              color: theme().colors.onSurface,
            }}
          >
            {props.isEn() ? "Rescan" : "重新扫描"}
          </Text>
        </View>
      </View>
    </View>
  );
}

export function MigrationPlanPreview(props: {
  readonly isEn: () => boolean;
  readonly scanning: () => boolean;
  readonly errorText: () => string | null;
  readonly plan: () => MigrationPlanSnapshot | null;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <View style={{ rowGap: 10 }}>
      {props.scanning() ? (
        <View style={{ paddingVertical: 14, alignItems: "center" }}>
          <Text
            style={{
              fontSize: 13,
              flexShrink: 1,
              color: theme().colors.onSurfaceVariant,
            }}
          >
            {props.isEn() ? "Scanning migration plan..." : "正在预检扫描待迁移文件..."}
          </Text>
        </View>
      ) : null}

      {Boolean(props.errorText()) && !props.scanning() ? (
        <View
          style={{
            padding: 10,
            borderRadius: 12,
            backgroundColor: theme().colors.error,
          }}
        >
          <Text
            style={{
              fontSize: 12,
              lineHeight: 17,
              flexShrink: 1,
              color: theme().colors.onError,
            }}
          >
            {props.errorText()!}
          </Text>
        </View>
      ) : null}

      {Boolean(props.plan()) && !props.scanning() ? (
        <View
          testID="download_migration_plan_summary"
          style={{
            padding: 12,
            borderRadius: 14,
            backgroundColor: theme().colors.surfaceContainer,
            rowGap: 6,
          }}
        >
          <Text
            style={{
              fontSize: 13,
              lineHeight: 18,
              fontWeight: "700",
              flexShrink: 1,
              color: theme().colors.onSurface,
            }}
          >
            {props.isEn() ? "Dry-Run Preview" : "预检预览"}
          </Text>
          {(props.plan()?.fileCount ?? 0) === 0 ? (
            <Text
              style={{
                fontSize: 12,
                flexShrink: 1,
                color: theme().colors.onSurfaceVariant,
              }}
            >
              {props.isEn()
                ? "No downloadable files found to migrate."
                : "未发现需要迁移的下载文件。"}
            </Text>
          ) : null}
          <Text
            style={{
              fontSize: 12,
              lineHeight: 16,
              flexShrink: 1,
              color: theme().colors.onSurfaceVariant,
            }}
          >
            {`${props.plan()?.sourceDir ?? ""}  →  ${props.plan()?.targetDir ?? ""}`}
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
            <Badge
              inline
              label={
                props.isEn()
                  ? `${props.plan()?.fileCount ?? 0} files`
                  : `待迁移 ${props.plan()?.fileCount ?? 0} 个文件`
              }
              containerColor={theme().colors.primaryContainer}
              contentColor={theme().colors.onPrimaryContainer}
            />
            <Badge
              inline
              label={ptiloFormatBytes(props.plan()?.totalBytes ?? 0)}
              containerColor={theme().colors.surfaceContainerHigh}
              contentColor={theme().colors.onSurfaceVariant}
            />
            {(props.plan()?.skippedMissingCount ?? 0) > 0 ? (
              <Badge
                inline
                label={
                  props.isEn()
                    ? `Missing ${props.plan()?.skippedMissingCount ?? 0}`
                    : `缺失跳过 ${props.plan()?.skippedMissingCount ?? 0}`
                }
                containerColor={theme().colors.surfaceContainerHigh}
                contentColor={theme().colors.onSurfaceVariant}
              />
            ) : null}
            {(props.plan()?.conflictCount ?? 0) > 0 ? (
              <Badge
                inline
                label={
                  props.isEn()
                    ? `Conflicts ${props.plan()?.conflictCount ?? 0}`
                    : `目标同名 ${props.plan()?.conflictCount ?? 0}`
                }
                containerColor={theme().colors.tertiaryContainer}
                contentColor={theme().colors.onTertiaryContainer}
              />
            ) : null}
          </View>
        </View>
      ) : null}
    </View>
  );
}

export function MigrationReportSummary(props: {
  readonly isEn: () => boolean;
  readonly report: () => MigrationReportSnapshot | null;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <View>
      {Boolean(props.report()) ? (
      <View
        testID="download_migration_report_summary"
        style={{
          padding: 12,
          borderRadius: 14,
          backgroundColor: props.report()?.completed
            ? theme().colors.primaryContainer
            : theme().colors.tertiaryContainer,
          rowGap: 6,
        }}
      >
        <Text
          style={{
            fontSize: 13,
            lineHeight: 18,
            fontWeight: "700",
            flexShrink: 1,
            color: props.report()?.completed
              ? theme().colors.onPrimaryContainer
              : theme().colors.onTertiaryContainer,
          }}
        >
          {props.report()?.completed
            ? props.isEn()
              ? "Migration Completed"
              : "迁移已完成"
            : props.isEn()
              ? "Partially Completed (Resumable)"
              : "迁移部分完成（可断点续传）"}
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
          <Badge
            inline
            label={
              props.isEn()
                ? `Migrated ${props.report()?.migratedCount ?? 0}/${props.report()?.planFileCount ?? 0}`
                : `已迁移 ${props.report()?.migratedCount ?? 0}/${props.report()?.planFileCount ?? 0}`
            }
            containerColor={theme().colors.surfaceContainer}
            contentColor={theme().colors.onSurface}
          />
          <Badge
            inline
            label={ptiloFormatBytes(props.report()?.bytesCopied ?? 0)}
            containerColor={theme().colors.surfaceContainer}
            contentColor={theme().colors.onSurface}
          />
          {(props.report()?.failedCount ?? 0) > 0 ? (
            <Badge
              inline
              label={
                props.isEn()
                  ? `Failed ${props.report()?.failedCount ?? 0}`
                  : `失败 ${props.report()?.failedCount ?? 0}`
              }
              containerColor={theme().colors.error}
              contentColor={theme().colors.onError}
            />
          ) : null}
        </View>
      </View>
      ) : null}
    </View>
  );
}

export function MigrationWizardFooter(props: {
  readonly isEn: () => boolean;
  readonly busy: () => boolean;
  readonly canExecute: () => boolean;
  readonly report: () => MigrationReportSnapshot | null;
  readonly onExecute: () => void;
  readonly onClose: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <View
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "flex-end",
        columnGap: 8,
        rowGap: 6,
        paddingTop: 6,
        borderTopWidth: 1,
        borderTopColor: theme().colors.outlineVariant,
      }}
    >
      <View
        role="button"
        testID="download_migration_cancel_btn"
        accessibilityLabel={
          props.report()
            ? props.isEn()
              ? "Done"
              : "完成"
            : props.isEn()
              ? "Cancel"
              : "取消"
        }
        accessibilityState={{ disabled: props.busy() }}
        onClick={() => {
          if (!props.busy()) props.onClose();
        }}
        style={{
          cursor: props.busy() ? "default" : "pointer",
          paddingHorizontal: 16,
          paddingVertical: 9,
          borderRadius: 999,
          opacity: props.busy() ? 0.5 : 1,
        }}
      >
        <Text
          style={{
            fontSize: 13,
            fontWeight: "600",
            color: theme().colors.primary,
          }}
        >
          {props.report()
            ? props.isEn()
              ? "Done"
              : "完成"
            : props.isEn()
              ? "Cancel"
              : "取消"}
        </Text>
      </View>

      {!props.report()?.completed ? (
        <View
          role="button"
          testID="download_migration_execute_btn"
          accessibilityLabel={
            props.busy()
              ? props.isEn()
                ? "Migrating"
                : "迁移中"
              : props.report() && !props.report()?.completed
                ? props.isEn()
                  ? "Resume Migration"
                  : "继续迁移（断点续传）"
                : props.isEn()
                  ? "Start Migration"
                  : "开始迁移"
          }
          accessibilityState={{
            disabled: !props.canExecute(),
            busy: props.busy(),
          }}
          onClick={() => {
            if (props.canExecute()) props.onExecute();
          }}
          style={{
            cursor: props.canExecute() ? "pointer" : "default",
            flexDirection: "row",
            alignItems: "center",
            columnGap: 6,
            paddingHorizontal: 16,
            paddingVertical: 9,
            borderRadius: 999,
            backgroundColor: props.canExecute()
              ? theme().colors.primary
              : theme().colors.surfaceContainer,
          }}
        >
          <DownloadGlyph
            name="play"
            size={15}
            color={() =>
              props.canExecute()
                ? theme().colors.onPrimary
                : theme().colors.onSurfaceVariant
            }
          />
          <Text
            style={{
              fontSize: 13,
              fontWeight: "700",
              flexShrink: 1,
              color: props.canExecute()
                ? theme().colors.onPrimary
                : theme().colors.onSurfaceVariant,
            }}
          >
            {props.busy()
              ? props.isEn()
                ? "Migrating..."
                : "迁移中..."
              : props.report() && !props.report()?.completed
                ? props.isEn()
                  ? "Resume Migration"
                  : "继续迁移（断点续传）"
                : props.isEn()
                  ? "Start Migration"
                  : "开始迁移"}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
