/**
 * Atomic `VenireWorkspaceSwitcherPopover` desktop Anchored Popover component.
 * Replaces mobile `BottomSheet` on desktop, ported 1:1 from `_buildCompactPanel`
 * and `_ExpressiveGroupedRow` in:
 * - `flutter/packages/venire_design_system/lib/src/navigation/venire_workspace_switcher_stage.dart`
 * - `flutter/packages/venire_design_system/lib/src/navigation/venire_workspace_switcher_tiles.dart`
 *
 * Supports:
 * 1. Interactive NSH `<Popover>` mode (pass `trigger` to anchor against any trigger view)
 * 2. Controlled anchored overlay panel mode (pass `open` + `anchorLeft`/`anchorTop` + optional
 *    `enterProgress` 0..1 for deterministic motion keyframe verification)
 */

import { Canvas, Text, View } from "nsh";
import { Popover } from "nsh/base";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { VenireGlyph } from "../icons/VenireGlyph";
import { VenireWorkspaceEmblem } from "../sidebar/VenireWorkspaceEmblem";
import {
  getBubbleScheme,
  hexWithAlpha,
  resolveWorkspaceTonalColors,
  type BubbleThemeMode,
  type VenireEnergyBubbleScheme,
  type VenireSwitcherWorkspaceItem,
} from "./types";

export interface VenireWorkspaceSwitcherPopoverProps {
  readonly workspaces: readonly VenireSwitcherWorkspaceItem[];
  readonly activeWorkspaceId: () => string;
  readonly focusedWorkspaceId?: () => string;
  readonly isDark: () => boolean;
  readonly themeMode?: () => BubbleThemeMode;
  readonly scheme?: () => VenireEnergyBubbleScheme;
  readonly menuTitle?: string;
  readonly manageLabel?: string;
  readonly currentBadgeLabel?: string;
  readonly showManageAction?: boolean;
  readonly onSelectWorkspace: (workspaceId: string) => void;
  readonly onManageWorkspaces?: () => void;
  readonly onToggleFullscreen?: () => void;
  readonly onDismiss?: () => void;
  /** Optional cancel callback for Escape / Android Predictive Back. */
  readonly onCancel?: () => void;
  /** Optional back-press interceptor; return `true` when consumed. */
  readonly onBackPress?: () => boolean;

  /** Interactive NSH `<Popover>` mode: trigger element that toggles the popover. */
  readonly trigger?: unknown;
  readonly open?: () => boolean;
  readonly onOpenChange?: (open: boolean) => void;

  /**
   * Controlled anchored overlay mode (used when rendering directly over a host stage
   * or capturing deterministic motion keyframes):
   */
  readonly panelWidth?: number;
  readonly anchorLeft?: number;
  readonly anchorTop?: number;
  readonly showScrim?: boolean;
  /** 0..1 entrance animation progress (standardSpatialCurve over 300ms). */
  readonly enterProgress?: () => number;
}

function FullscreenGlyph(props: { color: () => string; size?: number }) {
  const dim = props.size ?? 15;
  return (
    <Canvas
      style={{ width: dim, height: dim }}
      draw={(cx, sz) => {
        const s = Math.min(sz.width, sz.height);
        const u = s / 24;
        cx.strokeStyle = props.color();
        cx.lineWidth = 2.0 * u;
        cx.lineCap = "round";
        cx.lineJoin = "round";
        const a = 4.5 * u;
        const b = 9.5 * u;
        const c = 14.5 * u;
        const d = 19.5 * u;
        cx.beginPath();
        cx.moveTo(a, b);
        cx.lineTo(a, a);
        cx.lineTo(b, a);
        cx.moveTo(c, a);
        cx.lineTo(d, a);
        cx.lineTo(d, b);
        cx.moveTo(d, c);
        cx.lineTo(d, d);
        cx.lineTo(c, d);
        cx.moveTo(b, d);
        cx.lineTo(a, d);
        cx.lineTo(a, c);
        cx.stroke();
      }}
    />
  );
}

/** M3E connected grouped item corner radii (`VenireShapes.groupedItemRadius`). */
function groupedItemRadii(index: number, totalCount: number) {
  if (totalCount <= 1) {
    return {
      borderTopLeftRadius: 16,
      borderTopRightRadius: 16,
      borderBottomLeftRadius: 16,
      borderBottomRightRadius: 16,
    };
  }
  if (index === 0) {
    return {
      borderTopLeftRadius: 16,
      borderTopRightRadius: 16,
      borderBottomLeftRadius: 4,
      borderBottomRightRadius: 4,
    };
  }
  if (index === totalCount - 1) {
    return {
      borderTopLeftRadius: 4,
      borderTopRightRadius: 4,
      borderBottomLeftRadius: 16,
      borderBottomRightRadius: 16,
    };
  }
  return {
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
  };
}

