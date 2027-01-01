import { computed, Image, signal, Text, View } from "nsh";
import type { ReactionController, ReactionEmoji } from "./types";

// Paint the system glyph until the custom image or cached Twemoji PNG loads.
// Image failures advance through the adapter's ordered sources without IO in Crux.
export function ReactionGlyph(props:{item:ReactionEmoji; size:number; controller:ReactionController; twemoji?:boolean}) {
  const sources = computed(()=>{
    const image=props.item.imageRef?.trim();
    if (image) return [image];
    const enabled=props.twemoji ?? props.controller.view().wheelConfig.useTwitterEmojiFont;
    return enabled ? props.controller.glyphSources?.(props.item.glyph) ?? [] : [];
  });
  const failed=signal<readonly string[]>([]);
  const loaded=signal("");
  const src=()=>sources().find(url=>!failed().includes(url));
  const renderImage=(url:string)=><Image src={url} onLoad={()=>loaded.set(url)}
    onError={()=>failed.update(list=>[...list.slice(-6),url])}
    style={{position:"absolute",width:props.size,height:props.size,borderRadius:props.item.imageRef ? props.size/2 : 0}}/>;
  return <View class="items-center justify-center" style={{width:props.size,height:props.size+3}}>
    {!src() || loaded()!==src() ? <Text style={{fontSize:props.size,lineHeight:props.size+3}}>{props.item.glyph || "★"}</Text> : null}
    {src() ? renderImage(src()!) : null}
  </View>;
}
