// Source: vendor/ptilo/flutter/lib/features/detail/ptilo_detail_bento_sections.dart
import { Each, Text, View } from "nsh";
import { Button, Card, Chip } from "nsh-m3";
import { DetailGlyph, type DetailGlyphName } from "./DetailGlyph";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  detailHexAlpha,
  detailSchemeFromExpressiveColors,
  resolveDetailBentoStyle,
  type DetailCommentItem,
  type DetailStatItem,
  type DetailTagItem,
  type VenireDetailScheme,
} from "./detail_tokens";

export interface TagChipProps {
  readonly tag?: DetailTagItem;
  readonly showCopiedBubble?: boolean;
  readonly scheme?: VenireDetailScheme;
  readonly onPress?: (tag: DetailTagItem) => void;
}

export interface PtiloDetailTagsBentoCardProps {
  readonly title?: string;
  readonly tags?: readonly DetailTagItem[];
  readonly groupedTags?: ReadonlyArray<{ readonly group: string; readonly items: readonly DetailTagItem[] }>;
  readonly emptyText?: string;
  readonly scheme?: VenireDetailScheme;
  readonly onPressTag?: (tag: DetailTagItem) => void;
  readonly onTranslate?: () => void;
}

export interface CategoryGroupHeaderProps {
  readonly label?: string;
  readonly count?: number;
  readonly scheme?: VenireDetailScheme;
}

export interface CopyablePillProps {
  readonly label?: string;
  readonly value?: string;
  readonly copied?: boolean;
  readonly scheme?: VenireDetailScheme;
  readonly onCopy?: (value: string) => void;
}

export interface PtiloDetailStatsCaptionCardProps {
  readonly title?: string;
  readonly stats?: readonly DetailStatItem[];
  readonly caption?: string;
  readonly scheme?: VenireDetailScheme;
  readonly onCopyStat?: (stat: DetailStatItem) => void;
}

export interface PtiloDetailCommentsBentoCardProps {
  readonly title?: string;
  readonly comments?: readonly DetailCommentItem[];
  readonly emptyText?: string;
  readonly scheme?: VenireDetailScheme;
  readonly onExpandAll?: () => void;
  readonly onPressComment?: (comment: DetailCommentItem) => void;
}

export interface ExtensionInfoPillProps {
  readonly label?: string;
  readonly value?: string;
  readonly icon?: DetailGlyphName;
  readonly scheme?: VenireDetailScheme;
  readonly onPress?: () => void;
}

export interface PtiloDetailExtensionSlotsCardProps {
  readonly title?: string;
  readonly items?: readonly ExtensionInfoPillProps[];
  readonly scheme?: VenireDetailScheme;
}

export function Tree__DetailExpressiveTagChipState__buildFloatingCopyBubble(props: {
  readonly label?: string;
  readonly scheme?: VenireDetailScheme;
}) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () => props.scheme ?? detailSchemeFromExpressiveColors(expressiveTheme().colors, expressiveTheme().isDark, expressiveTheme().amoledBlack);
  return (
    <View
      testID="detail_tag_copy_bubble"
      class="rounded-full"
      style={{
        paddingHorizontal: 8,
        paddingVertical: 3,
        backgroundColor: s().onSurface,
      }}
    >
      <Text style={{ fontSize: 10, fontWeight: "bold", color: s().surface }}>
        {props.label ?? "已复制"}
      </Text>
    </View>
  );
}

export function Tree__DetailExpressiveTagChipState_build(props: TagChipProps) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () => props.scheme ?? detailSchemeFromExpressiveColors(expressiveTheme().colors, expressiveTheme().isDark, expressiveTheme().amoledBlack);
  const tag = props.tag ?? { label: "标签" };
  const text = tag.translatedLabel?.trim()
    ? `${tag.prefixText ?? "#"}${tag.label} · ${tag.translatedLabel.trim()}`
    : `${tag.prefixText ?? "#"}${tag.label}`;

  return (
    <View class="flex-col items-start" style={{ rowGap: 2 }}>
      <If when={props.showCopiedBubble}>
        <Tree__DetailExpressiveTagChipState__buildFloatingCopyBubble scheme={s()} />
      </If>
      <Chip
        testID="detail_expressive_tag_chip"
        variant="filter"
        selected={Boolean(tag.selected || tag.tone === "favorite")}
        label={text}
        accessibilityLabel={text}
        style={
          tag.tone === "blocked"
            ? { backgroundColor: s().errorContainer }
            : undefined
        }
        onPress={() => props.onPress?.(tag)}
      />
    </View>
  );
}

