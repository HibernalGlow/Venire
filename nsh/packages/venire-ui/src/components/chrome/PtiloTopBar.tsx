/**
 * Atomic 1:1 composition of Ptilo's Desktop Top Navigation Bar:
 * - Leading `VenireEnergyOverlapBadge` (34×34, 1+1=3 layered family badge) + bold title
 * - Center `VenireSegmentedBar` (connected segmented tabs with sliding indicator)
 * - Optional `VenireFullscreenWorkspaceSegments` (`27bc6bf9c` fullscreen workspace island)
 * - Trailing M3E Connected Action Group (`2px` gap, outer=pill, inner=8px)
 * - Bottom `VenireEnergyHeaderHorizon` (feathered 6-stop luminous Energy horizon, Energy mode only)
 *
 * Grounded 1:1 in:
 * - `vendor/ptilo/flutter/lib/shell/ptilo_top_bar.dart`
 * - `vendor/ptilo/flutter/lib/features/discover/ptilo_discover_view.dart`
 * - `flutter/packages/venire_design_system/lib/src/ui/venire_connected_button_group.dart`
 */

import { Canvas, Text, View } from "nsh";
import { FREYA_PTILO_DEFAULTS } from "../../tokens/freya_defaults";
import {
  drawChromeGlyph,
  resolveChromePalette,
  type ChromeGlyphName,
  type VenireEnergyAccentFamily,
  type VenireThemeMode,
} from "./chrome_tokens";
import { VenireEnergyHeaderHorizon } from "../energy";
import { VenireEnergyOverlapBadge } from "./VenireEnergyOverlapBadge";
import {
  VenireFullscreenWorkspaceSegments,
  VenireSegmentedBar,
  type FullscreenWorkspaceSegmentItem,
  type VenireSegmentedDisplayMode,
  type VenireSegmentOption,
} from "./VenireSegmentedBar";

export interface PtiloTopBarActionItem {
  readonly id: string;
  readonly label?: string;
  readonly glyph: ChromeGlyphName;
  readonly selected?: () => boolean;
  readonly onPress: () => void;
}

export interface PtiloTopBarProps<T extends string = string> {
  readonly title: () => string;
  readonly badgeIcon: () => ChromeGlyphName;
  readonly badgeFamily: () => VenireEnergyAccentFamily;
  readonly isDark: () => boolean;
  readonly themeMode?: () => VenireThemeMode;
  readonly tabs: readonly VenireSegmentOption<T>[];
  readonly selectedTab: () => T;
  readonly onSelectTab: (value: T) => void;
  readonly tabMode?: () => VenireSegmentedDisplayMode;
  readonly actions: readonly PtiloTopBarActionItem[];
  /** Optional `27bc6bf9c` fullscreen workspace segment strip rendered above/inside chrome. */
  readonly workspaceSegments?: readonly FullscreenWorkspaceSegmentItem[];
  readonly activeWorkspaceSegmentId?: () => string;
  readonly onSelectWorkspaceSegment?: (id: string) => void;
  readonly onManageWorkspaceSegments?: () => void;
  /** Whether the bottom Energy rainbow horizon is illuminated. */
  readonly horizonActive?: () => boolean;
  readonly horizonHeight?: number;
  /** Deterministic animation overrides for keyframe filmstrip capture. */
  readonly animatedTabIndexOverride?: () => number;
  readonly workspaceMorphAmounts?: () => Readonly<Record<string, number>>;
}

