// Rewritten from vendor/ptilo/flutter/lib/core/ptilo_retained_surface.dart
import { type JSX, View } from "nsh";

export interface PtiloRetainedSurfaceProps {
  readonly active?: () => boolean;
  readonly children?: JSX.Element;
  readonly testID?: string;
}

export function Tree__PtiloRetainedSurfaceState_build(props: PtiloRetainedSurfaceProps) {
  const isActive = () => (props.active ? props.active() : true);
  return (
    <View
      testID={props.testID ?? "ptilo-retained-surface"}
      class="flex-1"
      style={{
        display: isActive() ? "flex" : "none",
      }}
    >
      {props.children ?? null}
    </View>
  );
}
