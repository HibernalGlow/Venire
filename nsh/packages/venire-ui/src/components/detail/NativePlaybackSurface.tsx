import { detailSchemeFromExpressiveColors } from "./detail_tokens";
// The native player keeps its own clock. A surface observes a ticket, and
// cannot seek, stop or revive a decoder after the Reader has taken over.
import { cleanup, effect, Image, nativeComponent, signal, Text, View } from "nsh";
import { addTranslations, t } from "nsh/i18n";
import { Icon, IconButton, Button, Slider } from "nsh-m3";
import { PLAY_ARROW, PAUSE, VOLUME_UP, VOLUME_OFF } from "nsh-m3/icons/rounded";
import { Reader } from "venire-reader";
import { useVenireExpressiveTheme } from "../expressive";
import type { VenireUnifiedMediaSurfaceProps } from "./VenireUnifiedMediaSurface";

interface PlaybackBridge {
  mediaAvailable(): boolean;
  mediaAttach(input: Record<string, unknown>): number;
  mediaControl(ticket: number, command: Record<string, unknown>): void;
  mediaStatus(ticket: number): string;
  mediaDetach(ticket: number): void;
  mediaReaderVisible(visible: boolean): void;
}
const bridge = Reader as unknown as Partial<PlaybackBridge>;
export const nativePlaybackAvailable = () => bridge.mediaAvailable?.() === true;
export function coverDetailPlayback() {
  if (!nativePlaybackAvailable()) return;
  bridge.mediaReaderVisible?.(true);
  cleanup(() => bridge.mediaReaderVisible?.(false));
}
const Picture = nativeComponent<{ticket: number}, {}>("dev.venire/media", {props:["ticket"], events:[]});
interface Projection {
  ready: boolean;
  buffering: boolean;
  repeat: boolean;
  playing: boolean;
  muted: boolean;
  rate: number;
  currentTimeSec: number;
  durationSec: number;
  error?: string;
}
const words = {
  enter: ["在阅读器中播放", "Open in Reader"], play:["播放","Play"], pause:["暂停","Pause"],
  mute:["静音","Mute"], sound:["取消静音","Unmute"], seek:["播放进度","Position"],
  retry:["重试","Retry"], error:["无法播放此媒体","Unable to play this media"],
  loop:["循环","Loop"], once:["单次","Once"], buffering:["正在缓冲…","Buffering…"],
  preparing:["正在载入…","Loading…"],
} as const;
let registered = false;
function labels() {
  if (registered) return;
  const zh: Record<string,string> = {}, en: Record<string,string> = {};
  for (const [key,pair] of Object.entries(words)) {
    zh["ptilo.playback."+key] = pair[0];
    en["ptilo.playback."+key] = pair[1];
  }
  addTranslations({zh,"zh-CN":zh,en});
  registered = true;
}
const label = (key:keyof typeof words) => t("ptilo.playback."+key);
const clock = (v:number) => Math.floor(v/60)+":"+String(Math.floor(v%60)).padStart(2,"0");

