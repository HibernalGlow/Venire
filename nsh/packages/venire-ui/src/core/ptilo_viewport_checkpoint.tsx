// Rewritten from vendor/ptilo/flutter/lib/core/ptilo_viewport_checkpoint.dart
import { type JSX, View } from "nsh";

export interface PtiloViewportCheckpointProps {
  readonly checkpointKey?: string;
  readonly children?: JSX.Element;
  readonly testID?: string;
}

export function Tree__PtiloViewportCheckpointState_build(
  props: PtiloViewportCheckpointProps,
) {
  return (
    <View
      testID={props.testID ?? props.checkpointKey ?? "ptilo-viewport-checkpoint"}
      class="flex-1"
    >
      {props.children ?? null}
    </View>
  );
}
