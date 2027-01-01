/**
 * `VenireReactionPickerAndEditor` — Full Emoji Catalog Picker (Recent + 7 Groups +
 * Search) and Custom Emoji Create/Edit Modal, backed by Rust Crux `ReactionController`.
 */

import { ReactionGlyph } from "./ReactionGlyph";
import { tr } from "../../i18n/nsh_i18n";
import { computed, Scroll, signal, Text, View } from "nsh";
import { Button, Card, Chip, TextField } from "nsh-m3";
import { detailHexAlpha } from "../detail/detail_tokens";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  QUICK_CUSTOM_EMOJI_GLYPHS,
  REACTION_CANONICAL_GROUPS,
  type ReactionController,
  type ReactionEmoji,
  type ReactionSubject,
  type UpsertCustomEmojiInput,
} from "./types";

export interface VenireCustomEmojiEditorProps {
  readonly initial?: ReactionEmoji | null;
  readonly onSave: (input: UpsertCustomEmojiInput) => void;
  readonly onDelete?: (emojiId: string) => void;
  readonly onCancel: () => void;
}

export function VenireCustomEmojiEditor(props: VenireCustomEmojiEditorProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const imageRef = signal(props.initial?.imageRef ?? "");
  const glyph = signal(props.initial?.glyph ?? "🌟");
  const label = signal(props.initial?.label ?? "");
  const groupKey = signal(props.initial?.groupKey ?? "other");
  const equivalentTag = signal(props.initial?.equivalentTag ?? "");
  const errorText = signal("");

  const isEdit = Boolean(props.initial && !props.initial.builtin);

  const handleSave = () => {
    const g = glyph().trim();
    const l = label().trim();
    if (!g) {
      errorText.set("请选择或输入一个表情符号");
      return;
    }
    if (!l) {
      errorText.set("请输入表情标签名称");
      return;
    }
    errorText.set("");
    props.onSave({
      emojiId: props.initial?.emojiId ?? null,
      glyph: g,
      imageRef: imageRef().trim(),
      label: l,
      groupKey: groupKey(),
      equivalentTag: equivalentTag().trim() || null,
      sortOrder: props.initial?.sortOrder ?? null,
    });
  };

  return (
    <Card
      testID="reaction-custom-emoji-editor"
      variant="outlined"
      style={{
        padding: 12,
        gap: 10,
        borderRadius: 18,
        backgroundColor: c().surfaceContainerLow,
        borderColor: detailHexAlpha(c().outlineVariant, 0.6),
      }}
    >
      <View class="flex-row items-center justify-between">
        <Text class="text-[14px] font-extrabold" style={{ color: c().onSurface }}>
          {isEdit ? "编辑自定义表情" : "新建自定义表情"}
        </Text>
        <View
          class="flex-row items-center gap-[5px] px-[10px] py-[4px] rounded-full"
          style={{ backgroundColor: c().secondaryContainer }}
        >
          <Text style={{ fontSize: 15 }}>{glyph().trim() || "✨"}</Text>
          <Text class="text-[12px] font-bold" style={{ color: c().onSecondaryContainer }}>
            {label().trim() || "预览标签"}
          </Text>
        </View>
      </View>

      <TextField testID="custom-emoji-image" label={tr("detail.emoji_image")}
        value={imageRef()} onChange={e => imageRef.set(e.value)}/>
      {/* Quick emoji palette */}
      <View class="flex-row flex-wrap gap-[4px]">
        {QUICK_CUSTOM_EMOJI_GLYPHS.map((item) => (
          <View
            testID={`custom-glyph-${item}`}
            onPress={() => glyph.set(item)}
            class="w-[30px] h-[30px] rounded-[10px] items-center justify-center"
            style={{
              cursor: "pointer",
              backgroundColor:
                glyph() === item ? c().primaryContainer : c().surfaceContainerHigh,
              borderWidth: glyph() === item ? 1.5 : 0,
              borderColor: c().primary,
            }}
          >
            <Text style={{ fontSize: 15 }}>{item}</Text>
          </View>
        ))}
      </View>

      <View class="flex-row gap-[8px]">
        <View style={{ width: 88 }}>
          <TextField
            testID="custom-emoji-glyph-input"
            label="表情"
            value={glyph()}
            onChange={(e) => glyph.set(e.value)}
          />
        </View>
        <View class="flex-1">
          <TextField
            testID="custom-emoji-label-input"
            label="名称"
            placeholder="例如：神作 / 光影"
            value={label()}
            onChange={(e) => label.set(e.value)}
          />
        </View>
      </View>

      <View class="flex-col gap-[4px]">
        <Text class="text-[11px] font-semibold" style={{ color: c().onSurfaceVariant }}>
          分组分类
        </Text>
        <View class="flex-row flex-wrap gap-[4px]">
          {REACTION_CANONICAL_GROUPS.map((g) => (
            <Chip
              testID={`custom-emoji-group-${g.key}`}
              variant="filter"
              label={g.label}
              selected={groupKey() === g.key}
              onPress={() => groupKey.set(g.key)}
            />
          ))}
        </View>
      </View>

      <TextField
        testID="custom-emoji-tag-input"
        label="等价标签（可选）"
        placeholder="用于检索联动，如 lighting"
        value={equivalentTag()}
        onChange={(e) => equivalentTag.set(e.value)}
      />

      {errorText() ? (
        <Text class="text-[11px] font-semibold" style={{ color: c().error }}>
          {errorText()}
        </Text>
      ) : null}

      <View class="flex-row items-center justify-between gap-[8px]">
        <View>
          {isEdit && props.initial && props.onDelete ? (
            <Button
              testID="custom-emoji-delete-btn"
              variant="text"
              size="small"
              label="删除"
              onPress={() => props.onDelete!(props.initial!.emojiId)}
            />
          ) : null}
        </View>
        <View class="flex-row items-center gap-[6px]">
          <Button
            testID="custom-emoji-cancel-btn"
            variant="outlined"
            size="small"
            label="取消"
            onPress={props.onCancel}
          />
          <Button
            testID="custom-emoji-save-btn"
            variant="filled"
            size="small"
            label="保存"
            onPress={handleSave}
          />
        </View>
      </View>
    </Card>
  );
}

