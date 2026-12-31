// Development-only responses for the workbench's two image feeds. No product
// screens, navigation, inspector state or layout logic are duplicated here.
import { VenireBreezePictureUrl } from "../../nsh/workbench/src/flutter_parity/venire_source_contracts/breeze_plugin_bridge";

const ok = (data: unknown) => JSON.stringify({ ok: true, data });
const unavailable = JSON.stringify({ ok: false, message: "此操作需要实站模式" });
const titles = ["海风", "云间", "林深处", "远行", "过站", "日落以后"];
export function siteSamples(site: "ptilo" | "rossi", files: string[], urls: string[]) {
  const works = Array.from({ length: 18 }, (_, i) => {
    const index = i % files.length;
    const pages = Array.from({ length: [4, 1, 3][i % 3] }, (_, j) => urls[(index + j) % urls.length]);
    return {
      id: i + 1, title: titles[index] + " · " + (1 + Math.floor(i / files.length)),
      authorName: "Atlas", authorId: 1, width: 900, height: 1200,
      pageCount: pages.length, previewUrl: pages[0], pagePreviewUrls: pages, pageUrls: pages,
      tags: ["插画", "风景", "练习"], totalBookmarks: 137 + 81 * i, totalViews: 2180 + i * 199,
      createDate: "2026-12-01",
    };
  });

  // The startup cache holds ready-to-paint covers, including local file URLs.
  const artworks = works.map(w => ({
    ...w, id: "illust:" + w.id, illustId: w.id, artistName: w.authorName, artistRelation: "neutral",
    cover: w.previewUrl, sourceLabel: "Pixiv", bookmarkCount: w.totalBookmarks,
    tags: w.tags.map(name => ({ name })), authorFollowed: false, isBookmarked: false,
  }));
  const PtiloBackend = {
    backendStatus: () => JSON.stringify({ ok: true, available: true }),
    async dispatchJson(method: string, params: string) {
      const args = JSON.parse(params);
      switch (method) {
        case "workspace.list": return ok({ activeWorkspaceId: site });
        case "workspace.switch": return ok({ activeWorkspaceId: args.workspaceId });
        case "workspace.session.get": return ok({ activeTab: "recommend" });
        case "auth.status": return ok({ authenticated: false, totalAccounts: 0 });
        case "settings.get": return ok(args.key === "nsh.startupCache.v1" ? JSON.stringify({ artworks }) : null);
        case "settings.export": return ok({});
        case "settings.set":
        case "workspace.session.save": return ok(null);
        case "user.illustrations":
        case "illustration.related": return ok({ items: works.slice(0, 6) });
        case "feed.walkthrough":
        case "feed.following":
        case "feed.new_illusts":
        case "ranking.feed":
        case "search.trending_tags": return ok({ items: [] });
        case "bubbles.load": return ok([]);
        case "bubbles.save": return ok(null);
        default: return unavailable;
      }
    },
    dispatchJsonSync: () => unavailable,
  };
  const PtiloArtworkFacade = {
    async illustrationDetail(id: number) {
      const summary = works.find(w => w.id === id);
      return summary ? ok({ summary, pageSlots: summary.pageUrls, caption: summary.title }) : unavailable;
    },
    illustrationComments: async () => ok([{ id: 1, userName: "Mika", comment: "很喜欢这组图的色彩。" }]),
    bookmarkAdd: async () => ok(null), bookmarkRemove: async () => ok(null),
    userFollow: async () => ok(null), userUnfollow: async () => ok(null),
    keepToggle: async () => unavailable,
  };

  const comics = works.map((w, i) => ({
    comicId: String(w.id), title: w.title, creator: { name: w.authorName },
    cover: { path: files[i % files.length], width: w.width, height: w.height },
    tags: ["短篇", "彩色"], pageCount: files.length, updatedAt: w.createDate,
  }));
  const BreezeFacade = {
    initStorage: () => ok(null),
    configureNetwork: () => ok(null),
    aggregateSearch: async () => ok({ outcomes: [{ pluginId: "Atlas", ok: true, items: comics }] }),
    installPlugin: async () => unavailable,
    setPluginEnabled: () => unavailable,
    reorderPlugins: () => unavailable,
    deletePlugin: async () => unavailable,
    cancelTaskGroup: async () => ok(null),
    getPluginConfig: () => unavailable,
    setPluginConfig: () => unavailable,
    validateCloudSync: () => unavailable,
    testCloudSync: async () => unavailable,
    runCloudSync: async () => unavailable,
    listPlugins: () => ok({ items: ["Atlas", "Studio"].map(name =>
      ({ uuid: name, getInfoJson: JSON.stringify({ name }), isEnabled: true })) }),
    bookshelfQuery: (op: string) => ok(op.endsWith(".get") || op === "rossi.preferences" ? null : []),
    bookshelfMutate: () => unavailable,
    async callPlugin(_source: string, method: string, params: string) {
      switch (method) {
        case "getPluginHomePagesBundle": return ok({ data: {
          pages: [{ title: "漫画", scene: { fnPath: "books" } }],
        } });
        case "books": return ok({ items: comics, hasMore: false });
        case "getComicDetail": return ok({
          comicInfo: comics.find(c => c.comicId === JSON.parse(params).comicId),
          eps: [1, 2, 3].map(order => ({ id: String(order), order, name: "第 " + order + " 话" })),
        });
        case "getChapter": return ok({ pages: files });
        default: return unavailable;
      }
    },
    async resolvePictureFile(url: string) {
      const ref = VenireBreezePictureUrl.tryDecode(url);
      return ref && files.includes(ref.path) ? ok({ path: ref.path }) : unavailable;
    },
  };
  return { PtiloBackend, PtiloArtworkFacade, BreezeFacade };
}
