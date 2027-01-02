import { View, type JSX } from "nsh";

export function Reader(props: { style?: any; children?: JSX.Element }) {
  return <View style={props.style ?? { flex: 1 }}>{props.children}</View>;
}

export const OperationBinding = undefined;

export function ReaderPreview(props: { readonly style?: any }) {
  return null;
}
