// Source: vendor/ptilo/flutter/lib/features/detail/ptilo_detail_comments_pane.dart
import { Each, Input, Scroll, signal, Text, View } from "nsh";
import { Button, Card, IconButton } from "nsh-m3";
import { DetailGlyph } from "./DetailGlyph";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  detailHexAlpha,
  detailSchemeFromExpressiveColors,
  type DetailCommentItem,
  type VenireDetailScheme,
} from "./detail_tokens";

export interface PtiloDetailFullCommentsPaneProps {
  readonly title?: string;
  readonly comments?: readonly DetailCommentItem[];
  readonly emptyText?: string;
  readonly placeholder?: string;
  readonly submitLabel?: string;
  readonly stampLabel?: string;
  readonly draft?: string;
  readonly loading?: boolean;
  readonly scheme?: VenireDetailScheme;
  readonly onDraftChange?: (text: string) => void;
  readonly onSubmit?: (text: string) => void;
  readonly onInsertStamp?: () => void;
  readonly onPressComment?: (comment: DetailCommentItem) => void;
  readonly onClose?: () => void;
}

export function Tree_PtiloDetailFullCommentsPane_build(
  props: PtiloDetailFullCommentsPaneProps,
) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () => props.scheme ?? detailSchemeFromExpressiveColors(expressiveTheme().colors, expressiveTheme().isDark, expressiveTheme().amoledBlack);
  const localDraft = signal(props.draft ?? "");
  const comments = () => props.comments ?? [];
  const currentDraft = () => (props.draft !== undefined ? props.draft : localDraft());

  const handleDraftChange = (value: string) => {
    localDraft.set(value);
    props.onDraftChange?.(value);
  };

  const handleSubmit = () => {
    const trimmed = currentDraft().trim();
    if (!trimmed) return;
    props.onSubmit?.(trimmed);
    if (props.draft === undefined) {
      localDraft.set("");
    }
  };

  return (
    <Card
      testID="ptilo_detail_full_comments_pane"
      variant="outlined"
      class="flex-1"
      style={{
        padding: 12,
        borderRadius: 20,
        backgroundColor: s().surfaceContainer,
        borderWidth: 1,
        borderColor: detailHexAlpha(s().outlineVariant, 0.24),
        rowGap: 8,
      }}
    >
      {/* Header */}
      <View class="flex-row items-center justify-between" style={{ paddingHorizontal: 4 }}>
        <View class="flex-row items-center" style={{ columnGap: 8 }}>
          <If when={props.onClose}>
            <IconButton
              accessibilityLabel="返回"
              variant="text"
              size="small"
              onPress={props.onClose}
            >
              <DetailGlyph name="back" size={18} color={s().onSurface} />
            </IconButton>
          </If>
          <Text
            accessibilityLabel={props.title ?? "全部评论"}
            style={{ fontSize: 15, fontWeight: "bold", color: s().onSurface }}
          >
            {`${props.title ?? "全部评论"}${comments().length > 0 ? ` (${comments().length})` : ""}`}
          </Text>
        </View>
      </View>

      {/* Hairline divider */}
      <View
        style={{
          height: 1,
          backgroundColor: detailHexAlpha(s().outlineVariant, 0.24),
        }}
      />

      {/* Comments list */}
      <View class="flex-1" style={{ minHeight: 120 }}>
        <If
          when={!props.loading && comments().length > 0}
          else={
            <View class="flex-1 items-center justify-center" style={{ paddingVertical: 24 }}>
              <Text style={{ fontSize: 13, color: s().onSurfaceVariant }}>
                {props.loading ? "正在加载评论..." : (props.emptyText ?? "暂无评论")}
              </Text>
            </View>
          }
        >
          <Scroll style={{ flex: 1 }}>
            <View style={{ paddingVertical: 4, rowGap: 8 }}>
              <Each
                of={comments()}
                key={(item: DetailCommentItem, idx: number) => item.id || `comment_${idx}`}
              >
                {(comment) => (
                  <View
                    role="button"
                    accessibilityLabel={`${comment().author} 的评论`}
                    onPress={() => props.onPressComment?.(comment())}
                    class="flex-row items-start rounded-[14px]"
                    style={{
                      padding: 10,
                      columnGap: 10,
                      backgroundColor: s().surfaceContainerLow,
                      borderWidth: 1,
                      borderColor: detailHexAlpha(s().outlineVariant, 0.16),
                    }}
                  >
                    <View
                      class="items-center justify-center rounded-full"
                      style={{
                        width: 32,
                        height: 32,
                        backgroundColor: s().primaryContainer,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: "bold",
                          color: s().onPrimaryContainer,
                        }}
                      >
                        {(comment().author.trim()[0] ?? "?").toUpperCase()}
                      </Text>
                    </View>
                    <View class="flex-1" style={{ rowGap: 3 }}>
                      <View class="flex-row items-center justify-between" style={{ columnGap: 8 }}>
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: "bold",
                            color: s().onSurface,
                          }}
                        >
                          {comment().author}
                        </Text>
                        <Text style={{ fontSize: 11, color: s().onSurfaceVariant }}>
                          {comment().timestamp}
                        </Text>
                      </View>
                      <Text style={{ fontSize: 13, lineHeight: 18, color: s().onSurface }}>
                        {comment().text}
                      </Text>
                    </View>
                  </View>
                )}
              </Each>
            </View>
          </Scroll>
        </If>
      </View>

      {/* Composer */}
      <View class="flex-row items-center" style={{ columnGap: 8 }}>
        <If when={props.onInsertStamp}>
          <Button
            variant="tonal"
            size="small"
            accessibilityLabel={props.stampLabel ?? "表情"}
            label={props.stampLabel ?? "表情"}
            leadingIcon={<DetailGlyph name="sparkle" size={14} color={s().onSurface} />}
            onPress={props.onInsertStamp}
          />
        </If>
        <View class="flex-1">
          <Input
            value={currentDraft()}
            placeholder={props.placeholder ?? "写下评论..."}
            accessibilityLabel="评论输入框"
            onChange={(e) => handleDraftChange(e.value)}
          />
        </View>
        <Button
          variant="filled"
          size="small"
          accessibilityLabel={props.submitLabel ?? "发送"}
          label={props.submitLabel ?? "发送"}
          disabled={currentDraft().trim().length === 0}
          onPress={handleSubmit}
        />
      </View>
    </Card>
  );
}