export interface VenireReactionPickerDialogProps {
  readonly controller: ReactionController;
  readonly subject: ReactionSubject;
  readonly activeEmojiIds: () => readonly string[];
  readonly title?: string;
  readonly allowCreateCustom?: boolean;
  readonly onSelectEmoji: (emojiId: string) => void;
  readonly onClose: () => void;
}

export function VenireReactionPickerDialog(props: VenireReactionPickerDialogProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const query = signal("");
  const creating = signal(false);
  const editingEmoji = signal<ReactionEmoji | null>(null);

  const catalog = () => props.controller.view().catalog;
  const recentIds = () =>
    props.subject === "artist"
      ? props.controller.view().recentArtistIds
      : props.controller.view().recentArtworkIds;

  const filtered = computed(() => {
    const q = query().trim().toLowerCase();
    if (!q) return catalog();
    return catalog().filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.glyph.includes(q) ||
        item.emojiId.toLowerCase().includes(q) ||
        (item.equivalentTag?.toLowerCase().includes(q) ?? false),
    );
  });

  const recentEmojis = computed(() => {
    const map = new Map(catalog().map((e) => [e.emojiId, e]));
    return recentIds()
      .map((id) => map.get(id))
      .filter((x): x is ReactionEmoji => Boolean(x));
  });

  const renderEmojiTile = (item: ReactionEmoji) => {
    const active = props.activeEmojiIds().includes(item.emojiId);
    return (
      <View
        testID={`reaction-picker-item-${item.emojiId}`}
        accessibilityLabel={`${item.glyph} ${item.label}`}
        accessibilityState={{ selected: active }}
        onPress={() => props.onSelectEmoji(item.emojiId)}
        class="flex-row items-center gap-[5px] px-[10px] py-[6px] rounded-full"
        style={{
          cursor: "pointer",
          backgroundColor: active ? c().secondaryContainer : c().surfaceContainerHigh,
          borderWidth: 1,
          borderColor: active ? c().primary : detailHexAlpha(c().outlineVariant, 0.35),
        }}
      >
        <ReactionGlyph controller={props.controller} item={item} size={15} />
        <Text
          class="text-[12px] font-semibold"
          style={{ color: active ? c().onSecondaryContainer : c().onSurface }}
        >
          {item.label}
        </Text>
      </View>
    );
  };

  return (
    <Card
      testID="reaction-picker-dialog"
      variant="outlined"
      style={{
        padding: 12,
        gap: 10,
        borderRadius: 18,
        backgroundColor: c().surfaceContainerLow,
        borderColor: detailHexAlpha(c().outlineVariant, 0.6),
      }}
    >
      <View class="flex-row items-center justify-between gap-[8px]">
        <Text class="text-[14px] font-extrabold" style={{ color: c().onSurface }}>
          {props.title ?? "选择评价表情"}
        </Text>
        <View class="flex-row items-center gap-[6px]">
          {props.allowCreateCustom !== false && !creating() && !editingEmoji() ? (
            <Button
              testID="reaction-picker-new-custom"
              variant="tonal"
              size="extraSmall"
              label="+ 自定义"
              onPress={() => creating.set(true)}
            />
          ) : null}
          <Button
            testID="reaction-picker-close"
            variant="text"
            size="extraSmall"
            label="关闭"
            onPress={props.onClose}
          />
        </View>
      </View>

      {creating() || editingEmoji() ? (
        <VenireCustomEmojiEditor
          initial={editingEmoji()}
          onSave={(input) => {
            props.controller.upsertCustomEmoji(input);
            creating.set(false);
            editingEmoji.set(null);
          }}
          onDelete={(id) => {
            props.controller.deleteCustomEmoji(id);
            editingEmoji.set(null);
          }}
          onCancel={() => {
            creating.set(false);
            editingEmoji.set(null);
          }}
        />
      ) : (
        <>
          <TextField
            testID="reaction-picker-search"
            placeholder="搜索表情名称或标签..."
            value={query()}
            onChange={(e) => query.set(e.value)}
          />

          <Scroll style={{ maxHeight: 260 }}>
            <View class="flex-col gap-[10px]">
              {!query().trim() && recentEmojis().length > 0 ? (
                <View class="flex-col gap-[5px]">
                  <Text class="text-[11px] font-bold" style={{ color: c().onSurfaceVariant }}>
                    最近使用
                  </Text>
                  <View class="flex-row flex-wrap gap-[6px]">
                    {recentEmojis().map(renderEmojiTile)}
                  </View>
                </View>
              ) : null}

              {REACTION_CANONICAL_GROUPS.map((group) => {
                const items = filtered().filter((e) => e.groupKey === group.key);
                if (items.length === 0) return null;
                return (
                  <View class="flex-col gap-[5px]">
                    <Text class="text-[11px] font-bold" style={{ color: c().onSurfaceVariant }}>
                      {group.label}
                    </Text>
                    <View class="flex-row flex-wrap gap-[6px]">
                      {items.map(renderEmojiTile)}
                    </View>
                  </View>
                );
              })}

              {filtered().length === 0 ? (
                <Text class="text-[12px]" style={{ color: c().onSurfaceVariant }}>
                  未找到匹配的表情
                </Text>
              ) : null}
            </View>
          </Scroll>
        </>
      )}
    </Card>
  );
}
