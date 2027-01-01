// vendor/ptilo/flutter/lib/features/detail/ptilo_detail_bento_sections.dart
// vendor/ptilo/flutter/lib/features/detail/ptilo_tag_category_badges.dart
import { Text, View } from "nsh";
import { tr } from "../../i18n/nsh_i18n";
import { Button, IconButton, Icon } from "nsh-m3";
import {MENU_BOOK,VERIFIED,LANGUAGE,AUTO_AWESOME,MEMORY,TRANSLATE,CLOUD_QUEUE} from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { VenireGlyph, type VenireGlyphName } from "../icons/VenireGlyph";

export type TagGroupCategory =
  | "character"
  | "work"
  | "style"
  | "attribute"
  | "other";

export type TagHighlightKind = "favorite" | "blocked" | "normal";
export type TagDisplayMode = "translated" | "original";

export interface DetailTagInput {
  readonly name: string;
  readonly translatedName?: string;
  readonly category?: TagGroupCategory;
  readonly categoryTokens?: readonly string[];
  readonly origin?: string;
  readonly provider?: string;
}

export interface ClassifiedDetailTag {
  readonly key: string;
  readonly name: string;
  readonly translatedName?: string;
  readonly category: TagGroupCategory;
  readonly kind: TagHighlightKind;
  readonly origin?: string;
  readonly provider?: string;
}

export interface DetailTagGroupSection {
  readonly category: TagGroupCategory;
  readonly label: string;
  readonly items: readonly ClassifiedDetailTag[];
}

export const TAG_GROUP_ORDER: readonly TagGroupCategory[] = [
  "character",
  "work",
  "style",
  "attribute",
  "other",
];

export const TAG_GROUP_LABELS: Readonly<Record<TagGroupCategory, string>> = {
  character: "人物",
  work: "作品",
  style: "风格",
  attribute: "属性",
  other: "其他",
};

const TOKEN_TO_GROUP: Readonly<Record<string, TagGroupCategory>> = {
  character: "character",
  person: "character",
  copyright: "work",
  anime: "work",
  manga: "work",
  novel: "work",
  game: "work",
  doujin: "work",
  figure: "work",
  original: "work",
  artist: "style",
  design: "style",
  art: "style",
  music: "style",
  style: "style",
  meta: "attribute",
  event: "attribute",
  quote: "attribute",
  attribute: "attribute",
  general: "other",
};

const KIND_PRIORITY: Readonly<Record<TagHighlightKind, number>> = {
  favorite: 0,
  blocked: 1,
  normal: 2,
};

