import { expect, test } from "nsh/test";
import { createMediaDescriptor, detectMediaKindFromUrl } from "../../packages/venire-ui/src/components/detail/media_playback_session";
import { buildBaseDetailData, mapBooruPost } from "./ptiloBackendCodec";
import { artworkReaderLaunch, breezeComicReaderLaunch } from "./ptilo/readerLaunch";
import { createOriginalResolver } from "./ptilo/originalMedia";
import { normalizeQuillOutboundEvent } from "./quillContract";
import { quillMedia } from "./quillMedia";
import { skwirMediaLaunch } from "./skwirMedia";
import { normalizeSkwirEvent } from "./skwirOpenContract";

test("MIME, path, unknown originals and Pixiv frame source", () => {
  expect(detectMediaKindFromUrl("https://cdn/a",{mimeType:" Video/WebM; codecs=vp9"})).toBe("video");
  expect(detectMediaKindFromUrl("https://cdn/a.MOV?expires=3")).toBe("video");
  expect(detectMediaKindFromUrl("https://cdn/a.png?poster=b.mp4")).toBe("image");
  expect(createMediaDescriptor({src:"https://cdn/u"}).needsProbe).toBe(true);
  const u = createMediaDescriptor({src:"https://cdn/no-extension",hints:{
    siteKey:"pixiv", isUgoira:true, ugoiraIllustId:42,
  }});
  expect(u.mediaKey).toBe("pixiv:ugoira:42");
  expect(u.needsProbe).toBe(false);
  expect(detectMediaKindFromUrl("https://cdn/img-zip-ugoira/x.zip")).toBe("image");
});

function work(token:string) {
  const url = "https://cdn/clip?token="+token;
  return mapBooruPost({
    sourceId:"kemono", nativeId:"42", originalUrl:"https://cdn/1.jpg",
    mediaHeaders:{Referer:"https://site/"}, pageUrls:["https://cdn/1.jpg",url],
    attachments:[
      {id:"movie",url,contentType:"video/mp4; charset=binary",previewUrl:"https://cdn/thumb"},
      {url:"https://cdn/preview.mp4",previewOnly:true},
    ],
  }, "Kemono","");
}
test("mixed attachments preserve selected original, headers, order and identity across renewal", () => {
  const art=work("old");
  const detail=buildBaseDetailData(art);
  const launch=artworkReaderLaunch(art,detail,1)!;
  expect(launch.mediaItems?.map(m=>m.kind)).toEqual(["image","video"]);
  expect(launch.playbackMediaKey).toBe(work("new").mediaItems?.[1].mediaKey);
  expect(launch.mediaItems?.[1].headers?.Referer).toBe("https://site/");
  expect(launch.requested).toBe(1);
  expect(launch.count).toBe(2);
  expect(launch.source.kind==="ptilo" && launch.source.pages[1].src).toBe("https://cdn/clip?token=old");
  const preview=mapBooruPost({id:"1",previewUrl:"https://cdn/preview.jpg",primaryFileType:"video"},"Booru","");
  expect(artworkReaderLaunch(preview)).toBeNull();
});

test("pending requests share one re-sign and do not accept another attachment",async()=>{
  const item=work("old").mediaItems![1];
  let probes=0, refreshes=0;
  const resolve=createOriginalResolver(async m=>{
    probes++;
    return m.src===item.src?"expired":"video";
  },async()=>{refreshes++;return work("new").mediaItems![1]});
  const [detail,reader]=await Promise.all([resolve(item),resolve(item)]);
  expect(probes).toBe(2);
  expect(refreshes).toBe(1);
  expect(detail).toBe(reader);
  expect(reader.src).toBe("https://cdn/clip?token=new");
  const wrong=createOriginalResolver(async()=>"expired",async()=>work("new").mediaItems![0]);
  expect(await wrong(item).catch(()=>null)).toBeNull();
});

test("a second expired response stops and manual retry can succeed",async()=>{
  const item=work("old").mediaItems![1];
  let attempts=0;
  const resolve=createOriginalResolver(async()=>++attempts<=2?"expired":"video",async()=>work("new").mediaItems![1]);
  expect(await resolve(item).catch(()=>null)).toBeNull();
  expect(attempts).toBe(2);
  expect((await resolve(item)).needsProbe).toBe(false);
});

