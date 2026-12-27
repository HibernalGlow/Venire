/**
 * Isolated Group B real-default parity harness.
 * Renders two full-height (720dp) sidebar views matching local `~/.Freya` defaults:
 * 1. `floating_island` (260x720): collapsed 64dp FLOATING_ISLAND rail + embedded bubble strip
 *    (`material_3_expressive` / `ptiloSage` dark, `sidebarExpanded=false`, `embedFloatingStrip=true`)
 * 2. `sidebar_bottom` (280x720): expanded 220dp sidebar with bottom bubbles matching
 *    `ptilo_desktop_artist_bubble_dark.png` (`ptiloSage` dark, `sidebarExpanded=true`)
 */

import { Canvas, mount, signal, Text, View } from "nsh";
import { Button } from "nsh/base";

const SAGE = {
  surface: "#11140E",
  surfaceContainerLowest: "#0C0F0A",
  surfaceContainerLow: "#1A1D16",
  surfaceContainer: "#1E211A",
  surfaceContainerHigh: "#282B24",
  primary: "#ACD28B",
  onPrimary: "#1B3704",
  primaryContainer: "#314E19",
  onPrimaryContainer: "#C9EEA7",
  secondary: "#C1CEB1",
  secondaryContainer: "#414B35",
  onSecondaryContainer: "#DDEAC9",
  tertiary: "#A0CFD0",
  tertiaryContainer: "#1E4E4F",
  onTertiaryContainer: "#BCEBEC",
  error: "#FFB4AB",
  onSurface: "#E2E3D8",
  onSurfaceVariant: "#C4C8BA",
  outlineVariant: "#44483E",
} as const;

function rgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  const n = parseInt(clean, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

function traceAsymRoundRect(
  cx: any,
  x: number,
  y: number,
  w: number,
  h: number,
  tl: number,
  tr: number,
  br: number,
  bl: number,
) {
  const maxR = Math.min(w, h) / 2;
  const rTL = Math.min(tl, maxR);
  const rTR = Math.min(tr, maxR);
  const rBR = Math.min(br, maxR);
  const rBL = Math.min(bl, maxR);
  cx.beginPath();
  cx.moveTo(x + rTL, y);
  cx.lineTo(x + w - rTR, y);
  cx.quadraticCurveTo(x + w, y, x + w, y + rTR);
  cx.lineTo(x + w, y + h - rBR);
  cx.quadraticCurveTo(x + w, y + h, x + w - rBR, y + h);
  cx.lineTo(x + rBL, y + h);
  cx.quadraticCurveTo(x, y + h, x, y + h - rBL);
  cx.lineTo(x, y + rTL);
  cx.quadraticCurveTo(x, y, x + rTL, y);
  cx.closePath();
}

type GlyphKind =
  | "paintbrush"
  | "sparkle"
  | "gridView"
  | "people"
  | "search"
  | "account"
  | "settings"
  | "menu"
  | "add"
  | "openInFull"
  | "chevronDown"
  | "close"
  | "openBook";

function Glyph(props: { kind: GlyphKind; size: number; color: string }) {
  const { kind, size, color } = props;
  return (
    <Canvas
      style={{ width: size, height: size }}
      draw={(cx, sz) => {
        const s = Math.min(sz.width, sz.height);
        const u = s / 24;
        const ox = (sz.width - s) / 2;
        const oy = (sz.height - s) / 2;
        cx.save();
        cx.strokeStyle = color;
        cx.fillStyle = color;
        cx.lineWidth = Math.max(1.2, 1.8 * u);
        cx.lineCap = "round";
        cx.lineJoin = "round";

        if (kind === "paintbrush") {
          cx.beginPath();
          cx.moveTo(ox + 18.2 * u, oy + 5.8 * u);
          cx.lineTo(ox + 10.6 * u, oy + 13.4 * u);
          cx.lineTo(ox + 8.6 * u, oy + 11.4 * u);
          cx.lineTo(ox + 16.2 * u, oy + 3.8 * u);
          cx.quadraticCurveTo(ox + 17.5 * u, oy + 2.7 * u, ox + 18.6 * u, oy + 3.8 * u);
          cx.quadraticCurveTo(ox + 19.7 * u, oy + 4.9 * u, ox + 18.2 * u, oy + 5.8 * u);
          cx.closePath();
          cx.stroke();
          cx.beginPath();
          cx.moveTo(ox + 9.2 * u, oy + 12.8 * u);
          cx.quadraticCurveTo(ox + 5.5 * u, oy + 13.8 * u, ox + 4.5 * u, oy + 19.5 * u);
          cx.quadraticCurveTo(ox + 10.2 * u, oy + 18.5 * u, ox + 11.2 * u, oy + 14.8 * u);
          cx.closePath();
          cx.stroke();
        } else if (kind === "sparkle") {
          cx.beginPath();
          cx.moveTo(ox + 10 * u, oy + 4.5 * u);
          cx.quadraticCurveTo(ox + 10.8 * u, oy + 10.5 * u, ox + 16.5 * u, oy + 11.5 * u);
          cx.quadraticCurveTo(ox + 10.8 * u, oy + 12.5 * u, ox + 10 * u, oy + 18.5 * u);
          cx.quadraticCurveTo(ox + 9.2 * u, oy + 12.5 * u, ox + 3.5 * u, oy + 11.5 * u);
          cx.quadraticCurveTo(ox + 9.2 * u, oy + 10.5 * u, ox + 10 * u, oy + 4.5 * u);
          cx.closePath();
          cx.stroke();
          cx.beginPath();
          cx.moveTo(ox + 17.5 * u, oy + 3.8 * u);
          cx.lineTo(ox + 17.5 * u, oy + 7.4 * u);
          cx.moveTo(ox + 15.7 * u, oy + 5.6 * u);
          cx.lineTo(ox + 19.3 * u, oy + 5.6 * u);
          cx.stroke();
        } else if (kind === "gridView") {
          const r = 1.6 * u;
          const b = 6.5 * u;
          for (const [x, y] of [
            [4.5, 4.5],
            [13, 4.5],
            [4.5, 13],
            [13, 13],
          ]) {
            traceAsymRoundRect(cx, ox + x * u, oy + y * u, b, b, r, r, r, r);
            cx.stroke();
          }
        } else if (kind === "people") {
          cx.beginPath();
          cx.arc(ox + 9.5 * u, oy + 8.5 * u, 3.2 * u, 0, Math.PI * 2);
          cx.stroke();
          cx.beginPath();
          cx.moveTo(ox + 4 * u, oy + 18.5 * u);
          cx.quadraticCurveTo(ox + 4.5 * u, oy + 13.8 * u, ox + 9.5 * u, oy + 13.8 * u);
          cx.quadraticCurveTo(ox + 14.5 * u, oy + 13.8 * u, ox + 15 * u, oy + 18.5 * u);
          cx.stroke();
          cx.beginPath();
          cx.arc(ox + 16.5 * u, oy + 9.5 * u, 2.3 * u, 0, Math.PI * 2);
          cx.stroke();
          cx.beginPath();
          cx.moveTo(ox + 17 * u, oy + 14.2 * u);
          cx.quadraticCurveTo(ox + 20 * u, oy + 14.8 * u, ox + 20.5 * u, oy + 18 * u);
          cx.stroke();
        } else if (kind === "search") {
          cx.beginPath();
          cx.arc(ox + 10.8 * u, oy + 10.8 * u, 6.2 * u, 0, Math.PI * 2);
          cx.stroke();
          cx.beginPath();
          cx.moveTo(ox + 15.4 * u, oy + 15.4 * u);
          cx.lineTo(ox + 19.6 * u, oy + 19.6 * u);
          cx.stroke();
        } else if (kind === "account") {
          cx.beginPath();
          cx.arc(ox + 12 * u, oy + 12 * u, 8.2 * u, 0, Math.PI * 2);
          cx.stroke();
          cx.beginPath();
          cx.arc(ox + 12 * u, oy + 9.5 * u, 2.7 * u, 0, Math.PI * 2);
          cx.stroke();
          cx.beginPath();
          cx.moveTo(ox + 6.8 * u, oy + 17.5 * u);
          cx.quadraticCurveTo(ox + 12 * u, oy + 13.5 * u, ox + 17.2 * u, oy + 17.5 * u);
          cx.stroke();
        } else if (kind === "settings") {
          cx.beginPath();
          cx.arc(ox + 12 * u, oy + 12 * u, 3.0 * u, 0, Math.PI * 2);
          cx.stroke();
          cx.beginPath();
          cx.arc(ox + 12 * u, oy + 12 * u, 6.8 * u, 0, Math.PI * 2);
          cx.stroke();
          for (let i = 0; i < 6; i++) {
            const a = (i * Math.PI) / 3;
            cx.beginPath();
            cx.moveTo(ox + (12 + Math.cos(a) * 6.8) * u, oy + (12 + Math.sin(a) * 6.8) * u);
            cx.lineTo(ox + (12 + Math.cos(a) * 8.9) * u, oy + (12 + Math.sin(a) * 8.9) * u);
            cx.stroke();
          }
        } else if (kind === "menu") {
          for (const y of [7, 12, 17]) {
            cx.beginPath();
            cx.moveTo(ox + 5 * u, oy + y * u);
            cx.lineTo(ox + 19 * u, oy + y * u);
            cx.stroke();
          }
        } else if (kind === "add") {
          cx.beginPath();
          cx.moveTo(ox + 12 * u, oy + 5.5 * u);
          cx.lineTo(ox + 12 * u, oy + 18.5 * u);
          cx.moveTo(ox + 5.5 * u, oy + 12 * u);
          cx.lineTo(ox + 18.5 * u, oy + 12 * u);
          cx.stroke();
        } else if (kind === "openInFull") {
          cx.beginPath();
          cx.moveTo(ox + 6 * u, oy + 6 * u);
          cx.lineTo(ox + 18 * u, oy + 18 * u);
          cx.moveTo(ox + 11 * u, oy + 6 * u);
          cx.lineTo(ox + 6 * u, oy + 6 * u);
          cx.lineTo(ox + 6 * u, oy + 11 * u);
          cx.moveTo(ox + 13 * u, oy + 18 * u);
          cx.lineTo(ox + 18 * u, oy + 18 * u);
          cx.lineTo(ox + 18 * u, oy + 13 * u);
          cx.stroke();
        } else if (kind === "chevronDown") {
          cx.beginPath();
          cx.moveTo(ox + 6.5 * u, oy + 9.5 * u);
          cx.lineTo(ox + 12 * u, oy + 15 * u);
          cx.lineTo(ox + 17.5 * u, oy + 9.5 * u);
          cx.stroke();
        } else if (kind === "close") {
          cx.beginPath();
          cx.moveTo(ox + 6.5 * u, oy + 6.5 * u);
          cx.lineTo(ox + 17.5 * u, oy + 17.5 * u);
          cx.moveTo(ox + 17.5 * u, oy + 6.5 * u);
          cx.lineTo(ox + 6.5 * u, oy + 17.5 * u);
          cx.stroke();
        } else if (kind === "openBook") {
          const left = ox + s * 0.08;
          const right = ox + s * 0.92;
          const top = oy + s * 0.18;
          const bottom = oy + s * 0.82;
          const mid = ox + s * 0.5;
          cx.beginPath();
          cx.moveTo(left + s * 0.04, top);
          cx.quadraticCurveTo(left + s * 0.24, top - s * 0.04, mid - s * 0.035, top + s * 0.08);
          cx.lineTo(mid - s * 0.035, bottom);
          cx.quadraticCurveTo(left + s * 0.24, bottom - s * 0.09, left + s * 0.04, bottom - s * 0.03);
          cx.closePath();
          cx.fill();
          cx.beginPath();
          cx.moveTo(right - s * 0.04, top);
          cx.quadraticCurveTo(right - s * 0.24, top - s * 0.04, mid + s * 0.035, top + s * 0.08);
          cx.lineTo(mid + s * 0.035, bottom);
          cx.quadraticCurveTo(right - s * 0.24, bottom - s * 0.09, right - s * 0.04, bottom - s * 0.03);
          cx.closePath();
          cx.fill();
        }
        cx.restore();
      }}
    />
  );
}

function SageBubbleAvatar(props: {
  kind: "artist" | "search" | "novel";
  size: number;
  selected: boolean;
  initials?: string;
  progress?: number;
}) {
  const { kind, size, selected, initials = "白面", progress = 0.64 } = props;
  return (
    <Canvas
      style={{ width: size, height: size }}
      draw={(cx, sz) => {
        const w = sz.width;
        const h = sz.height;
        const s = Math.min(w, h);
        const fillCol =
          kind === "novel"
            ? SAGE.tertiaryContainer
            : kind === "search"
              ? SAGE.secondaryContainer
              : SAGE.primaryContainer;
        const activeBorder =
          kind === "novel" ? SAGE.tertiary : kind === "search" ? SAGE.secondary : SAGE.primary;
        const borderWidth = selected ? 2.5 : 1.5;
        const borderCol = selected ? activeBorder : SAGE.surfaceContainerLowest;
        const inset = borderWidth / 2;

        let tl: number, tr: number, br: number, bl: number;
        if (kind === "search") {
          tl = 0.38 * s;
          tr = 0.16 * s;
          br = 0.38 * s;
          bl = 0.16 * s;
        } else if (kind === "novel") {
          tl = tr = br = bl = 10;
        } else {
          tl = tr = br = bl = selected ? 14 : s / 2;
        }

        traceAsymRoundRect(cx, inset, inset, w - borderWidth, h - borderWidth, tl, tr, br, bl);
        cx.fillStyle = fillCol;
        cx.fill();
        cx.strokeStyle = borderCol;
        cx.lineWidth = borderWidth;
        cx.stroke();

        if (kind === "novel" && progress > 0) {
          const ri = 1.25;
          cx.save();
          traceAsymRoundRect(cx, ri, ri, w - ri * 2, h - ri * 2, 10, 10, 10, 10);
          cx.strokeStyle = rgba(SAGE.tertiary, 0.22);
          cx.lineWidth = 2.5;
          cx.stroke();
          cx.beginPath();
          cx.arc(w / 2, h / 2, s / 2 - ri, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
          cx.strokeStyle = SAGE.tertiary;
          cx.lineWidth = 2.5;
          cx.lineCap = "round";
          cx.stroke();
          cx.restore();
        }

        if (kind === "search") {
          const u = (s * 0.5) / 24;
          const ox = w / 2 - (s * 0.5) / 2;
          const oy = h / 2 - (s * 0.5) / 2;
          cx.save();
          cx.strokeStyle = SAGE.onSecondaryContainer;
          cx.lineWidth = 1.9 * u;
          cx.lineCap = "round";
          cx.beginPath();
          cx.arc(ox + 10.8 * u, oy + 10.8 * u, 6.2 * u, 0, Math.PI * 2);
          cx.stroke();
          cx.beginPath();
          cx.moveTo(ox + 15.4 * u, oy + 15.4 * u);
          cx.lineTo(ox + 19.6 * u, oy + 19.6 * u);
          cx.stroke();
          cx.restore();
        } else if (kind === "novel") {
          const bs = s * 0.48;
          const left = w / 2 - bs * 0.44;
          const right = w / 2 + bs * 0.44;
          const top = h / 2 - bs * 0.34;
          const bottom = h / 2 + bs * 0.34;
          const mid = w / 2;
          cx.save();
          cx.fillStyle = SAGE.onTertiaryContainer;
          cx.beginPath();
          cx.moveTo(left + bs * 0.04, top);
          cx.quadraticCurveTo(left + bs * 0.24, top - bs * 0.04, mid - bs * 0.035, top + bs * 0.08);
          cx.lineTo(mid - bs * 0.035, bottom);
          cx.quadraticCurveTo(left + bs * 0.24, bottom - bs * 0.1, left + bs * 0.04, bottom - bs * 0.04);
          cx.closePath();
          cx.fill();
          cx.beginPath();
          cx.moveTo(right - bs * 0.04, top);
          cx.quadraticCurveTo(right - bs * 0.24, top - bs * 0.04, mid + bs * 0.035, top + bs * 0.08);
          cx.lineTo(mid + bs * 0.035, bottom);
          cx.quadraticCurveTo(right - bs * 0.24, bottom - bs * 0.1, right - bs * 0.04, bottom - bs * 0.04);
          cx.closePath();
          cx.fill();
          cx.restore();
        } else {
          cx.save();
          cx.fillStyle = SAGE.onPrimaryContainer;
          const fs = Math.round(s * 0.34 * 10) / 10;
          cx.font = `800 ${fs}px "PingFang SC", -apple-system, sans-serif`;
          cx.textAlign = "center";
          cx.textBaseline = "middle";
          cx.fillText(initials, w / 2, h / 2 + 0.5);
          cx.restore();
        }
      }}
    />
  );
}

const NAV_TABS: readonly { glyph: GlyphKind; label: string; active: boolean }[] = [
  { glyph: "sparkle", label: "推荐", active: false },
  { glyph: "gridView", label: "发现", active: false },
  { glyph: "people", label: "关注", active: false },
  { glyph: "search", label: "搜索", active: true },
  { glyph: "account", label: "我的", active: false },
  { glyph: "settings", label: "设置", active: false },
];

function FloatingIslandRailView() {
  return (
    <View
      class="w-[260px] h-[720px] flex-row items-stretch"
      style={{ backgroundColor: SAGE.surface }}
    >
      <View
        class="ml-[8px] my-[8px] w-[64px] flex-col items-center"
        style={{
          backgroundColor: SAGE.surfaceContainerLow,
          borderRadius: 20,
          borderWidth: 1,
          borderColor: rgba(SAGE.outlineVariant, 0.45),
        }}
      >
        <View class="h-[12px]" />
        <View
          class="w-[36px] h-[36px] items-center justify-center"
          style={{ backgroundColor: SAGE.primaryContainer, borderRadius: 12 }}
        >
          <Glyph kind="paintbrush" size={19} color={SAGE.onPrimaryContainer} />
        </View>
        <View class="h-[14px]" />
        {NAV_TABS.map((tab) => (
          <View class="py-[3px]">
            <View
              class="w-[44px] h-[38px] items-center justify-center"
              style={{
                backgroundColor: tab.active ? SAGE.primaryContainer : "transparent",
                borderRadius: 14,
              }}
            >
              <Glyph
                kind={tab.glyph}
                size={19}
                color={tab.active ? SAGE.onPrimaryContainer : SAGE.onSurfaceVariant}
              />
            </View>
          </View>
        ))}

        <View class="flex-1" />

        {/* Real embedded SidebarWorkspaceBubbles strip (collapsed 64dp rail) */}
        <View class="w-full px-[6px] py-[4px] flex-col items-center">
          <View class="h-[10px] w-full justify-center">
            <View
              class="h-[1px] w-full"
              style={{ backgroundColor: rgba(SAGE.outlineVariant, 0.55) }}
            />
          </View>

          <View
            class="w-full px-[4px] py-[7px] flex-col items-center"
            style={{
              backgroundColor: SAGE.surfaceContainerHigh,
              borderRadius: 24,
              borderWidth: 1,
              borderColor: rgba(SAGE.outlineVariant, 0.55),
            }}
          >
            {/* Artist bubble (selected, floating) */}
            <View class="py-[1px] flex-row items-center">
              <View
                class="w-[3px] h-[18px] rounded-full"
                style={{ backgroundColor: SAGE.primary }}
              />
              <View class="w-[2px]" />
              <SageBubbleAvatar kind="artist" size={36} selected={true} initials="白面" />
            </View>
            <View class="h-[6px]" />

            {/* Search special panel bubble (leaf shape) */}
            <View class="py-[1px] flex-row items-center">
              <View class="w-[3px] h-[4px]" />
              <View class="w-[2px]" />
              <SageBubbleAvatar kind="search" size={36} selected={false} />
            </View>
            <View class="h-[6px]" />

            {/* Novel bubble with 64% progress arc */}
            <View class="py-[1px] flex-row items-center">
              <View class="w-[3px] h-[4px]" />
              <View class="w-[2px]" />
              <SageBubbleAvatar kind="novel" size={36} selected={false} progress={0.64} />
            </View>
            <View class="h-[6px]" />

            {/* Inner hairline divider */}
            <View
              class="w-[22px] h-[1px] my-[6px]"
              style={{ backgroundColor: rgba(SAGE.outlineVariant, 0.65) }}
            />

            {/* Vertical ConnectedButtonGroup: +, openInFull (selected), chevronDown, close */}
            <View class="w-[36px] flex-col gap-[2px] items-center">
              <View
                class="w-[36px] h-[30px] items-center justify-center"
                style={{
                  backgroundColor: SAGE.surfaceContainerHigh,
                  borderTopLeftRadius: 15,
                  borderTopRightRadius: 15,
                  borderBottomLeftRadius: 6,
                  borderBottomRightRadius: 6,
                }}
              >
                <Glyph kind="add" size={16} color={SAGE.onSurfaceVariant} />
              </View>
              <View
                class="w-[36px] h-[30px] items-center justify-center"
                style={{
                  backgroundColor: SAGE.secondaryContainer,
                  borderRadius: 15,
                }}
              >
                <Glyph kind="openInFull" size={15} color={SAGE.onSecondaryContainer} />
              </View>
              <View
                class="w-[36px] h-[30px] items-center justify-center"
                style={{
                  backgroundColor: SAGE.surfaceContainerHigh,
                  borderRadius: 6,
                }}
              >
                <Glyph kind="chevronDown" size={16} color={SAGE.onSurfaceVariant} />
              </View>
              <View
                class="w-[36px] h-[30px] items-center justify-center"
                style={{
                  backgroundColor: SAGE.surfaceContainerHigh,
                  borderTopLeftRadius: 6,
                  borderTopRightRadius: 6,
                  borderBottomLeftRadius: 15,
                  borderBottomRightRadius: 15,
                }}
              >
                <Glyph kind="close" size={15} color={SAGE.error} />
              </View>
            </View>
          </View>
        </View>

        <View class="h-[6px]" />
        <View
          class="mb-[10px] w-[44px] h-[36px] items-center justify-center"
          style={{ backgroundColor: SAGE.surfaceContainerHigh, borderRadius: 12 }}
        >
          <Glyph kind="menu" size={17} color={SAGE.onSurfaceVariant} />
        </View>
      </View>

      <View class="flex-1" />
    </View>
  );
}

function SidebarBottomSageView() {
  return (
    <View
      class="w-[280px] h-[720px] flex-row items-stretch"
      style={{ backgroundColor: SAGE.surface }}
    >
      <View
        class="w-[220px] flex-col"
        style={{
          backgroundColor: SAGE.surfaceContainerLow,
          borderRightWidth: 1,
          borderRightColor: rgba(SAGE.outlineVariant, 0.25),
        }}
      >
        <View class="h-[16px]" />
        <View class="px-[14px] flex-row items-center">
          <View
            class="w-[34px] h-[34px] items-center justify-center"
            style={{ backgroundColor: SAGE.primaryContainer, borderRadius: 11 }}
          >
            <Glyph kind="paintbrush" size={19} color={SAGE.onPrimaryContainer} />
          </View>
          <View class="w-[10px]" />
          <Text
            class="text-[19px] font-bold"
            style={{ color: SAGE.primary }}
          >
            Ptilo
          </Text>
        </View>

        <View class="h-[18px]" />
        {NAV_TABS.map((tab) => (
          <View class="px-[10px] py-[2px]">
            <View
              class="h-[40px] px-[12px] flex-row items-center"
              style={{
                backgroundColor: tab.active ? SAGE.primaryContainer : "transparent",
                borderRadius: 12,
              }}
            >
              <Glyph
                kind={tab.glyph}
                size={18}
                color={tab.active ? SAGE.onPrimaryContainer : SAGE.onSurfaceVariant}
              />
              <View class="w-[12px]" />
              <Text
                class={`text-[13.5px] ${tab.active ? "font-semibold" : "font-medium"}`}
                style={{
                  color: tab.active ? SAGE.onPrimaryContainer : SAGE.onSurfaceVariant,
                }}
              >
                {tab.label}
              </Text>
            </View>
          </View>
        ))}

        <View class="flex-1" />

        {/* Real bottom SidebarWorkspaceBubbles (expanded 220dp sidebar) */}
        <View class="px-[12px] py-[6px] flex-col">
          <View class="h-[12px] justify-center">
            <View
              class="h-[1px] w-full"
              style={{ backgroundColor: rgba(SAGE.outlineVariant, 0.55) }}
            />
          </View>
          <View class="pl-[4px] pr-[4px] pb-[6px]">
            <Text
              class="text-[11px] font-semibold"
              style={{ color: SAGE.onSurfaceVariant }}
            >
              工作区气泡 (2)
            </Text>
          </View>

          {/* Novel bubble row (unselected pill — 60dp = 48dp IconButton tap target + 12dp vpad) */}
          <View
            class="h-[60px] px-[8px] flex-row items-center"
            style={{
              backgroundColor: SAGE.surfaceContainerHigh,
              borderRadius: 999,
            }}
          >
            <SageBubbleAvatar kind="novel" size={30} selected={false} progress={0.64} />
            <View class="w-[8px]" />
            <View class="flex-1 flex-col justify-center">
              <Text
                class="text-[12px] font-semibold leading-[16px]"
                style={{ color: SAGE.onSurface }}
              >
                抚云间设定集
              </Text>
              <Text
                class="text-[11px] leading-[15px]"
                style={{ color: SAGE.onSurfaceVariant }}
              >
                小说 64%
              </Text>
            </View>
            <View class="w-[40px] h-[40px] items-center justify-center">
              <Glyph kind="close" size={14} color={SAGE.onSurfaceVariant} />
            </View>
          </View>

          <View class="h-[6px]" />

          {/* Artist bubble row (selected rounded 12px — 62dp with 1dp border top/bottom) */}
          <View
            class="h-[62px] px-[8px] flex-row items-center"
            style={{
              backgroundColor: SAGE.primaryContainer,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: rgba(SAGE.primary, 0.35),
            }}
          >
            <SageBubbleAvatar kind="artist" size={30} selected={true} initials="白面" />
            <View class="w-[8px]" />
            <View class="flex-1 flex-col justify-center">
              <Text
                class="text-[12px] font-bold leading-[16px]"
                style={{ color: SAGE.onPrimaryContainer }}
              >
                白面鸭画师
              </Text>
            </View>
            <View class="w-[40px] h-[40px] items-center justify-center">
              <Glyph kind="close" size={14} color={SAGE.onPrimaryContainer} />
            </View>
          </View>

          {/* Flutter trailing SizedBox(height: 6) inside for-loop */}
          <View class="h-[6px]" />
        </View>

        <View class="px-[12px] pt-[4px] pb-[12px]">
          <View
            class="h-[40px] px-[12px] flex-row items-center"
            style={{ backgroundColor: SAGE.surfaceContainerHigh, borderRadius: 12 }}
          >
            <Glyph kind="menu" size={17} color={SAGE.onSurfaceVariant} />
            <View class="w-[12px]" />
            <Text
              class="text-[13px] font-medium"
              style={{ color: SAGE.onSurface }}
            >
              收起
            </Text>
          </View>
        </View>
      </View>

      <View class="flex-1" />
    </View>
  );
}

function BubblesRealParity() {
  const mode = signal<"floating_island" | "sidebar_bottom">("floating_island");

  return (
    <View class="flex-1 relative" style={{ backgroundColor: SAGE.surface }}>
      {mode() === "floating_island" ? <FloatingIslandRailView /> : <SidebarBottomSageView />}
      <View class="absolute right-0 bottom-0" style={{ opacity: 0.01 }}>
        <Button
          onPress={() =>
            mode.set(mode() === "floating_island" ? "sidebar_bottom" : "floating_island")
          }
        >
          TOGGLE_MODE
        </Button>
      </View>
    </View>
  );
}

mount(BubblesRealParity);
