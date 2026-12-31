// The Reader outlives the detail that launched it. Release its native layer
// while browsing, including GPU resources, keyboard focus and auto-turn timers.
import { signal } from "nsh";
import { PtiloReaderHost } from "../../src/PtiloReaderHost";
import { fetchBreezeChapterPages } from "../../src/rossiBackend";
import { breezeComicReaderLaunch, type BreezeComicChapterRef } from "../../src/ptilo/readerLaunch";
import type { RossiPages } from "./rossiPages";

export function RossiReaderPage(props:{reader:RossiPages["reader"]}) {
  const {reader} = props;
  const status = signal<{ticket:number;chapter:BreezeComicChapterRef;loading:boolean} | null>(null);
  const chapterStatus = () => {
    const pending=status();
    return pending && reader.current(pending.ticket) ? pending : null;
  };
  async function selectChapter(chapter:BreezeComicChapterRef) {
    const launch=reader.launch();
    if (!launch || launch.source.kind !== "breezeComic") return;
    const source=launch.source;
    const ticket=reader.begin();
    if (ticket === undefined) return;
    status.set({ticket,chapter,loading:true});
    const result=await fetchBreezeChapterPages({
      pluginId:source.pluginId,comicId:source.comicId,chapterId:chapter.chapterId,
      requestId:chapter.requestId,storageChapterId:chapter.storageChapterId,extern:chapter.extern,
    }).catch(()=>null);
    if (!reader.current(ticket)) return;
    const next=result?.ok && breezeComicReaderLaunch({
      title:source.comicTitle ?? launch.title,artist:launch.artist,tags:launch.tags,
      pluginId:source.pluginId,comicId:source.comicId,chapters:source.chapters,
      chapterId:chapter.chapterId,chapterTitle:chapter.title,chapterOrder:chapter.order ?? 0,
      pages:result.pages,mediaHints:result.mediaHints,requested:0,
    });
    if (next) {
      status.set(null);
      reader.start(ticket,next);
    } else status.set({ticket,chapter,loading:false});
  }
  return <If when={reader.active() && !!reader.launch()}>
    <Each of={[reader.generation()]} key={id=>id}>{() =>
      <PtiloReaderHost launch={reader.launch()!} onClose={reader.close}
        onSelectChapter={selectChapter} chapterStatus={chapterStatus}
        retryChapter={()=>{const retry=chapterStatus(); if (retry && !retry.loading) void selectChapter(retry.chapter);}} />
    }</Each>
  </If>;
}
