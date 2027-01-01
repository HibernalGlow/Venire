import { signal, Text, View } from "nsh";
import { IconButton, Icon } from "nsh-m3";
import { CLOSE } from "nsh-m3/icons/rounded";
import { tr } from "../../i18n/nsh_i18n";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import type { ReactionController, WheelLayout } from "./types";

// Same local coordinates as the vertical column in PtiloScoreCookiePopoverButton.
// Both score controls share the Rust hit test and tenths rounding.
const column: WheelLayout = {
  origin: {x:0,y:0}, isInwardFan:false, hubRadius:0,
  innerSlots:[], outerSlots:[], shortcutSlots:[], ratingOnLeft:false,
  ratingBarRect:{left:0,top:0,width:46,height:162},
};

export function ReactionScoreColumn(props: {
  controller: ReactionController;
  rating: () => number | null;
  commit: (score:number) => void;
  clear: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const draft = signal<number|null>(null);
  const score = () => draft() ?? props.rating();
  const point = (y:number, commit:boolean) => {
    const hit = props.controller.hitTest({x:23, y:Math.max(0,Math.min(162,y))}, column, false);
    if (hit.kind !== "rating_bar") return;
    draft.set(commit ? null : hit.rating);
    if (commit) props.commit(hit.rating);
  };
  return <View testID="reaction-rating-popover" class="items-center gap-[8px] py-[12px] rounded-[18px]"
      style={{width:72,backgroundColor:c().surfaceContainerHigh}}>
    <View testID="reaction-rating-column" role="adjustable" accessibilityLabel={tr("detail.rating")}
      accessibilityValue={{min:0,max:10,now:score() ?? 0}}
      accessibilityActions={[{name:"increment"},{name:"decrement"}]}
      onAccessibilityAction={e => point(162 * (1 - ((score() ?? 0) + (e.actionName === "increment" ? .1 : -.1)) / 10), true)}
      onPress={e => point(e.position.y,true)}
      onTouchMove={e => point(e.locationY,false)}
      onTouchEnd={e => { if (draft() !== null) point(e.locationY,true); }}
      onTouchCancel={() => draft.set(null)}
      class="relative items-center justify-center rounded-full overflow-hidden"
      style={{width:46,height:162,backgroundColor:c().surfaceContainerHighest,cursor:"pointer"}}>
      <View class="absolute bottom-0 w-full rounded-full" style={{height:16.2*(score() ?? 0),backgroundColor:c().primaryContainer}}/>
      {[.25,.5,.75].map(f => <View class="absolute" style={{top:f*162,width:30,height:1,backgroundColor:c().outlineVariant}} />)}
      <Text class="text-[12px] font-bold" style={{color:c().onSurface}}>{score()?.toFixed(1) ?? tr("detail.rating")}</Text>
    </View>
    <IconButton testID="rating-clear-btn" accessibilityLabel={tr("detail.rating_clear")}
      disabled={props.rating() === null} onPress={props.clear} style={{width:38,height:38}}
      ><Icon source={CLOSE} size={16}/></IconButton>
  </View>;
}
