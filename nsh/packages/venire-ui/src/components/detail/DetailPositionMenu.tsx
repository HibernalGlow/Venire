import { View } from "nsh";
import { CHECK } from "nsh-m3/icons/rounded";
import { Button, Icon } from "nsh-m3";
import { tr } from "../../i18n/nsh_i18n";
import type { DetailPosition } from "./detail_zone";

const positions = [
  ["dockedLeft","detail.mode_docked_left"], ["dockedRight","detail.mode_docked_right"],
  ["floatingLeft","detail.mode_floating_left"], ["floatingRight","detail.mode_floating_right"],
  ["floatingCenter","detail.layout_floating_center"], ["domeSheet","detail.layout_dome_sheet"],
  ["fullFloating","detail.sidebar_mode_full_floating"],
] as const;

export function DetailPositionMenu(props:{
  position: () => DetailPosition;
  select: (position:DetailPosition)=>void;
}) {
  return <View testID="detail-position-menu" class="flex-row flex-wrap gap-[4px]">
    {positions.map(([id,key]) => <Button testID={`detail-position-${id}`} size="small"
      accessibilityLabel={tr("detail.sidebar_mode_switch_a11y", {label: tr(key)})}
      leadingIcon={props.position() === id ? <Icon source={CHECK} size={14} color="onPrimary" /> : undefined}
      variant={props.position() === id ? "filled" : "tonal"}
      accessibilityState={{selected: props.position() === id}} label={tr(key)}
      onPress={() => props.select(id)} />)}
  </View>;
}
