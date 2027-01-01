export * from "../group_search_shell_real/nsh-m3.shim";
import { Canvas, Text, View, type JSX } from "nsh";
import { ProgressIndicator } from "../group_search_shell_real/nsh-m3.shim";
import { useVenireExpressiveTheme } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";

export const LoadingIndicator = ProgressIndicator;

export function BottomSheet(props: { open?: boolean; children?: JSX.Element }) {
  return props.open ? <View>{props.children}</View> : null;
}

export function Carousel(props: { children?: JSX.Element; style?: any }) {
  return <View style={[{ flexDirection: "row", gap: 8 }, props.style]}>{props.children}</View>;
}

export function CarouselItem(props: { children?: JSX.Element; style?: any }) {
  return <View style={props.style}>{props.children}</View>;
}

export function Icon(props: { source?: string; size?: number; color?: string }) {
  const theme = useVenireExpressiveTheme();
  const s = () => props.size ?? 16;
  const col = () => props.color ?? theme().colors.onSurfaceVariant;
  const src = () => props.source ?? "";
  return (
    <Canvas
      style={{ width: s(), height: s() }}
      draw={(ctx: any, sz: { width: number; height: number }) => {
        const w = sz.width;
        const h = sz.height;
        const cx = w / 2;
        const cy = h / 2;
        ctx.strokeStyle = col();
        ctx.fillStyle = col();
        ctx.lineWidth = Math.max(1.4, w * 0.1);
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        const k = src();
        if (k === "heart") {
          ctx.beginPath();
          ctx.moveTo(cx, h * 0.8);
          ctx.bezierCurveTo(w * 0.15, h * 0.52, w * 0.18, h * 0.2, cx, h * 0.36);
          ctx.bezierCurveTo(w * 0.82, h * 0.2, w * 0.85, h * 0.52, cx, h * 0.8);
          ctx.stroke();
          return;
        }
        if (k === "download") {
          ctx.beginPath();
          ctx.moveTo(cx, h * 0.2);
          ctx.lineTo(cx, h * 0.64);
          ctx.moveTo(w * 0.3, h * 0.46);
          ctx.lineTo(cx, h * 0.66);
          ctx.lineTo(w * 0.7, h * 0.46);
          ctx.moveTo(w * 0.22, h * 0.8);
          ctx.lineTo(w * 0.78, h * 0.8);
          ctx.stroke();
          return;
        }
        if (k === "info") {
          ctx.beginPath();
          ctx.arc(cx, cy, w * 0.36, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(cx, h * 0.48);
          ctx.lineTo(cx, h * 0.7);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(cx, h * 0.33, w * 0.05, 0, Math.PI * 2);
          ctx.fill();
          return;
        }
        // sparkle / default
        ctx.beginPath();
        ctx.moveTo(cx, h * 0.14);
        ctx.quadraticCurveTo(cx, cy, w * 0.86, cy);
        ctx.quadraticCurveTo(cx, cy, cx, h * 0.86);
        ctx.quadraticCurveTo(cx, cy, w * 0.14, cy);
        ctx.quadraticCurveTo(cx, cy, cx, h * 0.14);
        ctx.stroke();
      }}
    />
  );
}

export function ButtonGroup(props: {
  variant?: string;
  size?: string;
  spacing?: number;
  style?: any;
  children?: JSX.Element;
}) {
  return (
    <View
      style={[
        {
          flexDirection: "row",
          alignItems: "center",
          gap: props.spacing ?? 2,
          width: "100%",
        },
        props.style,
      ]}
    >
      {props.children}
    </View>
  );
}

export function ButtonGroupItem(props: {
  label?: string;
  leadingIcon?: JSX.Element;
  selected?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  style?: any;
}) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  return (
    <View
      role="button"
      onPress={props.disabled ? undefined : props.onPress}
      style={[
        {
          flex: 1,
          height: 34,
          borderRadius: 10,
          backgroundColor: props.selected ? c().secondaryContainer : c().surfaceContainerHigh,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 5,
          paddingHorizontal: 8,
        },
        props.style,
      ]}
    >
      {props.leadingIcon}
      {props.label ? (
        <Text
          class="text-[12px] font-semibold"
          style={{
            color: props.selected ? c().onSecondaryContainer : c().onSurface,
          }}
        >
          {props.label}
        </Text>
      ) : null}
    </View>
  );
}

export function SearchBar(props: {
  value?: string;
  placeholder?: string;
  size?: string;
  clearable?: boolean;
  onChange?: (e: { value: string }) => void;
  onSubmit?: (e: { value: string }) => void;
  onClear?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  return (
    <View
      style={{
        height: 38,
        borderRadius: 999,
        backgroundColor: c().surfaceContainerHigh,
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 14,
        gap: 8,
      }}
    >
      <Canvas
        style={{ width: 15, height: 15 }}
        draw={(ctx: any, sz: { width: number; height: number }) => {
          const w = sz.width;
          const h = sz.height;
          ctx.strokeStyle = c().onSurfaceVariant;
          ctx.lineWidth = 1.6;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.arc(w * 0.44, h * 0.44, w * 0.28, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(w * 0.65, h * 0.65);
          ctx.lineTo(w * 0.86, h * 0.86);
          ctx.stroke();
        }}
      />
      <Text
        class="text-[13px]"
        style={{
          color: props.value ? c().onSurface : c().onSurfaceVariant,
        }}
      >
        {props.value || props.placeholder || ""}
      </Text>
    </View>
  );
}
