import type { ReaderLaunch } from "./ptilo/readerLaunch";
import { isSkwirVideoPath } from "./skwirOpenContract";
import type { WulfperlFileEntry } from "./wulfperlBackend";
import { createMediaDescriptor } from "../../packages/venire-ui/src/components/detail/media_playback_session";

/** Keep the browser's visible order. Archive/folder navigation stays independent. */
export function skwirMediaLaunch(path:string, visible:readonly Pick<WulfperlFileEntry,"path"|"isImage"|"isVideo"|"isDir">[]):ReaderLaunch | null {
  const clicked = visible.find(entry=>entry.path===path);

  const dir = path.slice(0,path.lastIndexOf("/")+1);
  const local = clicked ? visible.filter(entry =>
    !entry.isDir && (entry.isImage || entry.isVideo || isSkwirVideoPath(entry.path)) &&
    entry.path.slice(0,entry.path.lastIndexOf("/")+1)===dir) : [];
  if (!clicked?.isVideo && !isSkwirVideoPath(path) && !(clicked?.isImage && local.some(e=>e.isVideo || isSkwirVideoPath(e.path)))) return null;
  const mediaItems = (local.length ? local : [{path,isVideo:true}]).map(entry =>
    createMediaDescriptor({src:entry.path,hints:{siteKey:"skwir",primaryFileType:entry.isVideo?"video":undefined}}));
  const requested = Math.max(0,local.findIndex(entry=>entry.path===path));
  return {
    title:path.slice(path.lastIndexOf("/")+1), requested, count:mediaItems.length, mediaItems,
    playbackMediaKey:mediaItems[requested].mediaKey,
    source:{kind:"ptilo",sourceId:"skwir",artworkId:path,pages:mediaItems.map(m=>({src:m.src}))},
  };
}
