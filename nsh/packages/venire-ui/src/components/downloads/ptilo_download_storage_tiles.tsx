// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/downloads/ptilo_download_storage_tiles.dart

import { Text, View, type JSX } from "nsh";
import { Badge } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DownloadGlyph, type DownloadGlyphName } from "./DownloadGlyph";

export type FreyaDownloadRootKind =
  | "fsPath"
  | "androidMediaStore"
  | "androidSafTree";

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

export function formatDownloadRootKindBadge(kind: FreyaDownloadRootKind): string {
  switch (kind) {
    case "fsPath":
      return "本地目录";
    case "androidMediaStore":
      return "系统媒体库";
    case "androidSafTree":
      return "系统授权目录";
  }
}

export function formatNomediaRoleLabel(role: string): string {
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

export interface DownloadRootItemTileProps {
  readonly root: FreyaDownloadRootEntry;
  readonly isNarrow?: boolean | (() => boolean);
  readonly mutating?: boolean | (() => boolean);
  readonly onActivate?: (root: FreyaDownloadRootEntry) => void;
  readonly onVerifySaf?: (root: FreyaDownloadRootEntry) => void;
}

export function DownloadRootItemTile(
  props: DownloadRootItemTileProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const isNarrow = () =>
    typeof props.isNarrow === "function"
      ? props.isNarrow()
      : Boolean(props.isNarrow);
  const isMutating = () =>
    typeof props.mutating === "function"
      ? props.mutating()
      : Boolean(props.mutating);
  const locationText = () =>
    props.root.location.trim().length > 0 ? props.root.location : "未指定目录路径";

  const badgeLabels = () => {
    const list: { id: string; text: string; emphasized: boolean }[] = [
      {
        id: "kind",
        text: formatDownloadRootKindBadge(props.root.kind),
        emphasized: props.root.isActive,
      },
    ];
    if (props.root.isActive) {
      list.push({ id: "active", text: "当前使用", emphasized: true });
    }
    if (!props.root.permissionOk) {
      list.push({ id: "perm", text: "权限失效", emphasized: false });
    }
    return list;
  };

  const renderBadges = () => (
    <View
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 6,
      }}
    >
      {!isNarrow() ? (
        <Text
          style={{
            fontSize: 14,
            fontWeight: "800",
            flexShrink: 1,
            color: theme().colors.onSurface,
          }}
        >
          {props.root.label}
        </Text>
      ) : null}
      {badgeLabels().map((b) => (
        <Badge
          inline
          label={b.text}
          containerColor={b.emphasized ? "primaryContainer" : "surfaceContainerHighest"}
          contentColor={b.emphasized ? "onPrimaryContainer" : "onSurfaceVariant"}
        />
      ))}
    </View>
  );

  const renderActions = () => (
    <View
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 8,
      }}
    >
      {props.root.kind === "androidSafTree" ? (
        <View
          role="button"
          accessibilityLabel={`检查 ${props.root.label} 的目录授权`}
          accessibilityState={{ disabled: isMutating() }}
          onPress={() => {
            if (!isMutating()) props.onVerifySaf?.(props.root);
          }}
          style={{
            flexDirection: "row",
            alignItems: "center",
            flexShrink: 1,
            maxWidth: "100%",
            gap: 5,
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: 999,
            borderWidth: 1,
            borderColor: theme().colors.outlineVariant,
            backgroundColor: theme().colors.surfaceContainerLow,
            opacity: isMutating() ? 0.5 : 1,
          }}
        >
          <DownloadGlyph
            name="check"
            size={14}
            color={() => theme().colors.onSurface}
          />
          <Text
            style={{
              fontSize: 12,
              fontWeight: "700",
              flexShrink: 1,
              color: theme().colors.onSurface,
            }}
          >
            检查目录授权
          </Text>
        </View>
      ) : null}
      {!props.root.isActive ? (
        <View
          role="button"
          accessibilityLabel={`将 ${props.root.label} 设为当前下载目录`}
          accessibilityState={{ disabled: isMutating() }}
          onPress={() => {
            if (!isMutating()) props.onActivate?.(props.root);
          }}
          style={{
            flexShrink: 1,
            maxWidth: "100%",
            paddingHorizontal: 12,
            paddingVertical: 6,
            borderRadius: 999,
            backgroundColor: theme().colors.secondaryContainer,
            opacity: isMutating() ? 0.5 : 1,
          }}
        >
          <Text
            style={{
              fontSize: 12,
              fontWeight: "700",
              flexShrink: 1,
              color: theme().colors.onSecondaryContainer,
            }}
          >
            设为当前
          </Text>
        </View>
      ) : null}
    </View>
  );

  return (
    <View
      style={{
        marginBottom: isNarrow() ? 8 : 6,
        padding: 10,
        borderRadius: 14,
        backgroundColor: props.root.isActive
          ? theme().colors.primaryContainer
          : theme().colors.surfaceContainerHigh,
      }}
    >
      {isNarrow() ? (
        <View style={{ flexDirection: "column", gap: 5 }}>
          <Text
            style={{
              fontSize: 14,
              fontWeight: "800",
              flexShrink: 1,
              color: theme().colors.onSurface,
            }}
          >
            {props.root.label}
          </Text>
          {renderBadges()}
          <Text
            style={{
              fontSize: 12,
              lineHeight: 16,
              flexShrink: 1,
              color: theme().colors.onSurfaceVariant,
            }}
          >
            {locationText()}
          </Text>
          {props.root.kind === "androidSafTree" || !props.root.isActive ? (
            <View style={{ marginTop: 3 }}>{renderActions()}</View>
          ) : null}
        </View>
      ) : (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
          }}
        >
          <View style={{ flex: 1, minWidth: 0, flexDirection: "column", gap: 4 }}>
            {renderBadges()}
            <Text
              style={{
                fontSize: 12,
                flexShrink: 1,
                color: theme().colors.onSurfaceVariant,
              }}
            >
              {locationText()}
            </Text>
          </View>
          {renderActions()}
        </View>
      )}
    </View>
  );
}

