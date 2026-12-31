import type { QuillOutboundEvent } from "./quillContract";
import { createMediaDescriptor } from "../../packages/venire-ui/src/components/detail/media_playback_session";
import { buildBaseDetailData, toFileUrl, type LivePtiloArtwork } from "./ptiloBackendCodec";

/** Resolve the clicked file before dropping unmaterialized album neighbors.
 * Never substitute a poster or a different Telegram message for a missing clip. */
export function quillMedia(event: QuillOutboundEvent) {
  const index = event.type === "open_in_reader" ? event.initialIndex : 0;
  const items = event.mediaItems.filter(item => item.localPath &&
    (item.kind !== "document" || /^(video|image)\//i.test(item.mimeType ?? "")));
  const selected = event.mediaItems[index];
  const page = items.indexOf(selected);
  if (page < 0) return null;
  const mediaItems = items.map(item => createMediaDescriptor({
    src: toFileUrl(item.localPath!),
    hints: {siteKey:"telegram", primaryFileType:item.kind, mimeType:item.mimeType},
    fallbackId:`${event.chatId}:${item.id}`, width:item.width, height:item.height, label:item.caption,
  }));
  const originals = mediaItems.map(item => item.src);
  const previews = mediaItems.map(item => item.kind === "image" ? item.src : "");
  const artwork: LivePtiloArtwork = {
    id: `telegram:${event.chatId}:${event.messageId}`,
    sourceLabel:"Telegram", illustId:0, authorId:0,
    artistName:event.type==="open_image_detail"?event.senderName:"Telegram",
    title:selected.caption || selected.localPath?.split("/").pop() || "Telegram",
    previewUrl:previews[page], cover:previews[page],
    pageCount:items.length, pageUrls:originals, originalFileUrls:originals,
    pagePreviewUrls:previews, mediaItems, mediaKind:mediaItems[page].kind,
    width:selected.width ?? 0, height:selected.height ?? 0, createDate:"",
    totalViews:0, bookmarkCount:0, tags:[], isBookmarked:false, authorFollowed:false,
  };
  return { artwork, page, detail:buildBaseDetailData(artwork) };
}
