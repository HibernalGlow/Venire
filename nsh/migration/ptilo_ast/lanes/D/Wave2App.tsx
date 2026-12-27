import {
  colorScheme,
  keymap,
  mount,
  Scroll,
  setColorScheme,
  signal,
  Text,
  View,
} from "nsh";
import { getDetailScheme } from "../../../../packages/venire-ui/src/components/detail/detail_tokens";
import {
  PtiloSearchBarWidgetCardAdapter,
  PtiloSearchFavoriteTagsCardAdapter,
  PtiloSearchPresetCardAdapter,
  type PtiloActiveFilterChipItem,
  type PtiloSearchPresetItem,
} from "../../../../packages/venire-ui/src/components/search_workspace/PtiloSearchBoardAdapters";
import type { PtiloSearchModeIndex } from "../../../../packages/venire-ui/src/components/search_workspace/PtiloSearchSmartRouter";
import { PtiloSearchSourceScopeSheetAdapter } from "../../../../packages/venire-ui/src/components/search_workspace/PtiloSearchSourceScopeSheetAdapter";
import {
  PTILO_SEARCH_SOURCES,
  type PtiloMediaLensId,
  type PtiloSearchSourceId,
  type PtiloSearchTypeId,
} from "../../../../packages/venire-ui/src/components/search_workspace/search_tokens";

const FIXED_NOW = new Date(2026, 11, 27, 21, 0, 0);
const EXTERNAL_SOURCES = PTILO_SEARCH_SOURCES.filter(
  (s) => s.id !== "pixiv" && s.id !== "all_prisma",
);

const INITIAL_PRESETS: readonly PtiloSearchPresetItem[] = [
  {
    id: "p1",
    name: "狼嵜光（メダリスト）",
    query: "狼嵜光",
    providerIds: ["pixiv"],
    unreadNewCount: 3,
    collectedCount: 2834,
    autoCheckEnabled: true,
    effectiveTimelineAt: new Date(2026, 11, 27, 19, 10, 0).getTime(),
    categories: ["character"],
  },
  {
    id: "p2",
    name: "苏（终末地）",
    query: "终末地",
    providerIds: ["pixiv"],
    unreadNewCount: 0,
    collectedCount: 1665,
    autoCheckEnabled: false,
    effectiveTimelineAt: new Date(2026, 11, 26, 11, 30, 0).getTime(),
    categories: ["game"],
  },
  {
    id: "p3",
    name: "blue_eyes",
    query: "blue_eyes",
    providerIds: ["danbooru"],
    unreadNewCount: 2,
    collectedCount: 412,
    autoCheckEnabled: true,
    effectiveTimelineAt: new Date(2026, 11, 23, 15, 0, 0).getTime(),
    categories: ["general"],
  },
];

const FAV_CATS: Record<string, readonly string[]> = {
  "阿慈谷日富美": ["character"],
  "蔚蓝档案": ["game"],
  "原创风景": [],
};

