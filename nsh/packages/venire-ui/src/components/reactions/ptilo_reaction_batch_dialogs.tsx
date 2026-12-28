/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/reactions/ptilo_reaction_batch_dialogs.dart`.
 *
 * Batch reaction dialogs, selectable artwork tile wrapper, and batch action bar
 * built with real `nsh-m3` controls and typed callbacks.
 */

import { Each, Text, View, signal, type JSX } from "nsh";
import { Button, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { toggleReactionEmojiId } from "./ptilo_reaction_models";
import {
  Tree_PtiloReactionStore_buildEmojiVisual,
  type PtiloReactionCatalogItem,
} from "./ptilo_reaction_store";

export interface PtiloBatchDialogTranslations {
  readonly batchRemoveTitle: string;
  readonly batchAddTitle: string;
  readonly confirmLabel: string;
  readonly cancelLabel: string;
  readonly selectAllLabel: string;
  readonly clearSelectionLabel: string;
  readonly addReactionLabel: string;
  readonly removeReactionLabel: string;
  readonly doneLabel: string;
}

export const DEFAULT_PTILO_BATCH_TRANSLATIONS: PtiloBatchDialogTranslations = {
  batchRemoveTitle: "批量移除反应",
  batchAddTitle: "批量添加反应",
  confirmLabel: "确定",
  cancelLabel: "取消",
  selectAllLabel: "全选",
  clearSelectionLabel: "清空",
  addReactionLabel: "添加反应",
  removeReactionLabel: "移除反应",
  doneLabel: "完成",
};

export interface PtiloCaptureTranslationsProps {
  readonly overrides?: Partial<PtiloBatchDialogTranslations>;
  readonly children?: (t: PtiloBatchDialogTranslations) => JSX.Element;
}

export interface PtiloBatchEmojiSelectionDialogProps {
  readonly open: boolean;
  readonly title: string;
  readonly catalog: readonly PtiloReactionCatalogItem[];
  readonly initialSelectedIds?: readonly string[];
  readonly confirmLabel?: string;
  readonly cancelLabel?: string;
  readonly onConfirm: (selectedEmojiIds: readonly string[]) => void;
  readonly onClose: () => void;
  readonly testID?: string;
}

export interface PtiloBatchRemoveReactionsDialogProps {
  readonly open: boolean;
  readonly selectedCount: number;
  readonly catalog: readonly PtiloReactionCatalogItem[];
  readonly onConfirmRemove: (emojiIds: readonly string[]) => void;
  readonly onClose: () => void;
  readonly testID?: string;
}

export interface PtiloSelectableArtworkTileProps {
  readonly artworkId: string;
  readonly selectionMode: boolean;
  readonly selected: boolean;
  readonly onToggleSelect: (artworkId: string) => void;
  readonly children?: JSX.Element;
  readonly testID?: string;
}

export interface PtiloArtworkBatchSelectionBarProps {
  readonly selectedCount: number;
  readonly totalCount?: number;
  readonly onSelectAll?: () => void;
  readonly onClearSelection: () => void;
  readonly onBatchAddReactions: () => void;
  readonly onBatchRemoveReactions: () => void;
  readonly onExitSelectionMode: () => void;
  readonly testID?: string;
}

/** Provides localized labels for batch reaction dialogs. */
export function Tree__captureTranslations(
  props: PtiloCaptureTranslationsProps = {},
): JSX.Element | null {
  const merged: PtiloBatchDialogTranslations = {
    ...DEFAULT_PTILO_BATCH_TRANSLATIONS,
    ...(props.overrides ?? {}),
  };
  return props.children ? props.children(merged) : null;
}

/** Multi-select emoji dialog reused by batch add and batch remove workflows. */
export function Tree__showBatchEmojiSelectionDialog(
  props: PtiloBatchEmojiSelectionDialogProps,
): JSX.Element | null {
  const theme = useVenireExpressiveTheme();
  const [selectedIds, setSelectedIds] = signal<readonly string[]>(
    props.initialSelectedIds ?? [],
  );
  if (!props.open) return null;

  const activeCatalog = () => props.catalog.filter((item) => !item.isDeleted);

  return (
    <View
      testID={props.testID ?? "ptilo_batch_emoji_selection_dialog"}
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 12,
      }}
    >
      <Text style={{ fontSize: 16, fontWeight: "700", color: theme().colors.onSurface }}>
        {props.title}
      </Text>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        <Each
          items={activeCatalog()}
          key={(emoji, idx) => `batch_emoji_${emoji.emojiId}_${idx}`}
        >
          {(emoji) => {
            const isSelected = () => selectedIds().includes(emoji.emojiId);
            return (
              <View
                role="button"
                accessibilityLabel={emoji.label}
                accessibilityState={{ selected: isSelected() }}
                onPress={() =>
                  setSelectedIds(toggleReactionEmojiId(selectedIds(), emoji.emojiId))
                }
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  columnGap: 5,
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderRadius: 999,
                  borderWidth: 1,
                  borderColor: isSelected()
                    ? theme().colors.primary
                    : theme().colors.outlineVariant,
                  backgroundColor: isSelected()
                    ? theme().colors.primaryContainer
                    : theme().colors.surfaceContainerLow,
                }}
              >
                <Tree_PtiloReactionStore_buildEmojiVisual emoji={emoji} size={14} />
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: "600",
                    color: isSelected()
                      ? theme().colors.onPrimaryContainer
                      : theme().colors.onSurface,
                  }}
                >
                  {emoji.label}
                </Text>
              </View>
            );
          }}
        </Each>
      </View>

      <Divider />

      <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}>
        <Button
          variant="text"
          size="small"
          accessibilityLabel={props.cancelLabel ?? "取消"}
          onPress={props.onClose}
        >
          {props.cancelLabel ?? "取消"}
        </Button>
        <Button
          variant="filled"
          size="small"
          disabled={selectedIds().length === 0}
          accessibilityLabel={props.confirmLabel ?? "确定"}
          onPress={() => {
            props.onConfirm(selectedIds());
            props.onClose();
          }}
        >
          {props.confirmLabel ?? "确定"}
        </Button>
      </View>
    </View>
  );
}

/** Dialog allowing removal of selected reactions from multiple artworks. */
export function Tree_showPtiloBatchRemoveReactionsDialog(
  props: PtiloBatchRemoveReactionsDialogProps,
): JSX.Element | null {
  if (!props.open) return null;
  return (
    <Tree__showBatchEmojiSelectionDialog
      open={props.open}
      title={`批量移除反应（${props.selectedCount} 项）`}
      catalog={props.catalog}
      confirmLabel="移除"
      cancelLabel="取消"
      onConfirm={props.onConfirmRemove}
      onClose={props.onClose}
      testID={props.testID ?? "ptilo_batch_remove_reactions_dialog"}
    />
  );
}

/** Wraps an artwork card with multi-selection chrome and checkbox badge. */
export function Tree_PtiloSelectableArtworkTile_build(
  props: PtiloSelectableArtworkTileProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      testID={props.testID ?? `ptilo_selectable_artwork_${props.artworkId}`}
      role={props.selectionMode ? "checkbox" : undefined}
      accessibilityState={props.selectionMode ? { checked: props.selected } : undefined}
      onPress={() => {
        if (!props.selectionMode) return;
        props.onToggleSelect(props.artworkId);
      }}
      style={{
        position: "relative",
        borderRadius: 14,
        borderWidth: props.selectionMode && props.selected ? 2 : 1,
        borderColor:
          props.selectionMode && props.selected
            ? theme().colors.primary
            : "rgba(0, 0, 0, 0)",
        overflow: "hidden",
      }}
    >
      {props.children ?? null}

      {props.selectionMode ? (
        <View
          style={{
            position: "absolute",
            top: 8,
            right: 8,
            width: 24,
            height: 24,
            borderRadius: 999,
            alignItems: "center",
            justifyContent: "center",
            borderWidth: 2,
            borderColor: props.selected
              ? theme().colors.primary
              : theme().colors.outline,
            backgroundColor: props.selected
              ? theme().colors.primary
              : theme().colors.surfaceContainerHigh,
          }}
        >
          <Text
            style={{
              fontSize: 12,
              fontWeight: "700",
              color: theme().colors.onPrimary,
            }}
          >
            {props.selected ? "✓" : ""}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

/** Bottom action bar displayed while batch-selecting artworks. */
export function Tree_buildPtiloArtworkBatchSelectionBar(
  props: PtiloArtworkBatchSelectionBarProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      testID={props.testID ?? "ptilo_artwork_batch_selection_bar"}
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 8,
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 18,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
      }}
    >
      <Text style={{ fontSize: 13, fontWeight: "700", color: theme().colors.onSurface }}>
        {props.totalCount != null
          ? `已选 ${props.selectedCount} / ${props.totalCount}`
          : `已选 ${props.selectedCount} 项`}
      </Text>

      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
        {props.onSelectAll ? (
          <Button
            variant="text"
            size="extraSmall"
            accessibilityLabel="全选作品"
            onPress={() => props.onSelectAll?.()}
          >
            全选
          </Button>
        ) : null}
        <Button
          variant="text"
          size="extraSmall"
          disabled={props.selectedCount === 0}
          accessibilityLabel="清空选择"
          onPress={props.onClearSelection}
        >
          清空
        </Button>
        <Button
          variant="tonal"
          size="extraSmall"
          shape="round"
          disabled={props.selectedCount === 0}
          accessibilityLabel="批量添加反应"
          onPress={props.onBatchAddReactions}
        >
          添加反应
        </Button>
        <Button
          variant="outlined"
          size="extraSmall"
          shape="round"
          disabled={props.selectedCount === 0}
          accessibilityLabel="批量移除反应"
          onPress={props.onBatchRemoveReactions}
        >
          移除反应
        </Button>
        <Button
          variant="filled"
          size="extraSmall"
          shape="round"
          accessibilityLabel="退出批量选择"
          onPress={props.onExitSelectionMode}
        >
          完成
        </Button>
      </View>
    </View>
  );
}
