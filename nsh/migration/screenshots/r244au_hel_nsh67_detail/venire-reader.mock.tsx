import { View, type JSX } from "nsh";

export const OperationBinding = {
  bind: () => () => {},
  create: () => ({}),
};

export function Reader(props: { style?: any; children?: JSX.Element }) {
  return <View style={props.style ?? { flex: 1 }}>{props.children}</View>;
}

export function ReaderPreview(props: { style?: any; children?: JSX.Element }) {
  return <View style={props.style}>{props.children}</View>;
}
