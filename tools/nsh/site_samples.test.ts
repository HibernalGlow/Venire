import { expect, test } from "bun:test";
import { siteSamples } from "./site_samples";
import { mapArtworkDetail } from "../../nsh/workbench/src/ptiloBackendCodec";
import {
  fetchBreezeChapterPages, fetchBreezeComicDetail, fetchBreezeHomeTabs, fetchBreezeScene,
  listInstalledBreezePlugins, resolveBreezeCover, setBreezeFacadeForRuntime,
} from "../../nsh/workbench/src/rossiBackend";

const files = Array.from({ length: 6 }, (_, i) => "/tmp/art_" + i + ".jpg");
const urls = files.map(path => "file://" + path);

test("Ptilo preview startup cache and real detail codec agree on artwork and page order", async () => {
  const { PtiloBackend, PtiloArtworkFacade } = siteSamples("ptilo", files, urls);
  const reply = await PtiloBackend.dispatchJson("settings.get", '{"key":"nsh.startupCache.v1"}');
  const items = JSON.parse(JSON.parse(reply).data).artworks;
  expect(items).toHaveLength(18);
  for (const item of items) {
    const detail = JSON.parse(await PtiloArtworkFacade.illustrationDetail(item.illustId)).data;
    const { data, slots } = mapArtworkDetail(item, detail);
    expect(data.title).toBe(item.title);
    expect(slots).toEqual(item.pageUrls);
    expect(slots[0]).toBe(item.cover);
  }
});

test("Rossi preview resolves the real plugin, feed, chapter and detail adapters offline", async () => {
  const { BreezeFacade } = siteSamples("rossi", files, urls);
  setBreezeFacadeForRuntime(BreezeFacade);
  try {
    const plugins = listInstalledBreezePlugins();
    expect(plugins).toHaveLength(2);
    const pluginId = plugins[0].uuid;
    const home = await fetchBreezeHomeTabs(pluginId);
    if (!home.ok) throw Error(home.error);
    const feed = await fetchBreezeScene(pluginId, home.tabs[0].scene!, 1);
    expect(feed.items).toHaveLength(18);
    expect(feed.more).toBe(false);
    const book = feed.items[0];
    expect(await resolveBreezeCover(book.coverUrl)).toBe(urls[0]);
    const { detail } = await fetchBreezeComicDetail(book);
    expect(detail.title).toBe(book.title);
    const chapter = await fetchBreezeChapterPages({ pluginId, comicId: book.comicId, chapterId: "1" });
    if (!chapter.ok) throw Error(chapter.error);
    expect(chapter.pages).toHaveLength(files.length);
  } finally {
    setBreezeFacadeForRuntime(null);
  }
});
