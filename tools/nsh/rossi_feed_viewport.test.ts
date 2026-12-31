// Run in a separate Bun process. Exercise the production feed adapters without
// loading a native host or opening a window.
import { afterEach, expect, mock, test } from "bun:test";

const disposers: Array<() => void> = [];
function signal<T>(value: T) {
  return Object.assign(() => value, {
    set(next: T) { value = next; },
    update(change: (previous: T) => T) { value = change(value); },
  });
}
const jsx = (type: unknown, props: unknown) => ({type, props});
mock.module("react/jsx-dev-runtime", () => ({jsxDEV:jsx, Fragment:"Fragment"}));
mock.module("nsh/jsx-dev-runtime", () => ({jsxDEV:jsx, Fragment:"Fragment"}));
mock.module("nsh/jsx-runtime", () => ({jsx, jsxs:jsx, Fragment:"Fragment"}));
mock.module("nsh", () => ({
  signal, computed:(read: Function) => read, effect:(fn: Function) => fn(),
  cleanup:(fn: () => void) => disposers.push(fn), Image:{}, View:"View", List:"List",
}));

const preferences = {mode:"masonry", style:"overlay", aspect:"masonry", density:0};
const store = {
  cardLayoutMode:() => preferences.mode, cardInfoStyle:() => preferences.style,
  cardAspectMode:() => preferences.aspect, cardDensityOffset:() => preferences.density,
  setCardLayoutMode:async (mode: string) => { preferences.mode = mode; },
  setCardInfoStyle:async (style: string) => { preferences.style = style; },
  setCardAspectMode:async (aspect: string) => { preferences.aspect = aspect; },
  setCardDensityOffset:async (density: number) => { preferences.density = density; },
  cardShowTags:() => true, stringValue:() => "ALL", boolValue:(_key:string, fallback:boolean) => fallback,
};
mock.module("../../nsh/workbench/src/SettingWidgets", () => ({BoardSettings:() => store}));
mock.module("../../nsh/workbench/src/MobileSiteChrome", () => ({SiteChrome:null,SiteScroll:null,SiteTitle:null}));
mock.module("../../nsh/packages/venire-ui/src/i18n/nsh_i18n", () => ({tr:null}));
mock.module("../../nsh/packages/venire-ui/src/components/mobile/VenireEnergyFloatingDock", () => ({resolveMobileBottomPadding:null}));
mock.module("../../nsh/packages/venire-ui/src/components/expressive/expressive_theme", () => ({
  VenireExpressiveThemeProvider:null, useVenireExpressiveTheme:null,
}));
mock.module("../../nsh/workbench/src/ptiloBackend", () => ({
  fetchFeed:() => { throw Error("Unexpected Pixiv request"); }, fetchTrendingTags:null, setBookmark:null,
}));
mock.module("../../nsh/workbench/pages/ptilo_recommend_page_shared", () => ({
  DEFAULT_FALLBACK_COVERS:[], RECOMMEND_REFRESH_THROTTLE_MS:0, RECOMMEND_RETRY_COOLDOWN_MS:0,
  mapThemeColorsToPalette:null, resolveRecommendFeedState:null,
}));
mock.module("../../nsh/workbench/pages/ptilo_recommend_page_cards", () => ({RecommendArtworkCard:null}));
mock.module("../../nsh/workbench/pages/ptilo_recommend_page_sections", () => ({
  RecommendEmptyOrLoadingFeed:null, RecommendHeaderBar:null, RecommendInlinePanels:null,
  RecommendPagingFooter:null, RecommendRankingStrip:null, RecommendTrendingTagsTab:null,
}));

const {RossiFeed} = await import("../../nsh/workbench/pages/rossi/RossiFeed");
const {PtiloRecommendPage, createRecommendLayout} = await import("../../nsh/workbench/pages/PtiloRecommendPage");
const backend = await import("../../nsh/workbench/src/rossiBackend");
type Store = Parameters<typeof createRecommendLayout>[0];
const ok = (data: unknown) => JSON.stringify({ok:true, data});
afterEach(() => {
  while (disposers.length) disposers.pop()!();
  backend.setBreezeFacadeForRuntime(null);
});

