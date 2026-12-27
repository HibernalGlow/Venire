/**
 * Independent NSH adapter for `vendor/ptilo/flutter/lib/features/downloads/ptilo_download_storage_tiles.dart`.
 *
 * Covers:
 * - `PtiloDownloadSelectableOptionTileAdapter` (`_buildSelectableOptionTile`)
 * - `PtiloDownloadRootEntryTileAdapter` (`_buildRootItem`, including SAF verify & active/permission badges)
 * - `PtiloDownloadNomediaEntryTileAdapter` (`_buildNomediaItem`, locked & toggleable `.nomedia` states)
 *
 * Strictly pure UI + callback forwarding: never executes real filesystem mutations or deletions.
 */

import { Text, View } from "nsh";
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
      return "SAF 目录";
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
  readonly isDark: () => boolean;
  readonly onTap?: () => void;
}

export function PtiloDownloadSelectableOptionTileAdapter(
  props: PtiloDownloadSelectableOptionTileProps,
) {
  const isDisabled = () => (props.disabled ? props.disabled() : false);
  const bg = () => {
    if (props.selected()) {
      return props.isDark() ? "#2E3D21" : "#D6E8C4";
    }
    return props.isDark() ? "#1E231B" : "#EAEEE5";
  };
  const fg = () => {
    if (props.selected()) {
      return props.isDark() ? "#C6E5A6" : "#25490F";
    }
    return props.isDark() ? "#EFF3EB" : "#161B13";
  };
  const subFg = () => {
    if (props.selected()) {
      return props.isDark() ? "#B0CE92" : "#385A21";
    }
    return props.isDark() ? "#9DA696" : "#566050";
  };

  return (
    <View
      testID={props.testID}
      role="button"
      onPress={() => {
        if (!isDisabled() && props.onTap) {
          props.onTap();
        }
      }}
      class="rounded-[16px] px-[12px] py-[10px] flex-row items-start gap-[10px]"
      style={{
        backgroundColor: bg(),
        opacity: isDisabled() ? 0.55 : 1,
      }}
    >
      <View class="pt-[1px]">
        <DownloadGlyph name={props.icon} size={18} color={fg} />
      </View>
      <View class="flex-1 flex-col gap-[2px]">
        <Text class="text-[13.5px] leading-[18px] font-extrabold" style={{ color: fg() }}>
          {props.title}
        </Text>
        <Text class="text-[12px] leading-[16px]" style={{ color: subFg() }}>
          {props.subtitle}
        </Text>
      </View>
      <View class="pt-[2px]">
        <DownloadGlyph
          name={() => (props.selected() ? "done" : "storage")}
          size={18}
          color={() =>
            props.selected()
              ? props.isDark()
                ? "#A7D37C"
                : "#3E6B1E"
              : props.isDark()
                ? "#788173"
                : "#737D6D"
          }
        />
      </View>
    </View>
  );
}

export interface PtiloDownloadRootEntryTileProps {
  readonly root: () => FreyaDownloadRootEntry;
  readonly narrow?: () => boolean;
  readonly mutating?: () => boolean;
  readonly isDark: () => boolean;
  readonly onActivateRoot?: (root: FreyaDownloadRootEntry) => void;
  readonly onVerifySafHealth?: (root: FreyaDownloadRootEntry) => void;
}

