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
import { PtiloSearchArtistScopeBar } from "../../../../packages/venire-ui/src/components/search_workspace/PtiloSearchArtistScopeBar.gen";
import { PtiloSearchBar } from "../../../../packages/venire-ui/src/components/search_workspace/PtiloSearchBar";
import {
  PtiloSearchModeTabs,
  PtiloSearchWarningsBanner,
} from "../../../../packages/venire-ui/src/components/search_workspace/PtiloSearchControlsAdapters";
import { PtiloSearchHistoryCardAdapter } from "../../../../packages/venire-ui/src/components/search_workspace/PtiloSearchHistoryAdapters";
import {
  resolvePtiloSmartSuggestions,
  type PtiloSearchModeIndex,
} from "../../../../packages/venire-ui/src/components/search_workspace/PtiloSearchSmartRouter";
import { PtiloSearchSourceScopeStrip } from "../../../../packages/venire-ui/src/components/search_workspace/PtiloSearchSourceScopeStrip";
import type {
  PtiloAutocompleteTag,
  PtiloMediaLensId,
  PtiloSearchSourceId,
  PtiloSearchTypeId,
  VenireThemeMode,
} from "../../../../packages/venire-ui/src/components/search_workspace/search_tokens";

const FIXED_NOW = new Date(2026, 11, 27, 21, 0, 0);
const TODAY_MS = new Date(2026, 11, 27, 19, 35, 0).getTime();
const YESTERDAY_MS = new Date(2026, 11, 26, 14, 20, 0).getTime();
const LAST7_MS = new Date(2026, 11, 23, 10, 0, 0).getTime();
const MONTH_MS = new Date(2026, 11, 5, 9, 0, 0).getTime();
const EARLIER_MS = new Date(2026, 9, 10, 8, 0, 0).getTime();

const CATEGORY_DICT: Record<string, readonly string[]> = {
  "阿慈谷日富美": ["character"],
  "魔卡少女樱": ["anime"],
  "蔚蓝档案": ["game"],
  "明日方舟：终末地": ["game"],
  "阿什莉": ["general"],
  "太阳龙树": [],
};

const DISPLAY_DICT: Record<string, string> = {
  "阿慈谷日富美": "阿慈谷日富美（蔚蓝档案）",
};

const TIMESTAMPS: Record<string, number> = {
  "阿慈谷日富美": TODAY_MS,
  "魔卡少女樱": YESTERDAY_MS,
  "蔚蓝档案": LAST7_MS,
  "明日方舟：终末地": MONTH_MS,
  "阿什莉": EARLIER_MS,
  "太阳龙树": 0,
};

const AUTOCOMPLETE_SAMPLES: readonly PtiloAutocompleteTag[] = [
  { name: "blue_archive", translatedName: "蔚蓝档案" },
  { name: "blue_eyes", translatedName: "蓝瞳" },
];

