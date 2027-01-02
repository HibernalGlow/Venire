/**
 * Atomic composition of Ptilo's Desktop & Mobile Top Navigation Bar built on
 * `nsh-m3@0.3.3` primitives (`ButtonGroup`, `Button`, `IconButton`, `Chip`,
 * `Badge`, `Menu`, `MenuItem`, `Divider`), while keeping Venire-specific
 * visuals and `ptilo_top_bar_config` domain logic intact:
 * - Leading `VenireEnergyOverlapBadge` (34×34, 1+1=3 layered family badge) + bold title
 * - Center `VenireSegmentedBar` (connected segmented tabs with sliding indicator)
 * - Optional `VenireFullscreenWorkspaceSegments` (`27bc6bf9c` fullscreen workspace island)
 * - Trailing M3E action bar with thin per-item `shaped` adapter: contiguous
 *   `shaped === true` runs (len >= 2) mount inside `nsh-m3` `ButtonGroup variant="connected"`,
 *   while `shaped === false` or standalone items render as round `Button`/`IconButton`.
 * - Overflow items render inside an anchored `nsh-m3` `Menu` + `MenuItem`.
 * - Config-driven live re-rendering for `showSearchBox`, `mergeHeaderRows`, `tabDisplayMode`,
 *   `visible` / `overflow` / `hidden` placement rules, and `bubblePlacement` slot rendering.
 * - Bottom `VenireEnergyHeaderHorizon` (Energy mode) or `nsh-m3` `Divider` (M3E mode).
 *
 * Grounded 1:1 in:
 * - `vendor/ptilo/flutter/lib/shell/ptilo_top_bar.dart`
 * - `vendor/ptilo/flutter/lib/shell/ptilo_top_bar_config.dart`
 * - `vendor/ptilo/flutter/lib/shell/ptilo_top_bar_host.dart`
 */

import { Text, View } from "nsh";
import { Divider } from "nsh-m3";
import {
  configureVenireLayoutSpring,
  useVenireMotion,
  type VenireMotionTier,
} from "../expressive/expressive_motion";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { FREYA_PTILO_DEFAULTS } from "../../tokens/freya_defaults";
import {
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
  resolveTopBarNavMotionRole,
  type FullscreenWorkspaceSegmentItem,
  type VenireSegmentedDisplayMode,
  type VenireSegmentOption,
} from "./VenireSegmentedBar";
import {
  PtiloBubbleSlotPill,
  PtiloConnectedActionGroup,
  PtiloInlineSearchPillView,
  resolveConfiguredActions,
  type PtiloTopBarActionItem,
  type PtiloTopBarActionPlacement,
  type PtiloTopBarBubblePlacement,
  type PtiloTopBarItemRuleLike,
  type PtiloTopBarZoneConfigLike,
} from "./PtiloTopBarParts";

export type {
  PtiloTopBarActionPlacement,
  PtiloTopBarBubblePlacement,
  PtiloTopBarItemRuleLike,
  PtiloTopBarZoneConfigLike,
  PtiloTopBarActionItem,
} from "./PtiloTopBarParts";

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
  /** Optional `freyaSharedStore.resolveTopBarConfigForPage(pageId)` for live reactive rendering. */
  readonly zoneConfig?: () => PtiloTopBarZoneConfigLike;
  /** Optional layout variant (`desktop` default, `mobile` compact brand top bar). */
  readonly layout?: () => "desktop" | "mobile";
  /** Optional workspace bubble placement (`inTopBar` renders bubble slot in-bar). */
  readonly bubblePlacement?: () => PtiloTopBarBubblePlacement;
  readonly bubbleBadgeText?: () => string;
  readonly searchHint?: string;
  readonly onOpenSearch?: () => void;
  readonly onOpenCustomize?: () => void;
  readonly overflowOpen?: () => boolean;
  readonly onToggleOverflow?: () => void;
  /** Optional callback fired when overflow menu closes via Escape or item select. */
  readonly onOverflowDismiss?: () => void;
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
  /** Optional explicit motion tier override (defaults to `VenireMotionScope`). */
  readonly motionTier?: () => VenireMotionTier;
  /** Optional explicit `reducedMotion` override for accessibility degradation. */
  readonly reducedMotion?: () => boolean;
}