export function PtiloDownloadRootEntryTileAdapter(props: PtiloDownloadRootEntryTileProps) {
  const isMutating = () => (props.mutating ? props.mutating() : false);
  const isNarrow = () => (props.narrow ? props.narrow() : false);

  const cardBg = () => {
    const r = props.root();
    if (r.isActive) {
      return props.isDark() ? "#25341A" : "#E1F0D2";
    }
    return props.isDark() ? "#1E231B" : "#EAEEE5";
  };
  const textPrimary = () => (props.isDark() ? "#EFF3EB" : "#161B13");
  const textMuted = () => (props.isDark() ? "#9DA696" : "#566050");
  const chipBg = (emphasized: boolean, danger = false) => {
    if (danger) return props.isDark() ? "#5A1A1A" : "#FADBD8";
    if (emphasized) return props.isDark() ? "#2E3D21" : "#D6E8C4";
    return props.isDark() ? "#282F24" : "#DCE3D5";
  };
  const chipFg = (emphasized: boolean, danger = false) => {
    if (danger) return props.isDark() ? "#FFB4AB" : "#93000A";
    if (emphasized) return props.isDark() ? "#C6E5A6" : "#25490F";
    return textMuted();
  };

  const renderBadges = () => {
    const r = props.root();
    return (
      <View class="flex-row flex-wrap items-center gap-[6px]">
        {!isNarrow() ? (
          <Text class="text-[13.5px] leading-[18px] font-extrabold" style={{ color: textPrimary() }}>
            {r.label || "未命名目录"}
          </Text>
        ) : null}
        <View
          class="h-[22px] px-[8px] rounded-full items-center justify-center"
          style={{ backgroundColor: chipBg(r.isActive) }}
        >
          <Text class="text-[11px] leading-[14px] font-bold" style={{ color: chipFg(r.isActive) }}>
            {formatDownloadRootKindBadge(r.kind)}
          </Text>
        </View>
        {r.isActive ? (
          <View
            class="h-[22px] px-[8px] rounded-full items-center justify-center"
            style={{ backgroundColor: chipBg(true) }}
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
            style={{ backgroundColor: chipBg(false, true) }}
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
      <View class="flex-row flex-wrap items-center gap-[8px]">
        {r.kind === "androidSafTree" ? (
          <View
            testID={`verify-saf-${r.rootId}`}
            role="button"
            onPress={() => {
              if (!isMutating() && props.onVerifySafHealth) {
                props.onVerifySafHealth(r);
              }
            }}
            class="h-[30px] px-[10px] rounded-full flex-row items-center gap-[5px]"
            style={{
              borderWidth: 1,
              borderColor: props.isDark() ? "#3B4634" : "#B8C7AD",
              opacity: isMutating() ? 0.5 : 1,
            }}
          >
            <DownloadGlyph name="check" size={14} color={textPrimary} />
            <Text class="text-[12px] leading-[15px] font-semibold" style={{ color: textPrimary() }}>
              检查 SAF 授权
            </Text>
          </View>
        ) : null}

        {!r.isActive ? (
          <View
            testID={`activate-root-${r.rootId}`}
            role="button"
            onPress={() => {
              if (!isMutating() && props.onActivateRoot) {
                props.onActivateRoot(r);
              }
            }}
            class="h-[30px] px-[12px] rounded-full items-center justify-center"
            style={{
              backgroundColor: props.isDark() ? "#2E3D21" : "#D6E8C4",
              opacity: isMutating() ? 0.5 : 1,
            }}
          >
            <Text
              class="text-[12px] leading-[15px] font-bold"
              style={{ color: props.isDark() ? "#C6E5A6" : "#25490F" }}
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
      style={{ backgroundColor: cardBg() }}
    >
      {isNarrow() ? (
        <View class="flex-col gap-[6px]">
          <Text class="text-[13.5px] leading-[18px] font-extrabold" style={{ color: textPrimary() }}>
            {props.root().label || "未命名目录"}
          </Text>
          {renderBadges()}
          <Text class="text-[12px] leading-[16px]" style={{ color: textMuted() }}>
            {props.root().location || "未配置路径"}
          </Text>
          {renderActions()}
        </View>
      ) : (
        <View class="flex-row items-center justify-between gap-[10px]">
          <View class="flex-1 flex-col gap-[4px]">
            {renderBadges()}
            <Text class="text-[12px] leading-[16px]" style={{ color: textMuted() }}>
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
  readonly isDark: () => boolean;
  readonly onToggleNomedia?: (entry: FreyaNomediaEntry) => void;
}

export function PtiloDownloadNomediaEntryTileAdapter(
  props: PtiloDownloadNomediaEntryTileProps,
) {
  const isMutating = () => (props.mutating ? props.mutating() : false);
  const bg = () => (props.isDark() ? "#1E231B" : "#EAEEE5");
  const textPrimary = () => (props.isDark() ? "#EFF3EB" : "#161B13");
  const textMuted = () => (props.isDark() ? "#9DA696" : "#566050");

  return (
    <View
      testID={`nomedia-item-${props.entry().id}`}
      class="rounded-[14px] px-[12px] py-[10px] flex-row items-center justify-between gap-[10px]"
      style={{ backgroundColor: bg() }}
    >
      <View class="flex-row items-center gap-[10px] flex-1">
        <DownloadGlyph
          name={() =>
            props.entry().locked
              ? "storage"
              : props.entry().hasNomedia
                ? "done"
                : "image"
          }
          size={18}
          color={() =>
            props.entry().locked
              ? textMuted()
              : props.isDark()
                ? "#A7D37C"
                : "#3E6B1E"
          }
        />
        <View class="flex-1 flex-col gap-[2px]">
          <Text class="text-[13px] leading-[17px] font-bold" style={{ color: textPrimary() }}>
            {props.entry().label}
          </Text>
          <Text class="text-[11.5px] leading-[15px]" style={{ color: textMuted() }}>
            {props.entry().path}
          </Text>
        </View>
      </View>

      <View
        testID={`nomedia-toggle-${props.entry().id}`}
        role="button"
        onPress={() => {
          const e = props.entry();
          if (!e.locked && !isMutating() && props.onToggleNomedia) {
            props.onToggleNomedia(e);
          }
        }}
        class="h-[28px] px-[11px] rounded-full items-center justify-center"
        style={{
          backgroundColor: props.entry().locked
            ? props.isDark()
              ? "#2A3026"
              : "#D7DFD1"
            : props.entry().hasNomedia
              ? props.isDark()
                ? "#2E3D21"
                : "#D6E8C4"
              : props.isDark()
                ? "#282F24"
                : "#DCE3D5",
          opacity: props.entry().locked || isMutating() ? 0.55 : 1,
        }}
      >
        <Text
          class="text-[11.5px] leading-[15px] font-bold"
          style={{
            color: props.entry().locked
              ? textMuted()
              : props.entry().hasNomedia
                ? props.isDark()
                  ? "#C6E5A6"
                  : "#25490F"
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