export function normalizeTagKey(raw: string): string {
  return raw.trim().replace(/^#+/, "").trim().toLowerCase();
}

export function cleanTagText(raw: string): string {
  return raw.trim().replace(/^#+\s*/, "").trim();
}

export function classifyTagCategory(tag: DetailTagInput): TagGroupCategory {
  if (tag.category && TAG_GROUP_ORDER.includes(tag.category)) {
    return tag.category;
  }
  const tokens = tag.categoryTokens ?? [];
  for (const rawToken of tokens) {
    const token = rawToken.trim().toLowerCase();
    const mapped = TOKEN_TO_GROUP[token];
    if (mapped) {
      return mapped;
    }
  }
  return "other";
}

export function resolveTagDisplayLabel(
  tag: Pick<DetailTagInput, "name" | "translatedName">,
  mode: TagDisplayMode,
): string {
  const original = cleanTagText(tag.name);
  const translated = tag.translatedName ? cleanTagText(tag.translatedName) : "";
  if (mode === "original" || translated.length === 0) {
    return original;
  }
  return translated;
}

export function toggleSelectedTag(
  selected: ReadonlySet<string>,
  tagName: string,
): Set<string> {
  const next = new Set(selected);
  const key = normalizeTagKey(tagName);
  if (key.length === 0) return next;
  if (next.has(key)) {
    next.delete(key);
  } else {
    next.add(key);
  }
  return next;
}

export function toggleGroupCollapsed(
  collapsed: ReadonlySet<TagGroupCategory>,
  category: TagGroupCategory,
): Set<TagGroupCategory> {
  const next = new Set(collapsed);
  if (next.has(category)) {
    next.delete(category);
  } else {
    next.add(category);
  }
  return next;
}

export function groupDetailTags(
  tags: readonly (string | DetailTagInput)[],
  favoriteTags: readonly string[] | ReadonlySet<string> = [],
  mutedTags: readonly string[] | ReadonlySet<string> = [],
): DetailTagGroupSection[] {
  const favSet = new Set<string>();
  for (const t of favoriteTags) {
    const k = normalizeTagKey(t);
    if (k.length > 0) favSet.add(k);
  }
  const muteSet = new Set<string>();
  for (const t of mutedTags) {
    const k = normalizeTagKey(t);
    if (k.length > 0) muteSet.add(k);
  }

  const seen = new Set<string>();
  const buckets = new Map<TagGroupCategory, ClassifiedDetailTag[]>();
  for (const cat of TAG_GROUP_ORDER) {
    buckets.set(cat, []);
  }

  for (const rawEntry of tags) {
    const entry: DetailTagInput =
      typeof rawEntry === "string" ? { name: rawEntry } : rawEntry;
    const key = normalizeTagKey(entry.name);
    if (key.length === 0 || seen.has(key)) continue;
    seen.add(key);

    const kind: TagHighlightKind = favSet.has(key)
      ? "favorite"
      : muteSet.has(key)
      ? "blocked"
      : "normal";
    const category = classifyTagCategory(entry);
    buckets.get(category)!.push({
      key,
      name: cleanTagText(entry.name),
      translatedName: entry.translatedName
        ? cleanTagText(entry.translatedName)
        : undefined,
      category,
      kind,
      origin: entry.origin,
      provider: entry.provider,
    });
  }

  const sections: DetailTagGroupSection[] = [];
  for (const category of TAG_GROUP_ORDER) {
    const items = buckets.get(category)!;
    if (items.length === 0) continue;
    items.sort((a, b) => KIND_PRIORITY[a.kind] - KIND_PRIORITY[b.kind]);
    sections.push({
      category,
      label: TAG_GROUP_LABELS[category],
      items,
    });
  }
  return sections;
}

export function categoryIconName(category: TagGroupCategory): VenireGlyphName {
  switch (category) {
    case "character":
      return "person";
    case "work":
      return "book";
    case "style":
      return "palette";
    case "attribute":
      return "info";
    case "other":
    default:
      return "tag";
  }
}

export interface DetailTagChipProps {
  readonly item: ClassifiedDetailTag;
  readonly isSelected: () => boolean;
  readonly displayMode: () => TagDisplayMode;
  readonly onPress?: (item: ClassifiedDetailTag) => void;
}

export function DetailTagChip(props: DetailTagChipProps) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const item = props.item;
  const isFav = item.kind === "favorite";
  const isBlocked = item.kind === "blocked";
  const label = () => resolveTagDisplayLabel(item, props.displayMode());

  const bg = () => {
    if (isFav) return c().tertiaryContainer;
    if (isBlocked)
      return props.isSelected() ? c().error : c().surfaceContainerHighest;
    return props.isSelected()
      ? c().primaryContainer
      : c().surfaceContainerHigh;
  };
  const fg = () => {
    if (isFav) return c().onTertiaryContainer;
    if (isBlocked) return props.isSelected() ? c().onError : c().error;
    return props.isSelected()
      ? c().onPrimaryContainer
      : c().onSurfaceVariant;
  };
  const borderColor = () => {
    if (isFav)
      return props.isSelected() ? c().onTertiaryContainer : c().tertiary;
    if (isBlocked) return c().error;
    return props.isSelected() ? c().primary : c().outlineVariant;
  };
  const radius = () => {
    if (isFav) return props.isSelected() ? 12 : 18;
    if (isBlocked) return props.isSelected() ? 3 : 5;
    return props.isSelected() ? 6 : 8;
  };
  const showOrigin = () => props.displayMode() === "translated" && !!item.translatedName && !!item.origin;
  const originIcon = () => item.origin === "dictionary" ? MENU_BOOK : item.origin === "official" ? VERIFIED
    : item.provider === "google" ? LANGUAGE : item.provider === "index_translate" ? AUTO_AWESOME
    : item.provider === "local_model" ? MEMORY : item.provider === "apple" ? TRANSLATE : CLOUD_QUEUE;
  const chipA11yLabel = () => {
    const groupText = tr(`detail.tag_group_${item.category}`);
    const source = item.origin === "engine" ? "routeEngine" : item.origin;
    const base = `${label()} (${groupText})` + (showOrigin()
      ? " · "+tr("detail.translation."+source)+(item.provider ? " · "+item.provider : "") : "");
    return props.isSelected()
      ? `${base}, ${tr("detail.tags_selected_count", { count: 1 })}`
      : base;
  };

  return (
    <View
      testID={`detail-tag-chip-${item.key}`}
      accessibilityLabel={chipA11yLabel()}
      accessibilityState={{ selected: props.isSelected() }}
      onPress={props.onPress ? () => props.onPress!(item) : undefined}
      style={{ cursor: "pointer",
        flexDirection: "row",
        alignItems: "center",
        columnGap: 4,
        paddingHorizontal: 11,
        paddingVertical: 6,
        borderRadius: radius(),
        backgroundColor: bg(),
        borderWidth: props.isSelected() ? 2 : 1,
        borderColor: borderColor(),
      }}
    >
      <VenireGlyph
        name={isFav ? "heart" : isBlocked ? "block" : "tag"}
        size={12}
        color={fg}
      />
      <Text
        style={{
          fontSize: 12,
          fontWeight: isFav || props.isSelected() ? "700" : "600",
          color: fg(),
        }}
      >
        {label()}
      </Text>
      {showOrigin() ? <Icon source={originIcon()} color="onSurfaceVariant" size={13}/> : null}
      {props.isSelected() ? (
        <VenireGlyph name="check" size={12} color={fg} />
      ) : null}
    </View>
  );
}

export interface DetailTagCopyToastProps {
  readonly copiedHint: string;
  readonly onDismiss: () => void;
}

export function DetailTagCopyToast(props: DetailTagCopyToastProps) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;

  return (
    <View
      testID="detail-tags-copy-toast"
      style={{
        alignSelf: "flex-start",
        flexDirection: "row",
        alignItems: "center",
        columnGap: 6,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 999,
        backgroundColor: c().secondaryContainer,
        borderWidth: 1,
        borderColor: c().outlineVariant,
      }}
    >
      <VenireGlyph
        name="check"
        size={13}
        color={() => c().onSecondaryContainer}
      />
      <Text
        style={{
          fontSize: 12,
          fontWeight: "600",
          color: c().onSecondaryContainer,
        }}
      >
        {props.copiedHint.startsWith(tr("detail.tag_copied_prefix")) ||
        props.copiedHint.startsWith("Copied")
          ? props.copiedHint
          : tr("detail.tag_copied_toast", { tag: props.copiedHint })}
      </Text>
      <IconButton
        accessibilityLabel={tr("detail.dismiss_hint")}
        onPress={props.onDismiss}
      >
        <VenireGlyph
          name="close"
          size={12}
          color={() => c().onSecondaryContainer}
        />
      </IconButton>
    </View>
  );
}