function SwitcherPanelContent(props: VenireWorkspaceSwitcherPopoverProps) {
  const menuTitle = props.menuTitle ?? "切换工作空间";
  const manageLabel = props.manageLabel ?? "管理 / 新建工作空间…";
  const currentBadgeLabel = props.currentBadgeLabel ?? "当前";
  const showManageAction = props.showManageAction ?? true;
  const count = props.workspaces.length;
  const expressive = useVenireExpressiveTheme();

  const scheme = (): VenireEnergyBubbleScheme =>
    props.scheme
      ? props.scheme()
      : getBubbleScheme(props.isDark(), props.themeMode?.() ?? "energy", expressive().colors);

  return (
    <View
      class="flex-col overflow-hidden"
      style={{
        width: props.panelWidth ?? 336,
        borderRadius: 26,
        backgroundColor: scheme().surfaceContainerLow,
        borderWidth: 1,
        borderColor: hexWithAlpha(scheme().outlineVariant, 0.42),
      }}
    >
      {/* Header: 63px inner height (+1px top border +2px list pt = y=366 exact match) */}
      <View class="h-[63px] flex-row items-center justify-between pl-[14px] pt-[10px] pr-[16px] pb-[6px]">
        <View class="flex-row items-center flex-1 min-w-0">
          <Text
            class="text-[14px] leading-[20px] font-semibold truncate"
            style={{ color: scheme().onSurface }}
          >
            {menuTitle}
          </Text>
          <View
            class="ml-[6px] px-[6px] py-[1.5px] rounded-full"
            style={{
              backgroundColor: scheme().secondaryContainer,
            }}
          >
            <Text
              class="text-[10px] leading-[13px] font-semibold truncate"
              style={{
                color: scheme().onSecondaryContainer,
              }}
            >
              {`${count}`}
            </Text>
          </View>
        </View>

        {/* M3EIconButton xs tonal round */}
        <View
          role="button"
          accessibilityLabel="切换全屏工作区"
          onPress={() => props.onToggleFullscreen?.()}
          class="w-[32px] h-[32px] rounded-full items-center justify-center"
          style={{
            backgroundColor: scheme().m3eTonalBg,
          }}
        >
          <FullscreenGlyph
            size={15}
            color={() => scheme().m3eTonalFg}
          />
        </View>
      </View>

      {/* M3E Connected Grouped List: rows 51(+2 border=53) / 50 / 50 + 2px gaps + 11px bottom pad */}
      <View class="flex-col gap-[2px] pl-[8px] pt-[2px] pr-[8px] pb-[11px]">
        {props.workspaces.map((ws, index) => {
          const isCurrent = () => props.activeWorkspaceId() === ws.id;
          const isFocused = () =>
            props.focusedWorkspaceId
              ? props.focusedWorkspaceId() === ws.id
              : isCurrent();
          const tonal = () =>
            resolveWorkspaceTonalColors(
              ws.accentColor,
              scheme(),
              isCurrent(),
              isFocused(),
            );
          const radii = groupedItemRadii(index, count);
          const displayTitle = ws.pinned ? `${ws.name} ★` : ws.name;
          const badge = isCurrent() ? currentBadgeLabel : ws.badgeText;

          return (
            <View
              role="button"
              accessibilityLabel={`切换到工作空间 ${ws.name}`}
              onPress={() => props.onSelectWorkspace(ws.id)}
              class="flex-row items-center px-[10px]"
              style={{
                height: isCurrent() ? 53 : 50,
                ...radii,
                backgroundColor: tonal().container,
                borderWidth: isCurrent() ? 1.2 : 0,
                borderColor: tonal().outline ?? "transparent",
              }}
            >
              <VenireWorkspaceEmblem
                id={ws.id}
                index={index}
                iconText={ws.iconText}
                accentColor={ws.accentColor}
                isActive={isCurrent}
                size={32}
                isDark={props.isDark}
              />

              <View class="flex-1 ml-[9px] min-w-0">
                <Text
                  class={`text-[14px] leading-[17px] truncate ${
                    isCurrent() ? "font-semibold" : "font-medium"
                  }`}
                  style={{ color: scheme().onSurface }}
                >
                  {displayTitle}
                </Text>
                {ws.subtitle ? (
                  <Text
                    class="text-[12px] leading-[16px] mt-[2px] truncate"
                    style={{
                      color: scheme().onSurfaceVariant,
                    }}
                  >
                    {ws.subtitle}
                  </Text>
                ) : null}
              </View>

              {badge ? (
                <View
                  class="ml-[6px] shrink-0 max-w-[72px] px-[7px] py-[2px] rounded-full overflow-hidden"
                  style={{
                    backgroundColor: tonal().badgeFill,
                  }}
                >
                  <Text
                    class="text-[11px] leading-[14px] font-semibold truncate"
                    style={{
                      color: tonal().badgeForeground,
                    }}
                  >
                    {badge}
                  </Text>
                </View>
              ) : null}
            </View>
          );
        })}
      </View>

      {/* Footer manage button: 41px pill + 10px bottom pad (+1px border = y=586 exact match) */}
      {showManageAction ? (
        <View class="pl-[8px] pr-[8px] pb-[10px]">
          <View
            role="button"
            accessibilityLabel={manageLabel}
            onPress={() => props.onManageWorkspaces?.()}
            class="w-full h-[41px] rounded-full flex-row items-center justify-center gap-[8px]"
            style={{
              backgroundColor: scheme().m3eTonalBg,
            }}
          >
            <VenireGlyph
              name="sliders"
              size={15}
              color={() => scheme().m3eTonalFg}
            />
            <Text
              class="text-[13px] leading-[18px] font-medium truncate"
              style={{
                color: scheme().m3eTonalFg,
              }}
            >
              {manageLabel}
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

export function VenireWorkspaceSwitcherPopover(
  props: VenireWorkspaceSwitcherPopoverProps,
) {
  const emitDismiss = () => {
    if (props.onBackPress?.()) return;
    props.onDismiss?.();
    props.onCancel?.();
  };

  // Mode 1: Native NSH Anchored Popover with trigger
  if (props.trigger) {
    return (
      <Popover
        open={props.open ? props.open() : undefined}
        onOpenChange={(ev) => {
          props.onOpenChange?.(ev.open);
          if (!ev.open) emitDismiss();
        }}
        placement="bottom"
        align="start"
        offset={8}
        closeOnEscape={true}
        closeOnPressOutside={true}
        popupStartingClass="opacity-0 scale-95"
        popupEndingClass="opacity-0 scale-95"
        popupClass="transition-all duration-300"
        trigger={props.trigger as any}
      >
        <SwitcherPanelContent {...props} />
      </Popover>
    );
  }

  // Mode 2: Controlled anchored overlay panel (supports deterministic enterProgress 0..1)
  const enter = () =>
    props.enterProgress
      ? Math.max(0, Math.min(1, props.enterProgress()))
      : props.open
        ? props.open()
          ? 1
          : 0
        : 1;

  const isVisible = () => enter() > 0.001;
  const scale = () => 0.94 + 0.06 * enter();
  const panelW = props.panelWidth ?? 336;
  const estH = 286;
  // Emulate Flutter Alignment.topLeft scale pivot around anchorLeft/anchorTop
  const dx = () => -((1 - scale()) * panelW) / 2;
  const dy = () => -((1 - scale()) * estH) / 2;

  const expressive = useVenireExpressiveTheme();
  const overlayColor = (alpha: number) =>
    hexWithAlpha(
      props.isDark()
        ? expressive().colors.surfaceContainerLowest
        : expressive().colors.onSurface,
      alpha,
    );

  return (
    <View
      class="absolute inset-0"
      style={{
        display: isVisible() ? "flex" : "none",
      }}
    >
      {props.showScrim ? (
        <View
          role="button"
          accessibilityLabel="关闭工作区切换面板"
          onPress={emitDismiss}
          class="absolute inset-0"
          style={{
            backgroundColor: overlayColor(0.24 * enter()),
          }}
        />
      ) : null}

      {/* Material elevation 6 soft halo matching Flutter compact panel shadow */}
      {!props.isDark() ? (
        <View
          class="absolute"
          style={{
            left: (props.anchorLeft ?? 12) - 6 + dx(),
            top: (props.anchorTop ?? 300) - 6 + dy(),
            width: panelW + 12,
            height: estH + 12,
            borderRadius: 32,
            opacity: enter(),
            backgroundColor: overlayColor(0.18),
            transform: [{ scale: scale() }],
          }}
        />
      ) : null}

      <View
        class="absolute"
        style={{
          left: (props.anchorLeft ?? 12) + dx(),
          top: (props.anchorTop ?? 300) + dy(),
          opacity: enter(),
          transform: [{ scale: scale() }],
        }}
      >
        <SwitcherPanelContent {...props} />
      </View>
    </View>
  );
}
