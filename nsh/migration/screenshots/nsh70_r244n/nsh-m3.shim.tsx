export * from "../group_recommend_shell_real/nsh-m3.shim";
import { Text, View, type JSX } from "nsh";

export function Button(props: {
  testID?: string;
  label?: string;
  variant?: string;
  accessibilityLabel?: string;
  onPress?: () => void;
  children?: JSX.Element;
}) {
  const isText = props.variant === "text";
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      onPress={props.onPress}
      style={{
        paddingHorizontal: isText ? 6 : 14,
        paddingVertical: isText ? 4 : 7,
        borderRadius: 999,
        backgroundColor: isText ? "transparent" : "#275019",
      }}
    >
      {props.label ? (
        <Text style={{ fontSize: 12, fontWeight: "700", color: isText ? "#A3D38D" : "#BEEFA7" }}>
          {props.label}
        </Text>
      ) : null}
      {props.children}
    </View>
  );
}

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