function Wave2App() {
  setColorScheme("dark");
  const dark = signal(true);
  const query = signal("狼嵜光");
  const searchType = signal<PtiloSearchTypeId>("smart");
  const searchMode = signal<PtiloSearchModeIndex>(0);
  const activeFilters = signal<readonly PtiloActiveFilterChipItem[]>([
    { dimKey: "sort", label: "最新" },
    { dimKey: "bookmarks", label: "300+ 收藏" },
  ]);
  const presets = signal<readonly PtiloSearchPresetItem[]>(INITIAL_PRESETS);
  const activePresetId = signal<string | null>("p1");
  const canOverwrite = signal(true);
  const favTags = signal<readonly string[]>(["阿慈谷日富美", "蔚蓝档案", "原创风景"]);

  const sourceId = signal<PtiloSearchSourceId>("pixiv");
  const mediaLens = signal<PtiloMediaLensId>("all");
  const hasExternal = signal(true);
  const showMediaFilter = signal(true);
  const showLocalPools = signal(true);

  const openFilterCount = signal(0);
  const clearedDims = signal("none");
  const presetActionLog = signal("none");
  const favTagLog = signal("none");
  const sheetLog = signal("none");

  const scheme = () => getDetailScheme(colorScheme() === "dark", "calm_m3e");

  keymap.bind({
    t: () => {
      const next = !dark();
      dark.set(next);
      setColorScheme(next ? "dark" : "light");
    },
    o: () => canOverwrite.set(!canOverwrite()),
    p: () => presets.set([]),
    f: () => favTags.set([]),
    x: () => hasExternal.set(!hasExternal()),
    m: () => showMediaFilter.set(!showMediaFilter()),
    l: () => showLocalPools.set(!showLocalPools()),
  });

  return (
    <Scroll style={{ flex: 1, backgroundColor: scheme().surface }}>
      <View style={{ padding: 16, rowGap: 14 }}>
        <Text testID="w2-open-filter">{String(openFilterCount())}</Text>
        <Text testID="w2-cleared-dims">{clearedDims()}</Text>
        <Text testID="w2-preset-action">{presetActionLog()}</Text>
        <Text testID="w2-fav-tag">{favTagLog()}</Text>
        <Text testID="w2-sheet-log">{sheetLog()}</Text>
        <Text testID="w2-source">{sourceId()}</Text>
        <Text testID="w2-lens">{mediaLens()}</Text>

        <PtiloSearchBarWidgetCardAdapter
          scheme={scheme}
          searchMode={searchMode}
          onSearchModeChange={(m) => searchMode.set(m)}
          activeFilterChips={activeFilters}
          onOpenFilter={() => openFilterCount.set(openFilterCount() + 1)}
          onClearFilterDimension={(dim) => {
            clearedDims.set(dim);
            activeFilters.set(activeFilters().filter((f) => f.dimKey !== dim));
          }}
          searchBarProps={{
            query,
            onDraftChanged: (v) => query.set(v),
            onClear: () => query.set(""),
            onSubmit: () => {},
            searchType,
            onSelectSearchType: (t) => searchType.set(t),
            searchMode,
            isDark: dark,
            themeMode: () => "calm_m3e",
            chips: () => [],
          }}
        />

        <PtiloSearchPresetCardAdapter
          presets={presets}
          activePresetId={activePresetId}
          canOverwrite={canOverwrite}
          scheme={scheme}
          now={() => FIXED_NOW}
          siteLabelOf={(id) => (id === "danbooru" ? "Danbooru" : id === "pixiv" ? "Pixiv" : id)}
          onApplyPreset={(preset, site) => {
            activePresetId.set(preset.id);
            presetActionLog.set(`apply:${preset.id}:${site}`);
          }}
          onOverwritePreset={(preset) => presetActionLog.set(`overwrite:${preset.id}`)}
          onEditPreset={(preset) => presetActionLog.set(`edit:${preset.id}`)}
          onToggleAutoCheck={(id) => {
            presetActionLog.set(`autocheck:${id}`);
            presets.set(
              presets().map((p) =>
                p.id === id ? { ...p, autoCheckEnabled: !p.autoCheckEnabled } : p,
              ),
            );
          }}
          onDeletePreset={(id) => {
            presetActionLog.set(`delete:${id}`);
            presets.set(presets().filter((p) => p.id !== id));
          }}
          onInspectTag={(term) => presetActionLog.set(`inspect:${term}`)}
        />

        <PtiloSearchFavoriteTagsCardAdapter
          tags={favTags}
          categoriesOf={(tag) => FAV_CATS[tag] ?? []}
          scheme={scheme}
          onSearchTag={(tag) => favTagLog.set(tag)}
        />

        <PtiloSearchSourceScopeSheetAdapter
          activeSourceId={sourceId}
          onSelectSource={(s) => sourceId.set(s)}
          activeMediaLens={mediaLens}
          onSelectMediaLens={(l) => mediaLens.set(l)}
          externalSources={() => EXTERNAL_SOURCES}
          hasExternal={hasExternal}
          showMediaFilter={showMediaFilter}
          scheme={scheme}
          onDismiss={() => sheetLog.set("dismissed")}
          onOpenLocalPools={
            showLocalPools()
              ? () => sheetLog.set(`${sheetLog()}->local_pools`)
              : undefined
          }
          onOpenVisibilitySettings={() =>
            sheetLog.set(`${sheetLog()}->visibility`)
          }
          onOpenTagWorkspace={() =>
            sheetLog.set(`${sheetLog()}->tag_workspace`)
          }
          onOpenSubscriptions={() =>
            sheetLog.set(`${sheetLog()}->subscriptions`)
          }
        />
      </View>
    </Scroll>
  );
}

mount(Wave2App);