export function Tree__PtiloDetailTagsBentoCardState__buildTagChip(props: TagChipProps) {
  return <Tree__DetailExpressiveTagChipState_build {...props} />;
}

export function Tree__CategoryGroupHeader_build(props: CategoryGroupHeaderProps) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () => props.scheme ?? detailSchemeFromExpressiveColors(expressiveTheme().colors, expressiveTheme().isDark, expressiveTheme().amoledBlack);
  return (
    <View
      testID="detail_category_group_header"
      class="flex-row items-center"
      style={{ columnGap: 6, marginTop: 4 }}
    >
      <Text style={{ fontSize: 11, fontWeight: "bold", color: s().onSurfaceVariant }}>
        {props.label ?? "分类"}
      </Text>
      <If when={props.count !== undefined}>
        <Text style={{ fontSize: 10, color: s().outline }}>{`(${props.count})`}</Text>
      </If>
    </View>
  );
}

export function Tree__PtiloDetailTagsBentoCardState_build(props: PtiloDetailTagsBentoCardProps) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () => props.scheme ?? detailSchemeFromExpressiveColors(expressiveTheme().colors, expressiveTheme().isDark, expressiveTheme().amoledBlack);
  const surface = () => resolveDetailBentoStyle("tags", s());
  const tags = () => props.tags ?? [];
  const groups = () => props.groupedTags ?? [];

  return (
    <Card
      testID="ptilo_detail_tags_bento_card"
      variant="filled"
      class="w-full"
      style={{
        padding: 14,
        rowGap: 10,
        backgroundColor: surface().bg,
        borderWidth: 1,
        borderColor: surface().borderColor,
        ...surface().radii,
      }}
    >
      <View class="flex-row items-center justify-between">
        <Text style={{ fontSize: 13, fontWeight: "bold", color: s().onSurface }}>
          {`${props.title ?? "标签"}${tags().length > 0 ? ` (${tags().length})` : ""}`}
        </Text>
        <If when={props.onTranslate}>
          <Button
            variant="text"
            size="small"
            accessibilityLabel="翻译标签"
            label="翻译"
            leadingIcon={<DetailGlyph name="translate" size={14} color={s().primary} />}
            onPress={props.onTranslate}
          />
        </If>
      </View>

      <If
        when={groups().length > 0}
        else={
          <If
            when={tags().length > 0}
            else={
              <Text style={{ fontSize: 12, color: s().onSurfaceVariant }}>
                {props.emptyText ?? "暂无标签"}
              </Text>
            }
          >
            <View class="flex-row flex-wrap" style={{ columnGap: 6, rowGap: 6 }}>
              <Each
                of={tags()}
                key={(item: DetailTagItem, idx: number) => `${item.label}_${idx}`}
              >
                {(tag) => (
                  <Tree__PtiloDetailTagsBentoCardState__buildTagChip
                    tag={tag()}
                    scheme={s()}
                    onPress={props.onPressTag}
                  />
                )}
              </Each>
            </View>
          </If>
        }
      >
        <View class="flex-col" style={{ rowGap: 8 }}>
          <Each
            of={groups()}
            key={(g: { readonly group: string; readonly items: readonly DetailTagItem[] }, idx: number) =>
              `${g.group}_${idx}`
            }
          >
            {(group) => (
              <View class="flex-col" style={{ rowGap: 6 }}>
                <Tree__CategoryGroupHeader_build
                  label={group().group}
                  count={group().items.length}
                  scheme={s()}
                />
                <View class="flex-row flex-wrap" style={{ columnGap: 6, rowGap: 6 }}>
                  <Each
                    of={group().items}
                    key={(t: DetailTagItem, i: number) => `${t.label}_${i}`}
                  >
                    {(tag) => (
                      <Tree__PtiloDetailTagsBentoCardState__buildTagChip
                        tag={tag()}
                        scheme={s()}
                        onPress={props.onPressTag}
                      />
                    )}
                  </Each>
                </View>
              </View>
            )}
          </Each>
        </View>
      </If>
    </Card>
  );
}

