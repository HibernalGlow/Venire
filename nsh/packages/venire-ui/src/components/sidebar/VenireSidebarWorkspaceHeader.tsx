/**
 * Atomic 1:1 port of `_VenireSidebarWorkspaceHeader` (`venire_sidebar_workspace.dart`).
 * Supports both EnergyUI (`energy`) and Material 3 Expressive (`calm_m3e`).
 */

import { Canvas, Text, View } from "nsh";
import type { VenireThemeMode } from "../../tokens/venire_theme";
import { VenireGlyph } from "../icons/VenireGlyph";
import { VenireWorkspaceEmblem } from "./VenireWorkspaceEmblem";

export interface VenireSidebarWorkspaceSpec {
  readonly id: string;
  readonly name: string;
  readonly iconText: string;
  readonly subtitle: string;
  readonly accentColor: string;
  readonly pinned?: boolean;
}

function parseHex(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

function alphaBlend(fgHex: string, alpha: number, bgHex: string): [number, number, number] {
  const [fr, fg, fb] = parseHex(fgHex);
  const [br, bg, bb] = parseHex(bgHex);
  return [
    Math.round(fr * alpha + br * (1 - alpha)),
    Math.round(fg * alpha + bg * (1 - alpha)),
    Math.round(fb * alpha + bb * (1 - alpha)),
  ];
}

function lerpRgb(a: [number, number, number], bHex: string, t: number): string {
  const [br, bg, bb] = parseHex(bHex);
  const r = Math.round(a[0] + (br - a[0]) * t);
  const g = Math.round(a[1] + (bg - a[1]) * t);
  const bl = Math.round(a[2] + (bb - a[2]) * t);
  return `rgb(${r},${g},${bl})`;
}

export function VenireSidebarWorkspaceHeader(props: {
  workspace: () => VenireSidebarWorkspaceSpec;
  workspaceIndex: () => number;
  progress: () => number;
  isDark: () => boolean;
  themeMode?: () => VenireThemeMode;
  onPress: () => void;
}) {
  const isCalm = () => (props.themeMode ? props.themeMode() === "calm_m3e" : false);
  const labelOpacity = () => Math.max(0, Math.min(1, (props.progress() - 0.4) / 0.6));
  const showExpanded = () => labelOpacity() > 0.01;
  const opPct = () => Math.round(labelOpacity() * 100);

  return (
    <View class="px-[12px] pt-[4px] pb-[6px]">
      <View
        role="button"
        onPress={props.onPress}
        class="relative h-[48px] flex-row items-center"
      >
        {/* Dynamic fill + border + radius via Canvas (matches Flutter RoundedSuperellipseBorder) */}
        <Canvas
          class="absolute inset-0"
          draw={(ctx: any, sz: { width: number; height: number }) => {
            const p = props.progress();
            const dark = props.isDark();
            const calm = isCalm();
            const r = 14 + (18 - 14) * p;
            const sidebarBg = calm
              ? dark ? "#1E211A" : "#EDEFE4"
              : dark ? "#07080B" : "#F8F9FC";
            const expandedFill = calm
              ? dark ? "#1E211A" : "#FFFFFF"
              : dark ? "#151619" : "#F0F2F5";
            const collapsedRgb = alphaBlend(
              props.workspace().accentColor,
              dark ? 0.14 : 0.09,
              sidebarBg,
            );
            const fill = lerpRgb(collapsedRgb, expandedFill, p);
            const borderA = 0.4 + 0.6 * p;
            const border = calm
              ? dark
                ? `rgba(44,54,77,${borderA.toFixed(3)})`
                : `rgba(214,224,238,${borderA.toFixed(3)})`
              : dark
                ? `rgba(38,41,46,${borderA.toFixed(3)})`
                : `rgba(223,226,232,${borderA.toFixed(3)})`;

            ctx.beginPath();
            ctx.roundRect(0.5, 0.5, sz.width - 1, sz.height - 1, r);
            ctx.fillStyle = fill;
            ctx.fill();
            ctx.strokeStyle = border;
            ctx.lineWidth = 1;
            ctx.stroke();
          }}
        />

        <View class="w-[196px] flex-row items-center pl-[4px] pr-[8px]">
          <VenireWorkspaceEmblem
            id={props.workspace().id}
            iconText={props.workspace().iconText}
            accentColor={props.workspace().accentColor}
            index={props.workspaceIndex()}
            size={32}
            isActive={() => true}
            isDark={props.isDark}
          />

          {showExpanded() ? (
            <View class={`flex-1 flex-row items-center opacity-[${opPct()}%]`}>
              <View class="flex-1 pl-[10px] overflow-hidden">
                <Text
                  class={`text-[14px] font-extrabold leading-[16px] whitespace-nowrap ${
                    isCalm()
                      ? props.isDark() ? "text-[#E2E3D8]" : "text-[#191D16]"
                      : props.isDark() ? "text-[#F2F3F5]" : "text-[#131518]"
                  }`}
                >
                  {`${props.workspace().name}${props.workspace().pinned ? " ★" : ""}`}
                </Text>
                {props.workspace().subtitle ? (
                  <Text
                    class={`text-[11px] leading-[13px] whitespace-nowrap ${
                      isCalm()
                        ? props.isDark() ? "text-[#C4C8BA]" : "text-[#44483E]"
                        : props.isDark() ? "text-[#9A9EA6]" : "text-[#5B606B]"
                    }`}
                  >
                    {props.workspace().subtitle}
                  </Text>
                ) : null}
              </View>
              <View
                class={`w-[24px] h-[24px] rounded-full items-center justify-center ${
                  isCalm()
                    ? props.isDark() ? "bg-[#282B24]" : "bg-[#E7E9DE]"
                    : props.isDark() ? "bg-[#000000]/40" : "bg-[#FFFFFF]/65"
                }`}
              >
                <VenireGlyph
                  name="unfold"
                  size={14}
                  color={() =>
                    isCalm()
                      ? props.isDark() ? "#C4C8BA" : "#44483E"
                      : props.isDark() ? "#9A9EA6" : "#5B606B"
                  }
                />
              </View>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}
