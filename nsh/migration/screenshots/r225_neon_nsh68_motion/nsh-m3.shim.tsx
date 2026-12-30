import { View, type JSX } from "nsh";
export * from "../group_recommend_shell_real/nsh-m3.shim";
import { M3 as BaseM3 } from "../group_recommend_shell_real/nsh-m3.shim";

export type MotionToken =
  | "fastSpatial"
  | "defaultSpatial"
  | "slowSpatial"
  | "fastEffects"
  | "defaultEffects"
  | "slowEffects";

export interface LayoutSpringConfig {
  readonly duration: number;
  readonly create?: { readonly type: "spring" | "easeOut"; readonly property: "opacity"; readonly duration?: number };
  readonly update?: { readonly type: "spring" | "easeOut"; readonly stiffness?: number; readonly damping?: number; readonly mass?: number; readonly duration?: number };
  readonly delete?: { readonly type: "spring" | "easeOut"; readonly property: "opacity"; readonly duration?: number };
}

export function LinearProgressIndicator(props: { value?: number; style?: any; color?: string; trackColor?: string }) {
  const pct = Math.max(0, Math.min(1, props.value ?? 0.5));
  return (
    <View style={{ height: 4, borderRadius: 2, backgroundColor: props.trackColor ?? "#33372E", overflow: "hidden", ...(props.style ?? {}) }}>
      <View style={{ height: 4, width: `${Math.round(pct * 100)}%`, backgroundColor: props.color ?? "#A3D38D" }} />
    </View>
  );
}

export function CircularProgressIndicator(props: { size?: number; style?: any }) {
  const s = props.size ?? 24;
  return <View style={{ width: s, height: s, borderRadius: s / 2, borderWidth: 2, borderColor: "#A3D38D", ...(props.style ?? {}) }} />;
}

export function Dialog(props: { open?: boolean; children?: JSX.Element; style?: any }) {
  return props.open === false ? null : <View style={props.style}>{props.children}</View>;
}

const M3_MOTION_SPECS: Record<MotionToken, { stiffness: number; damping: number; mass: number; duration: number }> = {
  fastSpatial: { stiffness: 800, damping: 33.94, mass: 1, duration: 160 },
  defaultSpatial: { stiffness: 380, damping: 31.19, mass: 1, duration: 240 },
  slowSpatial: { stiffness: 200, damping: 22.63, mass: 1, duration: 300 },
  fastEffects: { stiffness: 3800, damping: 123.29, mass: 1, duration: 160 },
  defaultEffects: { stiffness: 1600, damping: 80.0, mass: 1, duration: 240 },
  slowEffects: { stiffness: 800, damping: 56.57, mass: 1, duration: 300 },
};

export const M3 = {
  ...BaseM3,
  motion: (token: MotionToken) => {
    const s = M3_MOTION_SPECS[token] ?? M3_MOTION_SPECS.defaultSpatial;
    return { stiffness: s.stiffness, damping: s.damping, mass: s.mass };
  },
  layoutSpring: (token?: MotionToken | null): LayoutSpringConfig => {
    const t = token ?? "defaultSpatial";
    const s = M3_MOTION_SPECS[t] ?? M3_MOTION_SPECS.defaultSpatial;
    const fade = Math.max(80, Math.round(s.duration * 0.5));
    return {
      duration: s.duration,
      create: { type: "easeOut", property: "opacity", duration: fade },
      update: { type: "spring", stiffness: s.stiffness, damping: s.damping, mass: s.mass },
      delete: { type: "easeOut", property: "opacity", duration: fade },
    };
  },
};
