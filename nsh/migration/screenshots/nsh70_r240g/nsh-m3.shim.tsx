export * from "../group_recommend_shell_real/nsh-m3.shim";
import { View, type JSX } from "nsh";

export function Carousel(props: { children?: JSX.Element; class?: string; style?: Record<string, unknown>; testID?: string }) {
  return (
    <View testID={props.testID} class={props.class} style={props.style}>
      {props.children ?? null}
    </View>
  );
}

export function CarouselItem(props: { children?: JSX.Element; class?: string; style?: Record<string, unknown> }) {
  return (
    <View class={props.class} style={props.style}>
      {props.children ?? null}
    </View>
  );
}