export function Tree__PtiloDetailStatsCaptionCardState__buildCopyablePill(
  props: CopyablePillProps,
) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () => props.scheme ?? detailSchemeFromExpressiveColors(expressiveTheme().colors, expressiveTheme().isDark, expressiveTheme().amoledBlack);
  const value = props.value ?? "";
  return (
    <View
      testID="detail_copyable_pill"
      role="button"
      accessibilityLabel={`复制 ${props.label ?? ""} ${value}`}
      onPress={() => props.onCopy?.(value)}
      class="flex-row items-center rounded-full"
      style={{
        paddingHorizontal: 10,
        paddingVertical: 5,
        columnGap: 6,
        backgroundColor: props.copied ? s().primaryContainer : s().surfaceContainerHigh,
        borderWidth: 1,
        borderColor: detailHexAlpha(s().outlineVariant, 0.24),
      }}
    >
      <If when={props.label}>
        <Text style={{ fontSize: 11, color: s().onSurfaceVariant }}>{props.label}</Text>
      </If>
      <Text
        style={{
          fontSize: 11,
          fontWeight: "bold",
          color: props.copied ? s().onPrimaryContainer : s().onSurface,
        }}
      >
        {props.copied ? "已复制" : value}
      </Text>
    </View>
  );
}

export function Tree__PtiloDetailStatsCaptionCardState_build(
  props: PtiloDetailStatsCaptionCardProps,
) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () => props.scheme ?? detailSchemeFromExpressiveColors(expressiveTheme().colors, expressiveTheme().isDark, expressiveTheme().amoledBlack);
  const surface = () => resolveDetailBentoStyle("stats", s());
  const stats = () => props.stats ?? [];

  return (
    <Card
      testID="ptilo_detail_stats_caption_card"
      variant="filled"
      class="w-full"
      style={{
        padding: 14,
        rowGap: 10,
        backgroundColor: surface().bg,
        borderWidth: 1,
        borderColor: surface().borderColor,
        ...surface().radii,
      }}
    >
      <Text style={{ fontSize: 13, fontWeight: "bold", color: s().onSurface }}>
        {props.title ?? "作品信息"}
      </Text>

      <If when={stats().length > 0}>
        <View class="flex-row flex-wrap" style={{ columnGap: 8, rowGap: 6 }}>
          <Each
            of={stats()}
            key={(item: DetailStatItem, idx: number) => `${item.label}_${idx}`}
          >
            {(stat) => (
              <Tree__PtiloDetailStatsCaptionCardState__buildCopyablePill
                label={stat().label}
                value={stat().value}
                scheme={s()}
                onCopy={() => props.onCopyStat?.(stat())}
              />
            )}
          </Each>
        </View>
      </If>

      <If when={props.caption?.trim()}>
        <Text style={{ fontSize: 13, lineHeight: 20, color: s().onSurface }}>
          {props.caption}
        </Text>
      </If>
    </Card>
  );
}