test("Telegram keeps clicked item through malformed and unavailable neighbors",()=>{
  const raw={type:"open_in_reader",chatId:"1",messageId:"23",initialIndex:3,mediaItems:[
    null,{id:"1",kind:"video"},{id:"2",kind:"image",localPath:"/t/1.png"},
    {id:"3",kind:"video",localPath:"/t/clip #1?.mp4"},
  ]};
  const event=normalizeQuillOutboundEvent(raw)!;
  const target=quillMedia(event)!;
  expect(target.page).toBe(1);
  expect(target.artwork.mediaItems?.[1].src).toBe("file:///t/clip%20%231%3F.mp4");
  expect(target.artwork.mediaItems?.[1].kind).toBe("video");
  expect(quillMedia(normalizeQuillOutboundEvent({...raw,initialIndex:1})!)).toBeNull();
  expect(normalizeQuillOutboundEvent({...raw,initialIndex:0})).toBeNull();
});

test("Skwir native listing and browser keep current order without including adjacent folders",()=>{
  const paths=["/d/2.png","/d/sub/3.mov","/d/1.mp4","/d/0.png"];
  const event=normalizeSkwirEvent({type:"open",source:paths[2],mediaPaths:paths})!;
  if(event.type!=="open") throw Error();
  const entries=event.mediaPaths!.map(path=>({path,isImage:path.endsWith(".png"),isVideo:path.endsWith(".mp4"),isDir:false}));
  const launch=skwirMediaLaunch(event.source,entries)!;
  expect(launch.requested).toBe(1);
  expect(launch.mediaItems?.map(m=>m.kind)).toEqual(["image","video","image"]);
  expect(skwirMediaLaunch(paths[0],entries)?.requested).toBe(0);
  expect(skwirMediaLaunch(paths[2],[])?.count).toBe(1);
  expect(skwirMediaLaunch("/d/archive.zip",entries)).toBeNull();
});

test("Rossi chapter media retain the original chapter index and stable key",()=>{
  const params={pluginId:"a",comicId:"2",chapterId:"3",chapterTitle:"test",chapterOrder:1,
    title:"a",chapters:[],requested:1,pages:["/folder/1.png","https://cdn/video.mp4?expires=2"]};
  const a=breezeComicReaderLaunch(params)!;
  const b=breezeComicReaderLaunch({...params,chapterId:"4"})!;
  expect(a.mediaItems?.[1].kind).toBe("video");
  expect(a.mediaItems?.[1].mediaKey===b.mediaItems?.[1].mediaKey).toBe(false);
  expect(a.requested).toBe(1);
});

import { resolveGif } from "./ptilo/ugoiraPlayback";
import type { RpcDispatcher } from "./ptiloBackendCodec";

test("detail finishing a probe before Reader mounts still shares its result and can renew", async()=>{
  const item = work("old").mediaItems![1];
  let probes = 0;
  const resolve = createOriginalResolver(async () => ++probes === 2 ? "expired" : "video",
    async () => work("renewed").mediaItems![1]);
  const result = await resolve(item);
  expect(await resolve(item)).toBe(result);
  expect(probes).toBe(1);
  const [retry, concurrent] = await Promise.all([result.retryOriginal!(), result.retryOriginal!()]);
  expect(retry).toBe(concurrent);
  expect(retry.src).toBe("https://cdn/clip?token=renewed");
  expect(probes).toBe(3);
});

test("Ugoira accepts an offline file without extension, drops stale paths and shares conversion",async()=>{
  let calls = 0;
  const rpc:RpcDispatcher = async <T>(method:string, params?:Record<string,unknown>)=>{
    expect(method).toBe("illustration.ugoira_resolve_gif");
    expect(params?.illustId).toBe(19);
    return {gifPath:"/local/offline frame "+(++calls), frames:[{delayMs:80},{delayMs:145}]} as T;
  };
  const [a,b]=await Promise.all([resolveGif(19,rpc),resolveGif(19,rpc)]);
  expect(a).toBe(b);
  expect(a?.gifPath).toBe("file:///local/offline%20frame%201");
  expect(a?.frames?.[1].delayMs).toBe(145);
  expect(await resolveGif(19,rpc)).toBe(a);
  expect(calls).toBe(1);
  a!.invalidate();
  const current=await resolveGif(19,rpc);
  a!.invalidate();
  expect(await resolveGif(19,rpc)).toBe(current);
  expect(calls).toBe(2);
});

test("Ugoira offline failure, metadata and a remote poster are never playable cache hits",async()=>{
  let attempts = 0;
  const rpc:RpcDispatcher = async <T>()=>{
    attempts++;
    if(attempts===1) throw new Error("offline");
    return [null,null,{frames:[{delay:100}]},{path:"https://cdn/poster.jpg"},{path:"/local/cache.gif"}][attempts] as T;
  };
  for(let i=0;i<3;i++) expect(await resolveGif(20,rpc)).toBeNull();
  expect((await resolveGif(20,rpc))?.gifPath).toBe("file:///local/cache.gif");
  expect(attempts).toBe(4);
});

