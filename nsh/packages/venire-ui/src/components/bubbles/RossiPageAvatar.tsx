import { Image, signal, View, type ImageAsset } from "nsh";
import { Icon } from "nsh-m3";
import { APPS, BOOK, EMOJI_EVENTS, EXPLORE, FAVORITE, HISTORY, LANGUAGE,
  SEARCH, SETTINGS, UPDATE } from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

const pageIcons = {
  book:BOOK, ranking:EMOJI_EVENTS, recent:HISTORY, latest:UPDATE, favorite:FAVORITE,
  search:SEARCH, settings:SETTINGS, manage:APPS, web:LANGUAGE, site:EXPLORE,
};
export type RossiPageBadge = keyof typeof pageIcons;

// The same image and type marker travel between the embedded rail and a
// detached bubble. The enclosing tab or bubble owns all pointer interaction.
export function RossiPageAvatar(props:{
  id:string;
  size:number;
  selected:()=>boolean;
  badge:RossiPageBadge;
  cover?:string | ImageAsset | null;
  fallback?:string | ImageAsset;
}) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;
  const glyph = () => pageIcons[props.badge] ?? EXPLORE;
  const failedCover = signal<string | ImageAsset | null>(null);
  const failedIcon = signal<string | ImageAsset | null>(null);
  const image = () => {
    if (props.cover && props.cover !== failedCover()) return props.cover;
    if (props.fallback && props.fallback !== failedIcon()) return props.fallback;
  };
  const onError = () => {
    const src = image();
    if (src) (src === props.cover ? failedCover : failedIcon).set(src);
  };
  const size = props.size;
  const marker = Math.max(15, Math.round(size * 0.43));
  return <View class="relative" style={{width:size,height:size,pointerEvents:"none"}}>
    <View class="items-center justify-center overflow-hidden" testID={"rossi-circle-" + props.id}
      style={{height:size,width:size,borderWidth:props.selected()?3:1,borderRadius:size/2,
        borderColor:props.selected()?colors().primary:colors().outlineVariant,backgroundColor:colors().surfaceContainerHigh}}>
      {image() ? <Image src={image()!} onError={onError}
        style={{width:"100%",height:"100%",borderRadius:size/2,objectFit:"cover"}} /> :
        <Icon source={glyph()} size={Math.round(size*0.52)} color="onSurfaceVariant" />}
    </View>
    {image() ? <View class="absolute items-center justify-center rounded-full" testID={"rossi-badge-" + props.id}
      style={{bottom:0,right:0,width:marker,height:marker,borderWidth:1,borderColor:colors().surfaceContainerLow,
        backgroundColor:props.selected()?colors().primary:colors().onSurface}}>
      <Icon source={glyph()} size={marker-5} color={props.selected()?"onPrimary":"surface"} />
    </View> : null}
  </View>;
}
