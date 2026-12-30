/**
 * Independent NSH adapter for `vendor/ptilo/flutter/lib/features/downloads/ptilo_download_storage_tiles.dart`.
 *
 * Covers:
 * - `PtiloDownloadSelectableOptionTileAdapter` (`_buildSelectableOptionTile`)
 * - `PtiloDownloadRootEntryTileAdapter` (`_buildRootItem`, including SAF verify & active/permission badges)
 * - `PtiloDownloadNomediaEntryTileAdapter` (`_buildNomediaItem`, locked & toggleable `.nomedia` states)
 *
 * Strictly pure UI + callback forwarding: never executes real filesystem mutations or deletions.
 * Colors are resolved dynamically from `useVenireExpressiveTheme()`.
 */

import { Text, View } from "nsh";
import { useVenireExpressiveTheme } from "../expressive";
import { DownloadGlyph, type DownloadGlyphName } from "./DownloadGlyph";

export type FreyaDownloadRootKind = "appDefault" | "androidSafTree" | "customDirectory";

export interface FreyaDownloadRootEntry {
  readonly rootId: string;
  readonly label: string;
  readonly location: string;
  readonly kind: FreyaDownloadRootKind;
  readonly isActive: boolean;
  readonly permissionOk: boolean;
}

export interface FreyaNomediaEntry {
  readonly id: string;
  readonly label: string;
  readonly path: string;
  readonly hasNomedia: boolean;
  readonly locked: boolean;
}

export function formatDownloadRootKindBadge(kind: FreyaDownloadRootKind): string {
  switch (kind) {
    case "androidSafTree":
      return "系统授权目录";
    case "customDirectory":
      return "自定义目录";
    case "appDefault":
    default:
      return "应用默认";
  }
}

export interface PtiloDownloadSelectableOptionTileProps {
  readonly testID?: string;
  readonly selected: () => boolean;
  readonly icon: DownloadGlyphName;
  readonly title: string;
  readonly subtitle: string;
  readonly disabled?: () => boolean;
  readonly isDark?: () => boolean;
  readonly onTap?: () => void;
}

export function PtiloDownloadSelectableOptionTileAdapter(
  props: PtiloDownloadSelectableOptionTileProps,
) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const isDisabled = () => (props.disabled ? props.disabled() : false);
  const bg = () => (props.selected() ? c().primaryContainer : c().surfaceContainer);
  const fg = () => (props.selected() ? c().onPrimaryContainer : c().onSurface);
  const subFg = () => (props.selected() ? c().onPrimaryContainer : c().onSurfaceVariant);

  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={`${props.title}：${props.subtitle}`}
      accessibilityState={{ selected: props.selected(), disabled: isDisabled() }}
      onPress={() => {
        if (!isDisabled() && props.onTap) {
          props.onTap();
        }
      }}
      class="rounded-[16px] px-[12px] py-[10px] flex-row items-start gap-[10px]"
      style={{
        backgroundColor: bg(),
        opacity: isDisabled() ? 0.55 : 1,
        minWidth: 0,
      }}
    >
      <View class="pt-[1px]" style={{ flexShrink: 0 }}>
        <DownloadGlyph name={props.icon} size={18} color={fg} />
      </View>
      <View class="flex-1 flex-col gap-[2px]" style={{ minWidth: 0, flexShrink: 1 }}>
        <Text class="text-[13.5px] leading-[18px] font-extrabold" style={{ color: fg(), flexShrink: 1 }}>
          {props.title}
        </Text>
        <Text
          class="text-[12px] leading-[16px]"
          style={{ color: subFg(), opacity: props.selected() ? 0.82 : 1, flexShrink: 1 }}
        >
          {props.subtitle}
        </Text>
      </View>
      <View class="pt-[2px]" style={{ flexShrink: 0 }}>
        <DownloadGlyph
          name={() => (props.selected() ? "done" : "storage")}
          size={18}
          color={() => (props.selected() ? c().primary : c().outlineVariant)}
        />
      </View>
    </View>
  );
}

export interface PtiloDownloadRootEntryTileProps {
  readonly root: () => FreyaDownloadRootEntry;
  readonly narrow?: () => boolean;
  readonly mutating?: () => boolean;
  readonly isDark?: () => boolean;
  readonly onActivateRoot?: (root: FreyaDownloadRootEntry) => void;
  readonly onVerifySafHealth?: (root: FreyaDownloadRootEntry) => void;
}

