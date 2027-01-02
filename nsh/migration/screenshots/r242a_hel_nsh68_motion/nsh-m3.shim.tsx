import { View, type JSX } from "nsh";
export * from "../r225_neon_nsh68_motion/nsh-m3.shim";

export function Carousel(props: { children?: JSX.Element; style?: any; class?: string }) {
  return (
    <View class={props.class} style={{ flexDirection: "row", overflow: "hidden", ...(props.style ?? {}) }}>
      {props.children}
    </View>
  );
}

export function CarouselItem(props: { children?: JSX.Element; style?: any; class?: string }) {
  return (
    <View class={props.class} style={props.style}>
      {props.children}
    </View>
  );
}
