/**
 * Sub-route host for the unified `Rossi` aggregator comic workspace (`NSH-95`).
 * Dispatches `rossi:discover`, `rossi:search`, `rossi:updates`, `rossi:bookshelf`,
 * and `rossi:plugins`, keeping Discover detail pages in their own workspace.
 */

import { tr } from "../../../packages/venire-ui/src/i18n/nsh_i18n";
import type { RossiSearchRequest } from "../../src/rossiDetail";
import { normalizeRossiNavId } from "../../src/rossiContract";
import { cleanup, signal, Text, View } from "nsh";
import {
  fetchBreezeComicDetail,
  recordBreezeReadingProgress,
  type BreezeComicSummary,
} from "../../src/rossiBackend";
import { PtiloReaderHost } from "../../src/PtiloReaderHost";
import {
  WULFPERL_HISTORY_PLUGIN_ID,
  extractWulfperlTitle,
  formatWulfperlChapterTitle,
  isWulfperlHistoryComic,
} from "../../src/wulfperlHistorySync";
import type { PtiloArtworkDetailData } from "../../../packages/venire-ui/src/components/detail/detail_tokens";
import type { FreyaSharedStore } from "../../src/freyaSharedStore";
import { RossiBookshelfPage } from "./RossiBookshelfPage";
import { RossiDiscoverWorkspace } from "./RossiDiscoverWorkspace";
import { RossiPluginsPage } from "./RossiPluginsPage";
import { RossiSearchPage } from "./RossiSearchPage";
import { RossiUpdatesPage } from "./RossiUpdatesPage";

export interface RossiWorkspaceHostProps {
  readonly compact: boolean;
  readonly detailHost?: Omit<import("../../src/DesktopDetailSidebarHost").PtiloDetailViewHostProps, "wideLayout">;
  readonly onToggleDarkMode?: () => void;
  readonly bubbleSlot?: () => import("nsh").JSX.Element;
  readonly onBubbleList?: () => void;
  readonly discover?: import("./rossiPages").RossiPages;
  readonly selectedNav: () => string;
  readonly sharedStore?: FreyaSharedStore;
  readonly onOpenTopBarCustomizer?: () => void;
  readonly maskedKeywords?: readonly string[];
  readonly search?: () => RossiSearchRequest;
  readonly onSelectNav: (navId: string, request?: RossiSearchRequest) => void;
  readonly onOpenComicDetail: (detail: PtiloArtworkDetailData, comic: BreezeComicSummary) => void;
}

export function RossiWorkspaceHost(props: RossiWorkspaceHostProps) {

  const message = signal("");
  const localReader = signal<BreezeComicSummary | null>(null);
  let generation = 0;
  cleanup(() => { generation++; });
  const openComic = async (comic: BreezeComicSummary) => {
    if (isWulfperlHistoryComic(comic)) {
      message.set("");
      localReader.set(comic);
      return;
    }
    const ticket = ++generation;
    const from = normalizeRossiNavId(props.selectedNav());
    const owner = props.discover?.owner();
    const current = () => from === normalizeRossiNavId(props.selectedNav()) &&
      (from !== "rossi:discover" || owner === props.discover?.owner());
    message.set(tr("rossi.loading_detail"));
    try {
      const result = await fetchBreezeComicDetail(comic);
      if (ticket !== generation) return;
      message.set("");
      if (current()) props.onOpenComicDetail(result.detail, result.comic);
    } catch (err) {
      if (ticket === generation) message.set(current() ? String(err) : "");
    }
  };

  const openSearch = (pluginId?: string, keyword?: string, extern?: Record<string, unknown>) =>
    props.onSelectNav("rossi:search", {pluginId, keyword, extern});

  return (
    <View testID="rossi-workspace-host" class="flex-1 flex-col">
      {localReader() ? (
        <PtiloReaderHost
          launch={{
            title: localReader()!.title || extractWulfperlTitle(localReader()!.comicId),
            source: { kind: "local", path: localReader()!.comicId },
          }}
          onPageChange={(page, pageCount) => {
            const active = localReader();
            if (!active) return;
            try {
              recordBreezeReadingProgress({
                pluginId: WULFPERL_HISTORY_PLUGIN_ID,
                comicId: active.comicId,
                title: active.title || extractWulfperlTitle(active.comicId),
                chapterId: "local",
                chapterTitle: formatWulfperlChapterTitle(page, pageCount),
                chapterOrder: 0,
                pageIndex: page,
                pageCount,
              });
            } catch {
              // Ignore if Breeze storage is unavailable.
            }
          }}
          onClose={() => localReader.set(null)}
        />
      ) : null}
      {message() ? <Text testID="rossi-detail-status" class="p-[12px]">{message()}</Text> : null}
      {props.selectedNav() === "rossi:search" ? (
        <RossiSearchPage
          compact={props.compact}
          sharedStore={props.sharedStore}
          search={props.search}
          onSearch={openSearch}
          maskedKeywords={props.maskedKeywords}
          onOpenComic={openComic}
        />
      ) : props.selectedNav() === "rossi:updates" ? (
        <RossiUpdatesPage
          compact={props.compact}
          onOpenComic={openComic}
          onRunSearch={(pluginId, keyword) => props.onSelectNav("rossi:search", {pluginId, keyword, subscription:true})}
        />
      ) : props.selectedNav() === "rossi:bookshelf" ? (
        <RossiBookshelfPage compact={props.compact} sharedStore={props.sharedStore}
          onOpenTopBarCustomizer={props.onOpenTopBarCustomizer} onOpenComic={openComic}
          onOpenPlugins={() => props.onSelectNav("rossi:plugins")} onOpenSearch={openSearch} />
      ) : props.selectedNav() === "rossi:plugins" ? (
        <RossiPluginsPage compact={props.compact} onPluginsChanged={props.discover?.home} />
      ) : (
        <RossiDiscoverWorkspace
          onToggleDarkMode={props.onToggleDarkMode} onOpenSettings={()=>props.onSelectNav("settings")}
          bubbleSlot={props.bubbleSlot} onBubbleList={props.onBubbleList}
          pages={props.discover} detailHost={props.detailHost}
          maskedKeywords={props.maskedKeywords}
          compact={props.compact}
          sharedStore={props.sharedStore}
          onOpenTopBarCustomizer={props.onOpenTopBarCustomizer}
          onOpenComic={openComic}
        />
      )}
    </View>
  );
}