export function PtiloDownloadRootEntryTileAdapter(props: PtiloDownloadRootEntryTileProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const isMutating = () => (props.mutating ? props.mutating() : false);
  const isNarrow = () => (props.narrow ? props.narrow() : false);

  const cardBg = () => (props.root().isActive ? c().primaryContainer : c().surfaceContainer);
  const textPrimary = () => c().onSurface;
  const textMuted = () => c().onSurfaceVariant;
  const chipBg = (emphasized: boolean, danger = false) => {
    if (danger) return c().error;
    if (emphasized) return c().primaryContainer;
    return c().surfaceContainerHigh;
  };
  const chipFg = (emphasized: boolean, danger = false) => {
    if (danger) return c().onError;
    if (emphasized) return c().onPrimaryContainer;
    return textMuted();
  };

  const renderBadges = () => {
    const r = props.root();
    return (
      <View class="flex-row flex-wrap items-center gap-[6px]" style={{ minWidth: 0 }}>
        {!isNarrow() ? (
          <Text class="text-[13.5px] leading-[18px] font-extrabold" style={{ color: textPrimary(), flexShrink: 1 }}>
            {r.label || "未命名目录"}
          </Text>
        ) : null}
        <View
          class="h-[22px] px-[8px] rounded-full items-center justify-center"
          style={{ backgroundColor: chipBg(r.isActive), flexShrink: 1 }}
        >
          <Text class="text-[11px] leading-[14px] font-bold" style={{ color: chipFg(r.isActive), flexShrink: 1 }}>
            {formatDownloadRootKindBadge(r.kind)}
          </Text>
        </View>
        {r.isActive ? (
          <View
            class="h-[22px] px-[8px] rounded-full items-center justify-center"
            style={{ backgroundColor: chipBg(true), flexShrink: 0 }}
          >
            <Text class="text-[11px] leading-[14px] font-bold" style={{ color: chipFg(true) }}>
              当前使用
            </Text>
          </View>
        ) : null}
        {!r.permissionOk ? (
          <View
            testID={`root-perm-lost-${r.rootId}`}
            class="h-[22px] px-[8px] rounded-full items-center justify-center"
            style={{ backgroundColor: chipBg(false, true), flexShrink: 0 }}
          >
            <Text class="text-[11px] leading-[14px] font-bold" style={{ color: chipFg(false, true) }}>
              权限失效
            </Text>
          </View>
        ) : null}
      </View>
    );
  };

  const renderActions = () => {
    const r = props.root();
    return (
      <View class="flex-row flex-wrap items-center gap-[8px]" style={{ flexShrink: 0 }}>
        {r.kind === "androidSafTree" ? (
          <View
            testID={`verify-saf-${r.rootId}`}
            role="button"
            accessibilityLabel={`检查 ${r.label || "未命名目录"} 目录授权`}
            accessibilityState={{ disabled: isMutating() }}
            onPress={() => {
              if (!isMutating() && props.onVerifySafHealth) {
                props.onVerifySafHealth(r);
              }
            }}
            class="h-[30px] px-[10px] rounded-full flex-row items-center gap-[5px]"
            style={{
              borderWidth: 1,
              borderColor: c().outlineVariant,
              opacity: isMutating() ? 0.5 : 1,
            }}
          >
            <DownloadGlyph name="check" size={14} color={textPrimary} />
            <Text class="text-[12px] leading-[15px] font-semibold" style={{ color: textPrimary() }}>
              检查目录授权
            </Text>
          </View>
        ) : null}

        {!r.isActive ? (
          <View
            testID={`activate-root-${r.rootId}`}
            role="button"
            accessibilityLabel={`设为当前下载目录：${r.label || "未命名目录"}`}
            accessibilityState={{ disabled: isMutating() }}
            onPress={() => {
              if (!isMutating() && props.onActivateRoot) {
                props.onActivateRoot(r);
              }
            }}
            class="h-[30px] px-[12px] rounded-full items-center justify-center"
            style={{
              backgroundColor: c().primaryContainer,
              opacity: isMutating() ? 0.5 : 1,
            }}
          >
            <Text
              class="text-[12px] leading-[15px] font-bold"
              style={{ color: c().onPrimaryContainer }}
            >
              设为当前
            </Text>
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <View
      testID={`download-root-item-${props.root().rootId}`}
      class="rounded-[14px] p-[10px]"
      style={{ backgroundColor: cardBg(), width: "100%", minWidth: 0 }}
    >
      {isNarrow() ? (
        <View class="flex-col gap-[6px]" style={{ minWidth: 0 }}>
          <Text class="text-[13.5px] leading-[18px] font-extrabold" style={{ color: textPrimary(), flexShrink: 1 }}>
            {props.root().label || "未命名目录"}
          </Text>
          {renderBadges()}
          <Text class="text-[12px] leading-[16px]" style={{ color: textMuted(), flexShrink: 1 }}>
            {props.root().location || "未配置路径"}
          </Text>
          {renderActions()}
        </View>
      ) : (
        <View class="flex-row items-center justify-between gap-[10px]" style={{ minWidth: 0 }}>
          <View class="flex-1 flex-col gap-[4px]" style={{ minWidth: 0, flexShrink: 1 }}>
            {renderBadges()}
            <Text class="text-[12px] leading-[16px]" style={{ color: textMuted(), flexShrink: 1 }}>
              {props.root().location || "未配置路径"}
            </Text>
          </View>
          {renderActions()}
        </View>
      )}
    </View>
  );
}

export interface PtiloDownloadNomediaEntryTileProps {
  readonly entry: () => FreyaNomediaEntry;
  readonly mutating?: () => boolean;
  readonly isDark?: () => boolean;
  readonly onToggleNomedia?: (entry: FreyaNomediaEntry) => void;
}

export function PtiloDownloadNomediaEntryTileAdapter(
  props: PtiloDownloadNomediaEntryTileProps,
) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const isMutating = () => (props.mutating ? props.mutating() : false);
  const bg = () => c().surfaceContainer;
  const textPrimary = () => c().onSurface;
  const textMuted = () => c().onSurfaceVariant;

  return (
    <View
      testID={`nomedia-item-${props.entry().id}`}
      class="rounded-[14px] px-[12px] py-[10px] flex-row items-center justify-between gap-[10px]"
      style={{ backgroundColor: bg(), width: "100%", minWidth: 0 }}
    >
      <View class="flex-row items-center gap-[10px] flex-1" style={{ minWidth: 0, flexShrink: 1 }}>
        <DownloadGlyph
          name={() =>
            props.entry().locked
              ? "storage"
              : props.entry().hasNomedia
                ? "done"
                : "image"
          }
          size={18}
          color={() => (props.entry().locked ? textMuted() : c().primary)}
        />
        <View class="flex-1 flex-col gap-[2px]" style={{ minWidth: 0, flexShrink: 1 }}>
          <Text class="text-[13px] leading-[17px] font-bold" style={{ color: textPrimary(), flexShrink: 1 }}>
            {props.entry().label}
          </Text>
          <Text class="text-[11.5px] leading-[15px]" style={{ color: textMuted(), flexShrink: 1 }}>
            {props.entry().path}
          </Text>
        </View>
      </View>

      <View
        testID={`nomedia-toggle-${props.entry().id}`}
        role="button"
        accessibilityLabel={`${props.entry().label}：${props.entry().locked ? "系统锁定" : props.entry().hasNomedia ? "已隐藏相册" : "相册可见"}`}
        accessibilityState={{
          selected: props.entry().hasNomedia,
          disabled: props.entry().locked || isMutating(),
        }}
        onPress={() => {
          const e = props.entry();
          if (!e.locked && !isMutating() && props.onToggleNomedia) {
            props.onToggleNomedia(e);
          }
        }}
        class="h-[28px] px-[11px] rounded-full items-center justify-center"
        style={{
          flexShrink: 0,
          backgroundColor: props.entry().locked
            ? c().surfaceContainerHighest
            : props.entry().hasNomedia
              ? c().primaryContainer
              : c().surfaceContainerHigh,
          opacity: props.entry().locked || isMutating() ? 0.55 : 1,
        }}
      >
        <Text
          class="text-[11.5px] leading-[15px] font-bold"
          style={{
            color: props.entry().locked
              ? textMuted()
              : props.entry().hasNomedia
                ? c().onPrimaryContainer
                : textPrimary(),
          }}
        >
          {props.entry().locked
            ? "系统锁定"
            : props.entry().hasNomedia
              ? "已隐藏相册"
              : "相册可见"}
        </Text>
      </View>
    </View>
  );
}
