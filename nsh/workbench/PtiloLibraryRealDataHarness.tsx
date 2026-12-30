import { mount, signal, Text, View, type JSX } from "nsh";
import { Button } from "nsh-m3";
import {
  PtiloLibraryPage,
  type LibraryArtworkItem,
  type LibraryCurationFolder,
  type LibraryHistoryItem,
  type LibraryMirrorStats,
  type LibrarySectionId,
} from "./pages/PtiloLibraryPage";

const SAMPLE_REAL_ARTWORK: LibraryArtworkItem = {
  id: "illust:9990001",
  illustId: 9990001,
  authorId: 42,
  title: "真实后端作品",
  artistName: "真实画师",
  artistRelation: "followed",
  bookmarkCount: 1200,
  cover: "",
  previewUrl: "",
  pageUrls: [],
  pagePreviewUrls: [],
  pageCount: 1,
  width: 1200,
  height: 1600,
  totalViews: 5000,
  createDate: "2026-12-28",
  sourceLabel: "Pixiv",
  isBookmarked: true,
  authorFollowed: true,
};

const SAMPLE_REAL_FOLDER: LibraryCurationFolder = {
  id: "real-folder-1",
  name: "真实画单",
  groupKey: "",
  itemCount: 3,
};

const SAMPLE_REAL_HISTORY: LibraryHistoryItem = {
  workId: "9990001",
  title: "真实历史记录",
  authorName: "真实画师",
  sourceId: "pixiv",
  pageCount: 1,
  visitedAtMs: Date.now() - 60_000,
  tags: ["test"],
};

const SAMPLE_REAL_MIRROR: LibraryMirrorStats = {
  status: "READY",
  totalCount: 7,
  lastSyncedText: "2026/12/28 06:00",
  onlineCount: 7,
  crossSourceCount: 1,
};

export type LibraryRealDataHarnessMode =
  | "default"
  | "fixtures"
  | "loading"
  | "error-retry"
  | "error-refresh"
  | "real";

const HARNESS_MODES: readonly LibraryRealDataHarnessMode[] = [
  "default",
  "fixtures",
  "loading",
  "error-retry",
  "error-refresh",
  "real",
];

export default function PtiloLibraryRealDataHarness(): JSX.Element {
  const mode = signal<LibraryRealDataHarnessMode>("default");
  const retried = signal<LibrarySectionId[]>([]);
  const refreshed = signal<LibrarySectionId[]>([]);

  const resetAndSetMode = (next: LibraryRealDataHarnessMode) => {
    retried.set([]);
    refreshed.set([]);
    mode.set(next);
  };

  const renderPage = (): JSX.Element => {
    switch (mode()) {
      case "default":
        return <PtiloLibraryPage isCompact={false} viewportWidth={1280} />;
      case "fixtures":
        return (
          <PtiloLibraryPage
            useFixtures={true}
            isCompact={false}
            viewportWidth={1280}
          />
        );
      case "loading":
        return (
          <PtiloLibraryPage
            loadState="loading"
            isCompact={false}
            viewportWidth={1280}
          />
        );
      case "error-retry":
        return (
          <PtiloLibraryPage
            loadState="error"
            errorMessage="网络超时"
            initialSection="history"
            onRetry={(section) => retried.set([...retried(), section])}
            isCompact={false}
            viewportWidth={1280}
          />
        );
      case "error-refresh":
        return (
          <PtiloLibraryPage
            loadState="error"
            initialSection="bookmarks"
            onRefresh={(section) => refreshed.set([...refreshed(), section])}
            isCompact={false}
            viewportWidth={1280}
          />
        );
      case "real":
        return (
          <PtiloLibraryPage
            useFixtures={false}
            loadState="ready"
            bookmarks={[SAMPLE_REAL_ARTWORK]}
            curationFolders={[SAMPLE_REAL_FOLDER]}
            historyItems={[SAMPLE_REAL_HISTORY]}
            mirrorStats={SAMPLE_REAL_MIRROR}
            isCompact={false}
            viewportWidth={1280}
          />
        );
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          columnGap: 4,
          rowGap: 4,
          padding: 4,
        }}
      >
        {HARNESS_MODES.map((m) => (
          <Button
            testID={`lib-real-mode-${m}`}
            variant={mode() === m ? "filled" : "tonal"}
            size="extraSmall"
            label={m}
            onPress={() => resetAndSetMode(m)}
          />
        ))}
        <Text testID="lib-real-log-retry">{retried().join(",")}</Text>
        <Text testID="lib-real-log-refresh">{refreshed().join(",")}</Text>
      </View>
      <View style={{ flex: 1 }}>{renderPage()}</View>
    </View>
  );
}

mount(PtiloLibraryRealDataHarness);
