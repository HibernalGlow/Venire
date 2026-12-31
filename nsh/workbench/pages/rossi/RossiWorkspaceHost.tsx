/**
 * Sub-route host for the unified `Rossi` aggregator comic workspace (`NSH-95`).
 * Dispatches `rossi:discover`, `rossi:search`, `rossi:updates`, `rossi:bookshelf`,
 * and `rossi:plugins`, routing comic taps into the main shell's detail sidebar.
 */

import { tr } from "../../../packages/venire-ui/src/i18n/nsh_i18n";
import type { RossiSearchRequest } from "../../src/rossiDetail";
import { normalizeRossiNavId } from "../../src/rossiContract";
import { cleanup, signal, Text, View } from "nsh";
import {
  fetchBreezeComicDetail,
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
  readonly search?: () => RossiSearchRequest;
  readonly onSelectNav: (navId: string, request?: RossiSearchRequest) => void;
  readonly onOpenComicDetail: (detail: PtiloArtworkDetailData, comic: BreezeComicSummary) => void;
}

export function RossiWorkspaceHost(props: RossiWorkspaceHostProps) {

  const message = signal("");
  let generation = 0;
  cleanup(() => { generation++; });
  const openComic = async (comic: BreezeComicSummary) => {
    const ticket = ++generation;
    const from = normalizeRossiNavId(props.selectedNav());
    message.set(tr("rossi.loading_detail"));
    try {
      const result = await fetchBreezeComicDetail(comic);
      if (ticket !== generation) return;
      message.set("");
      if (from === normalizeRossiNavId(props.selectedNav())) props.onOpenComicDetail(result.detail, result.comic);
    } catch (err) {
      if (ticket === generation) message.set(from === normalizeRossiNavId(props.selectedNav()) ? String(err) : "");
    }
  };

  const openSearch = (pluginId?: string, keyword?: string, extern?: Record<string, unknown>) =>
    props.onSelectNav("rossi:search", {pluginId, keyword, extern});

  return (
    <View testID="rossi-workspace-host" class="flex-1 flex-col">
      {message() ? <Text testID="rossi-detail-status" class="p-[12px]">{message()}</Text> : null}
      {props.selectedNav() === "rossi:search" ? (
        <RossiSearchPage
          compact={props.compact}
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
        <RossiBookshelfPage compact={props.compact} onOpenComic={openComic}
          onOpenPlugins={() => props.onSelectNav("rossi:plugins")} onOpenSearch={openSearch} />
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
