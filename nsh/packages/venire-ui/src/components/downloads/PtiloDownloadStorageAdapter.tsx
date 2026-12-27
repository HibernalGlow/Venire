/**
 * Atomic 1:1 adapters for download storage panel, storage tiles, and migration wizard:
 * - `vendor/ptilo/flutter/lib/features/downloads/ptilo_download_storage_panel.dart`
 * - `vendor/ptilo/flutter/lib/features/downloads/ptilo_download_storage_tiles.dart`
 * - `vendor/ptilo/flutter/lib/features/downloads/ptilo_download_migration_wizard_dialog.dart`
 *
 * Uses isolated data & callbacks only — never mutates real filesystem directories.
 */

import { Text, View } from "nsh";
import { DownloadGlyph } from "./DownloadGlyph";
import { getDownloadScheme, ptiloFormatBytes } from "./ptilo_download_models";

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
      return "MediaStore";
    case "android_saf_tree":
      return "SAF";
    default:
      return "本地目录";
  }
}

export function nomediaRoleLabel(role: string): string {
  switch (role) {
    case "app_data":
      return "应用内部数据 (app_data)";
    case "downloads":
      return "可见下载目录 (downloads)";
    case "models":
      return "端侧模型目录 (models)";
    case "cache":
      return "临时缓存目录 (cache)";
    default:
      return role;
  }
}

export interface PtiloDownloadStoragePanelProps {
  readonly snapshot: () => FreyaDownloadRootsSnapshot | null;
  readonly nomediaEntries: () => readonly FreyaNomediaEntry[];
  readonly loading?: () => boolean;
  readonly mutating?: () => boolean;
  readonly error?: () => string | null;
  readonly statusNotice?: () => string | null;
  readonly isAndroid?: () => boolean;
  readonly isDark: () => boolean;
  readonly onRefresh: () => void;
  readonly onSetDeliveryMode: (mode: FreyaDownloadDeliveryMode) => void;
  readonly onSetAndroidUnified?: (unified: boolean) => void;
  readonly onCreateUnifiedDir?: () => void;
  readonly onActivateRoot: (rootId: string) => void;
  readonly onVerifySafHealth?: (rootId: string) => void;
  readonly onPickDesktopRoot?: () => void;
  readonly onPickSafRoot?: () => void;
  readonly onOpenMigrationWizard: () => void;
  readonly onToggleNomedia: (path: string, hidden: boolean) => void;
  readonly testID?: string;
}

