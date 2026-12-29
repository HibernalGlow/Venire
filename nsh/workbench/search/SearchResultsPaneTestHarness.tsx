import { mount, signal, Text, View } from "nsh";
import {
  VenireExpressiveThemeProvider,
  useVenireExpressiveTheme,
} from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import { SearchResultsPane } from "./SearchResultsPane";
import type {
  SearchArtistResult,
  SearchCategoryTab,
  SearchHeaderMode,
  SearchNovelResult,
} from "./searchBackend";

type HarnessMode =
  | "empty_works"
  | "empty_artist"
  | "empty_novel"
  | "empty_local"
  | "error"
  | "offline"
  | "long_titles";

const LONG_ARTIST_ITEMS: readonly SearchArtistResult[] = [
  {
    id: 990011,
    name: "超长画师昵称测试_SuperLongIllustratorDisplayNameForEllipsisTruncationVerification_2026",
    account: "super_long_account_handle_for_truncation_check",
    avatarUrl: "",
    isFollowed: true,
  },
];

const LONG_NOVEL_ITEMS: readonly SearchNovelResult[] = [
  {
    id: 880022,
    title: "超长小说标题测试_VeryLongNovelTitleUsedToVerifySingleLineEllipsisTruncationInSearchResultsPane",
    authorName: "长作者名测试_AuthorNameForEllipsisCheck",
    caption: "这是一段用于验证搜索结果页小说卡片摘要文本显示与换行的说明文案。",
    textLength: 48200,
    totalBookmarks: 1290,
    totalViews: 5600,
    tags: ["original", "ellipsis_test"],
  },
];

function HarnessBody() {
  const theme = useVenireExpressiveTheme();
  const mode = signal<HarnessMode>("empty_works");
  const refreshCount = signal(0);
  const backCount = signal(0);
  const clearCount = signal(0);

  const headerMode = (): SearchHeaderMode => (mode() === "empty_local" ? "local" : "search");
  const categoryTab = (): SearchCategoryTab => {
    if (mode() === "empty_artist") return "artist";
    if (mode() === "empty_novel" || mode() === "long_titles") return "novel";
    return "works";
  };
  const searchError = () => {
    if (mode() === "error") return "请求超时，请稍后重试";
    if (mode() === "offline") return "Rust 后端未接入，无法执行真实搜索。";
    return null;
  };
  const artistResults = () => (mode() === "long_titles" ? LONG_ARTIST_ITEMS : []);
  const novelResults = () => (mode() === "long_titles" ? LONG_NOVEL_ITEMS : []);

  return (
    <View
      testID="search-results-harness"
      style={{
        flex: 1,
        width: "100%",
        height: "100%",
        padding: 16,
        backgroundColor: theme().colors.surface,
        gap: 10,
      }}
    >
      <SearchResultsPane
        compact={false}
        isDark={() => theme().isDark}
        headerMode={headerMode()}
        categoryTab={categoryTab()}
        source="Pixiv"
        activeQuery="test_query"
        queryDraft="test_query"
        activeLocalPresetId={mode() === "empty_local" ? "preset_daily" : null}
        searchSourceMethod=""
        searchNote={null}
        smartRouteHint={null}
        searching={false}
        loadingMore={false}
        searchError={searchError()}
        hasMore={false}
        workResults={[]}
        artistResults={artistResults()}
        novelResults={novelResults()}
        bookmarkedIds={() => []}
        mobileCardWidth={() => 160}
        mobileCardHeight={() => 210}
        colors={{
          pillBg: theme().colors.surfaceContainerLow,
          pillBorder: theme().colors.outlineVariant,
          activePillBg: theme().colors.primaryContainer,
          activePillText: theme().colors.onPrimaryContainer,
          textPrimary: theme().colors.onSurface,
          textSecondary: theme().colors.onSurfaceVariant,
          textMuted: theme().colors.onSurfaceVariant,
          accentGreen: theme().colors.primary,
        }}
        onBackToBoard={() => backCount.update((n) => n + 1)}
        onRefresh={() => refreshCount.update((n) => n + 1)}
        onDraftChange={() => {}}
        onSubmit={() => {}}
        onClear={() => clearCount.update((n) => n + 1)}
        onLoadMore={() => {}}
        onOpenDetail={() => {}}
        onPreview={() => {}}
        onToggleBookmark={() => {}}
      />

      <Text testID="refresh-count">{`refresh:${refreshCount()}`}</Text>
      <Text testID="back-count">{`back:${backCount()}`}</Text>
      <Text testID="clear-count">{`clear:${clearCount()}`}</Text>

      <View
        style={{
          position: "absolute",
          top: 0,
          right: 0,
          flexDirection: "row",
          opacity: 0.001,
        }}
      >
        <View
          role="button"
          testID="mode-empty-works"
          accessibilityLabel="切换作品空态"
          onPress={() => mode.set("empty_works")}
        >
          <Text>empty_works</Text>
        </View>
        <View
          role="button"
          testID="mode-empty-artist"
          accessibilityLabel="切换画师空态"
          onPress={() => mode.set("empty_artist")}
        >
          <Text>empty_artist</Text>
        </View>
        <View
          role="button"
          testID="mode-empty-novel"
          accessibilityLabel="切换小说空态"
          onPress={() => mode.set("empty_novel")}
        >
          <Text>empty_novel</Text>
        </View>
        <View
          role="button"
          testID="mode-empty-local"
          accessibilityLabel="切换本地空态"
          onPress={() => mode.set("empty_local")}
        >
          <Text>empty_local</Text>
        </View>
        <View
          role="button"
          testID="mode-error"
          accessibilityLabel="切换错误态"
          onPress={() => mode.set("error")}
        >
          <Text>error</Text>
        </View>
        <View
          role="button"
          testID="mode-offline"
          accessibilityLabel="切换离线降级态"
          onPress={() => mode.set("offline")}
        >
          <Text>offline</Text>
        </View>
        <View
          role="button"
          testID="mode-long-titles"
          accessibilityLabel="切换长标题截断态"
          onPress={() => mode.set("long_titles")}
        >
          <Text>long_titles</Text>
        </View>
      </View>
    </View>
  );
}

function SearchResultsPaneTestHarness() {
  return (
    <VenireExpressiveThemeProvider preset="ptiloSage" scheme="expressive" appearanceOverride="dark">
      <HarnessBody />
    </VenireExpressiveThemeProvider>
  );
}

mount(SearchResultsPaneTestHarness);

export default SearchResultsPaneTestHarness;
