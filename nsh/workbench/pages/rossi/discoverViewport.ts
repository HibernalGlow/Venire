import { createFeedScroll } from "./feedScroll";
import { batch, signal } from "nsh";
import { fetchBreezeHomeTabs, fetchBreezeShortcut, type BreezeHomeTab, type BreezeShortcut } from "../../src/rossiBackend";

// One visual viewport per workspace. Its lifetime covers layout changes including
// replacing the desktop shell with the compact shell. No per-source history cache.
export function createSceneViewport(pluginId: string, action: BreezeShortcut["action"], scroll = createFeedScroll()) {
  const result = signal<Awaited<ReturnType<typeof fetchBreezeShortcut>> | null>(null);
  const pending = signal(false);
  const error = signal("");
  const initial = scroll.read();
  const page = signal(initial.first);
  let failedJump: number | undefined;
  const ready = signal(false);
  let loadedPage = initial.first - 1;
  let generation = 0;

  const load = async () => {
    if (pending() || result()?.more === false) return;
    const ticket = ++generation;
    failedJump = undefined;
    const appending = ready();
    if (appending) scroll.beforeAppend();
    pending.set(true);
    error.set("");
    // Rebuild the saved run serially, deduplicating once. Keep the successful
    // prefix on failure so retry resumes at the failed page. Publish no partial
    // layout while the saved offset is still outside the available content.
    const items = [...(result()?.items ?? [])];
    const seen = new Set(items.map(c => c.comicId));
    let latest = result();
    try {
      do {
        const target = loadedPage + 1;
        const res = await fetchBreezeShortcut(pluginId, action, target);
        if (ticket !== generation) return;
        const previous = items.length;
        for (const item of res.items) {
          if (seen.has(item.comicId)) continue;
          seen.add(item.comicId);
          items.push(item);
        }
        loadedPage = target;
        latest = {...res, items, more: res.more && items.length > previous};
      } while (!ready() && loadedPage < initial.last && latest.more);
    } catch (e) {
      if (ticket === generation) error.set(String(e));
    } finally {
      if (ticket === generation) batch(() => {
        if (appending || !error()) scroll.append(loadedPage);
        page.set(latest ? loadedPage : initial.first);
        result.set(latest);
        if (!error()) ready.set(true);
        pending.set(false);
      });
    }
  };

  const jumpToPage = async (targetPage: number): Promise<boolean> => {
    if (!Number.isFinite(targetPage) || targetPage > 0xffffffff) return false;
    const total = result()?.totalPages;
    let next = Math.max(1, Math.floor(targetPage));
    if (total && next > total) next = total;
    const ticket = ++generation;
    pending.set(true);
    error.set("");
    try {
      const res = await fetchBreezeShortcut(pluginId, action, next);
      if (ticket !== generation) return false;
      failedJump = undefined;
      loadedPage = next;
      scroll.replace(next);
      ready.set(true);
      page.set(next);
      result.set(res);
      return true;
    } catch (e) {
      if (ticket === generation) {
        failedJump = next;
        error.set(String(e));
      }
      return false;
    } finally {
      if (ticket === generation) pending.set(false);
    }
  };

  const retry = () => failedJump == null ? load() : jumpToPage(failedJump);

  void load();
  return {result, pending, error, page, load, jumpToPage, retry, ready, dispose: () => { generation++; }};
}

export function createDiscoverViewport(cloud = false, scroll = createFeedScroll()) {
  const selectedPluginId = signal("");
  const railExpanded = signal(true);
  const tabs = signal<readonly BreezeHomeTab[]>([]);
  const activeTabIdx = signal(0);
  const loading = signal(false);
  const error = signal("");
  const breadcrumbs = signal<readonly BreezeShortcut[]>([]);
  const scene = signal<ReturnType<typeof createSceneViewport> | null>(null);
  let generation = 0;
  let opened = false;
  let requestedTab: string | undefined;

  function show(index: number, crumbs: readonly BreezeShortcut[]) {
    scene()?.dispose();
    if (opened) scroll.replace();
    opened = true;
    activeTabIdx.set(index);
    breadcrumbs.set(crumbs);
    const tab = tabs()[index];
    const action = crumbs.at(-1)?.action ?? (tab?.scene
      ? {type:"openComicList",payload:{scene:tab.scene}} : null);
    // A late result only writes its own detached scene, never the latest view.
    scene.set(action ? createSceneViewport(selectedPluginId(), action, scroll) : null);
  }

  function reset(uuid = "") {
    generation++;
    selectedPluginId.set(uuid);
    loading.set(false);
    error.set("");
    tabs.set([]);
    scene()?.dispose();
    scene.set(null);
    activeTabIdx.set(0);
    breadcrumbs.set([]);
  }

  async function loadPluginHome(uuid: string, preferredTab?: string, initial?: readonly BreezeHomeTab[]) {
    batch(() => {
      reset(uuid);
      requestedTab = preferredTab;
      loading.set(!!uuid);
    });
    if (!uuid) return;
    const ticket = generation;
    const res = initial ? {ok:true as const, tabs:initial} : await fetchBreezeHomeTabs(uuid, cloud).catch(e => ({ok:false as const,error:String(e)}));
    if (generation !== ticket) return;
    batch(() => {
      loading.set(false);
      if (!res.ok) { error.set(res.error); return; }
      tabs.set(res.tabs);
      show(Math.max(0, res.tabs.findIndex(tab => tab.id === preferredTab)), []);
    });
  }

  function openShortcut(uuid: string, entry: BreezeShortcut) {
    batch(() => {
      reset(uuid);
      show(0, [entry]);
    });
  }
  const refresh = () => {
    if (loading() || scene()?.pending()) return;
    if (breadcrumbs().length) show(activeTabIdx(), breadcrumbs());
    else void loadPluginHome(selectedPluginId(), tabs()[activeTabIdx()]?.id ?? requestedTab);
  };
  return {
    selectedPluginId, railExpanded, tabs, activeTabIdx, loading, error, breadcrumbs, scene,
    loadPluginHome, openShortcut, refresh, home: () => reset(),
    // Invalidate late bundles without rendering the plugin home inside a page
    // that is about to be disposed.
    dispose: () => { generation++; scene()?.dispose(); scroll.dispose(); },
    selectTab: (index: number) => {
      if (index !== activeTabIdx() || breadcrumbs().length) show(index, []);
    },
    push: (entry: BreezeShortcut) => show(activeTabIdx(), [...breadcrumbs(), entry]),
    back: () => {
      if (!tabs().length && breadcrumbs().length === 1) reset();
      else show(activeTabIdx(), breadcrumbs().slice(0, -1));
    },
    scroll,
  };
}
export type DiscoverViewport = ReturnType<typeof createDiscoverViewport>;
