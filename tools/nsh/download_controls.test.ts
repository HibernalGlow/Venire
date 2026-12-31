// Bun only. Re-evaluate the component with retained signal slots after each
// interaction. No desktop API or native view is loaded by these structure tests.
import { expect, mock, test } from "bun:test";
import type { CenterProps } from "../../nsh/packages/venire-ui/src/components/downloads/PtiloDownloadCenter";
import type {
  CenterPage,
  CenterQuery,
} from "../../nsh/packages/venire-ui/src/components/downloads/centerContract";

function signal<T>(value: T) {
  return Object.assign(() => value, {
    set(next: T) {
      value = next;
    },
    update(change: (old: T) => T) {
      value = change(value);
    },
  });
}
let cursor = 0;
let slots: unknown[] = [];
const jsx = (type: unknown, props: unknown) => ({ type, props });
for (const name of [
  "react/jsx-dev-runtime",
  "react/jsx-runtime",
  "nsh/jsx-dev-runtime",
  "nsh/jsx-runtime",
]) {
  mock.module(name, () => ({ jsx, jsxs: jsx, jsxDEV: jsx, Fragment: "Fragment" }));
}
mock.module("nsh", () => ({
  View: "View",
  Scroll: "Scroll",
  Text: "Text",
  signal: (value: unknown) => (slots[cursor++] ??= signal(value)),
}));
mock.module("nsh-m3", () => ({
  Button: "Button",
  IconButton: "IconButton",
  Chip: "Chip",
  ButtonGroup: "Group",
  ButtonGroupItem: "Item",
  Icon: "Icon",
  Dialog: "Dialog",
}));
mock.module("nsh-m3/icons/rounded", () =>
  Object.fromEntries(
    "APPS ARROW_BACK DOWNLOAD DOWNLOAD_DONE ERROR FILTER_ALT FOLDER GRID_VIEW HISTORY MENU_BOOK MORE_HORIZ VIEW_AGENDA"
      .split(" ")
      .map((s) => [s, s]),
  ),
);
mock.module("../../nsh/packages/venire-ui/src/i18n/nsh_i18n", () => ({ tr: (key: string) => key }));
mock.module("../../nsh/packages/venire-ui/src/components/expressive/expressive_theme", () => ({
  useVenireExpressiveTheme: () => () => ({ colors: { surfaceContainerLow: "mint" } }),
}));
mock.module("../../nsh/packages/venire-ui/src/components/cards/PtiloOverlayArtworkCard", () => ({
  PtiloOverlayArtworkCard: "Artwork",
}));
mock.module(
  "../../nsh/packages/venire-ui/src/components/downloads/PtiloDownloadHistoryAdapter",
  () => ({
    PtiloDownloadHistoryControlsAdapter: "History",
    PtiloDownloadHistoryTileAdapter: "Entry",
  }),
);
mock.module(
  "../../nsh/packages/venire-ui/src/components/downloads/PtiloDownloadProgressParts",
  () => ({ PtiloDownloadCompactStatsBar: "Stats", PtiloDownloadStatusChip: "Status" }),
);
mock.module(
  "../../nsh/packages/venire-ui/src/components/downloads/PtiloDownloadProgressAndStatus",
  () => ({ PtiloDownloadTaskStatusCard: "Task" }),
);

const { PtiloDownloadCenter } =
  await import("../../nsh/packages/venire-ui/src/components/downloads/PtiloDownloadCenter");
const { PtiloComicChaptersModule } =
  await import("../../nsh/packages/venire-ui/src/components/detail/PtiloComicChaptersModule");
function mount(render: () => unknown) {
  slots = [];
  return () => {
    cursor = 0;
    const nodes = new Map<string, any>();
    function walk(node: any) {
      if (Array.isArray(node)) return node.forEach(walk);
      if (!node?.props) return;
      if (node.props.testID) nodes.set(node.props.testID, node.props);
      walk(node.props.children);
      walk(node.props.actions);
    }
    walk(render());
    return nodes;
  };
}

