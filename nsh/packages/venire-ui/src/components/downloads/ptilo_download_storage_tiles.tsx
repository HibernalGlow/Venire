// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/downloads/ptilo_download_storage_tiles.dart

import { Text, View, type JSX } from "nsh";
import { useVenireExpressiveTheme } from "../expressive";
import { DownloadGlyph, type DownloadGlyphName } from "./DownloadGlyph";
import {
  DownloadRootItemTile,
  NomediaItemTile,
  formatDownloadRootKindBadge,
  formatNomediaRoleLabel,
  type DownloadRootItemTileProps,
  type FreyaDownloadRootEntry,
  type FreyaDownloadRootKind,
  type FreyaNomediaEntry,
  type NomediaItemTileProps,
} from "./ptilo_download_storage_tiles_parts";

export {
  DownloadRootItemTile,
  NomediaItemTile,
  formatDownloadRootKindBadge,
  formatNomediaRoleLabel,
  type DownloadRootItemTileProps,
  type FreyaDownloadRootEntry,
  type FreyaDownloadRootKind,
  type FreyaNomediaEntry,
  type NomediaItemTileProps,
};

export interface SelectableOptionTileProps {
  readonly selected?: boolean | (() => boolean);
  readonly icon?: DownloadGlyphName;
  readonly title?: string | (() => string);
  readonly subtitle?: string | (() => string);
  readonly disabled?: boolean | (() => boolean);
  readonly onPress?: () => void;
}

export function SelectableOptionTile(
  props: SelectableOptionTileProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const isSelected = () =>
    typeof props.selected === "function"
      ? props.selected()
      : Boolean(props.selected);
  const isDisabled = () =>
    typeof props.disabled === "function"
      ? props.disabled()
      : Boolean(props.disabled);
  const titleText = () =>
    typeof props.title === "function" ? props.title() : (props.title ?? "");
  const subtitleText = () =>
    typeof props.subtitle === "function"
      ? props.subtitle()
      : (props.subtitle ?? "");

  return (
    <View
      role="button"
      accessibilityLabel={subtitleText().length > 0 ? `${titleText()}，${subtitleText()}` : titleText()}
      accessibilityState={{ selected: isSelected(), disabled: isDisabled() }}
      onPress={() => {
        if (!isDisabled()) props.onPress?.();
      }}
      style={{
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 10,
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderRadius: 16,
        backgroundColor: isSelected()
          ? theme().colors.primaryContainer
          : theme().colors.surfaceContainerHigh,
        opacity: isDisabled() ? 0.56 : 1,
      }}
    >
      <View style={{ paddingTop: 1, flexShrink: 0 }}>
        <DownloadGlyph
          name={props.icon ?? "storage"}
          size={18}
          color={() =>
            isSelected()
              ? theme().colors.onPrimaryContainer
              : theme().colors.onSurface
          }
        />
      </View>
      <View style={{ flex: 1, minWidth: 0, flexDirection: "column", gap: 2 }}>
        <Text
          style={{
            fontSize: 14,
            fontWeight: "800",
            flexShrink: 1,
            color: isSelected()
              ? theme().colors.onPrimaryContainer
              : theme().colors.onSurface,
          }}
        >
          {titleText()}
        </Text>
        {subtitleText().length > 0 ? (
          <Text
            style={{
              fontSize: 12,
              lineHeight: 16,
              flexShrink: 1,
              color: isSelected()
                ? theme().colors.onPrimaryContainer
                : theme().colors.onSurfaceVariant,
            }}
          >
            {subtitleText()}
          </Text>
        ) : null}
      </View>
      <View style={{ paddingTop: 2, flexShrink: 0 }}>
        <DownloadGlyph
          name={() => (isSelected() ? "check" : "storage")}
          size={18}
          color={() =>
            isSelected()
              ? theme().colors.primary
              : theme().colors.onSurfaceVariant
          }
        />
      </View>
    </View>
  );
}

export function Tree__DownloadStorageTiles__buildSelectableOptionTile(
  props: SelectableOptionTileProps,
) {
  return <SelectableOptionTile {...props} />;
}

export function Tree__DownloadStorageTiles__buildRootItem(
  props: Partial<DownloadRootItemTileProps> & {
    readonly root?: FreyaDownloadRootEntry;
  },
) {
  const root: FreyaDownloadRootEntry = props.root ?? {
    rootId: "",
    label: "下载目录",
    kind: "fsPath",
    location: "",
    isActive: false,
    permissionOk: true,
  };
  return (
    <DownloadRootItemTile
      root={root}
      isNarrow={props.isNarrow}
      mutating={props.mutating}
      onActivate={props.onActivate}
      onVerifySaf={props.onVerifySaf}
    />
  );
}

export function Tree__DownloadStorageTiles__buildNomediaItem(
  props: Partial<NomediaItemTileProps> & {
    readonly entry?: FreyaNomediaEntry;
  },
) {
  const entry: FreyaNomediaEntry = props.entry ?? {
    role: "downloads",
    path: "",
    hasNomedia: false,
    locked: false,
  };
  return (
    <NomediaItemTile
      entry={entry}
      isNarrow={props.isNarrow}
      mutating={props.mutating}
      onToggle={props.onToggle}
    />
  );
}
