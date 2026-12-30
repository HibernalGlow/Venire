/**
 * Atomic 1:1 port of `_VenireSidebarWorkspaceHeader` (`venire_sidebar_workspace.dart`).
 * Supports both EnergyUI (`energy`) and Material 3 Expressive (`calm_m3e`).
 */

import { Canvas, Text, View } from "nsh";
import { Icon } from "nsh-m3";
import { STAR } from "nsh-m3/icons/rounded";
import type { VenireThemeMode } from "../../tokens/venire_theme";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { VenireGlyph } from "../icons/VenireGlyph";
import {
  alphaBlendRgb,
  lerpTupleToCss,
  resolveSidebarPalette,
} from "./sidebar_theme";
import { VenireWorkspaceEmblem } from "./VenireWorkspaceEmblem";

export interface VenireSidebarWorkspaceSpec {
  readonly id: string;
  readonly name: string;
  readonly iconText: string;
  readonly subtitle: string;
  readonly accentColor: string;
  readonly pinned?: boolean;
}

export function VenireSidebarWorkspaceHeader(props: {
  workspace: () => VenireSidebarWorkspaceSpec;
  workspaceIndex: () => number;
  progress: () => number;
  isDark: () => boolean;
  themeMode?: () => VenireThemeMode;
  onPress: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const isCalm = () => (props.themeMode ? props.themeMode() === "calm_m3e" : false);
  const palette = () => resolveSidebarPalette(isCalm(), props.isDark(), theme());
  const labelOpacity = () => Math.max(0, Math.min(1, (props.progress() - 0.4) / 0.6));
  const showExpanded = () => labelOpacity() > 0.01;
  const accentColor = () => props.workspace().accentColor || palette().primary;
  const a11yLabel = () => {
    const ws = props.workspace();
    const parts = [ws.name];
    if (ws.pinned) parts.push("已置顶");
    if (ws.subtitle) parts.push(ws.subtitle);
    return parts.join("，");
  };

  return (
    <View class="px-[12px] pt-[4px] pb-[6px]">
      <View
        role="button"
        accessibilityLabel={a11yLabel()}
        accessibilityState={{ expanded: showExpanded() }}
        onPress={props.onPress}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            props.onPress();
          }
        }}
        class="relative h-[48px] flex-row items-center overflow-hidden min-w-0"
      >
        {/* Dynamic fill + border + superellipse radius via Canvas */}
        <Canvas
          class="absolute inset-0"
          draw={(ctx: any, sz: { width: number; height: number }) => {
            const p = props.progress();
            const dark = props.isDark();
            const pal = palette();
            const r = 14 + (18 - 14) * p;
            const collapsedRgb = alphaBlendRgb(
              accentColor(),
              dark ? 0.14 : 0.09,
              pal.paneBg,
            );
            const fill = lerpTupleToCss(collapsedRgb, pal.headerFillExpanded, p);
            const borderA = 0.4 + 0.6 * p;
            const [br, bg, bb] = pal.borderRgbTuple;
            const border = `rgba(${br},${bg},${bb},${borderA.toFixed(3)})`;

            ctx.beginPath();
            ctx.roundRect(0.5, 0.5, sz.width - 1, sz.height - 1, r);
            ctx.fillStyle = fill;
            ctx.fill();
            ctx.strokeStyle = border;
            ctx.lineWidth = 1;
            ctx.stroke();
          }}
        />

        <View
          class="flex-1 min-w-0 flex-row items-center pl-[4px] pr-[8px] overflow-hidden"
          style={{ flexShrink: 1 }}
        >
          <View style={{ flexShrink: 0 }}>
            <VenireWorkspaceEmblem
              id={props.workspace().id}
              iconText={props.workspace().iconText}
              accentColor={accentColor()}
              index={props.workspaceIndex()}
              size={32}
              isActive={() => true}
              isDark={props.isDark}
            />
          </View>

          {showExpanded() ? (
            <View
              class="flex-1 flex-row items-center min-w-0"
              style={{ opacity: labelOpacity(), flexShrink: 1 }}
            >
              <View class="flex-1 pl-[10px] min-w-0 overflow-hidden" style={{ flexShrink: 1 }}>
                <View class="flex-row items-center gap-[3px] min-w-0">
                  <Text
                    class="flex-1 min-w-0 text-[14px] font-extrabold leading-[16px] whitespace-nowrap truncate"
                    style={{ color: palette().onSurface, flexShrink: 1 }}
                  >
                    {props.workspace().name}
                  </Text>
                  {props.workspace().pinned ? (
                    <View style={{ flexShrink: 0 }}>
                      <Icon
                        source={STAR}
                        size={12}
                        color={isCalm() ? palette().primary : palette().onSurface}
                      />
                    </View>
                  ) : null}
                </View>
                {props.workspace().subtitle ? (
                  <Text
                    class="text-[11px] leading-[13px] whitespace-nowrap truncate"
                    style={{ color: palette().onSurfaceVariant, flexShrink: 1 }}
                  >
                    {props.workspace().subtitle}
                  </Text>
                ) : null}
              </View>
              <View
                class="w-[24px] h-[24px] rounded-full items-center justify-center"
                style={{ backgroundColor: palette().unfoldBg, flexShrink: 0 }}
              >
                <VenireGlyph
                  name="unfold"
                  size={14}
                  color={() => palette().onSurfaceVariant}
                />
              </View>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}
