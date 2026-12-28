// Hand-maintained NSH TSX component (R45 verified against Dart source & live callers).
// vendor/ptilo/flutter/lib/features/search/ptilo_search_grouping_widgets.dart#PtiloSearchHeaderTogglePill.build
import { Text, View } from "nsh";
import { VENIRE_DESKTOP_FEEL } from "../../tokens/venire_theme";
import type { VenireDetailScheme } from "../detail/detail_tokens";
import { Tooltip } from "nsh/base";
import { SearchPillIcon, type SearchPillIconName } from "./SearchPillIcon";

export interface PtiloSearchHeaderTogglePillProps {
  readonly testID?: string;
  readonly scheme: () => VenireDetailScheme;
  readonly icon: SearchPillIconName;
  readonly label: () => string;
  readonly active: () => boolean;
  readonly onTap: () => void;
  readonly tooltip?: string;
}

export function PtiloSearchHeaderTogglePill(props: PtiloSearchHeaderTogglePillProps) {
  return (
    <View style={{ borderRadius: 999, overflow: "hidden", backgroundColor: props.active() ? props.scheme().secondaryContainer : props.scheme().surfaceContainerHigh }}>
      <View role="button" testID={props.testID} accessibilityLabel={props.label()}
        tooltip={props.tooltip ? (
          <Tooltip class="rounded-lg px-2 py-1" style={{ backgroundColor: props.scheme().onSurface }}>
            <Text style={{ color: props.scheme().surface }}>{props.tooltip}</Text>
          </Tooltip>
        ) : undefined} accessibilityState={{ pressed: props.active() }}
        onPress={props.onTap} style={{ cursor: "pointer" }}
        hoverStyle={{ opacity: 1 - VENIRE_DESKTOP_FEEL.hoverAlpha }}
        activeStyle={{ opacity: 1 - VENIRE_DESKTOP_FEEL.pressAlpha }}>
        <View style={{ paddingHorizontal: 9, paddingVertical: 4 }}>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <SearchPillIcon name={props.icon} size={13} color={() => props.active() ? props.scheme().onSecondaryContainer : props.scheme().onSurfaceVariant} />
            <View style={{ width: 4 }} />
            <Text style={{ fontFamily: "PingFang SC", fontSize: 11, lineHeight: 16, letterSpacing: 0.5, fontWeight: "600", color: props.active() ? props.scheme().onSecondaryContainer : props.scheme().onSurfaceVariant }}>
              {props.label()}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}
