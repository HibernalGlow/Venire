/**
 * Atomic 1:1 composition of Ptilo's Desktop & Mobile Top Navigation Bar:
 * - Leading `VenireEnergyOverlapBadge` (34×34, 1+1=3 layered family badge) + bold title
 * - Center `VenireSegmentedBar` (connected segmented tabs with sliding indicator)
 * - Optional `VenireFullscreenWorkspaceSegments` (`27bc6bf9c` fullscreen workspace island)
 * - Trailing M3E Connected Action Group (`2px` gap, outer=pill, inner=8px, per-item `shaped` support)
 * - Config-driven live re-rendering for `showSearchBox`, `mergeHeaderRows`, `tabDisplayMode`,
 *   `visible` / `overflow` / `hidden` placement rules, and `bubblePlacement` slot rendering.
 * - Bottom `VenireEnergyHeaderHorizon` (feathered 6-stop luminous Energy horizon, Energy mode only)
 *
 * Grounded 1:1 in:
 * - `vendor/ptilo/flutter/lib/shell/ptilo_top_bar.dart`
 * - `vendor/ptilo/flutter/lib/shell/ptilo_top_bar_config.dart`
 * - `vendor/ptilo/flutter/lib/shell/ptilo_top_bar_host.dart`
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

export type PtiloTopBarActionPlacement = "visible" | "overflow" | "hidden";
export type PtiloTopBarBubblePlacement = "inTopBar" | "inBottomDock" | "floatingAboveDock";

export interface PtiloTopBarItemRuleLike {
  readonly id: string;
  readonly placement: PtiloTopBarActionPlacement;
  readonly shaped?: boolean;
}

export interface PtiloTopBarZoneConfigLike {
  readonly showSearchBox: boolean;
  readonly mergeHeaderRows: boolean;
  readonly tabDisplayMode: VenireSegmentedDisplayMode;
  readonly topBarActions: readonly PtiloTopBarItemRuleLike[];
  readonly pageActions: readonly PtiloTopBarItemRuleLike[];
}

export interface PtiloTopBarActionItem {
  readonly id: string;
  readonly label?: string;
  readonly glyph: ChromeGlyphName;
  readonly selected?: () => boolean;
  readonly onPress: () => void;
  readonly defaultPlacement?: PtiloTopBarActionPlacement;
  readonly isSlotPlaceholder?: boolean;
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

interface ResolvedActionEntry {
  readonly item: PtiloTopBarActionItem;
  readonly shaped: boolean;
}

function resolveConfiguredActions(
  actions: readonly PtiloTopBarActionItem[],
  rules: readonly PtiloTopBarItemRuleLike[] | undefined,
  bubblePlacement: PtiloTopBarBubblePlacement,
): {
  visible: ResolvedActionEntry[];
  overflow: ResolvedActionEntry[];
  bubbleVisible: boolean;
} {
  if (!rules || rules.length === 0) {
    const visible: ResolvedActionEntry[] = [];
    const overflow: ResolvedActionEntry[] = [];
    let bubbleVisible = false;
    for (const act of actions) {
      if (act.id === "bubble" || act.isSlotPlaceholder) {
        if (bubblePlacement === "inTopBar") bubbleVisible = true;
        continue;
      }
      const p = act.defaultPlacement ?? "visible";
      if (p === "visible") visible.push({ item: act, shaped: true });
      else if (p === "overflow") overflow.push({ item: act, shaped: false });
    }
    return { visible, overflow, bubbleVisible };
  }

  const byId = new Map<string, PtiloTopBarActionItem>();
  for (const a of actions) byId.set(a.id, a);
  const seen = new Set<string>();
  const visible: ResolvedActionEntry[] = [];
  const overflow: ResolvedActionEntry[] = [];
  let bubbleVisible = false;

  for (const rule of rules) {
    const act = byId.get(rule.id);
    if (!act || seen.has(rule.id)) continue;
    seen.add(rule.id);
    if (act.id === "bubble" || act.isSlotPlaceholder) {
      if (rule.placement === "visible" && bubblePlacement === "inTopBar") {
        bubbleVisible = true;
      }
      continue;
    }
    if (rule.placement === "hidden") continue;
    if (rule.placement === "overflow") {
      overflow.push({ item: act, shaped: Boolean(rule.shaped) });
    } else {
      visible.push({ item: act, shaped: Boolean(rule.shaped) });
    }
  }

  // Append newly available actions not yet present in saved rules
  for (const act of actions) {
    if (seen.has(act.id)) continue;
    if (act.id === "bubble" || act.isSlotPlaceholder) {
      if (bubblePlacement === "inTopBar") bubbleVisible = true;
      continue;
    }
    const p = act.defaultPlacement ?? "visible";
    if (p === "visible") visible.push({ item: act, shaped: false });
    else if (p === "overflow") overflow.push({ item: act, shaped: false });
  }

  return { visible, overflow, bubbleVisible };
}

function resolveActionRadii(
  idx: number,
  count: number,
  shaped: boolean,
  isSelected: boolean,
  outer: number,
  inner: number,
): [number, number, number, number] {
  if (count <= 1 || isSelected || !shaped) {
    return [outer, outer, outer, outer];
  }
  if (idx === 0) return [outer, inner, inner, outer];
  if (idx === count - 1) return [inner, outer, outer, inner];
  return [inner, inner, inner, inner];
}

function PtiloConnectedActionGroup(props: {
  readonly entries: readonly ResolvedActionEntry[];
  readonly hasOverflow: () => boolean;
  readonly overflowCount: () => number;
  readonly overflowOpen: () => boolean;
  readonly onToggleOverflow?: () => void;
  readonly isDark: () => boolean;
  readonly themeMode: () => VenireThemeMode;
  readonly height?: number;
  readonly showLabels?: boolean;
}) {
  const height = props.height ?? 36;
  const spacing = 2;
  const outer = height / 2;
  const inner = 8;
  const showLabels = props.showLabels ?? true;

  const totalCount = () =>
    props.entries.length + (props.hasOverflow() ? 1 : 0);

  return (
    <View class="flex-row items-center" style={{ gap: spacing }}>
      {props.entries.map((entry, idx) => {
        const act = entry.item;
        const hasLabel = showLabels && Boolean(act.label);
        const btnW = hasLabel ? 76 : height;
        const isSel = () => (act.selected ? act.selected() : false);
        const palette = () => resolveChromePalette(props.isDark(), props.themeMode());

        return (
          <View
            role="button"
            accessibilityLabel={act.label ?? act.id}
            onPress={act.onPress}
            class="relative flex-row items-center justify-center"
            style={{ width: btnW, height }}
          >
            <Canvas
              class="absolute inset-0 w-full h-full"
              draw={(cx, sz) => {
                const p = palette();
                const radii = resolveActionRadii(
                  idx,
                  totalCount(),
                  entry.shaped,
                  isSel(),
                  outer,
                  inner,
                );
                cx.beginPath();
                cx.roundRect(0, 0, sz.width, sz.height, radii);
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

      {props.hasOverflow() ? (
        <View
          role="button"
          accessibilityLabel={`更多操作 (${props.overflowCount()})`}
          onPress={() => props.onToggleOverflow?.()}
          class="relative flex-row items-center justify-center"
          style={{ width: height, height }}
        >
          <Canvas
            class="absolute inset-0 w-full h-full"
            draw={(cx, sz) => {
              const p = resolveChromePalette(props.isDark(), props.themeMode());
              const count = totalCount();
              const radii =
                count <= 1 || props.overflowOpen()
                  ? ([outer, outer, outer, outer] as [number, number, number, number])
                  : ([inner, outer, outer, inner] as [number, number, number, number]);
              cx.beginPath();
              cx.roundRect(0, 0, sz.width, sz.height, radii);
              cx.fillStyle = props.overflowOpen()
                ? p.secondaryContainer
                : p.surfaceContainerHigh;
              cx.fill();
            }}
          />
          <Text
            class="text-[14px] font-bold"
            style={{
              color: props.overflowOpen()
                ? resolveChromePalette(props.isDark(), props.themeMode()).onSecondaryContainer
                : resolveChromePalette(props.isDark(), props.themeMode()).onSurfaceVariant,
            }}
          >
            {"···"}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

function PtiloInlineSearchPillView(props: {
  readonly hint: string;
  readonly isDark: () => boolean;
  readonly themeMode: () => VenireThemeMode;
  readonly height: number;
  readonly width: number;
  readonly onPress?: () => void;
}) {
  const palette = () => resolveChromePalette(props.isDark(), props.themeMode());
  return (
    <View
      role="button"
      accessibilityLabel={props.hint}
      onPress={() => props.onPress?.()}
      class="flex-row items-center px-[10px]"
      style={{
        width: props.width,
        height: props.height,
        borderRadius: props.height / 2,
        backgroundColor: palette().surfaceContainerHigh,
        borderWidth: 1,
        borderColor: palette().outlineVariant,
        gap: 6,
      }}
    >
      <Canvas
        style={{ width: 14, height: 14 }}
        draw={(cx, sz) => {
          drawChromeGlyph(
            cx,
            "search",
            sz.width / 2,
            sz.height / 2,
            14,
            palette().onSurfaceVariant,
            false,
          );
        }}
      />
      <Text
        class="text-[12px]"
        style={{ color: palette().onSurfaceVariant }}
      >
        {props.hint}
      </Text>
    </View>
  );
}

function PtiloBubbleSlotPill(props: {
  readonly text: () => string;
  readonly isDark: () => boolean;
  readonly themeMode: () => VenireThemeMode;
  readonly height: number;
}) {
  const palette = () => resolveChromePalette(props.isDark(), props.themeMode());
  return (
    <View
      class="flex-row items-center px-[8px]"
      style={{
        height: props.height,
        borderRadius: props.height / 2,
        backgroundColor: palette().secondaryContainer,
        borderWidth: 1,
        borderColor: palette().primary,
        gap: 4,
      }}
    >
      <Canvas
        style={{ width: 13, height: 13 }}
        draw={(cx, sz) => {
          drawChromeGlyph(
            cx,
            "apps",
            sz.width / 2,
            sz.height / 2,
            13,
            palette().onSecondaryContainer,
            true,
          );
        }}
      />
      <Text
        class="text-[11px] font-bold"
        style={{ color: palette().onSecondaryContainer }}
      >
        {props.text()}
      </Text>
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
  const isMobile = () => (props.layout ? props.layout() === "mobile" : false);
  const bubblePlacement = () =>
    props.bubblePlacement ? props.bubblePlacement() : "floatingAboveDock";

  const activeTabMode = (): VenireSegmentedDisplayMode => {
    if (props.zoneConfig) return props.zoneConfig().tabDisplayMode;
    if (props.tabMode) return props.tabMode();
    return "expanded";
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

      {/* Main Row: Merged single row vs Split 2-row header */}
      {mergeRows() && !isMobile() ? (
        <View class="w-full flex-row items-center justify-between px-[20px] pt-[12px] pb-[10px]">
          {/* Left: VenireEnergyOverlapBadge + Bold Page Title */}
          <View class="flex-row items-center gap-[10px]" style={{ width: 144 }}>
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
            mode={activeTabMode}
            height={tabHeight()}
            spacing={2}
            animatedIndexOverride={props.animatedTabIndexOverride}
          />

          {/* Right: Inline Search + Bubble Slot + Connected Action Group */}
          <View class="flex-row items-center" style={{ gap: 8 }}>
            {showSearchBox() ? (
              <PtiloInlineSearchPillView
                hint={props.searchHint ?? "搜索"}
                isDark={props.isDark}
                themeMode={mode}
                height={barHeight()}
                width={148}
                onPress={props.onOpenSearch}
              />
            ) : null}
            {resolved().bubbleVisible ? (
              <PtiloBubbleSlotPill
                text={() => props.bubbleBadgeText?.() ?? "气泡"}
                isDark={props.isDark}
                themeMode={mode}
                height={barHeight()}
              />
            ) : null}
            <PtiloConnectedActionGroup
              entries={resolved().visible}
              hasOverflow={() => resolved().overflow.length > 0}
              overflowCount={() => resolved().overflow.length}
              overflowOpen={overflowOpen}
              onToggleOverflow={props.onToggleOverflow}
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
          <View class="w-full flex-row items-center justify-between">
            <View class="flex-row items-center" style={{ gap: isMobile() ? 8 : 10 }}>
              <VenireEnergyOverlapBadge
                icon={props.badgeIcon()}
                family={props.badgeFamily()}
                size={isMobile() ? 28 : 34}
                isDark={props.isDark}
              />
              <Text
                class={isMobile() ? "text-[17px] font-bold" : "text-[22px] font-bold"}
                style={{ color: palette().onSurface }}
              >
                {props.title()}
              </Text>
            </View>

            <View class="flex-row items-center" style={{ gap: 6 }}>
              {showSearchBox() ? (
                <PtiloInlineSearchPillView
                  hint={props.searchHint ?? "搜索"}
                  isDark={props.isDark}
                  themeMode={mode}
                  height={barHeight()}
                  width={isMobile() ? 96 : 160}
                  onPress={props.onOpenSearch}
                />
              ) : null}
              {resolved().bubbleVisible ? (
                <PtiloBubbleSlotPill
                  text={() => props.bubbleBadgeText?.() ?? "气泡"}
                  isDark={props.isDark}
                  themeMode={mode}
                  height={barHeight()}
                />
              ) : null}
              <PtiloConnectedActionGroup
                entries={resolved().visible}
                hasOverflow={() => resolved().overflow.length > 0}
                overflowCount={() => resolved().overflow.length}
                overflowOpen={overflowOpen}
                onToggleOverflow={props.onToggleOverflow}
                isDark={props.isDark}
                themeMode={mode}
                height={barHeight()}
                showLabels={!isMobile()}
              />
            </View>
          </View>

          {/* Row 2: Segmented Tabs */}
          <View class="w-full flex-row items-center justify-start">
            <VenireSegmentedBar
              options={props.tabs}
              selected={props.selectedTab}
              onChanged={props.onSelectTab}
              isDark={props.isDark}
              themeMode={mode}
              mode={activeTabMode}
              height={tabHeight()}
              spacing={2}
              animatedIndexOverride={props.animatedTabIndexOverride}
            />
          </View>
        </View>
      )}

      {/* Overflow Menu Strip (when expanded) */}
      {overflowOpen() && resolved().overflow.length > 0 ? (
        <View
          class="flex-row flex-wrap items-center justify-end"
          style={{
            paddingHorizontal: isMobile() ? 14 : 20,
            paddingBottom: 8,
            gap: 6,
          }}
        >
          {resolved().overflow.map((entry) => (
            <View
              role="button"
              accessibilityLabel={entry.item.label ?? entry.item.id}
              onPress={entry.item.onPress}
              class="flex-row items-center px-[10px] h-[28px]"
              style={{
                borderRadius: 14,
                backgroundColor: palette().surfaceContainerHigh,
                borderWidth: 1,
                borderColor: palette().outlineVariant,
                gap: 4,
              }}
            >
              <Canvas
                style={{ width: 13, height: 13 }}
                draw={(cx, sz) => {
                  drawChromeGlyph(
                    cx,
                    entry.item.glyph,
                    sz.width / 2,
                    sz.height / 2,
                    13,
                    palette().onSurfaceVariant,
                    false,
                  );
                }}
              />
              <Text
                class="text-[11px] font-semibold"
                style={{ color: palette().onSurface }}
              >
                {entry.item.label ?? entry.item.id}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      {/* Bottom: Luminous EnergyUI Feathered Header Horizon (Energy mode) or subtle M3E divider */}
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
