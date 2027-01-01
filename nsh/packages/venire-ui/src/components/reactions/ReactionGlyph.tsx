import { Image, signal, Text } from "nsh";
import type { ReactionEmoji } from "./types";

export function ReactionGlyph(props:{item: ReactionEmoji; size:number}) {
  const failed = signal("");
  const src = () => props.item.imageRef?.trim() ?? "";
  return src() && src() !== failed()
    ? <Image src={src()} onError={() => failed.set(src())}
        style={{width:props.size,height:props.size,borderRadius:props.size / 2}} />
    : <Text style={{fontSize:props.size,lineHeight:props.size + 3}}>{props.item.glyph || "★"}</Text>;
}
