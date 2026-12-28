/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/reactions/ptilo_reaction_custom_emoji_sheet.dart`.
 *
 * Custom emoji editor dialog, reaction catalog manager section, and artist
 * "apply all reactions to works" confirmation control.
 */

import { Each, Text, TextInput, View, signal, type JSX } from "nsh";
import { Button, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  Tree_PtiloReactionStore_buildEmojiVisual,
  type PtiloReactionCatalogItem,
} from "./ptilo_reaction_store";

export interface PtiloCustomEmojiTranslations {
  readonly editorTitleCreate: string;
  readonly editorTitleEdit: string;
  readonly saveLabel: string;
  readonly cancelLabel: string;
  readonly deleteLabel: string;
  readonly applyAllLabel: string;
  readonly confirmApplyAllLabel: string;
}

export const DEFAULT_CUSTOM_EMOJI_TRANSLATIONS: PtiloCustomEmojiTranslations = {
  editorTitleCreate: "新建自定义反应",
  editorTitleEdit: "编辑自定义反应",
  saveLabel: "保存",
  cancelLabel: "取消",
  deleteLabel: "删除",
  applyAllLabel: "应用到全部作品",
  confirmApplyAllLabel: "确认应用",
};

export interface PtiloCustomEmojiCaptureTranslationsProps {
  readonly overrides?: Partial<PtiloCustomEmojiTranslations>;
  readonly children?: (t: PtiloCustomEmojiTranslations) => JSX.Element;
}

export interface PtiloCustomEmojiDraft {
  readonly emojiId?: string;
  readonly glyph: string;
  readonly label: string;
  readonly groupKey: string;
  readonly equivalentTag?: string | null;
  readonly imageRef?: string | null;
}

export interface PtiloCustomEmojiEditorDialogProps {
  readonly open: boolean;
  readonly initial?: PtiloReactionCatalogItem | null;
  readonly onSave: (draft: PtiloCustomEmojiDraft) => void;
  readonly onDelete?: (emojiId: string) => void;
  readonly onClose: () => void;
  readonly testID?: string;
}

export interface PtiloReactionCatalogRowProps {
  readonly emoji: PtiloReactionCatalogItem;
  readonly canMoveUp?: boolean;
  readonly canMoveDown?: boolean;
  readonly onEdit: (emoji: PtiloReactionCatalogItem) => void;
  readonly onDelete: (emojiId: string) => void;
  readonly onMoveUp?: (emojiId: string) => void;
  readonly onMoveDown?: (emojiId: string) => void;
  readonly testID?: string;
}

export interface PtiloReactionCatalogManagerSectionProps {
  readonly catalog: readonly PtiloReactionCatalogItem[];
  readonly onCreate: () => void;
  readonly onEdit: (emoji: PtiloReactionCatalogItem) => void;
  readonly onDelete: (emojiId: string) => void;
  readonly onMoveUp?: (emojiId: string) => void;
  readonly onMoveDown?: (emojiId: string) => void;
  readonly title?: string;
  readonly testID?: string;
}

export interface PtiloArtistApplyAllReactionsButtonProps {
  readonly artistKey: string;
  readonly artworkCount: number;
  readonly selectedEmojiIds: readonly string[];
  readonly disabled?: boolean;
  readonly onConfirmApply: (artistKey: string, emojiIds: readonly string[]) => void;
  readonly testID?: string;
}

/** Provides localized strings for custom emoji editor and apply-all controls. */
export function Tree__captureTranslations(
  props: PtiloCustomEmojiCaptureTranslationsProps = {},
): JSX.Element | null {
  const merged: PtiloCustomEmojiTranslations = {
    ...DEFAULT_CUSTOM_EMOJI_TRANSLATIONS,
    ...(props.overrides ?? {}),
  };
  return props.children ? props.children(merged) : null;
}

/** Form body for creating or editing a custom reaction emoji. */
export function Tree__PtiloCustomEmojiEditorDialogState_build(
  props: PtiloCustomEmojiEditorDialogProps,
): JSX.Element | null {
  const theme = useVenireExpressiveTheme();
  const [glyph, setGlyph] = signal(props.initial?.glyph ?? "✨");
  const [label, setLabel] = signal(props.initial?.label ?? "");
  const [groupKey, setGroupKey] = signal(props.initial?.groupKey ?? "自定义");
  const [equivalentTag, setEquivalentTag] = signal(props.initial?.equivalentTag ?? "");
  const [imageRef, setImageRef] = signal(props.initial?.imageRef ?? "");

  if (!props.open) return null;

  const isEditing = () => Boolean(props.initial?.emojiId);
  const canSave = () =>
    label().trim().length > 0 &&
    (glyph().trim().length > 0 || imageRef().trim().length > 0);

  return (
    <View
      testID={props.testID ?? "ptilo_custom_emoji_editor_dialog"}
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <Text style={{ fontSize: 16, fontWeight: "700", color: theme().colors.onSurface }}>
        {isEditing() ? "编辑自定义反应" : "新建自定义反应"}
      </Text>

      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: theme().colors.surfaceContainerLow,
            borderWidth: 1,
            borderColor: theme().colors.outlineVariant,
          }}
        >
          <Tree_PtiloReactionStore_buildEmojiVisual
            emoji={{
              emojiId: props.initial?.emojiId ?? "preview",
              glyph: glyph().trim() || "✨",
              label: label().trim() || "预览",
              imageRef: imageRef().trim() || null,
            }}
            size={24}
          />
        </View>

        <View style={{ flexGrow: 1, flexShrink: 1, rowGap: 6 }}>
          <TextInput
            value={glyph()}
            placeholder="Emoji 符号"
            accessibilityLabel="Emoji 符号"
            onChange={setGlyph}
            style={{
              height: 36,
              paddingHorizontal: 10,
              borderRadius: 10,
              borderWidth: 1,
              borderColor: theme().colors.outlineVariant,
              backgroundColor: theme().colors.surfaceContainerLowest,
              color: theme().colors.onSurface,
              fontSize: 14,
            }}
          />
        </View>
      </View>

      <TextInput
        value={label()}
        placeholder="显示名称（必填）"
        accessibilityLabel="显示名称"
        onChange={setLabel}
        style={{
          height: 38,
          paddingHorizontal: 12,
          borderRadius: 10,
          borderWidth: 1,
          borderColor: theme().colors.outlineVariant,
          backgroundColor: theme().colors.surfaceContainerLowest,
          color: theme().colors.onSurface,
          fontSize: 14,
        }}
      />

      <TextInput
        value={groupKey()}
        placeholder="分组（例如：画风 / 情绪）"
        accessibilityLabel="分组名称"
        onChange={setGroupKey}
        style={{
          height: 38,
          paddingHorizontal: 12,
          borderRadius: 10,
          borderWidth: 1,
          borderColor: theme().colors.outlineVariant,
          backgroundColor: theme().colors.surfaceContainerLowest,
          color: theme().colors.onSurface,
          fontSize: 14,
        }}
      />

      <TextInput
        value={equivalentTag()}
        placeholder="等效标签（可选）"
        accessibilityLabel="等效标签"
        onChange={setEquivalentTag}
        style={{
          height: 38,
          paddingHorizontal: 12,
          borderRadius: 10,
          borderWidth: 1,
          borderColor: theme().colors.outlineVariant,
          backgroundColor: theme().colors.surfaceContainerLowest,
          color: theme().colors.onSurface,
          fontSize: 14,
        }}
      />

      <TextInput
        value={imageRef()}
        placeholder="图片 URL 或本地路径（可选）"
        accessibilityLabel="自定义图片地址"
        onChange={setImageRef}
        style={{
          height: 38,
          paddingHorizontal: 12,
          borderRadius: 10,
          borderWidth: 1,
          borderColor: theme().colors.outlineVariant,
          backgroundColor: theme().colors.surfaceContainerLowest,
          color: theme().colors.onSurface,
          fontSize: 14,
        }}
      />

      <Divider />

      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <View>
          {isEditing() && props.onDelete && props.initial?.emojiId ? (
            <Button
              variant="text"
              size="small"
              accessibilityLabel="删除该自定义反应"
              onPress={() => {
                props.onDelete?.(props.initial!.emojiId);
                props.onClose();
              }}
            >
              删除
            </Button>
          ) : null}
        </View>

        <View style={{ flexDirection: "row", gap: 8 }}>
          <Button
            variant="text"
            size="small"
            accessibilityLabel="取消"
            onPress={props.onClose}
          >
            取消
          </Button>
          <Button
            variant="filled"
            size="small"
            disabled={!canSave()}
            accessibilityLabel="保存自定义反应"
            onPress={() => {
              if (!canSave()) return;
              props.onSave({
                emojiId: props.initial?.emojiId,
                glyph: glyph().trim(),
                label: label().trim(),
                groupKey: groupKey().trim() || "自定义",
                equivalentTag: equivalentTag().trim() || null,
                imageRef: imageRef().trim() || null,
              });
              props.onClose();
            }}
          >
            保存
          </Button>
        </View>
      </View>
    </View>
  );
}

/** Conditional wrapper matching `showPtiloCustomEmojiEditorDialog`. */
export function Tree_showPtiloCustomEmojiEditorDialog(
  props: PtiloCustomEmojiEditorDialogProps,
): JSX.Element | null {
  if (!props.open) return null;
  return <Tree__PtiloCustomEmojiEditorDialogState_build {...props} />;
}

/** Single row inside the reaction catalog manager section. */
export function Tree_PtiloReactionCatalogManagerSection__buildCatalogRow(
  props: PtiloReactionCatalogRowProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      testID={props.testID ?? `ptilo_catalog_row_${props.emoji.emojiId}`}
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 12,
        backgroundColor: theme().colors.surfaceContainerLow,
        columnGap: 10,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", columnGap: 10, flexShrink: 1 }}>
        <Tree_PtiloReactionStore_buildEmojiVisual emoji={props.emoji} size={20} />
        <View style={{ flexShrink: 1 }}>
          <Text style={{ fontSize: 14, fontWeight: "600", color: theme().colors.onSurface }}>
            {props.emoji.label}
          </Text>
          <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant }}>
            {props.emoji.equivalentTag
              ? `${props.emoji.groupKey ?? "常用"} · ${props.emoji.equivalentTag}`
              : (props.emoji.groupKey ?? "常用")}
          </Text>
        </View>
      </View>

      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
        {props.onMoveUp ? (
          <Button
            variant="text"
            size="extraSmall"
            disabled={!props.canMoveUp}
            accessibilityLabel={`上移 ${props.emoji.label}`}
            onPress={() => props.onMoveUp?.(props.emoji.emojiId)}
          >
            上移
          </Button>
        ) : null}
        {props.onMoveDown ? (
          <Button
            variant="text"
            size="extraSmall"
            disabled={!props.canMoveDown}
            accessibilityLabel={`下移 ${props.emoji.label}`}
            onPress={() => props.onMoveDown?.(props.emoji.emojiId)}
          >
            下移
          </Button>
        ) : null}
        <Button
          variant="text"
          size="extraSmall"
          accessibilityLabel={`编辑 ${props.emoji.label}`}
          onPress={() => props.onEdit(props.emoji)}
        >
          编辑
        </Button>
        <Button
          variant="text"
          size="extraSmall"
          accessibilityLabel={`删除 ${props.emoji.label}`}
          onPress={() => props.onDelete(props.emoji.emojiId)}
        >
          删除
        </Button>
      </View>
    </View>
  );
}

/** Catalog manager section listing custom & builtin reaction emojis. */
export function Tree_PtiloReactionCatalogManagerSection_build(
  props: PtiloReactionCatalogManagerSectionProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const activeItems = () => props.catalog.filter((item) => !item.isDeleted);

  return (
    <View
      testID={props.testID ?? "ptilo_reaction_catalog_manager_section"}
      style={{ rowGap: 10 }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text style={{ fontSize: 15, fontWeight: "700", color: theme().colors.onSurface }}>
          {props.title ?? "反应表情目录"}
        </Text>
        <Button
          variant="tonal"
          size="extraSmall"
          shape="round"
          accessibilityLabel="新建自定义反应"
          onPress={props.onCreate}
        >
          + 新建
        </Button>
      </View>

      {activeItems().length === 0 ? (
        <Text style={{ fontSize: 13, color: theme().colors.onSurfaceVariant }}>
          暂无可管理的反应表情
        </Text>
      ) : (
        <View style={{ rowGap: 6 }}>
          <Each
            items={activeItems()}
            key={(emoji, idx) => `mgr_${emoji.emojiId}_${idx}`}
          >
            {(emoji, idx) => (
              <Tree_PtiloReactionCatalogManagerSection__buildCatalogRow
                emoji={emoji}
                canMoveUp={idx() > 0}
                canMoveDown={idx() < activeItems().length - 1}
                onEdit={props.onEdit}
                onDelete={props.onDelete}
                onMoveUp={props.onMoveUp}
                onMoveDown={props.onMoveDown}
              />
            )}
          </Each>
        </View>
      )}
    </View>
  );
}

/** Confirmation panel invoked before applying artist reactions to all artworks. */
export function Tree_PtiloArtistApplyAllReactionsButton__confirmAndApply(
  props: PtiloArtistApplyAllReactionsButtonProps & { readonly onCancel: () => void },
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      style={{
        padding: 12,
        borderRadius: 14,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 8,
      }}
    >
      <Text style={{ fontSize: 13, color: theme().colors.onSurface }}>
        {`将 ${props.selectedEmojiIds.length} 项反应同步到该画师的 ${props.artworkCount} 件作品？`}
      </Text>
      <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 6 }}>
        <Button
          variant="text"
          size="extraSmall"
          accessibilityLabel="取消同步"
          onPress={props.onCancel}
        >
          取消
        </Button>
        <Button
          variant="filled"
          size="extraSmall"
          shape="round"
          accessibilityLabel="确认同步全部作品"
          onPress={() => {
            props.onConfirmApply(props.artistKey, props.selectedEmojiIds);
            props.onCancel();
          }}
        >
          确认应用
        </Button>
      </View>
    </View>
  );
}

/** Button that opens inline confirmation before applying artist reactions to works. */
export function Tree_PtiloArtistApplyAllReactionsButton_build(
  props: PtiloArtistApplyAllReactionsButtonProps,
): JSX.Element {
  const [confirming, setConfirming] = signal(false);
  const disabled = () =>
    Boolean(props.disabled) ||
    props.artworkCount <= 0 ||
    props.selectedEmojiIds.length === 0;

  return (
    <View
      testID={props.testID ?? "ptilo_artist_apply_all_reactions_button"}
      style={{ rowGap: 8 }}
    >
      <Button
        variant="tonal"
        size="small"
        shape="round"
        disabled={disabled()}
        accessibilityLabel="将画师反应应用到全部作品"
        onPress={() => {
          if (disabled()) return;
          setConfirming(!confirming());
        }}
      >
        {`应用到全部作品（${props.artworkCount}）`}
      </Button>

      {confirming() ? (
        <Tree_PtiloArtistApplyAllReactionsButton__confirmAndApply
          {...props}
          onCancel={() => setConfirming(false)}
        />
      ) : null}
    </View>
  );
}