export interface NomediaItemTileProps {
  readonly entry: FreyaNomediaEntry;
  readonly isNarrow?: boolean | (() => boolean);
  readonly mutating?: boolean | (() => boolean);
  readonly onToggle?: (entry: FreyaNomediaEntry, nextHidden: boolean) => void;
}

export function NomediaItemTile(props: NomediaItemTileProps): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const isNarrow = () =>
    typeof props.isNarrow === "function"
      ? props.isNarrow()
      : Boolean(props.isNarrow);
  const isMutating = () =>
    typeof props.mutating === "function"
      ? props.mutating()
      : Boolean(props.mutating);
  const pathText = () =>
    props.entry.path.trim().length > 0 ? props.entry.path : "未指定路径";

  const renderTrailing = () =>
    props.entry.locked ? (
      <Badge
        inline
        label="已锁定隐藏"
        containerColor="surfaceContainerHighest"
        contentColor="onSurfaceVariant"
      />
    ) : (
      <View
        role="button"
        accessibilityLabel={`${formatNomediaRoleLabel(props.entry.role)}，当前${props.entry.hasNomedia ? "已从相册隐藏" : "相册可见"}，点击切换`}
        accessibilityState={{
          checked: props.entry.hasNomedia,
          disabled: isMutating(),
        }}
        onPress={() => {
          if (!isMutating()) {
            props.onToggle?.(props.entry, !props.entry.hasNomedia);
          }
        }}
        style={{
          flexShrink: 0,
          maxWidth: "100%",
          paddingHorizontal: isNarrow() ? 10 : 12,
          paddingVertical: isNarrow() ? 5 : 6,
          borderRadius: 999,
          backgroundColor: props.entry.hasNomedia
            ? theme().colors.primaryContainer
            : theme().colors.surfaceContainerHighest,
          opacity: isMutating() ? 0.5 : 1,
        }}
      >
        <Text
          style={{
            fontSize: 12,
            fontWeight: "700",
            flexShrink: 1,
            color: props.entry.hasNomedia
              ? theme().colors.onPrimaryContainer
              : theme().colors.onSurface,
          }}
        >
          {props.entry.hasNomedia ? "已从相册隐藏" : "相册可见"}
        </Text>
      </View>
    );

  return (
    <View
      style={{
        marginBottom: isNarrow() ? 8 : 6,
        paddingHorizontal: 10,
        paddingVertical: 8,
        borderRadius: 12,
        backgroundColor: theme().colors.surfaceContainerHigh,
      }}
    >
      {isNarrow() ? (
        <View style={{ flexDirection: "column", gap: 5 }}>
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              alignItems: "center",
              gap: 8,
            }}
          >
            <DownloadGlyph
              name={() =>
                props.entry.locked
                  ? "storage"
                  : props.entry.hasNomedia
                    ? "close"
                    : "image"
              }
              size={18}
              color={() =>
                props.entry.locked
                  ? theme().colors.onSurfaceVariant
                  : theme().colors.primary
              }
            />
            <Text
              style={{
                flex: 1,
                minWidth: 0,
                flexShrink: 1,
                fontSize: 13,
                fontWeight: "700",
                color: theme().colors.onSurface,
              }}
            >
              {formatNomediaRoleLabel(props.entry.role)}
            </Text>
            {renderTrailing()}
          </View>
          <Text
            style={{
              fontSize: 12,
              lineHeight: 16,
              flexShrink: 1,
              color: theme().colors.onSurfaceVariant,
            }}
          >
            {pathText()}
          </Text>
        </View>
      ) : (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
          }}
        >
          <DownloadGlyph
            name={() =>
              props.entry.locked
                ? "storage"
                : props.entry.hasNomedia
                  ? "close"
                  : "image"
            }
            size={18}
            color={() =>
              props.entry.locked
                ? theme().colors.onSurfaceVariant
                : theme().colors.primary
            }
          />
          <View style={{ flex: 1, minWidth: 0, flexDirection: "column", gap: 2 }}>
            <Text
              style={{
                fontSize: 13,
                fontWeight: "700",
                flexShrink: 1,
                color: theme().colors.onSurface,
              }}
            >
              {formatNomediaRoleLabel(props.entry.role)}
            </Text>
            <Text
              style={{
                fontSize: 12,
                flexShrink: 1,
                color: theme().colors.onSurfaceVariant,
              }}
            >
              {pathText()}
            </Text>
          </View>
          {renderTrailing()}
        </View>
      )}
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
