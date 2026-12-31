import { batch, signal } from "nsh";
import { fetchBreezeHomeTabs, fetchBreezeShortcut, type BreezeHomeTab, type BreezeShortcut } from "../../src/rossiBackend";

// One visual viewport per workspace. Its lifetime covers layout changes including
// replacing the desktop shell with the compact shell. No per-source history cache.
export function createSceneViewport(pluginId: string, action: BreezeShortcut["action"]) {
  const result = signal<Awaited<ReturnType<typeof fetchBreezeShortcut>> | null>(null);
  const pending = signal(false);
  const error = signal("");
  const page = signal(1);
  let loadedPage = 0;
  let generation = 0;

  const load = async () => {
    if (pending() || result()?.more === false) return;
    const ticket = ++generation;
    const target = loadedPage + 1;
    pending.set(true);
    error.set("");
    try {
      const res = await fetchBreezeShortcut(pluginId, action, target);
      if (ticket !== generation) return;
      const previous = result()?.items ?? [];
      const seen = new Set(previous.map(c => c.comicId));
      const fresh = res.items.filter(item => !seen.has(item.comicId) && seen.add(item.comicId));
      loadedPage = target;
      page.set(target);
      result.set({...res, items: [...previous, ...fresh], more: res.more && fresh.length > 0});
    } catch (e) {
      if (ticket === generation) error.set(String(e));
    } finally {
      if (ticket === generation) pending.set(false);
    }
  };

  const jumpToPage = async (targetPage: number): Promise<boolean> => {
    const total = result()?.totalPages;
    let next = Math.max(1, Math.floor(targetPage));
    if (total && next > total) next = total;
    const ticket = ++generation;
    pending.set(true);
    error.set("");
    try {
      const res = await fetchBreezeShortcut(pluginId, action, next);
      if (ticket !== generation) return false;
      loadedPage = next;
      page.set(next);
      result.set(res);
      return true;
    } catch (e) {
      if (ticket === generation) error.set(String(e));
      return false;
    } finally {
      if (ticket === generation) pending.set(false);
    }
  };

  const retry = () => (result() ? load() : jumpToPage(page()));

  void load();
  return {result, pending, error, page, load, jumpToPage, retry};
}

export function createDiscoverViewport(cloud = false) {
  const selectedPluginId = signal("");
  const railExpanded = signal(true);
  const tabs = signal<readonly BreezeHomeTab[]>([]);
  const activeTabIdx = signal(0);
  const loading = signal(false);
  const error = signal("");
  const breadcrumbs = signal<readonly BreezeShortcut[]>([]);
  const scene = signal<ReturnType<typeof createSceneViewport> | null>(null);
  let generation = 0;
  let offset = 0;
  let requestedTab: string | undefined;

  function show(index: number, crumbs: readonly BreezeShortcut[]) {
    offset = 0;
    activeTabIdx.set(index);
    breadcrumbs.set(crumbs);
    const tab = tabs()[index];
    const action = crumbs.at(-1)?.action ?? (tab?.scene
      ? {type:"openComicList",payload:{scene:tab.scene}} : null);
    // A late result only writes its own detached scene, never the latest view.
    scene.set(action ? createSceneViewport(selectedPluginId(), action) : null);
  }

  function reset(uuid = "") {
    generation++;
    selectedPluginId.set(uuid);
    loading.set(false);
    error.set("");
    tabs.set([]);
    show(0, []);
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
    dispose: () => { generation++; },
    selectTab: (index: number) => {
      if (index !== activeTabIdx() || breadcrumbs().length) show(index, []);
    },
    push: (entry: BreezeShortcut) => show(activeTabIdx(), [...breadcrumbs(), entry]),
    back: () => {
      if (!tabs().length && breadcrumbs().length === 1) reset();
      else show(activeTabIdx(), breadcrumbs().slice(0, -1));
    },
    getOffset: () => offset,
    setOffset: (value: number) => { offset = Math.max(0, value); },
  };
}
export type DiscoverViewport = ReturnType<typeof createDiscoverViewport>;
