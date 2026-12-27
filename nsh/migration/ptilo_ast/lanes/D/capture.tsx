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
  PtiloMediaLensId,
  PtiloSearchSourceId,
  PtiloSearchTypeId,
} from "../../../../packages/venire-ui/src/components/search_workspace/search_tokens";

const FIXED_NOW = new Date(2026, 11, 27, 21, 0, 0);
const TIMESTAMPS: Record<string, number> = {
  "阿慈谷日富美": new Date(2026, 11, 27, 19, 35, 0).getTime(),
  "魔卡少女樱": new Date(2026, 11, 26, 14, 20, 0).getTime(),
  "蔚蓝档案": new Date(2026, 11, 23, 10, 0, 0).getTime(),
  "明日方舟：终末地": new Date(2026, 11, 5, 9, 0, 0).getTime(),
  "阿什莉": new Date(2026, 9, 10, 8, 0, 0).getTime(),
  "太阳龙树": 0,
};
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

function CaptureApp() {
  setColorScheme("dark");
  const dark = signal(true);
  const compact = signal(false);
  const query = signal("");
  const searchType = signal<PtiloSearchTypeId>("smart");
  const searchMode = signal<PtiloSearchModeIndex>(0);
  const sourceId = signal<PtiloSearchSourceId>("pixiv");
  const mediaLens = signal<PtiloMediaLensId>("all");
  const showTimeline = signal(false);
  const showWarnings = signal(false);

  keymap.bind({
    t: () => {
      const next = !dark();
      dark.set(next);
      setColorScheme(next ? "dark" : "light");
    },
    c: () => compact.set(!compact()),
    s: () => {
      query.set(query() === "123456" ? "" : "123456");
      sourceId.set(sourceId() === "pixiv" ? "all_prisma" : "pixiv");
      showWarnings.set(!showWarnings());
    },
    l: () => showTimeline.set(!showTimeline()),
  });

  const scheme = () => getDetailScheme(colorScheme() === "dark", "calm_m3e");

  return (
    <Scroll style={{ flex: 1, backgroundColor: scheme().surface }}>
      <View style={{ padding: 18, rowGap: 14 }}>
        <Text
          style={{
            fontFamily: "PingFang SC",
            fontSize: 22,
            lineHeight: 28,
            fontWeight: "900",
            color: scheme().onSurface,
          }}
        >
          {"搜索"}
        </Text>

        <PtiloSearchSourceScopeStrip
          activeSourceId={sourceId}
          onSelectSource={(s) => sourceId.set(s)}
          activeMediaLens={mediaLens}
          onSelectMediaLens={(m) => mediaLens.set(m)}
          md5Dedupe={() => true}
          onToggleMd5Dedupe={() => {}}
          isDark={dark}
          themeMode={() => "calm_m3e"}
        />

        <If when={showWarnings()}>
          <PtiloSearchWarningsBanner
            warnings={() => [
              "跨源统一模式已启用局部 MD5 去重与能力对齐",
              "Danbooru 仅支持标签组合检索",
            ]}
            scheme={scheme}
          />
        </If>

        <View
          style={{
            padding: 14,
            borderRadius: 24,
            backgroundColor: scheme().primaryContainer,
            rowGap: 10,
          }}
        >
          <PtiloSearchBar
            query={query}
            onDraftChanged={(v) => query.set(v)}
            onClear={() => query.set("")}
            onSubmit={() => {}}
            searchType={searchType}
            onSelectSearchType={(t) => searchType.set(t)}
            searchMode={searchMode}
            isDark={dark}
            themeMode={() => "calm_m3e"}
            chips={() => []}
            smartSuggestions={() => resolvePtiloSmartSuggestions(query())}
            onSelectSmartSuggestion={() => {}}
            compact={compact()}
          />
          <PtiloSearchModeTabs
            selectedMode={searchMode}
            onSelectMode={(m) => searchMode.set(m)}
            scheme={scheme}
            compact={compact()}
          />
        </View>

        <PtiloSearchArtistScopeBar
          controller={{
            searchArtistFilters: () => [
              { id: "101", name: "サインこす" },
              { id: "202", name: "ゲンツキ" },
            ],
            removeSearchArtistFilter: () => {},
            clearSearchArtistFilters: () => {},
          }}
          scheme={scheme}
        />

        <PtiloSearchHistoryCardAdapter
          pinnedKeywords={() => ["阿慈谷日富美"]}
          searchHistory={() => [
            "阿慈谷日富美",
            "魔卡少女樱",
            "蔚蓝档案",
            "明日方舟：终末地",
            "阿什莉",
            "太阳龙树",
          ]}
          searchQuery={query}
          timestamps={() => TIMESTAMPS}
          categoriesOf={(term) => CATEGORY_DICT[term] ?? []}
          displayTermOf={(term) => DISPLAY_DICT[term] ?? term}
          isCompact={compact}
          initialTimelineMode={false}
          scheme={scheme}
          now={() => FIXED_NOW}
          onSearchTerm={() => {}}
          onTogglePinKeyword={() => {}}
          onRemoveHistoryItem={() => {}}
          onClearSearchHistory={() => {}}
          onOpenVisibilitySettings={() => {}}
        />
      </View>
    </Scroll>
  );
}

mount(CaptureApp);