test("Rossi and recommendation layouts read live preferences and persist through the same store", () => {
  const layout = createRecommendLayout(store as unknown as Store);
  const otherTab = createRecommendLayout(store as unknown as Store);
  layout.layoutMode.set("stream");
  layout.infoStyle.set("classic");
  layout.aspectMode.set("portrait");
  layout.densityOffset.set(1);
  expect([otherTab.layoutMode(),otherTab.infoStyle(),otherTab.aspectMode(),otherTab.densityOffset()])
    .toEqual(["stream","classic","portrait",1]);
  otherTab.infoStyle.set("overlay");
  expect(layout.infoStyle()).toBe("overlay");
});

test("1,000 books, 12 mounted rows, only 12 previews and at most two concurrent requests", async () => {
  preferences.mode = "masonry";
  preferences.style = "overlay";
  let requests = 0, running = 0, peak = 0, matched = 0, done = 0;
  let resolve!: () => void;
  const finished = new Promise<void>(ready => { resolve = ready; });
  backend.setBreezeFacadeForRuntime({
    initStorage:() => ok({}), bookshelfQuery:() => ok([]),
    callPlugin:async () => {
      requests++;
      peak = Math.max(peak, ++running);
      await Bun.sleep(2);
      running--;
      return ok({data:{normal:{comicInfo:{creator:{name:"A"},tags:["sky"],metadata:[]}}}});
    },
    cardHighlights:async (raw: string) => {
      const batch = JSON.parse(raw).items;
      matched += batch.length;
      done += batch.filter((row: {tags:string[]}) => row.tags.includes("sky")).length;
      if (done === 12) resolve();
      return ok(batch.map(() => ({artist:"A",tags:["sky"]})));
    },
  } as unknown as Parameters<typeof backend.setBreezeFacadeForRuntime>[0]);
  const items = Array.from({length:1000}, (_,id) => backend.normalizeComicSummary("source", {
    id, author:"A", metadata:[{type:"categories",value:["series"]}],
  }));
  let search: string[] = [];
  const node = RossiFeed({items,onSearch:(plugin,term) => { search = [plugin,term]; },onOpenComic:() => {}});
  expect(node.type).toBe(PtiloRecommendPage);
  const rows = node.props.liveWorks();
  expect(rows.length).toBe(1000);
  const active = rows.slice(0,12).map(node.props.prepareArtwork);
  await finished;
  await Bun.sleep(0);
  expect(peak).toBe(2);
  expect(requests).toBe(12);
  expect(matched).toBeLessThanOrEqual(24);
  expect(active[0]().tags[0].kind).toBe("favorite");
  node.props.onArtworkSearch(active[0](),"sky");
  expect(search).toEqual(["source","sky"]);
  node.props.prepareArtwork(rows[0]);
  await Bun.sleep(0);
  expect(requests).toBe(12);
});

test("repacking the weighted wall uses the feed's batch favorite keys, never per-book storage reads", () => {
  const reads:string[] = [];
  backend.setBreezeFacadeForRuntime({
    initStorage:()=>ok({}),
    cardHighlights:async()=>ok([]),
    bookshelfQuery:(op:string) => {
      reads.push(op);
      return ok(["source:1"]);
    },
  } as unknown as Parameters<typeof backend.setBreezeFacadeForRuntime>[0]);
  const layout = createRecommendLayout({...store, boolValue:()=>true} as unknown as Store);
  const items = [1,2].map(id => backend.normalizeComicSummary("source",{id}));
  const node = RossiFeed({items,layout,onSearch(){},onOpenComic(){}});
  const [first,second] = node.props.liveWorks();
  expect(node.props.getItemWeight(first)).toBeGreaterThan(node.props.getItemWeight(second));
  expect(new Set(reads)).toEqual(new Set(["favorites.active_keys"]));
});
