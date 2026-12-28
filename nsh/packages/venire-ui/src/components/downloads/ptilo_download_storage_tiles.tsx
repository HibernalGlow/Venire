// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/downloads/ptilo_download_storage_tiles.dart

import { Each, Pressable, Show, Text, View } from "nsh";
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

export function SelectableOptionTile(props: SelectableOptionTileProps) {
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
    <Pressable
      disabled={isDisabled}
      onPress={() => {
        if (!isDisabled()) props.onPress?.();
      }}
      style={() => ({
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 10,
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderRadius: 16,
        backgroundColor: isSelected()
          ? theme().scheme.primaryContainer
          : theme().scheme.surfaceContainerHigh,
        opacity: isDisabled() ? 0.56 : 1,
      })}
    >
      <View style={{ paddingTop: 1 }}>
        <DownloadGlyph
          name={props.icon ?? "storage"}
          size={18}
          color={() =>
            isSelected()
              ? theme().scheme.onPrimaryContainer
              : theme().scheme.onSurface
          }
        />
      </View>
      <View style={{ flex: 1, flexDirection: "column", gap: 2 }}>
        <Text
          style={() => ({
            fontSize: 14,
            fontWeight: "800",
            color: isSelected()
              ? theme().scheme.onPrimaryContainer
              : theme().scheme.onSurface,
          })}
        >
          {titleText}
        </Text>
        <Show when={() => subtitleText().length > 0}>
          <Text
            style={() => ({
              fontSize: 12,
              lineHeight: 16,
              color: isSelected()
                ? theme().scheme.onPrimaryContainer
                : theme().scheme.onSurfaceVariant,
            })}
          >
            {subtitleText}
          </Text>
        </Show>
      </View>
      <View style={{ paddingTop: 2 }}>
        <DownloadGlyph
          name={() => (isSelected() ? "check" : "storage")}
          size={18}
          color={() =>
            isSelected()
              ? theme().scheme.primary
              : theme().scheme.onSurfaceVariant
          }
        />
      </View>
    </Pressable>
  );
}

export function formatDownloadRootKindBadge(kind: FreyaDownloadRootKind): string {
  switch (kind) {
    case "fsPath":
      return "本地目录";
    case "androidMediaStore":
      return "MediaStore";
    case "androidSafTree":
      return "SAF";
  }
}

export function formatNomediaRoleLabel(role: string): string {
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

export interface DownloadRootItemTileProps {
  readonly root: FreyaDownloadRootEntry;
  readonly isNarrow?: boolean | (() => boolean);
  readonly mutating?: boolean | (() => boolean);
  readonly onActivate?: (root: FreyaDownloadRootEntry) => void;
  readonly onVerifySaf?: (root: FreyaDownloadRootEntry) => void;
}

export function DownloadRootItemTile(props: DownloadRootItemTileProps) {
  const theme = useVenireExpressiveTheme();
  const isNarrow = () =>
    typeof props.isNarrow === "function"
      ? props.isNarrow()
      : Boolean(props.isNarrow);
  const isMutating = () =>
    typeof props.mutating === "function"
      ? props.mutating()
      : Boolean(props.mutating);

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
      <Show when={() => !isNarrow()}>
        <Text
          style={() => ({
            fontSize: 14,
            fontWeight: "800",
            color: theme().scheme.onSurface,
          })}
        >
          {props.root.label}
        </Text>
      </Show>
      <Each of={badgeLabels} key={(b) => b.id}>
        {(b) => (
          <Badge
            inline
            label={b.text}
            containerColor={
              b.emphasized
                ? theme().scheme.primaryContainer
                : theme().scheme.surfaceContainerHighest
            }
            contentColor={
              b.emphasized
                ? theme().scheme.onPrimaryContainer
                : theme().scheme.onSurfaceVariant
            }
          />
        )}
      </Each>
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
      <Show when={() => props.root.kind === "androidSafTree"}>
        <Pressable
          disabled={isMutating}
          onPress={() => {
            if (!isMutating()) props.onVerifySaf?.(props.root);
          }}
          style={() => ({
            flexDirection: "row",
            alignItems: "center",
            gap: 5,
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: 999,
            borderWidth: 1,
            borderColor: theme().scheme.outlineVariant,
            backgroundColor: theme().scheme.surfaceContainerLow,
            opacity: isMutating() ? 0.5 : 1,
          })}
        >
          <DownloadGlyph
            name="check"
            size={14}
            color={() => theme().scheme.onSurface}
          />
          <Text
            style={() => ({
              fontSize: 12,
              fontWeight: "700",
              color: theme().scheme.onSurface,
            })}
          >
            检查 SAF 授权
          </Text>
        </Pressable>
      </Show>
      <Show when={() => !props.root.isActive}>
        <Pressable
          disabled={isMutating}
          onPress={() => {
            if (!isMutating()) props.onActivate?.(props.root);
          }}
          style={() => ({
            paddingHorizontal: 12,
            paddingVertical: 6,
            borderRadius: 999,
            backgroundColor: theme().scheme.secondaryContainer,
            opacity: isMutating() ? 0.5 : 1,
          })}
        >
          <Text
            style={() => ({
              fontSize: 12,
              fontWeight: "700",
              color: theme().scheme.onSecondaryContainer,
            })}
          >
            设为当前
          </Text>
        </Pressable>
      </Show>
    </View>
  );

  return (
    <View
      style={() => ({
        marginBottom: isNarrow() ? 8 : 6,
        padding: 10,
        borderRadius: 14,
        backgroundColor: props.root.isActive
          ? theme().scheme.primaryContainer
          : theme().scheme.surfaceContainerHigh,
      })}
    >
      <Show
        when={isNarrow}
        fallback={
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
            }}
          >
            <View style={{ flex: 1, flexDirection: "column", gap: 4 }}>
              {renderBadges()}
              <Text
                style={() => ({
                  fontSize: 12,
                  color: theme().scheme.onSurfaceVariant,
                })}
              >
                {props.root.location}
              </Text>
            </View>
            {renderActions()}
          </View>
        }
      >
        <View style={{ flexDirection: "column", gap: 5 }}>
          <Text
            style={() => ({
              fontSize: 14,
              fontWeight: "800",
              color: theme().scheme.onSurface,
            })}
          >
            {props.root.label}
          </Text>
          {renderBadges()}
          <Text
            style={() => ({
              fontSize: 12,
              lineHeight: 16,
              color: theme().scheme.onSurfaceVariant,
            })}
          >
            {props.root.location}
          </Text>
          <Show
            when={() =>
              props.root.kind === "androidSafTree" || !props.root.isActive
            }
          >
            <View style={{ marginTop: 3 }}>{renderActions()}</View>
          </Show>
        </View>
      </Show>
    </View>
  );
}