function App() {
  setColorScheme("dark");
  const isDark = signal(true);
  const themeMode = signal<VenireThemeMode>("calm_m3e");
  const compact = signal(false);

  const query = signal("");
  const searchType = signal<PtiloSearchTypeId>("smart");
  const searchMode = signal<PtiloSearchModeIndex>(0);
  const isLoading = signal(false);
  const chips = signal<readonly string[]>(["星空", "赛博朋克"]);
  const showChipTray = signal(true);
  const showAutocomplete = signal(false);
  const booruChipMode = signal(true);

  const activeSourceId = signal<PtiloSearchSourceId>("pixiv");
  const hasExternal = signal(true);
  const showMediaFilter = signal(true);
  const activeMediaLens = signal<PtiloMediaLensId>("all");
  const md5Dedupe = signal(true);
  const warnings = signal<readonly string[]>([]);

  const artistFilters = signal<readonly { id: string; name: string }[]>([
    { id: "101", name: "サインこす" },
    { id: "202", name: "ゲンツキ" },
  ]);

  const pinnedKeywords = signal<readonly string[]>(["阿慈谷日富美"]);
  const searchHistory = signal<readonly string[]>([
    "阿慈谷日富美",
    "魔卡少女樱",
    "蔚蓝档案",
    "明日方舟：终末地",
    "阿什莉",
    "太阳龙树",
  ]);

  // Telemetry signals for deterministic test assertions
  const draftLog = signal("none");
  const queryChangeLog = signal("none");
  const clearCalls = signal(0);
  const submitCalls = signal(0);
  const typeAliasLog = signal("none");
  const smartSuggestionLog = signal("none");
  const autocompleteSelectLog = signal("none");
  const autocompleteAppendLog = signal("none");
  const savePresetCalls = signal(0);
  const scopeToolLog = signal("none");
  const historyTermLog = signal("none");
  const visibilityCalls = signal(0);

  const scheme = () => getDetailScheme(colorScheme() === "dark", themeMode());
  const smartSuggestions = () => resolvePtiloSmartSuggestions(query());
  const isBooruSource = () =>
    activeSourceId() === "danbooru" ||
    activeSourceId() === "gelbooru" ||
    activeSourceId() === "yandere";

  keymap.bind({
    t: () => {
      const next = !isDark();
      isDark.set(next);
      setColorScheme(next ? "dark" : "light");
    },
    m: () => themeMode.set(themeMode() === "calm_m3e" ? "energy" : "calm_m3e"),
    c: () => compact.set(!compact()),
    l: () => isLoading.set(!isLoading()),
    x: () => hasExternal.set(!hasExternal()),
    f: () => showMediaFilter.set(!showMediaFilter()),
    a: () => showAutocomplete.set(!showAutocomplete()),
    w: () =>
      warnings.set(
        warnings().length > 0
          ? []
          : [
              "Danbooru 不支持按收藏数排序，已回退为默认排序",
              "跨源统一模式已启用局部结果去重",
              "Gelbooru 单次查询最多支持 6 个标签",
              "第四条警告应被截断隐藏",
            ],
      ),
    e: () => {
      pinnedKeywords.set([]);
      searchHistory.set([]);
    },
  });

  return (
    <Scroll style={{ flex: 1, backgroundColor: scheme().surface }}>
      <View style={{ padding: 16, rowGap: 12 }}>
        {/* Telemetry readout */}
        <Text testID="tel-draft">{draftLog()}</Text>
        <Text testID="tel-query-change">{queryChangeLog()}</Text>
        <Text testID="tel-clear">{String(clearCalls())}</Text>
        <Text testID="tel-submit">{String(submitCalls())}</Text>
        <Text testID="tel-type-alias">{typeAliasLog()}</Text>
        <Text testID="tel-smart">{smartSuggestionLog()}</Text>
        <Text testID="tel-ac-select">{autocompleteSelectLog()}</Text>
        <Text testID="tel-ac-append">{autocompleteAppendLog()}</Text>
        <Text testID="tel-save-preset">{String(savePresetCalls())}</Text>
        <Text testID="tel-scope-tool">{scopeToolLog()}</Text>
        <Text testID="tel-history-term">{historyTermLog()}</Text>
        <Text testID="tel-visibility">{String(visibilityCalls())}</Text>
        <Text testID="tel-source">{activeSourceId()}</Text>
        <Text testID="tel-lens">{activeMediaLens()}</Text>
        <Text testID="tel-md5">{String(md5Dedupe())}</Text>
        <Text testID="tel-booru-chip">{String(booruChipMode())}</Text>
        <Text testID="tel-mode">{String(searchMode())}</Text>
        <Text testID="tel-pinned">{pinnedKeywords().join(",")}</Text>
        <Text testID="tel-history">{searchHistory().join(",")}</Text>
        <View
          role="button"
          testID="toggle-autocomplete-btn"
          onPress={() => showAutocomplete.set(!showAutocomplete())}
        >
          <Text>{"AC"}</Text>
        </View>

        {/* Source scope strip */}
        <PtiloSearchSourceScopeStrip
          activeSourceId={activeSourceId}
          onSelectSource={(id) => activeSourceId.set(id)}
          activeMediaLens={activeMediaLens}
          onSelectMediaLens={(lens) => activeMediaLens.set(lens)}
          hasExternal={hasExternal}
          showMediaFilter={showMediaFilter}
          md5Dedupe={md5Dedupe}
          onToggleMd5Dedupe={() => md5Dedupe.set(!md5Dedupe())}
          isDark={isDark}
          themeMode={themeMode}
          onOpenLocalPools={() => scopeToolLog.set("local_pools")}
          onOpenVisibilitySettings={() => scopeToolLog.set("visibility")}
          onOpenTagWorkspace={() => scopeToolLog.set("tag_workspace")}
          onOpenSubscriptions={() => scopeToolLog.set("subscriptions")}
        />

        {/* Warnings banner */}
        <PtiloSearchWarningsBanner warnings={warnings} scheme={scheme} />

        {/* Reused generated PtiloSearchArtistScopeBar */}
        <PtiloSearchArtistScopeBar
          controller={{
            searchArtistFilters: artistFilters,
            removeSearchArtistFilter: (id) =>
              artistFilters.set(artistFilters().filter((a) => a.id !== id)),
            clearSearchArtistFilters: () => artistFilters.set([]),
          }}
          scheme={scheme}
        />

        {/* Search bar (normal & compact toggle) */}
        <If
          when={!compact()}
          else={
            <PtiloSearchBar
              query={query}
              onDraftChanged={(v) => {
                draftLog.set(v);
                query.set(v);
              }}
              onQueryChange={(v) => queryChangeLog.set(v)}
              onClear={() => {
                clearCalls.set(clearCalls() + 1);
                query.set("");
              }}
              onSubmit={() => submitCalls.set(submitCalls() + 1)}
              searchType={searchType}
              onSelectSearchType={(t) => searchType.set(t)}
              onSearchTypeChange={(t) => typeAliasLog.set(t)}
              searchMode={searchMode}
              isDark={isDark}
              themeMode={themeMode}
              isLoading={isLoading}
              chips={chips}
              showChipTray={showChipTray}
              onRemoveChip={(c) =>
                chips.set(chips().filter((item) => item !== c))
              }
              onSavePreset={() => savePresetCalls.set(savePresetCalls() + 1)}
              smartSuggestions={smartSuggestions}
              onSelectSmartSuggestion={(s) =>
                smartSuggestionLog.set(`${s.kind}:${s.value}`)
              }
              isBooruSource={isBooruSource}
              booruChipMode={booruChipMode}
              onToggleBooruChipMode={() => booruChipMode.set(!booruChipMode())}
              compact={true}
              autocompleteSuggestions={() => AUTOCOMPLETE_SAMPLES}
              showAutocomplete={showAutocomplete}
              onSelectAutocomplete={(tag) => autocompleteSelectLog.set(tag)}
              onAppendAutocomplete={(tag) => autocompleteAppendLog.set(tag)}
            />
          }
        >
          <PtiloSearchBar
            query={query}
            onDraftChanged={(v) => {
              draftLog.set(v);
              query.set(v);
            }}
            onQueryChange={(v) => queryChangeLog.set(v)}
            onClear={() => {
              clearCalls.set(clearCalls() + 1);
              query.set("");
            }}
            onSubmit={() => submitCalls.set(submitCalls() + 1)}
            searchType={searchType}
            onSelectSearchType={(t) => searchType.set(t)}
            onSearchTypeChange={(t) => typeAliasLog.set(t)}
            searchMode={searchMode}
            isDark={isDark}
            themeMode={themeMode}
            isLoading={isLoading}
            chips={chips}
            showChipTray={showChipTray}
            onRemoveChip={(c) =>
              chips.set(chips().filter((item) => item !== c))
            }
            onSavePreset={() => savePresetCalls.set(savePresetCalls() + 1)}
            smartSuggestions={smartSuggestions}
            onSelectSmartSuggestion={(s) =>
              smartSuggestionLog.set(`${s.kind}:${s.value}`)
            }
            isBooruSource={isBooruSource}
            booruChipMode={booruChipMode}
            onToggleBooruChipMode={() => booruChipMode.set(!booruChipMode())}
            compact={false}
            autocompleteSuggestions={() => AUTOCOMPLETE_SAMPLES}
            showAutocomplete={showAutocomplete}
            onSelectAutocomplete={(tag) => autocompleteSelectLog.set(tag)}
            onAppendAutocomplete={(tag) => autocompleteAppendLog.set(tag)}
          />
        </If>

        {/* Search mode tabs */}
        <PtiloSearchModeTabs
          selectedMode={searchMode}
          onSelectMode={(mode) => searchMode.set(mode)}
          scheme={scheme}
        />

        {/* History card with grouping header, category wrap, timeline view, and dock pills */}
        <PtiloSearchHistoryCardAdapter
          pinnedKeywords={pinnedKeywords}
          searchHistory={searchHistory}
          searchQuery={query}
          timestamps={() => TIMESTAMPS}
          categoriesOf={(term) => CATEGORY_DICT[term] ?? []}
          displayTermOf={(term) => DISPLAY_DICT[term] ?? term}
          isCompact={compact}
          scheme={scheme}
          now={() => FIXED_NOW}
          onSearchTerm={(term) => {
            historyTermLog.set(term);
            query.set(term);
          }}
          onTogglePinKeyword={(term) => {
            const t = term.trim();
            if (!t) return;
            if (pinnedKeywords().includes(t)) {
              pinnedKeywords.set(pinnedKeywords().filter((k) => k !== t));
            } else {
              pinnedKeywords.set([t, ...pinnedKeywords()]);
            }
          }}
          onRemoveHistoryItem={(term) =>
            searchHistory.set(searchHistory().filter((k) => k !== term))
          }
          onClearSearchHistory={() => {
            const p = new Set(pinnedKeywords());
            searchHistory.set(searchHistory().filter((k) => p.has(k)));
          }}
          onOpenVisibilitySettings={() =>
            visibilityCalls.set(visibilityCalls() + 1)
          }
        />
      </View>
    </Scroll>
  );
}

mount(App);
