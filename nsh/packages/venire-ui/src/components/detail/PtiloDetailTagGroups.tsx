// vendor/ptilo/flutter/lib/features/detail/ptilo_detail_bento_sections.dart
// vendor/ptilo/flutter/lib/features/detail/ptilo_tag_category_badges.dart
import { Text, View, signal } from "nsh";
import { tr } from "../../i18n/nsh_i18n";
import { Badge, Button, Card, IconButton } from "nsh-m3";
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
}

export interface ClassifiedDetailTag {
  readonly key: string;
  readonly name: string;
  readonly translatedName?: string;
  readonly category: TagGroupCategory;
  readonly kind: TagHighlightKind;
  readonly origin?: string;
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

export interface PtiloDetailTagGroupsProps {
  readonly title?: string;
  readonly tags: readonly (string | DetailTagInput)[];
  readonly favoriteTags?: readonly string[] | ReadonlySet<string>;
  readonly mutedTags?: readonly string[] | ReadonlySet<string>;
  readonly displayMode?: TagDisplayMode;
  readonly groupByCategory?: boolean;
  readonly initialCollapsed?: boolean;
  readonly selectedTags?: ReadonlySet<string> | readonly string[];
  readonly copiedTagHint?: string | null;
  readonly onDisplayModeChange?: (mode: TagDisplayMode) => void;
  readonly onSelectedTagsChange?: (keys: string[]) => void;
  readonly onTapTag?: (tag: ClassifiedDetailTag) => void;
  readonly onCopyTag?: (tagText: string) => void;
  readonly onBatchSearch?: (query: string) => void;
  readonly onBatchFavorite?: (tags: string[]) => void;
  readonly onBatchMute?: (tags: string[]) => void;
  readonly onBatchCopy?: (copyText: string) => void;
  readonly onClearSelection?: () => void;
}

function categoryIconName(category: TagGroupCategory): VenireGlyphName {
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

export function PtiloDetailTagGroups(props: PtiloDetailTagGroupsProps) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;

  const localDisplayMode = signal<TagDisplayMode>(
    props.displayMode ?? "translated",
  );
  const localGrouped = signal<boolean>(props.groupByCategory ?? true);
  const localCardCollapsed = signal<boolean>(props.initialCollapsed ?? false);
  const localCollapsedGroups = signal<ReadonlySet<TagGroupCategory>>(
    new Set<TagGroupCategory>(),
  );
  const localSelected = signal<ReadonlySet<string>>(
    new Set(props.selectedTags ?? []),
  );
  const localCopiedTag = signal<string | null>(props.copiedTagHint ?? null);
  const localFeedback = signal<string | null>(null);

  const displayMode = () => props.displayMode ?? localDisplayMode();
  const grouped = () => localGrouped();
  const selectedSet = (): ReadonlySet<string> =>
    props.selectedTags ? new Set(props.selectedTags) : localSelected();
  const copiedHint = () =>
    props.copiedTagHint !== undefined ? props.copiedTagHint : localCopiedTag();

  const sections = () =>
    groupDetailTags(props.tags, props.favoriteTags, props.mutedTags);
  const flatItems = () => sections().flatMap((s) => s.items);
  const selectedCount = () => selectedSet().size;
  const totalCount = () => flatItems().length;

  const selectedNames = () =>
    flatItems()
      .filter((item) => selectedSet().has(item.key))
      .map((item) => item.name);

  const handleToggleDisplayMode = () => {
    const next: TagDisplayMode =
      displayMode() === "translated" ? "original" : "translated";
    localDisplayMode.set(next);
    props.onDisplayModeChange?.(next);
  };

  const handleToggleTagSelection = (item: ClassifiedDetailTag) => {
    const next = toggleSelectedTag(selectedSet(), item.name);
    localSelected.set(next);
    localFeedback.set(null);
    props.onSelectedTagsChange?.(Array.from(next));
  };

  const handleClear = () => {
    localSelected.set(new Set<string>());
    localFeedback.set(null);
    localCopiedTag.set(null);
    props.onSelectedTagsChange?.([]);
    props.onClearSelection?.();
  };

  const handleCopyTag = (item: ClassifiedDetailTag) => {
    const text = item.name;
    localCopiedTag.set(text);
    props.onCopyTag?.(text);
  };

  const handleChipPress = (item: ClassifiedDetailTag) => {
    handleToggleTagSelection(item);
    handleCopyTag(item);
    props.onTapTag?.(item);
  };

  const handleBatchCopy = () => {
    const names = selectedNames();
    if (names.length === 0) return;
    const text = names.join("\n");
    localCopiedTag.set(tr("detail.tags_copied_count", { count: names.length }));
    localFeedback.set(tr("detail.batch_copied_count", { count: names.length }));
    props.onBatchCopy?.(text);
    props.onCopyTag?.(text);
  };

  const handleBatchSearch = () => {
    const names = selectedNames();
    if (names.length === 0) return;
    props.onBatchSearch?.(names.join(" "));
  };

  const handleBatchFavorite = () => {
    const names = selectedNames();
    if (names.length === 0) return;
    localFeedback.set(tr("detail.batch_favorited_count", { count: names.length }));
    props.onBatchFavorite?.(names);
  };

  const handleBatchMute = () => {
    const names = selectedNames();
    if (names.length === 0) return;
    localFeedback.set(tr("detail.batch_muted_count", { count: names.length }));
    props.onBatchMute?.(names);
  };

  const renderChip = (item: ClassifiedDetailTag) => {
    const isSelected = () => selectedSet().has(item.key);
    const isFav = item.kind === "favorite";
    const isBlocked = item.kind === "blocked";
    const label = () => resolveTagDisplayLabel(item, displayMode());

    const bg = () => {
      if (isFav) return c().tertiaryContainer;
      if (isBlocked) return isSelected() ? c().error : c().surfaceContainerHighest;
      return isSelected() ? c().primaryContainer : c().surfaceContainerHigh;
    };
    const fg = () => {
      if (isFav) return c().onTertiaryContainer;
      if (isBlocked) return isSelected() ? c().onError : c().error;
      return isSelected() ? c().onPrimaryContainer : c().onSurfaceVariant;
    };
    const borderColor = () => {
      if (isFav) return isSelected() ? c().onTertiaryContainer : c().tertiary;
      if (isBlocked) return c().error;
      return isSelected() ? c().primary : c().outlineVariant;
    };
    const radius = () => {
      if (isFav) return isSelected() ? 12 : 18;
      if (isBlocked) return isSelected() ? 3 : 5;
      return isSelected() ? 6 : 8;
    };
    const chipA11yLabel = () => {
      const groupText = tr(`detail.tag_group_${item.category}`);
      const base = `${label()} (${groupText})`;
      return isSelected()
        ? `${base}, ${tr("detail.tags_selected_count", { count: 1 })}`
        : base;
    };

    return (
      <View
        testID={`detail-tag-chip-${item.key}`}
        role="button"
        accessibilityLabel={chipA11yLabel()}
        accessibilityState={{ selected: isSelected() }}
        onPress={() => handleChipPress(item)}
        style={{
          flexDirection: "row",
          alignItems: "center",
          columnGap: 4,
          paddingHorizontal: 11,
          paddingVertical: 6,
          borderRadius: radius(),
          backgroundColor: bg(),
          borderWidth: isSelected() ? 2 : 1,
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
            fontWeight: isFav || isSelected() ? "700" : "600",
            color: fg(),
          }}
        >
          {label()}
        </Text>
        {isSelected() ? (
          <VenireGlyph name="check" size={12} color={fg} />
        ) : null}
      </View>
    );
  };

  return (
    <Card variant="filled" radius={20} containerColor="surfaceContainerLow">
      <View testID="ptilo-detail-tag-groups" style={{ padding: 14, rowGap: 10 }}>
        {/* Header bar */}
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
            <Text style={{ fontSize: 15, fontWeight: "700", color: c().onSurface }}>
              {props.title ?? tr("detail.artwork_tags")}
            </Text>
            <Badge
              inline
              label={
                selectedCount() > 0
                  ? `${selectedCount()}/${totalCount()}`
                  : `${totalCount()}`
              }
              containerColor={
                selectedCount() > 0 ? "primaryContainer" : "surfaceContainerHigh"
              }
              contentColor={
                selectedCount() > 0 ? "onPrimaryContainer" : "onSurfaceVariant"
              }
            />
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <View
              accessibilityState={{
                selected: displayMode() === "translated",
              }}
            >
              <Button
                testID="detail-tags-lang-toggle"
                variant="tonal"
                size="small"
                label={displayMode() === "translated" ? tr("detail.tag_mode_translated") : tr("detail.tag_mode_original")}
                onPress={handleToggleDisplayMode}
              />
            </View>
            <View
              accessibilityState={{
                selected: grouped(),
              }}
            >
              <Button
                testID="detail-tags-group-toggle"
                variant={grouped() ? "filled" : "outlined"}
                size="small"
                label={grouped() ? tr("detail.tag_view_grouped") : tr("detail.tag_view_flat")}
                onPress={() => localGrouped.set(!grouped())}
              />
            </View>
            <View
              accessibilityState={{
                expanded: !localCardCollapsed(),
              }}
            >
              <Button
                testID="detail-tags-collapse-toggle"
                variant="text"
                size="small"
                label={localCardCollapsed() ? tr("common.expand") : tr("common.collapse")}
                onPress={() => localCardCollapsed.set(!localCardCollapsed())}
              />
            </View>
          </View>
        </View>

        {/* Copy bubble toast hint */}
        {copiedHint() ? (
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
              {copiedHint()!.startsWith(tr("detail.tag_copied_prefix")) || copiedHint()!.startsWith("Copied")
                ? copiedHint()!
                : tr("detail.tag_copied_toast", { tag: copiedHint()! })}
            </Text>
            <IconButton
              accessibilityLabel={tr("detail.dismiss_hint")}
              onPress={() => localCopiedTag.set(null)}
            >
              <VenireGlyph
                name="close"
                size={12}
                color={() => c().onSecondaryContainer}
              />
            </IconButton>
          </View>
        ) : null}

        {/* Body */}
        {!localCardCollapsed() ? (
          grouped() ? (
            <View style={{ rowGap: 10 }}>
              {sections().map((sec) => {
                const isCollapsed = () =>
                  localCollapsedGroups().has(sec.category);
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
                      role="button"
                      accessibilityLabel={`${tr(`detail.tag_group_${sec.category}`)} ${sec.items.length}, ${isCollapsed() ? tr("common.expand") : tr("common.collapse")}`}
                      accessibilityState={{ expanded: !isCollapsed() }}
                      onPress={() =>
                        localCollapsedGroups.set(
                          toggleGroupCollapsed(
                            localCollapsedGroups(),
                            sec.category,
                          ),
                        )
                      }
                      style={{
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
                        name={isCollapsed() ? "chevronDown" : "chevronUp"}
                        size={14}
                        color={() => c().onSurfaceVariant}
                      />
                    </View>
                    {!isCollapsed() ? (
                      <View
                        style={{
                          flexDirection: "row",
                          flexWrap: "wrap",
                          gap: 6,
                        }}
                      >
                        {sec.items.map((item) => renderChip(item))}
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>
          ) : (
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {flatItems().map((item) => renderChip(item))}
            </View>
          )
        ) : null}

        {/* Selection status & batch actions + clear button */}
        {selectedCount() > 0 ? (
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
                {localFeedback()
                  ? tr("detail.tags_selected_with_feedback", { count: selectedCount(), feedback: localFeedback()! })
                  : tr("detail.tags_selected_count", { count: selectedCount() })}
              </Text>
              <Button
                testID="detail-tags-clear-btn"
                variant="text"
                size="small"
                label={tr("common.clear")}
                onPress={handleClear}
              />
            </View>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              <Button
                variant="filled"
                size="small"
                label={tr("detail.batch_merge_search")}
                onPress={handleBatchSearch}
              />
              <Button
                variant="tonal"
                size="small"
                label={tr("detail.batch_favorite")}
                onPress={handleBatchFavorite}
              />
              <Button
                variant="outlined"
                size="small"
                label={tr("detail.batch_mute")}
                onPress={handleBatchMute}
              />
              <Button
                variant="text"
                size="small"
                label={tr("detail.batch_copy")}
                onPress={handleBatchCopy}
              />
            </View>
          </View>
        ) : null}
      </View>
    </Card>
  );
}