export function NativePlaybackSurface(props: VenireUnifiedMediaSurfaceProps) {
  labels();
  const theme = useVenireExpressiveTheme();
  const scheme = () => props.scheme ?? detailSchemeFromExpressiveColors(theme().colors, theme().isDark, theme().amoledBlack);
  const ticket = signal(0);
  const state = signal<Projection | null>(null);
  const failed = signal(false);
  const drag = signal<number | null>(null);
  const revision = signal(0);
  const refreshing = signal(false);
  let retry = () => revision.update(v => v + 1);
  effect(() => {
    revision();
    if (!nativePlaybackAvailable()) { failed.set(true); return; }
    const media = props.media;
    const owner = props.surfaceRole;
    const resolve = props.resolveUgoira;
    let disposed = false;
    let id = 0;
    let timer: ReturnType<typeof setInterval> | undefined;
    failed.set(false);
    refreshing.set(false);
    let invalidateGif: (() => void) | undefined;
    retry = () => {
      if (disposed || refreshing()) return;
      if (!id) { revision.update(v => v + 1); return; }
      const restart = async () => {
        if (media.kind === "ugoira" && media.ugoiraIllustId && resolve) {
          invalidateGif?.();
          const result = await resolve(media.ugoiraIllustId);
          if (!result?.gifPath) return;
          invalidateGif = result.invalidate;
          return {src:result.gifPath,headers:{}};
        }
        const next = media.retryOriginal ? await media.retryOriginal() : media;
        if (next.mediaKey !== media.mediaKey || next.kind !== media.kind) return;
        return {src:next.src,headers:next.headers ?? {}};
      };
      refreshing.set(true);
      void restart().then(source => {
        if (disposed || !source) return;
        bridge.mediaControl?.(id,{type:"retry", ...source});
      }).catch(() => {
        // Keep showing the error. A manual retry can re-resolve an expired URL.
      }).finally(() => { if (!disposed) refreshing.set(false); });
    };
    state.set(null);
    drag.set(null);
    ticket.set(0);
    const attach = (src?:string) => {
      if (disposed) return;
      if (!src) { failed.set(true); return; }
      id = bridge.mediaAttach?.({mediaKey:media.mediaKey, src, owner, muted:true, repeat:true,
        headers:media.headers ?? {}}) ?? 0;
      if (!id) { failed.set(true); return; }
      ticket.set(id);
      let last = "";
      timer = setInterval(() => {
        if (disposed) return;
        const raw = bridge.mediaStatus?.(id) ?? "null";
        // No ownership while covered. Preserve the last projection until return.
        if (raw !== "null" && raw !== last) {
          last = raw;
          state.set(JSON.parse(raw) as Projection | null);
        }
      }, 100);
    };
    if (media.kind === "ugoira" && media.ugoiraIllustId && resolve) {
      void resolve(media.ugoiraIllustId).then(result => {
        invalidateGif = result?.invalidate;
        attach(result?.gifPath);
      }, () => attach());
    } else attach(media.src);
    cleanup(() => {
      disposed = true;
      if (timer !== undefined) clearInterval(timer);
      if (id) bridge.mediaDetach?.(id);
    });
  });
  const send = (type:string, patch:Record<string,unknown>={}) =>
    bridge.mediaControl?.(ticket(),{type,...patch});
  const toggle = () => send(state()?.playing ? "pause":"play");
  const duration = () => state()?.durationSec ?? 0;
  const position = () => drag() ?? state()?.currentTimeSec ?? 0;
  const error = () => failed() || !!state()?.error;
  return (
    <View testID={`native-media-${props.surfaceRole}`} class="w-full flex-col overflow-hidden"
      style={{flex:props.fillContainer?1:undefined,height:props.fillContainer?"100%":props.height,
        backgroundColor:scheme().surfaceContainer}}>
      <View testID={`native-media-picture-${props.surfaceRole}`} class="relative flex-1 w-full items-center justify-center" style={{pointerEvents:"box-only"}}
        accessibilityLabel={label(props.onOpenReader ? "enter":state()?.playing?"pause":"play")}
        onPress={() => props.onOpenReader ? props.onOpenReader() : toggle()}>
        {ticket() ? <Picture class="absolute inset-0" ticket={ticket()} /> : null}
        {!state()?.ready && props.media.posterUrl ?
          <Image class="absolute inset-0" src={props.media.posterUrl!} style={{objectFit:"contain"}} /> : null}
        {!state()?.ready || state()?.buffering || error() ? <Text class="rounded-full px-3 py-1 text-sm"
          style={{color:scheme().onSurface,backgroundColor:scheme().surfaceContainerHigh}}>
          {label(error()?"error":state()?.ready?"buffering":"preparing")}</Text> : null}
      </View>
      {error() ? <Button variant="text" label={label("retry")}
        disabled={refreshing()} onPress={() => retry()} /> :
        <View class="flex-row items-center px-1">
          <IconButton variant="text" accessibilityLabel={label(state()?.playing?"pause":"play")} onPress={toggle}>
            <Icon source={state()?.playing ? PAUSE:PLAY_ARROW} size={20} color={scheme().onSurface}/>
          </IconButton>
          <Text class="text-xs" style={{color:scheme().onSurfaceVariant}}>{clock(position())}</Text>
          <View class="flex-1 px-2">
            <Slider accessibilityLabel={label("seek")} min={0} max={Math.max(duration(),0.01)}
              disabled={!duration()} value={Math.min(position(),duration())}
              onChange={e=>drag.set(typeof e.value==="number"?e.value:e.value[0])}
              onChangeEnd={e=>{
                send("seek",{positionMs:Math.round((typeof e.value==="number"?e.value:e.value[0])*1000)});
                drag.set(null);
              }}/>
          </View>
          <Button variant="text" label={String(state()?.rate ?? 1)+"×"}
            onPress={()=>send("setRate",{rate:({0.5:1,1:1.5,1.5:2,2:0.5} as Record<number,number>)[state()?.rate??1]??1})}/>
          {!props.compact ? <Button variant="text" label={label(state()?.repeat===false?"once":"loop")}
            onPress={()=>send("setLoopFile",{enabled:state()?.repeat===false})}/> : null}
          {props.media.kind==="video" ? <IconButton variant="text"
            accessibilityLabel={label(state()?.muted?"sound":"mute")}
            onPress={()=>send("setMuted",{muted:!state()?.muted})}>
            <Icon source={state()?.muted ? VOLUME_OFF:VOLUME_UP} size={20} color={scheme().onSurface}/>
          </IconButton> : null}
        </View>}
    </View>
  );
}
