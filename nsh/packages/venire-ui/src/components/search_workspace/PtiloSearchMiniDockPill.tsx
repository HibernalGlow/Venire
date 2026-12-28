// Hand-maintained NSH TSX component (R45 verified against Dart source & live callers).
// vendor/ptilo/flutter/lib/features/search/ptilo_search_grouping_widgets.dart#PtiloSearchMiniDockPill.build
import { Text, View } from "nsh";
import { VENIRE_DESKTOP_FEEL } from "../../tokens/venire_theme";

export interface PtiloSearchMiniDockPillProps {
  readonly testID?: string;
  readonly label: () => string;
  readonly bg: () => string;
  readonly fg: () => string;
  readonly onTap: () => void;
}

export function PtiloSearchMiniDockPill(props: PtiloSearchMiniDockPillProps) {
  return (
    <View style={{ borderRadius: 999, overflow: "hidden", backgroundColor: props.bg() }}>
      <View role="button" testID={props.testID} accessibilityLabel={props.label()}
        onPress={props.onTap} style={{ cursor: "pointer" }}
        hoverStyle={{ opacity: 1 - VENIRE_DESKTOP_FEEL.hoverAlpha }}
        activeStyle={{ opacity: 1 - VENIRE_DESKTOP_FEEL.pressAlpha }}>
        <View style={{ paddingHorizontal: 10, paddingVertical: 4 }}>
          <Text style={{ fontFamily: "PingFang SC", fontSize: 11, lineHeight: 16, letterSpacing: 0.5, fontWeight: "600", color: props.fg() }}>
            {props.label()}
          </Text>
        </View>
      </View>
    </View>
  );
}
