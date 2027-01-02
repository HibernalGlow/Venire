// vendor/ptilo/flutter/lib/features/detail/ptilo_detail_bento_sections.dart
// vendor/ptilo/flutter/lib/features/detail/ptilo_tag_category_badges.dart
import { Clipboard, Text, View, signal, computed } from "nsh";
import { tr } from "../../i18n/nsh_i18n";
import { PtiloDetailTagCategoryAutoPack, type PlanTagLayout } from "./ptilo_detail_tag_auto_pack";
import { Badge } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { VenireDetailMiniPill } from "./VenireDetailBentoSurface";
import {
  VenireTagActionMenu,
  type PtiloTagActionMenuItemSpec,
} from "../dialogs/ptilo_tag_action_menu";
import {
  DetailTagChip, resolveTagDisplayLabel, tagSectionLabel, type DetailTagGroupSection,
  TAG_GROUP_LABELS,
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

export type DetailTagProjection = {
  flat: {token?:string;index:number;key:string;category:TagGroupCategory;kind:ClassifiedDetailTag["kind"]}[];
  sections: {token?:string;category:TagGroupCategory;indices:number[]}[];
};
export interface PtiloDetailTagGroupsProps {
  readonly planTagLayout?: PlanTagLayout;
  readonly tagProjection?: () => DetailTagProjection | undefined;
  readonly title?: string;
  readonly tags: readonly (string | DetailTagInput)[];
  readonly siteId?: string;
  readonly favoriteTags?: readonly string[] | ReadonlySet<string>;
  readonly mutedTags?: readonly string[] | ReadonlySet<string>;
  readonly displayMode?: TagDisplayMode;
  readonly languageLocked?: boolean;
  readonly groupByCategory?: boolean;
  readonly initialCollapsed?: boolean;
  readonly multiSelectMode?: boolean;
  readonly selectedTags?: ReadonlySet<string> | readonly string[];
  readonly copiedTagHint?: string | null;
  readonly buildCopyUrl?: (cleanTag: string, siteId?: string) => string | null;
  readonly customTagMenuItems?: (
    tag: ClassifiedDetailTag,
  ) => readonly PtiloTagActionMenuItemSpec[];
  readonly extraTagMenuItems?: (
    tag: ClassifiedDetailTag,
  ) => readonly PtiloTagActionMenuItemSpec[];
  readonly onDisplayModeChange?: (mode: TagDisplayMode) => void;
  readonly onSelectedTagsChange?: (keys: string[]) => void;
  readonly onTapTag?: (tag: ClassifiedDetailTag) => void;
  readonly onInspectTagMeaning?: (tag: string) => void;
  readonly onToggleFavoriteTag?: (tag: string) => void;
  readonly onToggleMuteTag?: (tag: string) => void;
  readonly onSearchTagFromMenu?: (tag: string) => void;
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
  const localGrouped = signal<boolean | undefined>(undefined);
  const localCardCollapsed = signal<boolean>(props.initialCollapsed ?? false);
  const localMultiSelect = signal<boolean>(props.multiSelectMode ?? false);
  const localCollapsedGroups = signal<ReadonlySet<string>>(
    new Set<string>(),
  );
  const localSelected = signal<ReadonlySet<string>>(
    new Set(props.selectedTags ?? []),
  );
  const localCopiedTag = signal<string | null>(props.copiedTagHint ?? null);
  const localFeedback = signal<string | null>(null);

  const displayMode = () => props.displayMode ?? localDisplayMode();
  const grouped = () => localGrouped() ?? props.groupByCategory ?? false;
  const multiSelectActive = () =>
    props.multiSelectMode !== undefined
      ? props.multiSelectMode
      : localMultiSelect();
  const selectedSet = computed(():ReadonlySet<string> =>
    props.selectedTags ? new Set(props.selectedTags) : localSelected());
  const copiedHint = () =>
    props.copiedTagHint !== undefined ? props.copiedTagHint : localCopiedTag();

  const projected = computed(() => {
    const result = props.tagProjection?.();
    if (!result || result.flat.some(e => !props.tags[e.index])) {
      const sections = groupDetailTags(props.tags, props.favoriteTags, props.mutedTags);
      return {sections, flat:sections.flatMap(s => s.items)};
    }
    const flat: ClassifiedDetailTag[] = result.flat.map(({index,...roles}) => {
      const item = props.tags[index];
      return {...(typeof item === "string" ? {name:item} : item),...roles};
    });
    return {flat, sections:result.sections.map(({token,category,indices}) => ({
      token,category,label:tagSectionLabel(token,category),items:indices.map(i=>flat[i]),
    }))};
  });
  const sections = (): readonly DetailTagGroupSection[] => projected().sections;
  const packed = computed(() => sections().map(sec => ({
    token:sec.token ?? sec.category, headerLabel:tagSectionLabel(sec.token,sec.category),
    count:sec.items.length, collapsed:localCollapsedGroups().has(sec.token ?? sec.category),
    labels:sec.items.map(item => resolveTagDisplayLabel(item,displayMode())),
    origins:sec.items.map(item => displayMode() === "translated" && !!item.translatedName && !!item.origin),
  })));
  const flatItems = () => projected().flat;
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
    if (props.selectedTags && !props.onSelectedTagsChange) { localFeedback.set(null); return; }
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

  const handleToggleMultiSelect = () => {
    const next = !localMultiSelect();
    localMultiSelect.set(next);
    if (!next) {
      handleClear();
    }
  };

  const handleCopyTag = (item: ClassifiedDetailTag) => {
    const text = item.name;
    localCopiedTag.set(text);
    props.onCopyTag?.(text);
  };

  const handleSelectTagFromMenuOrMulti = (item: ClassifiedDetailTag) => {
    if (!multiSelectActive()) {
      localMultiSelect.set(true);
    }
    handleToggleTagSelection(item);
    props.onTapTag?.(item);
  };

  const handleToggleGroup = (category: string) => {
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
    const query = names.join(" ");
    localMultiSelect.set(false);
    handleClear();
    (props.onBatchSearch ?? props.onSearchTagFromMenu)?.(query);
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

  const renderTagWithMenu = (item: ClassifiedDetailTag) => (
    <VenireTagActionMenu
      tag={item.name}
      zhLabel={item.translatedName}
      siteId={props.siteId}
      isFavorite={item.kind === "favorite"}
      isMuted={item.kind === "blocked"}
      isSelected={selectedSet().has(item.key)}
      multiSelectMode={multiSelectActive()}
      openMenuOnTap={true}
      onTapDirect={props.onSearchTagFromMenu}
      buildCopyUrl={props.buildCopyUrl}
      items={props.customTagMenuItems?.(item)}
      extraItems={props.extraTagMenuItems?.(item)}
      onInspectMeaning={props.onInspectTagMeaning}
      onToggleFavorite={props.onToggleFavoriteTag}
      onToggleMute={props.onToggleMuteTag}
      onSearchTag={props.onSearchTagFromMenu}
      onToggleSelection={() => handleSelectTagFromMenuOrMulti(item)}
      onCopyTag={() => handleCopyTag(item)}
      onCopiedFeedback={(msg) => localCopiedTag.set(msg)}
    >
      <DetailTagChip
        selectable={multiSelectActive()} item={item}
        isSelected={() => selectedSet().has(item.key)}
        displayMode={displayMode}
      />
    </VenireTagActionMenu>
  );

  return (
    <View testID="ptilo-detail-tag-groups" style={{rowGap:10,minWidth:0}}>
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
            <VenireDetailMiniPill
              testID="detail-tags-multiselect-toggle"
              label={multiSelectActive() ? tr("detail.done") : tr("detail.multi_select")}
              highlighted={multiSelectActive}
              isDark={() => themeState().isDark}
              onPress={handleToggleMultiSelect}
            />
            {!props.languageLocked && (props.displayMode !== undefined || props.onDisplayModeChange !== undefined) ? (
              <VenireDetailMiniPill
                testID="detail-tags-lang-toggle"
                label={
                  displayMode() === "translated"
                    ? tr("detail.tag_mode_translated")
                    : tr("detail.tag_mode_original")
                }
                highlighted={() => displayMode() === "translated"}
                isDark={() => themeState().isDark}
                onPress={handleToggleDisplayMode}
              />
            ) : null}
            <VenireDetailMiniPill
              testID="detail-tags-group-toggle"
              label={
                grouped()
                  ? tr("detail.tag_view_grouped")
                  : tr("detail.tag_view_flat")
              }
              highlighted={grouped}
              isDark={() => themeState().isDark}
              onPress={() => localGrouped.set(!grouped())}
            />
            <VenireDetailMiniPill
              testID="detail-tags-collapse-toggle"
              label={
                localCardCollapsed()
                  ? tr("detail.expand")
                  : tr("detail.collapse")
              }
              trailingIcon={localCardCollapsed() ? "chevronDown" : "chevronUp"}
              highlighted={() => !localCardCollapsed()}
              isDark={() => themeState().isDark}
              onPress={() => localCardCollapsed.set(!localCardCollapsed())}
            />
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
            <PtiloDetailTagCategoryAutoPack plan={props.planTagLayout}
              sections={packed()} selectable={multiSelectActive()}
              renderSection={i => {
                const section = sections()[i];
                return <DetailTagGroupSectionCard
                  section={section}
                  isCollapsed={() => localCollapsedGroups().has(section.token ?? section.category)}
                  selectedSet={selectedSet} displayMode={displayMode}
                  onToggleCollapse={handleToggleGroup}
                  onPressChip={handleSelectTagFromMenuOrMulti}
                  renderChip={renderTagWithMenu}
                />;
              }}/>
          ) : (
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {flatItems().map((item) => renderTagWithMenu(item))}
            </View>
          )
        ) : null}

        {/* Selection status & batch actions + clear button */}
        {multiSelectActive() || selectedCount() > 0 ? (
          <DetailTagSelectionBar
            selectedCount={selectedCount()}
            feedback={localFeedback()}
            onClear={handleClear}
            onBatchSearch={
              props.onBatchSearch || props.onSearchTagFromMenu
                ? handleBatchSearch
                : undefined
            }
            onBatchFavorite={props.onBatchFavorite ? handleBatchFavorite : undefined}
            onBatchMute={props.onBatchMute ? handleBatchMute : undefined}
            onBatchCopy={handleBatchCopy}
          />
        ) : null}
    </View>
  );
}
