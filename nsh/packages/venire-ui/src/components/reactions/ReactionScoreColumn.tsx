import { signal, Text, View } from "nsh";
import { Haptics } from "nsh/mobile";
import { Shape, Icon } from "nsh-m3";
import { DELETE } from "nsh-m3/icons/rounded";
import { tr } from "../../i18n/nsh_i18n";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import type { ReactionController, WheelLayout, WheelRect } from "./types";

// Flutter formatVenireRating keeps one decimal except at the upper bound.
export const ratingLabel = (value: number) => value >= 10 ? "10" : value.toFixed(1);

// Clip the contrasting copy of the label to the fill as it crosses the text.
// The same track is used in the wheel and the independent anchored popover.
export function ReactionScoreTrack(props: { score:number|null; height:number; readoutId:string }) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const fill = () => props.height * ((props.score ?? 0) / 10);
  const text = () => props.score === null ? "" : ratingLabel(props.score);
  return <View class="absolute inset-0 rounded-full overflow-hidden"
      style={{pointerEvents:"none",backgroundColor:c().surfaceContainerHighest}}>
    <Text testID={props.readoutId} class="absolute w-full text-[16px] font-bold"
      style={{top:10,textAlign:"center",color:c().onSurfaceVariant}}>{text()}</Text>
    {fill() > 0 ? <View class="absolute bottom-0 w-full rounded-full overflow-hidden"
        style={{height:fill(),backgroundColor:c().primary}}>
      {props.height-fill() < 34 ? <Text accessible={false} class="absolute w-full text-[16px] font-bold"
        style={{top:10-props.height+fill(),textAlign:"center",color:c().onPrimary}}>{text()}</Text> : null}
    </View> : null}
  </View>;
}

const column = (bar:WheelRect, clearSize:number): WheelLayout => ({
  origin: {x:0,y:0}, isInwardFan:false, hubRadius:0,
  innerSlots:[], outerSlots:[], shortcutSlots:[], ratingOnLeft:false,
  ratingBarRect:{...bar,left:0,top:0},
  ratingClearRect:{left:(bar.width-clearSize)/2,top:bar.height+8,width:clearSize,height:clearSize},
});

export function ReactionScoreColumn(props: {
  controller: ReactionController;
  rating: () => number | null;
  dock?: WheelRect;
  clearSize?: number;
  hapticsEnabled?: boolean;
  clearPreview?: boolean;
  commit: (score:number) => void;
  clear: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const draft = signal<number|null>(null);
  const overClear = signal(false);
  const score = () => draft() ?? props.rating();
  const bar = () => props.dock ?? {left:0,top:0,width:46,height:162};
  const size = () => props.clearSize ?? 38;
  const hot = () => overClear() || props.clearPreview;
  const haptics = () => props.hapticsEnabled ?? props.controller.view().wheelConfig.hapticsEnabled;
  const reset = () => {draft.set(null); overClear.set(false);};
  const clear = () => {
    reset();
    if (haptics()) Haptics.impact("medium");
    props.clear();
  };
  const point = (x:number, y:number, commit:boolean) => {
    const hit = props.controller.hitTest({x,y},column(bar(),size()),score() !== null);
    if (hit.kind === "rating_clear") {
      if (commit) clear();
      else {
        if (!overClear() && haptics()) Haptics.impact("medium");
        overClear.set(true);
      }
      return;
    }
    overClear.set(false);
    if (hit.kind !== "rating_bar") return;
    if (commit) {
      reset();
      if (haptics()) Haptics.impact("light");
      props.commit(hit.rating);
    } else if (draft() !== hit.rating) {
      if (haptics()) Haptics.selection();
      draft.set(hit.rating);
    }
  };
  // The host may synthesize onPress for the same touch. A drag has one commit.
  let touched = false;
  return <View testID={props.dock ? "reaction-wheel-rating-dock" : "reaction-rating-popover"}
      class="items-center gap-[8px]"
      style={props.dock ? {position:"absolute",left:bar().left,top:bar().top,width:bar().width}
        : {width:72,paddingVertical:12,borderRadius:16,backgroundColor:c().surfaceContainerHigh}}>
    <View testID={props.dock ? "reaction-wheel-rating-bar" : "reaction-rating-column"} role="adjustable" accessibilityLabel={tr("detail.rating")}
      accessibilityValue={{min:0,max:10,now:score() ?? 0,text:score() === null ? tr("detail.rating_empty") : ratingLabel(score()!)}}
      accessibilityActions={[{name:"increment"},{name:"decrement"}]}
      onAccessibilityAction={e => point(bar().width/2,bar().height * (1 - ((props.rating() ?? 0) + (e.actionName === "increment" ? .5 : -.5)) / 10),true)}
      onPressDown={() => { if (draft() === null) touched = false; }}
      onPress={e => { if (!touched) point(e.position.x,e.position.y,true); touched=false; }}
      onTouchStart={e => { touched=true; point(e.locationX,e.locationY,false); }}
      onTouchMove={e => { touched=true; point(e.locationX,e.locationY,false); }}
      onTouchEnd={e => { if (draft() !== null) point(e.locationX,e.locationY,true); }}
      onTouchCancel={() => { touched=false; reset(); }}
      class="relative" style={{width:bar().width,height:bar().height,cursor:"pointer"}}>
      <ReactionScoreTrack score={score()} height={bar().height} readoutId={props.dock ? "reaction-wheel-rating-readout" : "reaction-rating-readout"}/>
    </View>
    {score() !== null ? <View testID={props.dock ? "reaction-wheel-rating-clear" : "rating-clear-btn"}
        role="button" accessibilityLabel={tr("detail.rating_clear")} tooltip={tr("detail.rating_clear")}
        onMouseEnter={()=>overClear.set(true)} onMouseLeave={()=>overClear.set(false)}
        class="items-center justify-center" onPress={clear} style={{width:size(),height:size(),
          borderRadius:12,cursor:"pointer",backgroundColor:hot() ? "transparent" : c().surfaceContainerHighest}}>
      {hot() ? <Shape shape="cookie9Sided" size={size()} containerColor="error">
        <Icon source={DELETE} size={size()*.48} color="onError"/>
      </Shape> : <Icon source={DELETE} size={size()*.48} color="onSurfaceVariant"/>}
    </View> : null}
  </View>;
}
