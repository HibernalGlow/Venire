import { Text, View, type JSX } from "nsh";

/**
 * Isolated harness test double for `nsh-m3@0.3.3` ONLY used by
 * `nsh/migration/screenshots/group_page_recommend/nsh.json` while the real
 * Rust crate is compiled in `nsh/workbench`.
 */

export function ThemeProvider(props: { children?: JSX.Element; style?: any }) {
  return <View style={props.style ?? { flex: 1 }}>{props.children}</View>;
}

export function Shape(props: {
  shape?: string;
  size?: number | null;
  containerColor?: string | null;
  contentColor?: string | null;
  children?: JSX.Element;
}) {
  const s = props.size ?? 28;
  return (
    <View
      style={{
        width: s,
        height: s,
        borderRadius: Math.round(s * 0.38),
        backgroundColor: "#A9D28E",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {props.children}
    </View>
  );
}

export function Badge(props: { label?: string | null; count?: number | null; inline?: boolean; children?: JSX.Element }) {
  const txt = props.label ?? (props.count != null ? String(props.count) : "");
  return (
    <View style={{ paddingHorizontal: 6, paddingVertical: 2, borderRadius: 999, backgroundColor: "#2C4F1A" }}>
      {txt ? <Text style={{ fontSize: 10, fontWeight: "700", color: "#C5EEA9" }}>{txt}</Text> : null}
      {props.children}
    </View>
  );
}

export function Button(props: {
  label?: string;
  accessibilityLabel?: string;
  onPress?: () => void;
  children?: JSX.Element;
}) {
  return (
    <View
      role="button"
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      onPress={props.onPress}
      style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: "#2C4F1A" }}
    >
      {props.label ? <Text style={{ fontSize: 12, fontWeight: "700", color: "#C5EEA9" }}>{props.label}</Text> : null}
      {props.children}
    </View>
  );
}

export function IconButton(props: {
  accessibilityLabel: string;
  onPress?: () => void;
  size?: number | null;
  children?: JSX.Element;
}) {
  const s = typeof props.size === "number" ? props.size : 36;
  return (
    <View
      role="button"
      accessibilityLabel={props.accessibilityLabel}
      onPress={props.onPress}
      style={{ width: s, height: s, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: "#23291F" }}
    >
      {props.children}
    </View>
  );
}

export function ButtonGroup(props: { testID?: string; children?: JSX.Element }) {
  return (
    <View testID={props.testID} class="flex-row items-center" style={{ gap: 2 }}>
      {props.children}
    </View>
  );
}

export function ButtonGroupItem(props: {
  label: string;
  accessibilityLabel?: string;
  leadingIcon?: JSX.Element;
  selected?: boolean;
  onPress?: () => void;
}) {
  return (
    <View
      role="button"
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      onPress={props.onPress}
      class="flex-row items-center justify-center"
      style={{
        height: 36,
        paddingHorizontal: 10,
        borderRadius: props.selected ? 18 : 10,
        backgroundColor: props.selected ? "#2C4F1A" : "#23291F",
        gap: 4,
      }}
    >
      {props.leadingIcon}
      {props.label ? <Text style={{ fontSize: 12, fontWeight: "600", color: "#E2E6DC" }}>{props.label}</Text> : null}
    </View>
  );
}

export function Card(props: { testID?: string; style?: any; children?: JSX.Element }) {
  return (
    <View
      testID={props.testID}
      style={{
        borderRadius: 16,
        backgroundColor: "#1C2119",
        ...(props.style ?? {}),
      }}
    >
      {props.children}
    </View>
  );
}

export function Chip(props: { label: string; selected?: boolean; onPress?: () => void }) {
  return (
    <View
      role="button"
      accessibilityLabel={props.label}
      onPress={props.onPress}
      style={{
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 999,
        backgroundColor: props.selected ? "#2C4F1A" : "#23291F",
      }}
    >
      <Text style={{ fontSize: 11.5, fontWeight: "600", color: props.selected ? "#C5EEA9" : "#E2E6DC" }}>
        {props.label}
      </Text>
    </View>
  );
}

export function Icon(props: { source: string; size?: number | null; color?: string | null }) {
  const s = props.size ?? 16;
  return <View style={{ width: s, height: s }} />;
}

export function Divider() {
  return <View style={{ height: 1, backgroundColor: "#3A4236" }} />;
}

export function Menu(props: { trigger?: JSX.Element; children?: JSX.Element }) {
  return <View>{props.trigger}</View>;
}

export function MenuItem(props: { label?: string; onSelect?: () => void }) {
  return (
    <View role="button" onPress={props.onSelect}>
      <Text>{props.label ?? ""}</Text>
    </View>
  );
}

export function Avatar(props: { size?: number; label?: string; children?: JSX.Element }) {
  const s = props.size ?? 32;
  return (
    <View style={{ width: s, height: s, borderRadius: 999, backgroundColor: "#2C4F1A", alignItems: "center", justifyContent: "center" }}>
      {props.label ? <Text style={{ fontSize: 12, color: "#C5EEA9" }}>{props.label}</Text> : props.children}
    </View>
  );
}

export function Switch(props: { checked?: boolean; onChange?: (v: boolean) => void }) {
  return (
    <View
      role="switch"
      onPress={() => props.onChange?.(!props.checked)}
      style={{ width: 44, height: 24, borderRadius: 999, backgroundColor: props.checked ? "#A9D28E" : "#3A4236" }}
    />
  );
}

export function Toolbar(props: { children?: JSX.Element; style?: any }) {
  return <View style={{ flexDirection: "row", alignItems: "center", ...(props.style ?? {}) }}>{props.children}</View>;
}

export function Checkbox(props: { checked?: boolean; onChange?: (v: boolean) => void }) {
  return (
    <View
      role="checkbox"
      onPress={() => props.onChange?.(!props.checked)}
      style={{ width: 18, height: 18, borderRadius: 4, backgroundColor: props.checked ? "#A9D28E" : "transparent", borderWidth: 1, borderColor: "#A9D28E" }}
    />
  );
}

export function Tooltip(props: { label?: string; children?: JSX.Element }) {
  return <View>{props.children}</View>;
}

export function Slider(_props: { value?: number; min?: number; max?: number; onChange?: (v: number) => void }) {
  return <View style={{ height: 6, borderRadius: 999, backgroundColor: "#3A4236" }} />;
}

export function BottomSheet(props: { open?: boolean; children?: JSX.Element }) {
  return props.open ? <View>{props.children}</View> : null;
}

export function Dialog(props: { open?: boolean; children?: JSX.Element }) {
  return props.open ? <View>{props.children}</View> : null;
}

export const M3 = {
  radius: (_t: string, _e: number) => 12,
  elevation: (_l: any) => 0,
  motion: (_t: string) => ({ stiffness: 380, damping: 32, mass: 1 }),
  theme: () => ({
    cssVars: { light: {}, dark: {} },
  }),
};
