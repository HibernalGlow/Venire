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
