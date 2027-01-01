import { signal } from "nsh";
import { VenireExpressiveThemeProvider } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { WnacgDetailAndSearchView } from "../../../packages/venire-ui/src/components/rossi/wnacg/WnacgDetailAndSearchView";
import type {
  WnacgCommentState,
  WnacgDetailViewModel,
  WnacgSearchState,
} from "../../../packages/venire-ui/src/components/rossi/wnacg/wnacg_contract";

const SAMPLE_DETAIL: WnacgDetailViewModel = {
  pluginId: "breeze.shenshi",
  comicId: "wn-294812",
  title: "[汉化] 夜色旅途 · 典藏辑",
  coverUrl: "",
  description: "独立站点适配演示：核对作者/社团、标签单源搜索、章节列表与评论区能力开关。",
  authors: ["Kuro"],
  circles: ["Night Circle"],
  tags: [
    { label: "汉化", kind: "tag", keyword: "tag:汉化", extern: { cat: 1 }, isFavorite: true },
    { label: "全彩", kind: "tag", keyword: "tag:全彩", extern: {} },
    { label: "短篇", kind: "tag", keyword: "tag:短篇", extern: {} },
    { label: "Kuro", kind: "artist", keyword: "artist:Kuro", extern: { mode: "exact" } },
  ],
  hasTags: true,
  chapters: [
    { chapterId: "ch-1", title: "第 1 话", order: 1, read: true, downloaded: true },
    { chapterId: "ch-2", title: "第 2 话", order: 2 },
  ],
  allowComments: true,
  previewEnabled: true,
  pageCount: 48,
};

const SAMPLE_COMMENTS_READY: WnacgCommentState = {
  status: "ready",
  page: 1,
  hasMore: true,
  errorMessage: null,
  items: [
    {
      id: "pin-1",
      author: "站务提示",
      timestamp: "2026-12-30",
      text: "本页标签点击仅检索当前站源，聚合入口独立保留。",
      isPinned: true,
      replies: [],
    },
    {
      id: "c-1",
      author: "ReaderA",
      timestamp: "2026-12-31",
      text: "分镜与配色很稳定，夜间模式阅读舒适。",
      replies: [
        {
          id: "r-1",
          author: "ReaderB",
          timestamp: "2026-12-31",
          text: "赞同，第 2 话节奏也不错。",
        },
      ],
    },
  ],
};

const SAMPLE_SEARCH: WnacgSearchState = {
  keyword: "汉化",
  scope: "single-source",
  pluginId: "breeze.shenshi",
  status: "ready",
  errorMessage: null,
  items: [
    { comicId: "wn-294812", title: "[汉化] 夜色旅途 · 典藏辑", author: "Kuro", tags: ["汉化", "全彩"], pageCount: 48 },
    { comicId: "wn-294501", title: "[汉化] 星尘车站", author: "Aoi", tags: ["汉化", "短篇"], pageCount: 32 },
  ],
};

export function WnacgParityHarness(props: {
  readonly dark: boolean;
  readonly compact: boolean;
  readonly commentsState?: WnacgCommentState;
}) {
  const detail = signal(SAMPLE_DETAIL);
  const comments = signal(props.commentsState ?? SAMPLE_COMMENTS_READY);
  const search = signal(SAMPLE_SEARCH);
  return (
    <VenireExpressiveThemeProvider isDark={props.dark} style="energy">
      <WnacgDetailAndSearchView
        detail={detail}
        comments={comments}
        search={search}
        compact={props.compact}
        onRetryComments={() => {}}
        onLoadMoreComments={() => {}}
        onOpenReader={() => {}}
        onSearch={() => {}}
      />
    </VenireExpressiveThemeProvider>
  );
}