test("narrow center uses themed empty state and keeps management and destructive actions opt-in", () => {
  let query: CenterQuery = {
    source: "pixiv",
    tab: "all",
    status: "all",
    page: 0,
    grouping: "none",
    fileStatus: "all",
    search: "",
  };
  const actions: string[] = [];
  let storageOpens = 0;
  let page = { items: [], all: 0, matched: 0, pages: 1 } as unknown as CenterPage;
  const props: CenterProps = {
    page: () => page,
    query: () => query,
    change: (patch) => {
      query = { ...query, ...patch };
    },
    site: () => ({ id: "pixiv", name: "Pixiv" }),
    error: () => "",
    canManage: () => true,
    desktopFiles: true,
    onAction: (op) => actions.push(op),
    onRefresh() {},
    onBack() {},
    onOpenFolder() {},
    onOpen() {},
    onDetail() {},
    localImage: () => null,
    bookmarked: () => false,
    onBookmark() {},
    exportNovels: () => null,
    editor: () => null,
    storage: () => {
      storageOpens++;
      return null;
    },
  };
  const tree = mount(() => PtiloDownloadCenter(props));
  tree()
    .get("ptilo_downloads_page")
    .onLayout({ bounds: { size: { width: 330 } } });
  expect(tree().get("downloads_tasks_empty").style.backgroundColor).toBe("mint");
  expect(tree().has("downloads-storage")).toBe(false);
  tree().get("downloads_tab_1").onPress();
  expect(query.tab).toBe("active");
  tree().get("downloads-rossi").onPress();
  expect(query.source).toBe("rossi");
  tree().get("downloads-tools").onPress();
  expect(tree().has("downloads-clearCompleted")).toBe(false);
  expect(storageOpens).toBe(0);
  tree().get("downloads-storage").onPress();
  tree().get("downloads-dismiss").onPress();
  expect(storageOpens).toBe(1);
  tree().get("downloads-all-sites").onPress();
  page = { ...page, clearable: 2 };
  tree().get("downloads-tools").onPress();
  tree().get("downloads-clearCompleted").onPress();
  expect(actions).toEqual([]);
  tree().get("downloads-confirm").onPress();
  expect(actions).toEqual(["clearCompleted"]);
  const row = {
    taskId: "site:42",
    title: "Art",
    status: "completed",
    outputPath: "/fixture/42.png",
    sourceId: "site",
    nativeId: "42",
    canRedownload: true,
    workId: 42,
    totalBytes: 6,
    downloadedBytes: 6,
    sourceDisplayName: "Site",
    mediaUrl: "",
    updatedAt: 1,
    progress: 1,
  };
  page = { ...page, items: [row] };
  const task = () => tree().get("downloads_task_site:42");
  expect(task().onRequestDeleteWithFiles).toBeUndefined();
  task().onMenu();
  expect(tree().has("downloads-reveal")).toBe(true);
  task().onRequestDeleteWithFiles();
  expect(actions).toEqual(["clearCompleted"]);
  query = { ...query, source: "rossi" };
  tree().get("downloads-confirm").onPress();
  expect(actions).toEqual(["clearCompleted"]);
  page = { ...page, items: [{ ...row, sharedRossi: true }] };
  task().onMenu();
  expect(task().onRequestDeleteWithFiles).toBeUndefined();
  expect(task().onDeleteRecord).toBeUndefined();
});
test("comic detail bounds a 10k chapter list and downloads only selected IDs across windows", async () => {
  const chapters = Array.from({ length: 10000 }, (_, i) => ({
    chapterId: String(i),
    title: String(i),
  }));
  const submitted: (readonly string[] | undefined)[] = [];
  const tree = mount(() =>
    PtiloComicChaptersModule({
      chapters,
      onOpenChapter() {
        throw Error("unexpected open");
      },
      async onBatchDownload(ids) {
        submitted.push(ids);
        return ids?.length ?? 0;
      },
    }),
  );
  expect([...tree().keys()].filter((id) => id.startsWith("comic-chapter-"))).toHaveLength(8);
  tree().get("comic-download-chapters").onPress();
  tree().get("comic-chapter-2").onPress();
  tree().get("comic-chapters-next").onPress();
  tree().get("comic-chapter-9").onPress();
  tree().get("comic-batch-download-btn").onPress();
  await Promise.resolve();
  expect(submitted).toEqual([["2", "9"]]);
  expect(tree().has("comic-download-feedback")).toBe(true);
  tree().get("comic-download-chapters").onPress();
  tree().get("comic-download-missing").onPress();
  expect(submitted[1]).toBeUndefined();
  expect(submitted).toHaveLength(2);
});

test("compact one-shot binds resume and direct download in a single row", async () => {
  const opened: unknown[] = [], downloads: unknown[] = [];
  const chapter = {chapterId:"one", title:"A".repeat(300)};
  const tree = mount(() => PtiloComicChaptersModule({
    compact:true, chapters:[chapter], lastReadChapterId:"one", lastReadPageIndex:7,
    onOpenChapter:(ch,page)=>opened.push([ch.chapterId,page]),
    onBatchDownload:async ids=>{downloads.push(ids);return 1;},
  }));
  expect(tree().get("comic-reading-row").class).toContain("flex-row");
  for (const id of ["comic-chapter-one","comic-chapters-sort-btn","comic-chapters-select-btn","comic-toggle-chapters"])
    expect(tree().has(id)).toBeFalse();
  tree().get("comic-continue-reading-btn").onPress();
  tree().get("comic-download-single").onPress();
  await Promise.resolve();
  expect(opened).toEqual([["one",7]]);
  expect(downloads).toEqual([["one"]]);
  expect(tree().has("comic-download-feedback")).toBeTrue();
});

test("compact chapter picker folds a long catalog and keeps selection and sorting reachable", () => {
  const chapters=Array.from({length:10000},(_,i)=>({chapterId:String(i),title:String(i)}));
  const opened: unknown[] = [];
  const tree=mount(()=>PtiloComicChaptersModule({compact:true,chapters,
    onOpenChapter:(ch,page)=>opened.push([ch.chapterId,page])}));
  const count=()=>[...tree().keys()].filter(key=>key.startsWith("comic-chapter-")).length;
  expect(count()).toBe(0);
  tree().get("comic-continue-reading-btn").onPress();
  expect(opened).toEqual([["0",0]]);
  tree().get("comic-toggle-chapters").onPress();
  expect(count()).toBe(8);
  tree().get("comic-chapters-sort-btn").onPress();
  expect(tree().has("comic-chapter-9999")).toBeTrue();
  tree().get("comic-chapters-select-btn").onPress();
  tree().get("comic-toggle-chapters").onPress();
  expect(count()).toBe(0);
});
