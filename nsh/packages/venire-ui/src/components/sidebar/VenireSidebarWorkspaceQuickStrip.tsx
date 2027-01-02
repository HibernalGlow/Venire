/**
 * Atomic 1:1 port of `_VenireSidebarWorkspaceQuickStrip` + `_QuickWorkspacePill`
 * (`venire_sidebar_workspace.dart`, updated 2026-12-21).
 * Supports both EnergyUI (`energy`) and Material 3 Expressive (`calm_m3e`).
 */

import { Scroll, Text, View } from "nsh";
import { tr } from "../../i18n/nsh_i18n";
import type { VenireThemeMode } from "../../tokens/venire_theme";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { VenireGlyph } from "../icons/VenireGlyph";
import { alphaBlendCss, resolveSidebarPalette, rgbaColor } from "./sidebar_theme";
import { VenireWorkspaceEmblem } from "./VenireWorkspaceEmblem";
import type { VenireSidebarWorkspaceSpec } from "./VenireSidebarWorkspaceHeader";

export function VenireSidebarWorkspaceQuickStrip(props: {
  workspaces: readonly VenireSidebarWorkspaceSpec[];
  activeId: () => string;
  progress: () => number;
  isDark: () => boolean;
  themeMode?: () => VenireThemeMode;
  sideInset?: number;
  onSelect: (id: string) => void;
  onManage?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const isCalm = () => (props.themeMode ? props.themeMode() !== "energy" : false);
  const palette = () => resolveSidebarPalette(isCalm(), props.isDark(), theme(), props.themeMode?.());
  const opacity = () => Math.max(0, Math.min(1, (props.progress() - 0.55) / 0.45));
  const visible = () => opacity() > 0.01 && props.workspaces.length >= 2;

  const sideInset = props.sideInset ?? 12;

  return (
    <View>
      {visible() ? (
        <View style={{ paddingLeft: sideInset, paddingRight: sideInset, paddingTop: 4, paddingBottom: 4, opacity: opacity() }}>
          <View
            class="h-[44px] rounded-full flex-row items-center px-[5px] py-[4px] overflow-hidden min-w-0"
            style={{
              backgroundColor: isCalm()
                ? rgbaColor(palette().surfaceHigh, 0.85)
                : palette().surfaceContainer,
              borderColor: isCalm() ? "transparent" : palette().border,
              borderWidth: isCalm() ? 0 : 1,
            }}
          >
            <Scroll horizontal scrollbar={false} class="flex-1 min-w-0">
              <View class="flex-row items-center">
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
                          ? "relative h-[36px] rounded-full flex-row items-center px-[8px] mx-[2px] overflow-hidden"
                          : "h-[36px] rounded-full flex-row items-center justify-center px-[6px] mx-[2px]"
                      }
                      style={{
                        flexShrink: 0,
                        opacity: isActive() ? 1 : 0.86,
                      }}
                    >
                      {isActive() ? (
                        <View
                          class="absolute inset-0 rounded-full"
                          style={{
                            pointerEvents: "none",
                            backgroundColor: isCalm()
                              ? alphaBlendCss(accent, props.isDark() ? 0.28 : 0.16, palette().surfaceHighest)
                              : rgbaColor(accent, props.isDark() ? 0.24 : 0.14),
                            borderColor: isCalm()
                              ? "transparent"
                              : rgbaColor(accent, props.isDark() ? 0.48 : 0.32),
                            borderWidth: isCalm() ? 0 : 1,
                          }}
                        />
                      ) : null}
                      <View style={{ flexShrink: 0 }}>
                        <VenireWorkspaceEmblem
                          id={ws.id}
                          iconText={ws.iconText}
                          glyph={ws.glyph}
                          themeMode={props.themeMode}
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
                          style={{
                            color: isCalm() ? accent : palette().onSurface,
                            flexShrink: 0,
                          }}
                        >
                          {ws.name}
                        </Text>
                      ) : null}
                    </View>
                  );
                })}
              </View>
            </Scroll>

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
