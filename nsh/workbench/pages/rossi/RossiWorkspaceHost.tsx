/**
 * Sub-route host for the unified `Rossi` aggregator comic workspace (`NSH-95`).
 * Dispatches `rossi:discover`, `rossi:search`, `rossi:updates`, `rossi:bookshelf`,
 * and `rossi:plugins`, routing comic taps into the main shell's detail sidebar.
 */

import { signal, View } from "nsh";
import {
  buildComicDetailData,
  type BreezeComicSummary,
} from "../../src/rossiBackend";
import type { PtiloArtworkDetailData } from "../../../packages/venire-ui/src/components/detail/detail_tokens";
import { RossiBookshelfPage } from "./RossiBookshelfPage";
import { RossiDiscoverPage } from "./RossiDiscoverPage";
import { RossiPluginsPage } from "./RossiPluginsPage";
import { RossiSearchPage } from "./RossiSearchPage";
import { RossiUpdatesPage } from "./RossiUpdatesPage";

export interface RossiWorkspaceHostProps {
  readonly compact: boolean;
  readonly selectedNav: () => string;
  readonly maskedKeywords?: readonly string[];
  readonly onSelectNav: (navId: string) => void;
  readonly onOpenComicDetail: (detail: PtiloArtworkDetailData, comic: BreezeComicSummary) => void;
}

export function RossiWorkspaceHost(props: RossiWorkspaceHostProps) {
  const pendingSearchPlugin = signal<string | undefined>(undefined);
  const pendingSearchKeyword = signal<string | undefined>(undefined);

  const openComic = (comic: BreezeComicSummary) => {
    const detail = buildComicDetailData(comic, []);
    props.onOpenComicDetail(detail, comic);
  };

  const openSearch = (pluginId?: string, keyword?: string) => {
    pendingSearchPlugin.set(pluginId);
    pendingSearchKeyword.set(keyword);
    props.onSelectNav("rossi:search");
  };

  return (
    <View testID="rossi-workspace-host" class="flex-1 flex-col">
      {props.selectedNav() === "rossi:search" ? (
        <RossiSearchPage
          compact={props.compact}
          initialPluginId={pendingSearchPlugin()}
          initialKeyword={pendingSearchKeyword()}
          maskedKeywords={props.maskedKeywords}
          onOpenComic={openComic}
        />
      ) : props.selectedNav() === "rossi:updates" ? (
        <RossiUpdatesPage
          compact={props.compact}
          onOpenComic={openComic}
          onRunSearch={openSearch}
        />
      ) : props.selectedNav() === "rossi:bookshelf" ? (
        <RossiBookshelfPage compact={props.compact} onOpenComic={openComic} />
      ) : props.selectedNav() === "rossi:plugins" ? (
        <RossiPluginsPage compact={props.compact} />
      ) : (
        <RossiDiscoverPage
          compact={props.compact}
          onOpenComic={openComic}
          onOpenPlugins={() => props.onSelectNav("rossi:plugins")}
          onOpenSearch={openSearch}
        />
      )}
    </View>
  );
}
