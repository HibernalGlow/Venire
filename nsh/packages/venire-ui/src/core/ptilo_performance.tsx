// Rewritten from vendor/ptilo/flutter/lib/core/ptilo_performance.dart
import { type JSX, View } from "nsh";

export interface PtiloPerformanceHostProps {
  readonly efficient?: () => boolean;
  readonly children?: JSX.Element;
  readonly testID?: string;
}

export function Tree_PtiloPerformanceHost_efficientOf(
  props?: { readonly efficient?: () => boolean },
): boolean {
  return props?.efficient ? props.efficient() : false;
}

export function Tree__PtiloPerformanceHostState_build(props: PtiloPerformanceHostProps) {
  return (
    <View
      testID={props.testID ?? "ptilo-performance-host"}
      class="flex-1"
    >
      {props.children ?? null}
    </View>
  );
}
