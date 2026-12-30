/**
 * Atomic 1:1 adapters for download storage panel, storage tiles, and migration wizard:
 * - `vendor/ptilo/flutter/lib/features/downloads/ptilo_download_storage_panel.dart`
 * - `vendor/ptilo/flutter/lib/features/downloads/ptilo_download_storage_tiles.dart`
 * - `vendor/ptilo/flutter/lib/features/downloads/ptilo_download_migration_wizard_dialog.dart`
 *
 * Uses isolated data & callbacks only — never mutates real filesystem directories.
 */

import { Text, View } from "nsh";
import { useVenireExpressiveTheme } from "../expressive";
import { DownloadGlyph } from "./DownloadGlyph";
import {
  nomediaRoleLabel,
  rootKindBadgeLabel,
  type FreyaDownloadDeliveryMode,
  type FreyaDownloadRootsSnapshot,
  type FreyaNomediaEntry,
} from "./PtiloDownloadStorageAdapterParts";

export {
  nomediaRoleLabel,
  PtiloDownloadMigrationWizardDialogAdapter,
  rootKindBadgeLabel,
  type FreyaDownloadDeliveryMode,
  type FreyaDownloadRootEntry,
  type FreyaDownloadRootKind,
  type FreyaDownloadRootsSnapshot,
  type FreyaMigrationPlan,
  type FreyaMigrationReport,
  type FreyaNomediaEntry,
  type PtiloDownloadMigrationWizardDialogProps,
} from "./PtiloDownloadStorageAdapterParts";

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
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const isBusy = () => Boolean(props.loading?.()) || Boolean(props.mutating?.());
  const isMutating = () => Boolean(props.mutating?.());
  const isAndroid = () => Boolean(props.isAndroid?.());

  const chip = (label: string, emphasized = false) => (
    <View
      style={{
        paddingHorizontal: 7,
        paddingVertical: 2,
        borderRadius: 999,
        flexShrink: 1,
        backgroundColor: emphasized ? c().primaryContainer : c().surfaceContainerHighest,
      }}
    >
      <Text
        style={{
          fontSize: 10,
          fontWeight: "700",
          color: emphasized ? c().onPrimaryContainer : c().onSurfaceVariant,
          flexShrink: 1,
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
      accessibilityLabel={`${opts.title}：${opts.subtitle}`}
      accessibilityState={{ selected: opts.selected(), disabled: isMutating() }}
      onPress={() => {
        if (!isMutating()) opts.onPress();
      }}
      style={{
        flex: 1,
        minWidth: 160,
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderRadius: 16,
        backgroundColor: opts.selected() ? c().primaryContainer : c().surfaceContainerHigh,
        rowGap: 2,
        opacity: isMutating() ? 0.55 : 1,
      }}
    >
      <Text
        style={{
          fontSize: 12,
          fontWeight: "800",
          color: opts.selected() ? c().onPrimaryContainer : c().onSurface,
          flexShrink: 1,
        }}
      >
        {opts.title}
      </Text>
      <Text
        style={{
          fontSize: 10,
          lineHeight: 15,
          color: opts.selected() ? c().onPrimaryContainer : c().onSurfaceVariant,
          flexShrink: 1,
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
        width: "100%",
        minWidth: 0,
        padding: 16,
        borderRadius: 22,
        backgroundColor: c().surfaceContainerLow,
        borderWidth: 1,
        borderColor: c().outlineVariant,
        rowGap: 12,
      }}
    >
      {/* Header */}
      <View style={{ flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", columnGap: 10 }}>
        <View style={{ flex: 1, minWidth: 0, rowGap: 2 }}>
          <Text style={{ fontSize: 15, fontWeight: "800", color: c().onSurface, flexShrink: 1 }}>
            可见下载域、多目录切换与相册可见性
          </Text>
          <Text style={{ fontSize: 11, color: c().onSurfaceVariant, flexShrink: 1 }}>
            内部数据 (.freya/) 自动隐藏；可见下载支持多目录历史回溯与安全迁移
          </Text>
        </View>
        <View
          testID="download_storage_refresh_btn"
          role="button"
          accessibilityLabel="刷新下载存储状态"
          accessibilityState={{ disabled: isBusy() }}
          onPress={() => {
            if (!isBusy()) props.onRefresh();
          }}
          style={{
            width: 32,
            height: 32,
            borderRadius: 999,
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            backgroundColor: c().surfaceContainerHigh,
            opacity: isBusy() ? 0.45 : 1,
          }}
        >
          <DownloadGlyph name="retry" size={15} color={() => c().onSurface} />
        </View>
      </View>

      <If when={Boolean(props.statusNotice?.())}>
        <View
          testID="download_storage_status_notice"
          style={{ paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10, backgroundColor: c().secondaryContainer }}
        >
          <Text style={{ fontSize: 11, fontWeight: "600", color: c().onSecondaryContainer, flexShrink: 1 }}>
            {props.statusNotice?.() ?? ""}
          </Text>
        </View>
      </If>

      <If when={Boolean(props.error?.())}>
        <View
          testID="download_storage_error_banner"
          style={{ paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10, backgroundColor: c().error }}
        >
          <Text style={{ fontSize: 11, fontWeight: "600", color: c().onError, flexShrink: 1 }}>
            {props.error?.() ?? ""}
          </Text>
        </View>
      </If>

      <If when={props.snapshot() !== null}>
        <View style={{ rowGap: 12 }}>
          {/* 1. Delivery Mode */}
          <View style={{ rowGap: 6 }}>
            <Text style={{ fontSize: 12, fontWeight: "800", color: c().onSurface }}>下载交付模式</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 8 }}>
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
              <Text style={{ fontSize: 12, fontWeight: "800", color: c().onSurface }}>
                安卓媒体库落盘布局
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 8 }}>
                {optionTile({
                  testID: "dl_android_unified_false",
                  selected: () => !props.snapshot()?.androidUnifiedDownloads,
                  title: "按类型分桶保存",
                  subtitle: "按图片、视频与下载分类",
                  onPress: () => props.onSetAndroidUnified?.(false),
                })}
                {optionTile({
                  testID: "dl_android_unified_true",
                  selected: () => Boolean(props.snapshot()?.androidUnifiedDownloads),
                  title: "统一落盘至下载目录",
                  subtitle: "集中保存到下载目录下的 Freya 子目录",
                  onPress: () => props.onSetAndroidUnified?.(true),
                })}
              </View>
              {props.onCreateUnifiedDir ? (
                <View
                  testID="download_create_unified_directory_btn"
                  role="button"
                  accessibilityLabel="自动创建并检查统一下载目录"
                  accessibilityState={{ disabled: isMutating() }}
                  onPress={() => {
                    if (!isMutating()) props.onCreateUnifiedDir?.();
                  }}
                  style={{
                    alignSelf: "flex-start",
                    paddingHorizontal: 12,
                    paddingVertical: 7,
                    borderRadius: 999,
                    backgroundColor: c().secondaryContainer,
                    opacity: isMutating() ? 0.5 : 1,
                  }}
                >
                  <Text style={{ fontSize: 11, fontWeight: "700", color: c().onSecondaryContainer }}>
                    {isMutating() ? "正在创建并检查…" : "自动创建并检查统一下载目录"}
                  </Text>
                </View>
              ) : null}
            </View>
          </If>

          {/* 3. Registered Roots */}
          <View style={{ rowGap: 6 }}>
            <Text style={{ fontSize: 12, fontWeight: "800", color: c().onSurface }}>
              已注册下载根目录（历史资产跨目录可读）
            </Text>
            <Each of={props.snapshot()?.roots ?? []} key={(r) => r.rootId}>
              {(root) => (
                <View
                  testID={`download_root_item_${root().rootId}`}
                  style={{
                    flexDirection: "row",
                    flexWrap: "wrap",
                    alignItems: "center",
                    justifyContent: "space-between",
                    columnGap: 8,
                    rowGap: 6,
                    padding: 10,
                    borderRadius: 14,
                    backgroundColor: root().isActive ? c().primaryContainer : c().surfaceContainerHigh,
                  }}
                >
                  <View style={{ flex: 1, minWidth: 160, rowGap: 3 }}>
                    <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 6, rowGap: 4 }}>
                      <Text style={{ fontSize: 12, fontWeight: "800", color: root().isActive ? c().onPrimaryContainer : c().onSurface, flexShrink: 1 }}>
                        {root().label}
                      </Text>
                      {chip(rootKindBadgeLabel(root().kind), root().isActive)}
                      {root().isActive ? chip("当前使用", true) : null}
                      {!root().permissionOk ? chip("权限失效") : null}
                    </View>
                    <Text style={{ fontSize: 10, color: root().isActive ? c().onPrimaryContainer : c().onSurfaceVariant, flexShrink: 1 }}>
                      {root().location}
                    </Text>
                  </View>

                  <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 6, rowGap: 6, flexShrink: 0 }}>
                    {root().kind === "android_saf_tree" && props.onVerifySafHealth ? (
                      <View
                        testID={`verify_saf_${root().rootId}`}
                        role="button"
                        accessibilityLabel={`检查 ${root().label} 授权状态`}
                        accessibilityState={{ disabled: isMutating() }}
                        onPress={() => {
                          if (!isMutating()) props.onVerifySafHealth?.(root().rootId);
                        }}
                        style={{
                          paddingHorizontal: 9,
                          paddingVertical: 5,
                          borderRadius: 999,
                          borderWidth: 1,
                          borderColor: c().outlineVariant,
                        }}
                      >
                        <Text style={{ fontSize: 10, fontWeight: "700", color: c().onSurface }}>检查目录授权</Text>
                      </View>
                    ) : null}
                    {!root().isActive ? (
                      <View
                        testID={`activate_root_${root().rootId}`}
                        role="button"
                        accessibilityLabel={`设为当前下载目录：${root().label}`}
                        accessibilityState={{ disabled: isMutating() }}
                        onPress={() => {
                          if (!isMutating()) props.onActivateRoot(root().rootId);
                        }}
                        style={{
                          paddingHorizontal: 10,
                          paddingVertical: 5,
                          borderRadius: 999,
                          backgroundColor: c().secondaryContainer,
                        }}
                      >
                        <Text style={{ fontSize: 10, fontWeight: "700", color: c().onSecondaryContainer }}>设为当前</Text>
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
                  accessibilityLabel="选择自定义下载目录"
                  accessibilityState={{ disabled: isMutating() }}
                  onPress={() => {
                    if (!isMutating()) props.onPickDesktopRoot?.();
                  }}
                  style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: c().secondaryContainer }}
                >
                  <Text style={{ fontSize: 11, fontWeight: "700", color: c().onSecondaryContainer }}>选择自定义目录</Text>
                </View>
              ) : null}
              {isAndroid() && props.onPickSafRoot ? (
                <View
                  testID="download_pick_saf_root_btn"
                  role="button"
                  accessibilityLabel="授权自定义系统目录"
                  accessibilityState={{ disabled: isMutating() }}
                  onPress={() => {
                    if (!isMutating()) props.onPickSafRoot?.();
                  }}
                  style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: c().secondaryContainer }}
                >
                  <Text style={{ fontSize: 11, fontWeight: "700", color: c().onSecondaryContainer }}>授权自定义目录</Text>
                </View>
              ) : null}
              <View
                testID="download_open_migration_wizard_btn"
                role="button"
                accessibilityLabel="打开旧下载目录迁移向导"
                accessibilityState={{ disabled: isMutating() }}
                onPress={() => {
                  if (!isMutating()) props.onOpenMigrationWizard();
                }}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 7,
                  borderRadius: 999,
                  borderWidth: 1,
                  borderColor: c().outlineVariant,
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: "700", color: c().onSurface }}>一键迁移旧下载目录</Text>
              </View>
            </View>
          </View>

          {/* 4. .nomedia Visibility */}
          <View style={{ rowGap: 6 }}>
            <Text style={{ fontSize: 12, fontWeight: "800", color: c().onSurface }}>
              相册可见性与 .nomedia 巡检
            </Text>
            <Each of={props.nomediaEntries()} key={(e) => `${e.role}:${e.path}`}>
              {(entry) => (
                <View
                  testID={`nomedia_entry_${entry().role}`}
                  style={{
                    flexDirection: "row",
                    flexWrap: "wrap",
                    alignItems: "center",
                    justifyContent: "space-between",
                    columnGap: 8,
                    rowGap: 6,
                    paddingHorizontal: 10,
                    paddingVertical: 8,
                    borderRadius: 12,
                    backgroundColor: c().surfaceContainerHigh,
                  }}
                >
                  <View style={{ flex: 1, minWidth: 160 }}>
                    <Text style={{ fontSize: 11, fontWeight: "700", color: c().onSurface, flexShrink: 1 }}>
                      {nomediaRoleLabel(entry().role)}
                    </Text>
                    <Text style={{ fontSize: 10, color: c().onSurfaceVariant, flexShrink: 1 }}>{entry().path}</Text>
                  </View>
                  {entry().locked ? (
                    chip("已锁定隐藏")
                  ) : (
                    <View
                      testID={`nomedia_toggle_${entry().role}`}
                      role="button"
                      accessibilityLabel={`${nomediaRoleLabel(entry().role)}：${entry().hasNomedia ? "切换为相册可见" : "切换为从相册隐藏"}`}
                      accessibilityState={{ selected: entry().hasNomedia, disabled: isMutating() }}
                      onPress={() => {
                        if (!isMutating()) props.onToggleNomedia(entry().path, !entry().hasNomedia);
                      }}
                      style={{
                        paddingHorizontal: 10,
                        paddingVertical: 5,
                        borderRadius: 999,
                        flexShrink: 0,
                        backgroundColor: entry().hasNomedia ? c().secondaryContainer : c().surfaceContainerHighest,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 10,
                          fontWeight: "700",
                          color: entry().hasNomedia ? c().onSecondaryContainer : c().onSurface,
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