export interface DetailTagGroupSectionCardProps {
  readonly section: DetailTagGroupSection;
  readonly isCollapsed: () => boolean;
  readonly selectedSet: () => ReadonlySet<string>;
  readonly displayMode: () => TagDisplayMode;
  readonly onToggleCollapse: (category: TagGroupCategory) => void;
  readonly onPressChip: (item: ClassifiedDetailTag) => void;
  readonly renderChip?: (item: ClassifiedDetailTag) => import("nsh").JSX.Element;
}

export function DetailTagGroupSectionCard(
  props: DetailTagGroupSectionCardProps,
) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const sec = props.section;

  return (
    <View
      style={{
        rowGap: 6,
        paddingHorizontal: 10,
        paddingVertical: 8,
        borderRadius: 14,
        backgroundColor: c().surfaceContainer,
        borderWidth: 1,
        borderColor: c().outlineVariant,
      }}
    >
      <View
        testID={`detail-tag-group-header-${sec.category}`}
        accessibilityLabel={`${tr(`detail.tag_group_${sec.category}`)} ${sec.items.length}, ${props.isCollapsed() ? tr("common.expand") : tr("common.collapse")}`}
        accessibilityState={{ expanded: !props.isCollapsed() }}
        onPress={() => props.onToggleCollapse(sec.category)}
        style={{ cursor: "pointer",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 6,
          paddingVertical: 2,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            columnGap: 6,
          }}
        >
          <VenireGlyph
            name={categoryIconName(sec.category)}
            size={14}
            color={() => c().primary}
          />
          <Text
            style={{
              fontSize: 12.5,
              fontWeight: "700",
              color: c().primary,
            }}
          >
            {tr(`detail.tag_group_${sec.category}`)}
          </Text>
          <View
            style={{
              paddingHorizontal: 6,
              paddingVertical: 1,
              borderRadius: 999,
              backgroundColor: c().surfaceContainerHigh,
            }}
          >
            <Text
              style={{
                fontSize: 11,
                fontWeight: "600",
                color: c().onSurfaceVariant,
              }}
            >
              {`${sec.items.length}`}
            </Text>
          </View>
        </View>
        <VenireGlyph
          name={props.isCollapsed() ? "chevronDown" : "chevronUp"}
          size={14}
          color={() => c().onSurfaceVariant}
        />
      </View>
      {!props.isCollapsed() ? (
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            gap: 6,
          }}
        >
          {sec.items.map((item) =>
            props.renderChip ? (
              props.renderChip(item)
            ) : (
              <DetailTagChip
                item={item}
                isSelected={() => props.selectedSet().has(item.key)}
                displayMode={props.displayMode}
                onPress={props.onPressChip}
              />
            ),
          )}
        </View>
      ) : null}
    </View>
  );
}