test("Telegram's embedded video opens the selected detail page and keeps it on Reader entry",()=>{
  const raw={type:"open_image_detail",chatId:"1",messageId:"23",senderName:"Example",initialIndex:3,mediaItems:[
    null,{id:"1",kind:"video"},{id:"2",kind:"image",localPath:"/t/1.png"},
    {id:"3",kind:"video",localPath:"/t/clip"},
  ]};
  const target=quillMedia(normalizeQuillOutboundEvent(raw)!)!;
  expect(target.page).toBe(1);
  expect(target.detail.mediaItems?.[1].kind).toBe("video");
  const launch=artworkReaderLaunch(target.artwork,target.detail,target.page)!;
  expect(launch.requested).toBe(1);
  expect(launch.mediaItems?.[1].src).toBe("file:///t/clip");
  expect(launch.playbackMediaKey).toBe(target.detail.mediaItems?.[1].mediaKey);
  expect(quillMedia(normalizeQuillOutboundEvent({...raw,initialIndex:1})!)).toBeNull();
});

test("Telegram photo details keep the selected image and sender in a mixed album", () => {
  const event = normalizeQuillOutboundEvent({
    type: "open_image_detail", chatId: "-11", messageId: "811", senderName: "Ada",
    initialIndex: 2,
    mediaItems: [
      { id: "809:72", kind: "image", localPath: null },
      { id: "810:73", kind: "video", localPath: "/t/clip.mp4" },
      { id: "811:74", kind: "image", localPath: "/t/photo.jpg", caption: "Lake" },
    ],
  })!;
  const target = quillMedia(event)!;
  expect(target.artwork.artistName).toBe("Ada");
  expect(target.artwork.title).toBe("Lake");
  expect(target.artwork.id).toBe("telegram:-11:811");
  expect(target.page).toBe(1);
  expect(target.detail.mediaItems?.[1].kind).toBe("image");
  expect(target.detail.mediaItems?.[1].src).toBe("file:///t/photo.jpg");
  expect(artworkReaderLaunch(target.artwork, target.detail, target.page)?.requested).toBe(1);
});

test("Telegram streams before completion and keeps the same seekable input in Reader", () => {
  const streamUrl = "http://127.0.0.1:54321/quill/0123456789abcdef0123456789abcdef/video";
  const event = (url: string, kind = "video", type = "open_image_detail") =>
    normalizeQuillOutboundEvent({ type, chatId: "-11", messageId: "812", senderName: "Ada",
      initialIndex: 1, mediaItems: [
        { id: "811:74", kind: "image", localPath: "/t/photo.jpg" },
        { id: "812:75", kind, streamUrl: url, localPath: null },
      ] })!;
  const target = quillMedia(event(streamUrl))!;
  const selected = target.detail.mediaItems?.[target.page];
  expect(target.page).toBe(1);
  expect(selected?.kind).toBe("video");
  expect(selected?.src).toBe(streamUrl);
  expect(selected?.needsProbe).toBe(false);
  const launch = artworkReaderLaunch(target.artwork, target.detail, target.page)!;
  expect(launch.mediaItems?.[1].src).toBe(streamUrl);
  expect(launch.playbackMediaKey).toBe(selected?.mediaKey);
  const reopened = quillMedia(event(streamUrl.replace("54321", "54322")))!;
  expect(reopened.detail.mediaItems?.[1].mediaKey === selected?.mediaKey).toBe(false);
  expect(selected?.mediaKey.includes("0123456789abcdef")).toBe(false);
  const neighbor = normalizeQuillOutboundEvent({ ...event(streamUrl), initialIndex: 0 })!;
  expect(neighbor.mediaItems[1].streamUrl).toBeUndefined();
  expect(quillMedia(neighbor)?.artwork.pageCount).toBe(1);
  expect(quillMedia(event(streamUrl, "image"))).toBeNull();
  expect(quillMedia(event(streamUrl, "video", "open_in_reader"))).toBeNull();
  for (const bad of [streamUrl + "?next=1", streamUrl.replace("127.0.0.1", "example.org"),
    streamUrl.replace("54321", "65536"), "file:///tmp/part.mp4"]) {
    expect(quillMedia(event(bad))).toBeNull();
  }
});
