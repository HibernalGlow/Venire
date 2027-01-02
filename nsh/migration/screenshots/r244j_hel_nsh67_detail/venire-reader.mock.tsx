import { View, type JSX } from "nsh";

export function Reader(props: { style?: any; children?: JSX.Element }) {
  return <View style={props.style ?? { flex: 1 }}>{props.children}</View>;
}

export const OperationBinding = {} as Record<string, unknown>;

export function ReaderPreview() { return null; }
export type OperationBinding = { id: string; run: () => void };
