// vendor/ptilo/flutter/lib/features/detail/ptilo_detail_bento_sections.dart
// vendor/ptilo/flutter/lib/features/detail/ptilo_tag_category_badges.dart
import { Clipboard, Text, View, signal } from "nsh";
import { tr } from "../../i18n/nsh_i18n";
import { Badge, Button, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  DetailTagChip,
  DetailTagCopyToast,
  DetailTagGroupSectionCard,
  DetailTagSelectionBar,
  groupDetailTags,
  toggleGroupCollapsed,
  toggleSelectedTag,
  type ClassifiedDetailTag,
  type DetailTagInput,
  type TagDisplayMode,
  type TagGroupCategory,
} from "./PtiloDetailTagGroupsParts";

export {
  TAG_GROUP_LABELS,
  TAG_GROUP_ORDER,
  classifyTagCategory,
  cleanTagText,
  groupDetailTags,
  normalizeTagKey,
  resolveTagDisplayLabel,
  toggleGroupCollapsed,
  toggleSelectedTag,
} from "./PtiloDetailTagGroupsParts";

export type {
  ClassifiedDetailTag,
  DetailTagGroupSection,
  DetailTagInput,
  TagDisplayMode,
  TagGroupCategory,
  TagHighlightKind,
} from "./PtiloDetailTagGroupsParts";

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
    if (props.onCopyTag) handleCopyTag(item);
    props.onTapTag?.(item);
  };

  const handleToggleGroup = (category: TagGroupCategory) => {
    localCollapsedGroups.set(
      toggleGroupCollapsed(localCollapsedGroups(), category),
    );
  };

  const handleBatchCopy = async () => {
    const names = selectedNames();
    if (names.length === 0) return;
    const text = names.join("\n");
    if (!props.onBatchCopy && !props.onCopyTag) {
      const status = await Clipboard.writeText(text).catch(() => "failed");
      if (status !== "written") {
        localFeedback.set(status === "failed" ? tr("detail.copy_failed") : null);
        return;
      }
    }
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
    localFeedback.set(
      tr("detail.batch_favorited_count", { count: names.length }),
    );
    props.onBatchFavorite?.(names);
  };

  const handleBatchMute = () => {
    const names = selectedNames();
    if (names.length === 0) return;
    localFeedback.set(tr("detail.batch_muted_count", { count: names.length }));
    props.onBatchMute?.(names);
  };

  return (
    <Card
      variant="filled"
      radius={20}
      containerColor="surfaceContainerLow"
      style={{ backgroundColor: c().surfaceContainerLow }}
    >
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
          <View
            style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}
          >
            <Text
              style={{ fontSize: 15, fontWeight: "700", color: c().onSurface }}
            >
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
                selectedCount() > 0
                  ? "primaryContainer"
                  : "surfaceContainerHigh"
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
                label={
                  displayMode() === "translated"
                    ? tr("detail.tag_mode_translated")
                    : tr("detail.tag_mode_original")
                }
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
                label={
                  grouped()
                    ? tr("detail.tag_view_grouped")
                    : tr("detail.tag_view_flat")
                }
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
                label={
                  localCardCollapsed()
                    ? tr("common.expand")
                    : tr("common.collapse")
                }
                onPress={() => localCardCollapsed.set(!localCardCollapsed())}
              />
            </View>
          </View>
        </View>

        {/* Copy bubble toast hint */}
        {copiedHint() ? (
          <DetailTagCopyToast
            copiedHint={copiedHint()!}
            onDismiss={() => localCopiedTag.set(null)}
          />
        ) : null}

        {/* Body */}
        {!localCardCollapsed() ? (
          grouped() ? (
            <View style={{ rowGap: 10 }}>
              {sections().map((sec) => (
                <DetailTagGroupSectionCard
                  section={sec}
                  isCollapsed={() => localCollapsedGroups().has(sec.category)}
                  selectedSet={selectedSet}
                  displayMode={displayMode}
                  onToggleCollapse={handleToggleGroup}
                  onPressChip={handleChipPress}
                />
              ))}
            </View>
          ) : (
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {flatItems().map((item) => (
                <DetailTagChip
                  item={item}
                  isSelected={() => selectedSet().has(item.key)}
                  displayMode={displayMode}
                  onPress={handleChipPress}
                />
              ))}
            </View>
          )
        ) : null}

        {/* Selection status & batch actions + clear button */}
        {selectedCount() > 0 ? (
          <DetailTagSelectionBar
            selectedCount={selectedCount()}
            feedback={localFeedback()}
            onClear={handleClear}
            onBatchSearch={props.onBatchSearch ? handleBatchSearch : undefined}
            onBatchFavorite={props.onBatchFavorite ? handleBatchFavorite : undefined}
            onBatchMute={props.onBatchMute ? handleBatchMute : undefined}
            onBatchCopy={handleBatchCopy}
          />
        ) : null}
      </View>
    </Card>
  );
}
