// Rewritten from vendor/ptilo/flutter/lib/core/ptilo_ui_strings_scope.dart
import { type JSX, View } from "nsh";

export interface PtiloUiStringsScopeProps {
  readonly locale?: () => string;
  readonly children?: JSX.Element;
}

export function Tree_PtiloUiStringsScope_build(props: PtiloUiStringsScopeProps) {
  return (
    <View class="flex-1" accessibilityLabel={props.locale ? `语言环境 ${props.locale()}` : undefined}>
      {props.children ?? null}
    </View>
  );
}