function PtiloConnectedActionGroup(props: {
  readonly actions: readonly PtiloTopBarActionItem[];
  readonly isDark: () => boolean;
  readonly themeMode: () => VenireThemeMode;
  readonly height?: number;
}) {
  const height = props.height ?? 36;
  const spacing = 2;
  const outer = height / 2;
  const inner = 8;
  const count = props.actions.length;

  return (
    <View class="flex-row items-center" style={{ gap: spacing }}>
      {props.actions.map((act, idx) => {
        const hasLabel = Boolean(act.label);
        const btnW = hasLabel ? 76 : 36;
        const isSel = () => (act.selected ? act.selected() : false);
        const radii = (): [number, number, number, number] => {
          if (count <= 1 || isSel()) return [outer, outer, outer, outer];
          if (idx === 0) return [outer, inner, inner, outer];
          if (idx === count - 1) return [inner, outer, outer, inner];
          return [inner, inner, inner, inner];
        };
        const palette = () => resolveChromePalette(props.isDark(), props.themeMode());

        return (
          <View
            role="button"
            onPress={act.onPress}
            class="relative flex-row items-center justify-center"
            style={{ width: btnW, height }}
          >
            <Canvas
              class="absolute inset-0 w-full h-full"
              draw={(cx, sz) => {
                const p = palette();
                cx.beginPath();
                cx.roundRect(0, 0, sz.width, sz.height, radii());
                cx.fillStyle = isSel()
                  ? p.secondaryContainer
                  : p.surfaceContainerHigh;
                cx.fill();
              }}
            />
            <Canvas
              style={{ width: 16, height: 16 }}
              draw={(cx, sz) => {
                const p = palette();
                const col = isSel() ? p.onSecondaryContainer : p.onSurfaceVariant;
                drawChromeGlyph(
                  cx,
                  act.glyph,
                  sz.width / 2,
                  sz.height / 2,
                  16,
                  col,
                  isSel(),
                );
              }}
            />
            {hasLabel ? (
              <Text
                class="pl-[5px] text-[12px] font-semibold"
                style={{
                  color: isSel()
                    ? palette().onSecondaryContainer
                    : palette().onSurface,
                }}
              >
                {act.label!}
              </Text>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

export function PtiloTopBar<T extends string = string>(
  props: PtiloTopBarProps<T>,
) {
  const mode = () =>
    props.themeMode ? props.themeMode() : FREYA_PTILO_DEFAULTS.appearance.themeMode;
  const palette = () => resolveChromePalette(props.isDark(), mode());
  const isEnergy = () => mode() === "energy";
  const showHorizon = () =>
    isEnergy() && (props.horizonActive ? props.horizonActive() : true);

  return (
    <View
      class="w-full"
      style={{ backgroundColor: palette().surface }}
    >
      {/* Optional 27bc6bf9c Fullscreen Workspace Segmented Island Strip */}
      {props.workspaceSegments &&
      props.workspaceSegments.length > 0 &&
      props.activeWorkspaceSegmentId &&
      props.onSelectWorkspaceSegment ? (
        <View class="w-full items-center justify-center h-[32px]">
          <VenireFullscreenWorkspaceSegments
            items={props.workspaceSegments}
            activeId={props.activeWorkspaceSegmentId}
            onSelect={props.onSelectWorkspaceSegment}
            onManage={props.onManageWorkspaceSegments}
            morphAmounts={props.workspaceMorphAmounts}
          />
        </View>
      ) : null}

      {/* Main Ptilo Desktop Top Navigation Row */}
      <View class="w-full flex-row items-center justify-between px-[20px] pt-[12px] pb-[10px]">
        {/* Left: VenireEnergyOverlapBadge + Bold Page Title (fixed slot width for zero center jitter) */}
        <View class="flex-row items-center gap-[10px]" style={{ width: 128 }}>
          <VenireEnergyOverlapBadge
            icon={props.badgeIcon()}
            family={props.badgeFamily()}
            size={34}
            isDark={props.isDark}
          />
          <Text
            class="text-[22px] font-bold"
            style={{ color: palette().onSurface }}
          >
            {props.title()}
          </Text>
        </View>

        {/* Center: Connected Adaptive Segmented Tabs */}
        <VenireSegmentedBar
          options={props.tabs}
          selected={props.selectedTab}
          onChanged={props.onSelectTab}
          isDark={props.isDark}
          themeMode={mode}
          mode={props.tabMode}
          height={38}
          spacing={2}
          animatedIndexOverride={props.animatedTabIndexOverride}
        />

        {/* Right: Connected Action Group */}
        <PtiloConnectedActionGroup
          actions={props.actions}
          isDark={props.isDark}
          themeMode={mode}
          height={36}
        />
      </View>

      {/* Bottom: Luminous EnergyUI Feathered Header Horizon (Energy mode) or subtle M3E divider (Calm/Expressive mode) */}
      {isEnergy() ? (
        <VenireEnergyHeaderHorizon
          height={props.horizonHeight ?? 2.5}
          active={showHorizon}
          isDark={props.isDark}
        />
      ) : (
        <View
          class="w-full"
          style={{
            height: 1,
            backgroundColor: palette().outlineVariant,
          }}
        />
      )}
    </View>
  );
}
