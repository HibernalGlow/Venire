/**
 * Atomic 1:1 port of `_VenireSidebarWorkspaceQuickStrip` + `_QuickWorkspacePill`
 * (`venire_sidebar_workspace.dart`, updated 2026-12-21).
 * Supports both EnergyUI (`energy`) and Material 3 Expressive (`calm_m3e`).
 */

import { Canvas, Text, View } from "nsh";
import { tr } from "../../i18n/nsh_i18n";
import type { VenireThemeMode } from "../../tokens/venire_theme";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { VenireGlyph } from "../icons/VenireGlyph";
import { resolveSidebarPalette, rgbaColor } from "./sidebar_theme";
import { VenireWorkspaceEmblem } from "./VenireWorkspaceEmblem";
import type { VenireSidebarWorkspaceSpec } from "./VenireSidebarWorkspaceHeader";

export function VenireSidebarWorkspaceQuickStrip(props: {
  workspaces: readonly VenireSidebarWorkspaceSpec[];
  activeId: () => string;
  progress: () => number;
  isDark: () => boolean;
  themeMode?: () => VenireThemeMode;
  onSelect: (id: string) => void;
  onManage?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const isCalm = () => (props.themeMode ? props.themeMode() === "calm_m3e" : false);
  const palette = () => resolveSidebarPalette(isCalm(), props.isDark(), theme());
  const opacity = () => Math.max(0, Math.min(1, (props.progress() - 0.55) / 0.45));
  const visible = () => opacity() > 0.01 && props.workspaces.length >= 2;

  return (
    <View>
      {visible() ? (
        <View class="px-[12px] py-[4px]" style={{ opacity: opacity() }}>
          <View
            class="h-[44px] rounded-full border flex-row items-center px-[5px] py-[4px] overflow-hidden min-w-0"
            style={{
              backgroundColor: palette().surfaceContainer,
              borderColor: palette().border,
            }}
          >
            <View class="flex-1 flex-row items-center min-w-0 overflow-hidden" style={{ flexShrink: 1 }}>
              {props.workspaces.map((ws, idx) => {
                const isActive = () => props.activeId() === ws.id;
                const accent = ws.accentColor || palette().primary;
                return (
                  <View
                    testID={`sidebar-workspace-pill-${ws.id}`}
                    role="button"
                    accessibilityLabel={ws.name}
                    accessibilityState={{ selected: isActive() }}
                    onPress={() => props.onSelect(ws.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        props.onSelect(ws.id);
                      }
                    }}
                    class={
                      isActive()
                        ? "relative h-[36px] rounded-full flex-row items-center px-[8px] mx-[2px] overflow-hidden min-w-0"
                        : "h-[36px] rounded-full flex-row items-center justify-center px-[6px] mx-[2px]"
                    }
                    style={{
                      flexShrink: isActive() ? 1 : 0,
                      opacity: isActive() ? 1 : 0.86,
                    }}
                  >
                    {isActive() ? (
                      <Canvas
                        class="absolute inset-0"
                        draw={(ctx: any, sz: { width: number; height: number }) => {
                          const dark = props.isDark();
                          const r = sz.height / 2;
                          ctx.beginPath();
                          ctx.roundRect(0.5, 0.5, sz.width - 1, sz.height - 1, r);
                          ctx.fillStyle = rgbaColor(accent, dark ? 0.24 : 0.14);
                          ctx.fill();
                          ctx.strokeStyle = rgbaColor(accent, dark ? 0.48 : 0.32);
                          ctx.lineWidth = 1;
                          ctx.stroke();
                        }}
                      />
                    ) : null}
                    <View style={{ flexShrink: 0 }}>
                      <VenireWorkspaceEmblem
                        id={ws.id}
                        iconText={ws.iconText}
                        accentColor={accent}
                        index={idx}
                        size={isActive() ? 24 : 22}
                        isActive={isActive}
                        isDark={props.isDark}
                      />
                    </View>
                    {isActive() ? (
                      <Text
                        class="pl-[6px] max-w-[84px] text-[11px] font-extrabold whitespace-nowrap truncate"
                        style={{ color: palette().onSurface, flexShrink: 1 }}
                      >
                        {ws.name}
                      </Text>
                    ) : null}
                  </View>
                );
              })}
            </View>

            {props.onManage ? (
              <View class="flex-row items-center" style={{ flexShrink: 0 }}>
                <View
                  class="w-[1px] h-[18px] mx-[4px]"
                  style={{ backgroundColor: palette().border }}
                />
                <View
                  role="button"
                  accessibilityLabel={tr("sidebar.manage_workspaces")}
                  onPress={props.onManage}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      props.onManage?.();
                    }
                  }}
                  class="w-[30px] h-[30px] rounded-full items-center justify-center"
                >
                  <VenireGlyph
                    name="plus"
                    size={16}
                    color={() => palette().onSurfaceVariant}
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