export interface DetailTagSelectionBarProps {
  readonly selectedCount: number;
  readonly feedback: string | null;
  readonly onClear: () => void;
  readonly onBatchSearch?: () => void;
  readonly onBatchFavorite?: () => void;
  readonly onBatchMute?: () => void;
  readonly onBatchCopy?: () => void;
}

export function DetailTagSelectionBar(props: DetailTagSelectionBarProps) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;

  return (
    <View
      testID="detail-tags-selection-bar"
      style={{
        rowGap: 8,
        paddingTop: 8,
        borderTopWidth: 1,
        borderTopColor: c().outlineVariant,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 8,
        }}
      >
        <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>
          {props.feedback
            ? tr("detail.tags_selected_with_feedback", {
                count: props.selectedCount,
                feedback: props.feedback,
              })
            : tr("detail.tags_selected_count", { count: props.selectedCount })}
        </Text>
        <Button
          testID="detail-tags-clear-btn"
          variant="text"
          size="small"
          label={tr("common.clear")}
          onPress={props.onClear}
        />
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {props.onBatchSearch ? (
        <Button
          variant="filled"
          size="small"
          label={tr("detail.batch_merge_search")}
          onPress={props.onBatchSearch}
        />
        ) : null}
        {props.onBatchFavorite ? (
        <Button
          variant="tonal"
          size="small"
          label={tr("detail.batch_favorite")}
          onPress={props.onBatchFavorite}
        />
        ) : null}
        {props.onBatchMute ? (
        <Button
          variant="outlined"
          size="small"
          label={tr("detail.batch_mute")}
          onPress={props.onBatchMute}
        />
        ) : null}
        {props.onBatchCopy ? (
        <Button
          variant="text"
          size="small"
          label={tr("detail.batch_copy")}
          onPress={props.onBatchCopy}
        />
        ) : null}
      </View>
    </View>
  );
}