export function PtiloDownloadStoragePanelAdapter(props: PtiloDownloadStoragePanelProps) {
  const scheme = () => getDownloadScheme(props.isDark());
  const isBusy = () => Boolean(props.loading?.()) || Boolean(props.mutating?.());
  const isMutating = () => Boolean(props.mutating?.());
  const isAndroid = () => Boolean(props.isAndroid?.());

  const chip = (label: string, emphasized = false) => (
    <View
      style={{
        paddingHorizontal: 7,
        paddingVertical: 2,
        borderRadius: 999,
        backgroundColor: emphasized ? scheme().primaryContainer : scheme().surfaceContainerHighest,
      }}
    >
      <Text
        style={{
          fontSize: 10,
          fontWeight: "700",
          color: emphasized ? scheme().onPrimaryContainer : scheme().onSurfaceVariant,
        }}
      >
        {label}
      </Text>
    </View>
  );

  const optionTile = (opts: {
    testID: string;
    selected: () => boolean;
    title: string;
    subtitle: string;
    onPress: () => void;
  }) => (
    <View
      testID={opts.testID}
      role="button"
      onPress={() => {
        if (!isMutating()) opts.onPress();
      }}
      style={{
        flex: 1,
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderRadius: 16,
        backgroundColor: opts.selected() ? scheme().primaryContainer : scheme().surfaceContainerHigh,
        rowGap: 2,
        opacity: isMutating() ? 0.55 : 1,
      }}
    >
      <Text
        style={{
          fontSize: 12,
          fontWeight: "800",
          color: opts.selected() ? scheme().onPrimaryContainer : scheme().onSurface,
        }}
      >
        {opts.title}
      </Text>
      <Text
        style={{
          fontSize: 10,
          lineHeight: 15,
          color: opts.selected() ? scheme().onPrimaryContainer : scheme().onSurfaceVariant,
        }}
      >
        {opts.subtitle}
      </Text>
    </View>
  );

  return (
    <View
      testID={props.testID ?? "ptilo_download_storage_panel"}
      style={{
        padding: 16,
        borderRadius: 22,
        backgroundColor: scheme().surfaceContainerLow,
        borderWidth: 1,
        borderColor: scheme().outlineVariant,
        rowGap: 12,
      }}
    >
      {/* Header */}
      <View style={{ flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", columnGap: 10 }}>
        <View style={{ flex: 1, rowGap: 2 }}>
          <Text style={{ fontSize: 15, fontWeight: "800", color: scheme().onSurface }}>
            可见下载域、多目录切换与相册可见性
          </Text>
          <Text style={{ fontSize: 11, color: scheme().onSurfaceVariant }}>
            内部数据 (.freya/) 自动隐藏；可见下载支持多目录历史回溯与安全迁移
          </Text>
        </View>
        <View
          testID="download_storage_refresh_btn"
          role="button"
          onPress={() => {
            if (!isBusy()) props.onRefresh();
          }}
          style={{
            width: 32,
            height: 32,
            borderRadius: 999,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: scheme().surfaceContainerHigh,
            opacity: isBusy() ? 0.45 : 1,
          }}
        >
          <DownloadGlyph name="retry" size={15} color={() => scheme().onSurface} />
        </View>
      </View>

      <If when={Boolean(props.statusNotice?.())}>
        <View
          testID="download_storage_status_notice"
          style={{ paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10, backgroundColor: scheme().secondaryContainer }}
        >
          <Text style={{ fontSize: 11, fontWeight: "600", color: scheme().onSecondaryContainer }}>
            {props.statusNotice?.() ?? ""}
          </Text>
        </View>
      </If>

      <If when={Boolean(props.error?.())}>
        <View
          testID="download_storage_error_banner"
          style={{ paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10, backgroundColor: scheme().errorContainer }}
        >
          <Text style={{ fontSize: 11, fontWeight: "600", color: scheme().onErrorContainer }}>
            {props.error?.() ?? ""}
          </Text>
        </View>
      </If>

      <If when={props.snapshot() !== null}>
        <View style={{ rowGap: 12 }}>
          {/* 1. Delivery Mode */}
          <View style={{ rowGap: 6 }}>
            <Text style={{ fontSize: 12, fontWeight: "800", color: scheme().onSurface }}>下载交付模式</Text>
            <View style={{ flexDirection: "row", columnGap: 8 }}>
              {optionTile({
                testID: "dl_delivery_mode_direct_visible",
                selected: () => props.snapshot()?.deliveryMode === "direct_visible",
                title: "直落可见目录",
                subtitle: "直接保存到系统可见下载目录",
                onPress: () => props.onSetDeliveryMode("direct_visible"),
              })}
              {optionTile({
                testID: "dl_delivery_mode_private_with_one_way_publish",
                selected: () => props.snapshot()?.deliveryMode === "private_with_one_way_publish",
                title: "私有保存 + 单向发布",
                subtitle: "先写入私有空间，隔离外部误删",
                onPress: () => props.onSetDeliveryMode("private_with_one_way_publish"),
              })}
            </View>
          </View>

          {/* 2. Android MediaStore */}
          <If when={isAndroid() || Object.keys(props.snapshot()?.androidMediaStoreTargets ?? {}).length > 0}>
            <View style={{ rowGap: 6 }}>
              <Text style={{ fontSize: 12, fontWeight: "800", color: scheme().onSurface }}>
                Android MediaStore 落盘布局
              </Text>
              <View style={{ flexDirection: "row", columnGap: 8 }}>
                {optionTile({
                  testID: "dl_android_unified_false",
                  selected: () => !props.snapshot()?.androidUnifiedDownloads,
                  title: "按类型分桶保存",
                  subtitle: "Pictures / Movies / Download",
                  onPress: () => props.onSetAndroidUnified?.(false),
                })}
                {optionTile({
                  testID: "dl_android_unified_true",
                  selected: () => Boolean(props.snapshot()?.androidUnifiedDownloads),
                  title: "统一落盘 (Download/Freya)",
                  subtitle: "集中保存到 Download/Freya/ptilo",
                  onPress: () => props.onSetAndroidUnified?.(true),
                })}
              </View>
              {props.onCreateUnifiedDir ? (
                <View
                  testID="download_create_unified_directory_btn"
                  role="button"
                  onPress={() => {
                    if (!isMutating()) props.onCreateUnifiedDir?.();
                  }}
                  style={{
                    alignSelf: "flex-start",
                    paddingHorizontal: 12,
                    paddingVertical: 7,
                    borderRadius: 999,
                    backgroundColor: scheme().secondaryContainer,
                    opacity: isMutating() ? 0.5 : 1,
                  }}
                >
                  <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onSecondaryContainer }}>
                    {isMutating() ? "正在创建并检查…" : "自动创建并检查统一下载目录"}
                  </Text>
                </View>
              ) : null}
            </View>
          </If>

          {/* 3. Registered Roots */}
          <View style={{ rowGap: 6 }}>
            <Text style={{ fontSize: 12, fontWeight: "800", color: scheme().onSurface }}>
              已注册下载根目录（历史资产跨目录可读）
            </Text>
            <Each of={props.snapshot()?.roots ?? []} key={(r) => r.rootId}>
              {(root) => (
                <View
                  testID={`download_root_item_${root().rootId}`}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    columnGap: 8,
                    padding: 10,
                    borderRadius: 14,
                    backgroundColor: root().isActive ? scheme().primaryContainer : scheme().surfaceContainerHigh,
                  }}
                >
                  <View style={{ flex: 1, minWidth: 0, rowGap: 3 }}>
                    <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 6, rowGap: 4 }}>
                      <Text style={{ fontSize: 12, fontWeight: "800", color: root().isActive ? scheme().onPrimaryContainer : scheme().onSurface }}>
                        {root().label}
                      </Text>
                      {chip(rootKindBadgeLabel(root().kind), root().isActive)}
                      {root().isActive ? chip("当前使用", true) : null}
                      {!root().permissionOk ? chip("权限失效") : null}
                    </View>
                    <Text style={{ fontSize: 10, color: root().isActive ? scheme().onPrimaryContainer : scheme().onSurfaceVariant }}>
                      {root().location}
                    </Text>
                  </View>

                  <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}>
                    {root().kind === "android_saf_tree" && props.onVerifySafHealth ? (
                      <View
                        testID={`verify_saf_${root().rootId}`}
                        role="button"
                        onPress={() => {
                          if (!isMutating()) props.onVerifySafHealth?.(root().rootId);
                        }}
                        style={{
                          paddingHorizontal: 9,
                          paddingVertical: 5,
                          borderRadius: 999,
                          borderWidth: 1,
                          borderColor: scheme().outlineVariant,
                        }}
                      >
                        <Text style={{ fontSize: 10, fontWeight: "700", color: scheme().onSurface }}>检查 SAF 授权</Text>
                      </View>
                    ) : null}
                    {!root().isActive ? (
                      <View
                        testID={`activate_root_${root().rootId}`}
                        role="button"
                        onPress={() => {
                          if (!isMutating()) props.onActivateRoot(root().rootId);
                        }}
                        style={{
                          paddingHorizontal: 10,
                          paddingVertical: 5,
                          borderRadius: 999,
                          backgroundColor: scheme().secondaryContainer,
                        }}
                      >
                        <Text style={{ fontSize: 10, fontWeight: "700", color: scheme().onSecondaryContainer }}>设为当前</Text>
                      </View>
                    ) : null}
                  </View>
                </View>
              )}
            </Each>

            <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 8, marginTop: 4 }}>
              {!isAndroid() && props.onPickDesktopRoot ? (
                <View
                  testID="download_pick_desktop_root_btn"
                  role="button"
                  onPress={() => {
                    if (!isMutating()) props.onPickDesktopRoot?.();
                  }}
                  style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: scheme().secondaryContainer }}
                >
                  <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onSecondaryContainer }}>选择自定义目录</Text>
                </View>
              ) : null}
              {isAndroid() && props.onPickSafRoot ? (
                <View
                  testID="download_pick_saf_root_btn"
                  role="button"
                  onPress={() => {
                    if (!isMutating()) props.onPickSafRoot?.();
                  }}
                  style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: scheme().secondaryContainer }}
                >
                  <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onSecondaryContainer }}>授权自定义 SAF 目录</Text>
                </View>
              ) : null}
              <View
                testID="download_open_migration_wizard_btn"
                role="button"
                onPress={() => {
                  if (!isMutating()) props.onOpenMigrationWizard();
                }}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 7,
                  borderRadius: 999,
                  borderWidth: 1,
                  borderColor: scheme().outlineVariant,
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onSurface }}>一键迁移旧下载目录</Text>
              </View>
            </View>
          </View>

          {/* 4. .nomedia Visibility */}
          <View style={{ rowGap: 6 }}>
            <Text style={{ fontSize: 12, fontWeight: "800", color: scheme().onSurface }}>
              相册可见性与 .nomedia 巡检
            </Text>
            <Each of={props.nomediaEntries()} key={(e) => `${e.role}:${e.path}`}>
              {(entry) => (
                <View
                  testID={`nomedia_entry_${entry().role}`}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    columnGap: 8,
                    paddingHorizontal: 10,
                    paddingVertical: 8,
                    borderRadius: 12,
                    backgroundColor: scheme().surfaceContainerHigh,
                  }}
                >
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onSurface }}>
                      {nomediaRoleLabel(entry().role)}
                    </Text>
                    <Text style={{ fontSize: 10, color: scheme().onSurfaceVariant }}>{entry().path}</Text>
                  </View>
                  {entry().locked ? (
                    chip("已锁定隐藏")
                  ) : (
                    <View
                      testID={`nomedia_toggle_${entry().role}`}
                      role="button"
                      onPress={() => {
                        if (!isMutating()) props.onToggleNomedia(entry().path, !entry().hasNomedia);
                      }}
                      style={{
                        paddingHorizontal: 10,
                        paddingVertical: 5,
                        borderRadius: 999,
                        backgroundColor: entry().hasNomedia ? scheme().secondaryContainer : scheme().surfaceContainerHighest,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 10,
                          fontWeight: "700",
                          color: entry().hasNomedia ? scheme().onSecondaryContainer : scheme().onSurface,
                        }}
                      >
                        {entry().hasNomedia ? "已从相册隐藏" : "相册可见"}
                      </Text>
                    </View>
                  )}
                </View>
              )}
            </Each>
          </View>
        </View>
      </If>
    </View>
  );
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
  const scheme = () => getDownloadScheme(props.isDark());
  const busy = () => props.executing() || props.loadingPlan();
  const canExecute = () => !busy() && (props.plan?.()?.fileCount ?? 0) > 0;

  return (
    <If when={props.open()}>
      <View
        testID={props.testID ?? "download_migration_wizard_dialog"}
        style={{
          padding: 16,
          borderRadius: 22,
          backgroundColor: scheme().surfaceContainer,
          borderWidth: 1,
          borderColor: scheme().outlineVariant,
          rowGap: 10,
          maxWidth: 520,
        }}
      >
        <View style={{ rowGap: 2 }}>
          <Text style={{ fontSize: 15, fontWeight: "800", color: scheme().onSurface }}>一键迁移下载目录</Text>
          <Text style={{ fontSize: 11, color: scheme().onSurfaceVariant }}>
            原子拷贝 + 大小校验 + 索引重写，中断后可断点续传
          </Text>
        </View>

        {props.eligibleTargets().length === 0 ? (
          <Text testID="migration_no_targets_error" style={{ fontSize: 12, color: scheme().error }}>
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
                      onPress={() => {
                        if (!busy()) props.onSelectTargetRoot(root().rootId);
                      }}
                      style={{
                        paddingHorizontal: 10,
                        paddingVertical: 5,
                        borderRadius: 999,
                        backgroundColor: sel() ? scheme().primaryContainer : scheme().surfaceContainerHigh,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: "700",
                          color: sel() ? scheme().onPrimaryContainer : scheme().onSurface,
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
                onPress={() => {
                  if (!busy()) props.onToggleDeleteSource(!props.deleteSourceAfterVerify());
                }}
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 10,
                  borderWidth: 1,
                  borderColor: props.deleteSourceAfterVerify() ? scheme().primary : scheme().outlineVariant,
                  backgroundColor: props.deleteSourceAfterVerify()
                    ? scheme().secondaryContainer
                    : scheme().surfaceContainerLow,
                }}
              >
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: "700",
                    color: props.deleteSourceAfterVerify()
                      ? scheme().onSecondaryContainer
                      : scheme().onSurface,
                  }}
                >
                  校验通过后清理旧目录源文件
                </Text>
              </View>
              <View
                testID="migration_refresh_plan_btn"
                role="button"
                onPress={() => {
                  if (!busy()) props.onRescan();
                }}
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 999,
                  borderWidth: 1,
                  borderColor: scheme().outlineVariant,
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onSurface }}>重新扫描</Text>
              </View>
            </View>

            <If when={Boolean(props.error?.())}>
              <View style={{ padding: 10, borderRadius: 12, backgroundColor: scheme().errorContainer }}>
                <Text style={{ fontSize: 11, color: scheme().onErrorContainer }}>{props.error?.() ?? ""}</Text>
              </View>
            </If>

            <If when={!props.loadingPlan() && !props.error?.() && Boolean(props.plan?.())}>
              <View
                testID="download_migration_plan_summary"
                style={{ padding: 12, borderRadius: 14, backgroundColor: scheme().surfaceContainerHigh, rowGap: 6 }}
              >
                <Text style={{ fontSize: 12, fontWeight: "800", color: scheme().onSurface }}>预检预览 (Dry-Run)</Text>
                {(props.plan?.()?.fileCount ?? 0) === 0 ? (
                  <Text style={{ fontSize: 11, color: scheme().onSurfaceVariant }}>当前没有可迁移的历史文件</Text>
                ) : null}
                <Text style={{ fontSize: 10, color: scheme().onSurfaceVariant }}>
                  {`${props.plan?.()?.sourceDir ?? ""}  →  ${props.plan?.()?.targetDir ?? ""}`}
                </Text>
                <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 4 }}>
                  <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().primary }}>
                    {`待迁移 ${props.plan?.()?.fileCount ?? 0} 个文件`}
                  </Text>
                  <Text style={{ fontSize: 11, color: scheme().onSurfaceVariant }}>
                    {ptiloFormatBytes(props.plan?.()?.totalBytes ?? 0)}
                  </Text>
                  {(props.plan?.()?.skippedMissingCount ?? 0) > 0 ? (
                    <Text style={{ fontSize: 11, color: scheme().onSurfaceVariant }}>
                      {`缺失跳过 ${props.plan?.()?.skippedMissingCount}`}
                    </Text>
                  ) : null}
                  {(props.plan?.()?.conflictCount ?? 0) > 0 ? (
                    <Text style={{ fontSize: 11, color: scheme().onSurfaceVariant }}>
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
                    ? scheme().primaryContainer
                    : scheme().tertiaryContainer,
                  rowGap: 4,
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "800",
                    color: props.report?.()?.completed
                      ? scheme().onPrimaryContainer
                      : scheme().onTertiaryContainer,
                  }}
                >
                  {props.report?.()?.completed ? "迁移已完成" : "迁移部分完成（可断点续传）"}
                </Text>
                <Text
                  style={{
                    fontSize: 11,
                    color: props.report?.()?.completed
                      ? scheme().onPrimaryContainer
                      : scheme().onTertiaryContainer,
                  }}
                >
                  {`已迁移 ${props.report?.()?.migratedCount ?? 0}/${props.report?.()?.planFileCount ?? 0} · ${ptiloFormatBytes(props.report?.()?.bytesCopied ?? 0)}`}
                </Text>
              </View>
            </If>
          </View>
        )}

        {/* Footer */}
        <View style={{ flexDirection: "row", justifyContent: "flex-end", columnGap: 8 }}>
          <View
            testID="download_migration_close_btn"
            role="button"
            onPress={() => {
              if (!props.executing()) props.onClose();
            }}
            style={{
              paddingHorizontal: 14,
              paddingVertical: 7,
              borderRadius: 999,
              backgroundColor: scheme().surfaceContainerHigh,
              opacity: props.executing() ? 0.45 : 1,
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: "700", color: scheme().onSurface }}>
              {props.report?.() ? "完成" : "取消"}
            </Text>
          </View>

          {!props.report?.()?.completed ? (
            <View
              testID="download_migration_execute_btn"
              role="button"
              onPress={() => {
                if (canExecute()) props.onExecute();
              }}
              style={{
                paddingHorizontal: 14,
                paddingVertical: 7,
                borderRadius: 999,
                backgroundColor: scheme().primary,
                opacity: canExecute() ? 1 : 0.45,
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: "800", color: scheme().onPrimary }}>
                {props.report?.() && !props.report?.()?.completed ? "继续迁移（断点续传）" : "开始迁移"}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </If>
  );
}
