/**
 * Atomic 1:1 port of `_VenireSidebarWorkspaceQuickStrip` + `_QuickWorkspacePill`
 * (`venire_sidebar_workspace.dart`, updated 2026-12-21).
 * Supports both EnergyUI (`energy`) and Material 3 Expressive (`calm_m3e`).
 */

import { Canvas, Text, View } from "nsh";
import type { VenireThemeMode } from "../../tokens/venire_theme";
import { VenireGlyph } from "../icons/VenireGlyph";
import { VenireWorkspaceEmblem } from "./VenireWorkspaceEmblem";
import type { VenireSidebarWorkspaceSpec } from "./VenireSidebarWorkspaceHeader";

function parseHex(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

function rgba(hex: string, alpha: number): string {
  const [r, g, b] = parseHex(hex);
  return `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
}

export function VenireSidebarWorkspaceQuickStrip(props: {
  workspaces: readonly VenireSidebarWorkspaceSpec[];
  activeId: () => string;
  progress: () => number;
  isDark: () => boolean;
  themeMode?: () => VenireThemeMode;
  onSelect: (id: string) => void;
  onManage?: () => void;
}) {
  const isCalm = () => (props.themeMode ? props.themeMode() === "calm_m3e" : false);
  const opacity = () => Math.max(0, Math.min(1, (props.progress() - 0.55) / 0.45));
  const visible = () => opacity() > 0.01 && props.workspaces.length >= 2;
  const opPct = () => Math.round(opacity() * 100);

  return (
    <View>
      {visible() ? (
        <View class={`px-[12px] py-[4px] opacity-[${opPct()}%]`}>
          <View
            class={`h-[44px] rounded-full border flex-row items-center px-[5px] py-[4px] ${
              isCalm()
                ? props.isDark()
                  ? "bg-[#1E211A] border-[#44483E]"
                  : "bg-[#FFFFFF] border-[#C4C8BA]"
                : props.isDark()
                  ? "bg-[#151619] border-[#26292E]"
                  : "bg-[#F0F2F5] border-[#DFE2E8]"
            }`}
          >
            <View class="flex-1 flex-row items-center">
              {props.workspaces.map((ws, idx) => {
                const isActive = () => props.activeId() === ws.id;
                return (
                  <View
                    role="button"
                    onPress={() => props.onSelect(ws.id)}
                    class={
                      isActive()
                        ? "relative h-[36px] rounded-full flex-row items-center px-[8px] mx-[2px]"
                        : "h-[36px] rounded-full flex-row items-center justify-center px-[6px] mx-[2px] opacity-[86%]"
                    }
                  >
                    {isActive() ? (
                      <Canvas
                        class="absolute inset-0"
                        draw={(ctx: any, sz: { width: number; height: number }) => {
                          const dark = props.isDark();
                          const r = sz.height / 2;
                          ctx.beginPath();
                          ctx.roundRect(0.5, 0.5, sz.width - 1, sz.height - 1, r);
                          ctx.fillStyle = rgba(ws.accentColor, dark ? 0.24 : 0.14);
                          ctx.fill();
                          ctx.strokeStyle = rgba(ws.accentColor, dark ? 0.48 : 0.32);
                          ctx.lineWidth = 1;
                          ctx.stroke();
                        }}
                      />
                    ) : null}
                    <VenireWorkspaceEmblem
                      id={ws.id}
                      iconText={ws.iconText}
                      accentColor={ws.accentColor}
                      index={idx}
                      size={isActive() ? 24 : 22}
                      isActive={isActive}
                      isDark={props.isDark}
                    />
                    {isActive() ? (
                      <Text
                        class={`pl-[6px] text-[11px] font-extrabold whitespace-nowrap ${
                          isCalm()
                            ? props.isDark() ? "text-[#E2E3D8]" : "text-[#191D16]"
                            : props.isDark() ? "text-[#F2F3F5]" : "text-[#131518]"
                        }`}
                      >
                        {ws.name}
                      </Text>
                    ) : null}
                  </View>
                );
              })}
            </View>

            {props.onManage ? (
              <View class="flex-row items-center">
                <View
                  class={`w-[1px] h-[18px] mx-[4px] ${
                    isCalm()
                      ? props.isDark() ? "bg-[#44483E]" : "bg-[#C4C8BA]"
                      : props.isDark() ? "bg-[#26292E]" : "bg-[#DFE2E8]"
                  }`}
                />
                <View
                  role="button"
                  onPress={props.onManage}
                  class="w-[30px] h-[30px] rounded-full items-center justify-center"
                >
                  <VenireGlyph
                    name="plus"
                    size={16}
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
      ) : null}
    </View>
  );
}
