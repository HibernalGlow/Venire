// Rewritten from vendor/ptilo/flutter/lib/core/ptilo_p1_helpers.dart
import { type JSX, View } from "nsh";

export interface PtiloGestureHostProps {
  readonly children?: JSX.Element;
  readonly onBack?: () => void;
  readonly testID?: string;
}

export function Tree__PtiloGestureHostState_build(props: PtiloGestureHostProps) {
  return (
    <View
      testID={props.testID ?? "ptilo-gesture-host"}
      class="flex-1"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          props.onBack?.();
        }
      }}
    >
      {props.children ?? null}
    </View>
  );
}