export function Tree__PtiloDetailCommentsBentoCardState_build(
  props: PtiloDetailCommentsBentoCardProps,
) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () => props.scheme ?? detailSchemeFromExpressiveColors(expressiveTheme().colors, expressiveTheme().isDark, expressiveTheme().amoledBlack);
  const surface = () => resolveDetailBentoStyle("comments", s());
  const comments = () => props.comments ?? [];

  return (
    <Card
      testID="ptilo_detail_comments_bento_card"
      variant="filled"
      class="w-full"
      style={{
        padding: 14,
        rowGap: 8,
        backgroundColor: surface().bg,
        borderWidth: 1,
        borderColor: surface().borderColor,
        ...surface().radii,
      }}
    >
      <View class="flex-row items-center justify-between">
        <Text style={{ fontSize: 13, fontWeight: "bold", color: s().onSurface }}>
          {`${props.title ?? "评论"}${comments().length > 0 ? ` (${comments().length})` : ""}`}
        </Text>
        <If when={props.onExpandAll}>
          <Button
            variant="text"
            size="small"
            accessibilityLabel="查看全部评论"
            label="查看全部"
            onPress={props.onExpandAll}
          />
        </If>
      </View>

      <If
        when={comments().length > 0}
        else={
          <Text style={{ fontSize: 12, color: s().onSurfaceVariant }}>
            {props.emptyText ?? "暂无评论"}
          </Text>
        }
      >
        <View class="flex-col" style={{ rowGap: 6 }}>
          <Each
            of={comments()}
            key={(item: DetailCommentItem, idx: number) => item.id || `c_${idx}`}
          >
            {(comment) => (
              <View
                role="button"
                accessibilityLabel={`${comment().author} 评论`}
                onPress={() => props.onPressComment?.(comment())}
                class="rounded-[12px]"
                style={{
                  padding: 8,
                  rowGap: 2,
                  backgroundColor: s().surfaceContainer,
                }}
              >
                <View class="flex-row items-center justify-between">
                  <Text style={{ fontSize: 12, fontWeight: "bold", color: s().onSurface }}>
                    {comment().author}
                  </Text>
                  <Text style={{ fontSize: 10, color: s().onSurfaceVariant }}>
                    {comment().timestamp}
                  </Text>
                </View>
                <Text style={{ fontSize: 12, lineHeight: 17, color: s().onSurface }}>
                  {comment().text}
                </Text>
              </View>
            )}
          </Each>
        </View>
      </If>
    </Card>
  );
}

export function Tree__ExtensionInfoPill_build(props: ExtensionInfoPillProps) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () => props.scheme ?? detailSchemeFromExpressiveColors(expressiveTheme().colors, expressiveTheme().isDark, expressiveTheme().amoledBlack);
  return (
    <View
      testID="detail_extension_info_pill"
      role="button"
      accessibilityLabel={props.label ?? "扩展信息"}
      onPress={props.onPress}
      class="flex-row items-center rounded-full"
      style={{
        paddingHorizontal: 10,
        paddingVertical: 6,
        columnGap: 6,
        backgroundColor: s().secondaryContainer,
      }}
    >
      <If when={props.icon}>
        <DetailGlyph name={props.icon ?? "sparkle"} size={13} color={s().onSecondaryContainer} />
      </If>
      <Text style={{ fontSize: 11, fontWeight: "bold", color: s().onSecondaryContainer }}>
        {props.label ?? ""}
      </Text>
      <If when={props.value}>
        <Text style={{ fontSize: 11, color: s().onSecondaryContainer }}>{props.value}</Text>
      </If>
    </View>
  );
}

export function Tree_PtiloDetailExtensionSlotsCard_build(
  props: PtiloDetailExtensionSlotsCardProps,
) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () => props.scheme ?? detailSchemeFromExpressiveColors(expressiveTheme().colors, expressiveTheme().isDark, expressiveTheme().amoledBlack);
  const surface = () => resolveDetailBentoStyle("extension", s());
  const items = () => props.items ?? [];

  return (
    <Card
      testID="ptilo_detail_extension_slots_card"
      variant="filled"
      class="w-full"
      style={{
        padding: 14,
        rowGap: 8,
        backgroundColor: surface().bg,
        borderWidth: 1,
        borderColor: surface().borderColor,
        ...surface().radii,
      }}
    >
      <Text style={{ fontSize: 13, fontWeight: "bold", color: s().onSurface }}>
        {props.title ?? "扩展信息"}
      </Text>
      <If
        when={items().length > 0}
        else={
          <Text style={{ fontSize: 12, color: s().onSurfaceVariant }}>暂无扩展槽位</Text>
        }
      >
        <View class="flex-row flex-wrap" style={{ columnGap: 6, rowGap: 6 }}>
          <Each
            of={items()}
            key={(item: ExtensionInfoPillProps, idx: number) => `${item.label ?? "ext"}_${idx}`}
          >
            {(item) => <Tree__ExtensionInfoPill_build {...item()} scheme={s()} />}
          </Each>
        </View>
      </If>
    </Card>
  );
}