export function PtiloTopBar<T extends string = string>(
  props: PtiloTopBarProps<T>,
) {
  const motion = useVenireMotion();
  const effectiveTier = (): VenireMotionTier =>
    props.motionTier ? props.motionTier() : motion().tier;
  const isReduced = (): boolean =>
    motion().systemReducedMotion || Boolean(props.reducedMotion?.());
  const triggerNavMotion = (target: "tab" | "workspace" | "overflow" | "layout") => {
    configureVenireLayoutSpring(
      resolveTopBarNavMotionRole(target),
      effectiveTier(),
      isReduced(),
    );
  };
  const handleSelectTab = (value: T) => {
    triggerNavMotion("tab");
    props.onSelectTab(value);
  };
  const handleSelectWorkspaceSegment = (id: string) => {
    triggerNavMotion("workspace");
    props.onSelectWorkspaceSegment?.(id);
  };
  const handleToggleOverflow = () => {
    triggerNavMotion("overflow");
    props.onToggleOverflow?.();
  };

  const theme = useVenireExpressiveTheme();
  const mode = () =>
    props.themeMode ? props.themeMode() : FREYA_PTILO_DEFAULTS.appearance.themeMode;
  const palette = () => resolveChromePalette(props.isDark(), mode(), theme().colors);
  const isEnergy = () => mode() === "energy";
  const showHorizon = () =>
    isEnergy() && (props.horizonActive ? props.horizonActive() : true);
  const isMobile = () => (props.layout ? props.layout() === "mobile" : false);
  const bubblePlacement = () =>
    props.bubblePlacement ? props.bubblePlacement() : "floatingAboveDock";

  const activeTabMode = (): VenireSegmentedDisplayMode => {
    const raw = props.zoneConfig
      ? props.zoneConfig().tabDisplayMode
      : props.tabMode
        ? props.tabMode()
        : "expanded";
    return raw === "expanded" || raw === "compact" || raw === "selectedOnly"
      ? raw
      : "compact";
  };

  const showSearchBox = () =>
    props.zoneConfig ? props.zoneConfig().showSearchBox : false;

  const mergeRows = () =>
    props.zoneConfig ? props.zoneConfig().mergeHeaderRows : true;

  const resolved = () =>
    resolveConfiguredActions(
      props.actions,
      props.zoneConfig ? props.zoneConfig().topBarActions : undefined,
      bubblePlacement(),
    );

  const overflowOpen = () =>
    props.overflowOpen ? props.overflowOpen() : false;

  const barHeight = () => (isMobile() ? 32 : 36);
  const tabHeight = () => (isMobile() ? 34 : 38);

  return (
    <View
      class="w-full"
      accessibilityLabel={`${props.title()} 顶栏`}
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
            onSelect={handleSelectWorkspaceSegment}
            onManage={props.onManageWorkspaceSegments}
            morphAmounts={props.workspaceMorphAmounts}
          />
        </View>
      ) : null}

      {/* Main Row: Merged single row vs Split 2-row header */}
      {mergeRows() && !isMobile() ? (
        <View
          class="w-full flex-row items-center justify-between px-[20px] pt-[12px] pb-[10px]"
          style={{ columnGap: 10 }}
        >
          {/* Left: VenireEnergyOverlapBadge + Bold Page Title */}
          <View class="flex-row items-center gap-[10px]" style={{ flexShrink: 0, minWidth: 120, maxWidth: 260, overflow: "hidden" }}>
            <VenireEnergyOverlapBadge
              icon={props.badgeIcon()}
              family={props.badgeFamily()}
              size={34}
              isDark={props.isDark}
            />
            <Text
              class="text-[22px] font-bold truncate"
              style={{ color: palette().onSurface, flexShrink: 1, minWidth: 0 }}
            >
              {props.title()}
            </Text>
          </View>

          {/* Center: Connected Adaptive Segmented Tabs */}
          <View style={{ flexShrink: 1, minWidth: 0, alignItems: "center", overflow: "hidden" }}>
            <VenireSegmentedBar
              options={props.tabs}
              selected={props.selectedTab}
              onChanged={handleSelectTab}
              isDark={props.isDark}
              themeMode={mode}
              mode={activeTabMode}
              height={tabHeight()}
              spacing={2}
              animatedIndexOverride={props.animatedTabIndexOverride}
              motionTier={effectiveTier}
              reducedMotion={isReduced}
            />
          </View>

          {/* Right: Inline Search + Bubble Slot + M3E Action Group */}
          <View class="flex-row items-center" style={{ gap: 8, flexShrink: 0 }}>
            {showSearchBox() ? (
              <PtiloInlineSearchPillView
                hint={props.searchHint ?? "搜索"}
                isDark={props.isDark}
                themeMode={mode}
                onPress={props.onOpenSearch}
              />
            ) : null}
            {resolved().bubbleVisible ? (
              <PtiloBubbleSlotPill
                text={() => props.bubbleBadgeText?.() ?? "气泡"}
              />
            ) : null}
            <PtiloConnectedActionGroup
              entries={resolved().visible}
              overflowEntries={resolved().overflow}
              overflowOpen={overflowOpen}
              onToggleOverflow={handleToggleOverflow}
              onOverflowDismiss={props.onOverflowDismiss}
              isDark={props.isDark}
              themeMode={mode}
              height={barHeight()}
              showLabels={true}
            />
          </View>
        </View>
      ) : (
        <View
          class="w-full"
          style={{
            paddingHorizontal: isMobile() ? 14 : 20,
            paddingTop: isMobile() ? 10 : 12,
            paddingBottom: isMobile() ? 8 : 10,
            gap: isMobile() ? 8 : 10,
          }}
        >
          {/* Row 1: Brand / Title + Inline Search + Bubble + Actions */}
          <View class="w-full flex-row items-center justify-between" style={{ columnGap: 8 }}>
            <View
              class="flex-row items-center"
              style={{ gap: isMobile() ? 8 : 10, flex: 1, minWidth: 0, overflow: "hidden" }}
            >
              <VenireEnergyOverlapBadge
                icon={props.badgeIcon()}
                family={props.badgeFamily()}
                size={isMobile() ? 28 : 34}
                isDark={props.isDark}
              />
              <Text
                class={isMobile() ? "text-[17px] font-bold truncate" : "text-[22px] font-bold truncate"}
                style={{ color: palette().onSurface, flexShrink: 1, minWidth: 0 }}
              >
                {props.title()}
              </Text>
            </View>

            <View class="flex-row items-center" style={{ gap: 6, flexShrink: 0 }}>
              {showSearchBox() ? (
                <PtiloInlineSearchPillView
                  hint={props.searchHint ?? "搜索"}
                  isDark={props.isDark}
                  themeMode={mode}
                  onPress={props.onOpenSearch}
                />
              ) : null}
              {resolved().bubbleVisible ? (
                <PtiloBubbleSlotPill
                  text={() => props.bubbleBadgeText?.() ?? "气泡"}
                />
              ) : null}
              <PtiloConnectedActionGroup
                entries={resolved().visible}
                overflowEntries={resolved().overflow}
                overflowOpen={overflowOpen}
                onToggleOverflow={handleToggleOverflow}
                onOverflowDismiss={props.onOverflowDismiss}
                isDark={props.isDark}
                themeMode={mode}
                height={barHeight()}
                showLabels={!isMobile()}
              />
            </View>
          </View>

          {/* Row 2: Segmented Tabs */}
          <View class="w-full flex-row flex-wrap items-center justify-start" style={{ minWidth: 0, overflow: "hidden" }}>
            <VenireSegmentedBar
              options={props.tabs}
              selected={props.selectedTab}
              onChanged={handleSelectTab}
              isDark={props.isDark}
              themeMode={mode}
              mode={activeTabMode}
              height={tabHeight()}
              spacing={2}
              animatedIndexOverride={props.animatedTabIndexOverride}
              motionTier={effectiveTier}
              reducedMotion={isReduced}
            />
          </View>
        </View>
      )}

      {/* Bottom: Luminous EnergyUI Feathered Header Horizon (Energy mode) or M3 Divider */}
      {isEnergy() ? (
        <VenireEnergyHeaderHorizon
          height={props.horizonHeight ?? 2.5}
          active={showHorizon}
          isDark={props.isDark}
        />
      ) : (
        <Divider orientation="horizontal" inset="fullWidth" />
      )}
    </View>
  );
}