export interface NomediaItemTileProps {
  readonly entry: FreyaNomediaEntry;
  readonly isNarrow?: boolean | (() => boolean);
  readonly mutating?: boolean | (() => boolean);
  readonly onToggle?: (entry: FreyaNomediaEntry, nextHidden: boolean) => void;
}

export function NomediaItemTile(props: NomediaItemTileProps) {
  const theme = useVenireExpressiveTheme();
  const isNarrow = () =>
    typeof props.isNarrow === "function"
      ? props.isNarrow()
      : Boolean(props.isNarrow);
  const isMutating = () =>
    typeof props.mutating === "function"
      ? props.mutating()
      : Boolean(props.mutating);

  const renderTrailing = () => (
    <Show
      when={() => props.entry.locked}
      fallback={
        <Pressable
          disabled={isMutating}
          onPress={() => {
            if (!isMutating()) {
              props.onToggle?.(props.entry, !props.entry.hasNomedia);
            }
          }}
          style={() => ({
            paddingHorizontal: isNarrow() ? 10 : 12,
            paddingVertical: isNarrow() ? 5 : 6,
            borderRadius: 999,
            backgroundColor: props.entry.hasNomedia
              ? theme().scheme.primaryContainer
              : theme().scheme.surfaceContainerHighest,
            opacity: isMutating() ? 0.5 : 1,
          })}
        >
          <Text
            style={() => ({
              fontSize: 12,
              fontWeight: "700",
              color: props.entry.hasNomedia
                ? theme().scheme.onPrimaryContainer
                : theme().scheme.onSurface,
            })}
          >
            {props.entry.hasNomedia ? "已从相册隐藏" : "相册可见"}
          </Text>
        </Pressable>
      }
    >
      <Badge
        inline
        label="已锁定隐藏"
        containerColor={theme().scheme.surfaceContainerHighest}
        contentColor={theme().scheme.onSurfaceVariant}
      />
    </Show>
  );

  return (
    <View
      style={() => ({
        marginBottom: isNarrow() ? 8 : 6,
        paddingHorizontal: 10,
        paddingVertical: 8,
        borderRadius: 12,
        backgroundColor: theme().scheme.surfaceContainerHigh,
      })}
    >
      <Show
        when={isNarrow}
        fallback={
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
                  ? theme().scheme.onSurfaceVariant
                  : theme().scheme.primary
              }
            />
            <View style={{ flex: 1, flexDirection: "column", gap: 2 }}>
              <Text
                style={() => ({
                  fontSize: 13,
                  fontWeight: "700",
                  color: theme().scheme.onSurface,
                })}
              >
                {formatNomediaRoleLabel(props.entry.role)}
              </Text>
              <Text
                style={() => ({
                  fontSize: 12,
                  color: theme().scheme.onSurfaceVariant,
                })}
              >
                {props.entry.path}
              </Text>
            </View>
            {renderTrailing()}
          </View>
        }
      >
        <View style={{ flexDirection: "column", gap: 5 }}>
          <View
            style={{
              flexDirection: "row",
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
                  ? theme().scheme.onSurfaceVariant
                  : theme().scheme.primary
              }
            />
            <Text
              style={() => ({
                flex: 1,
                fontSize: 13,
                fontWeight: "700",
                color: theme().scheme.onSurface,
              })}
            >
              {formatNomediaRoleLabel(props.entry.role)}
            </Text>
            {renderTrailing()}
          </View>
          <Text
            style={() => ({
              fontSize: 12,
              lineHeight: 16,
              color: theme().scheme.onSurfaceVariant,
            })}
          >
            {props.entry.path}
          </Text>
        </View>
      </Show>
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
