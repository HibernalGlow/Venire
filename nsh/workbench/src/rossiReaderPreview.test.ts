import {expect, test} from "bun:test";
import {artworkReaderLaunch, breezeComicReaderLaunch} from "./ptilo/readerLaunch";
import {mapIllustSummary} from "./ptiloBackendCodec";
import {previewFeed} from "./rossiDetail";

test("Breeze shares resolved detail files and unloaded plugin refs without replacing the chapter", () => {
  const feed = previewFeed("demo", "book", {data: {preview: {
    items: [{thumbnail: {path:"thumb.png"}}], paging:{total:55, page:1, pages:3},
  }}});
  expect(feed.total).toBe(55);
  const originals = ["https://test/a.png","https://test/b.png","https://test/c.png"];
  const launch = breezeComicReaderLaunch({
    pluginId:"demo", comicId:"book", chapterId:"ch", chapterTitle:"Chapter", title:"Title",
    chapterOrder:0, chapters:[{chapterId:"ch",title:"Chapter"}], pages:originals,
    mediaHints:[{originalName:"page-one.png"}],
    thumbnailAt: i => ["file:///tmp/shared%20preview.png", feed.items[0].url][i],
  });
  expect(launch?.source).toMatchObject({pages:[
    {src:originals[0], originalName:"page-one.png", thumbnailUrl:"/tmp/shared preview.png"},
    {src:originals[1], thumbnailUrl:feed.items[0].url},
    {src:originals[2]},
  ]});
});

test("Pixiv uses the mounted detail cache and keeps the original slot", () => {
  const src = "https://i.pximg.net/img-original/p0.png";
  const art = mapIllustSummary({id:1, title:"Title", pageCount:1,
    pageUrls:[src], pagePreviewUrls:["https://i.pximg.net/thumb.jpg"]}, "");
  const launch = artworkReaderLaunch(art,
    undefined, 0, () => "file:///tmp/cache.jpg");
  expect(launch?.source).toMatchObject({pages:[{src, thumbnailUrl:"/tmp/cache.jpg"}]});
});
