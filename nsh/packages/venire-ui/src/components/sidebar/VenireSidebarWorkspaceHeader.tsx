/**
 * Atomic 1:1 port of `_VenireSidebarWorkspaceHeader` (`venire_sidebar_workspace.dart`).
 *
 * Exact Flutter metrics:
 * - Outer padding: `fromLTRB(12, 4, 12, 6)`
 * - Height: `48px`, `borderRadius: lerp(14, 18, progress)`
 * - Fill: `lerp(accent @ (isDark ? 0.14 : 0.09), surfaceContainer, progress)`
 * - Border: `outlineVariant @ (0.4 + 0.6 * progress)`
 * - Badge: `32px`, `leftInset: 4px`, gap `10px`, right `24x24` unfold circle
 */

import { Text, View } from "nsh";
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

function alphaBlend(fgHex: string, alpha: number, bgHex: string): string {
  const [fr, fg, fb] = parseHex(fgHex);
  const [br, bg, bb] = parseHex(bgHex);
  const r = Math.round(fr * alpha + br * (1 - alpha));
  const g = Math.round(fg * alpha + bg * (1 - alpha));
  const b = Math.round(fb * alpha + bb * (1 - alpha));
  return `rgb(${r},${g},${b})`;
}

function lerpColor(aRgb: string, bHex: string, t: number): string {
  const m = aRgb.match(/\d+/g);
  const [ar, ag, ab] = m ? m.map(Number) : [21, 22, 25];
  const [br, bg, bb] = parseHex(bHex);
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const b = Math.round(ab + (bb - ab) * t);
  return `rgb(${r},${g},${b})`;
}

export function VenireSidebarWorkspaceHeader(props: {
  workspace: () => VenireSidebarWorkspaceSpec;
  workspaceIndex: () => number;
  progress: () => number;
  isDark: () => boolean;
  onPress: () => void;
}) {
  const labelOpacity = () => Math.max(0, Math.min(1, (props.progress() - 0.4) / 0.6));
  const showExpanded = () => labelOpacity() > 0.01;

  const borderRadius = () => Math.round(14 + (18 - 14) * props.progress());
  const bgColor = () => {
    const dark = props.isDark();
    const sidebarBg = dark ? "#07080B" : "#F8F9FC";
    const expandedFill = dark ? "#151619" : "#F0F2F5";
    const collapsedFill = alphaBlend(
      props.workspace().accentColor,
      dark ? 0.14 : 0.09,
      sidebarBg,
    );
    return lerpColor(collapsedFill, expandedFill, props.progress());
  };
  const borderColor = () => {
    const a = 0.4 + 0.6 * props.progress();
    return props.isDark()
      ? `rgba(38,41,46,${a.toFixed(3)})`
      : `rgba(223,226,232,${a.toFixed(3)})`;
  };

  return (
    <View class="px-[12px] pt-[4px] pb-[6px]">
      <View
        role="button"
        onPress={props.onPress}
        class="h-[48px] border flex-row items-center overflow-hidden"
        style={{
          borderRadius: borderRadius(),
          backgroundColor: bgColor(),
          borderColor: borderColor(),
        }}
      >
        <View class="flex-1 flex-row items-center pl-[3px] pr-[8px]">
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
            <View
              class="flex-1 flex-row items-center"
              style={{ opacity: labelOpacity() }}
            >
              <View class="flex-1 pl-[10px]">
                <Text
                  class={`text-[14px] font-bold leading-[16px] ${
                    props.isDark() ? "text-[#F2F3F5]" : "text-[#131518]"
                  }`}
                >
                  {`${props.workspace().name}${props.workspace().pinned ? " ★" : ""}`}
                </Text>
                {props.workspace().subtitle ? (
                  <Text
                    class={`text-[11px] leading-[13px] ${
                      props.isDark() ? "text-[#9A9EA6]" : "text-[#5B606B]"
                    }`}
                  >
                    {props.workspace().subtitle}
                  </Text>
                ) : null}
              </View>
              <View
                class="w-[24px] h-[24px] rounded-full items-center justify-center"
                style={{
                  backgroundColor: props.isDark()
                    ? "rgba(0,0,0,0.42)"
                    : "rgba(255,255,255,0.65)",
                }}
              >
                <VenireGlyph
                  name="unfold"
                  size={14}
                  color={() => (props.isDark() ? "#9A9EA6" : "#5B606B")}
                />
              </View>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}
