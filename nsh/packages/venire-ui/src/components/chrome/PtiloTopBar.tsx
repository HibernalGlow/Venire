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
import {
  Badge,
  Button,
  ButtonGroup,
  Chip,
  Divider,
  Icon,
  IconButton,
  Menu,
  MenuItem,
} from "nsh-m3";
import {
  APPS,
  AUTO_AWESOME,
  TUNE as EDIT,
  FAVORITE,
  LAYERS,
  LEADERBOARD,
  LAYERS as LIST,
  MORE_VERT,
  PLAY_ARROW,
  REFRESH,
  SEARCH,
  SETTINGS,
} from "nsh-m3/icons/rounded";
import {
  configureVenireLayoutSpring,
  useVenireMotion,
  type VenireMotionTier,
} from "../expressive/expressive_motion";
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

interface ResolvedActionEntry {
  readonly item: PtiloTopBarActionItem;
  readonly shaped: boolean;
}

interface ActionShapeRun {
  readonly connected: boolean;
  readonly entries: readonly ResolvedActionEntry[];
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

/**
 * Thin per-item `shaped` adapter over `nsh-m3`'s group-level `ButtonGroup`.
 * Groups contiguous `shaped === true` entries (len >= 2) into connected
 * `ButtonGroup` segments while keeping `shaped === false` or singleton items
 * as standalone round controls.
 */
function partitionActionRuns(
  entries: readonly ResolvedActionEntry[],
): ActionShapeRun[] {
  const runs: ActionShapeRun[] = [];
  let buf: ResolvedActionEntry[] = [];

  const flushBuf = () => {
    if (buf.length === 0) return;
    runs.push({ connected: buf.length >= 2, entries: buf });
    buf = [];
  };

  for (const entry of entries) {
    if (entry.shaped) {
      buf.push(entry);
    } else {
      flushBuf();
      runs.push({ connected: false, entries: [entry] });
    }
  }
  flushBuf();
  return runs;
}

const CHROME_GLYPH_ICON_MAP: Readonly<Record<ChromeGlyphName, string>> = {
  apps: APPS,
  sparkle: AUTO_AWESOME,
  leaderboard: LEADERBOARD,
  layers: LAYERS,
  search: SEARCH,
  refresh: REFRESH,
  settings: SETTINGS,
  list: LIST,
  edit: EDIT,
  more: MORE_VERT,
  heart: FAVORITE,
  play: PLAY_ARROW,
};

function ChromeGlyphSlot(props: {
  readonly glyph: ChromeGlyphName;
  readonly size: number;
  readonly color: () => string;
  readonly filled?: () => boolean;
}) {
  return (
    <Icon
      source={CHROME_GLYPH_ICON_MAP[props.glyph]}
      size={props.size}
      color={props.color()}
    />
  );
}

function PtiloConnectedActionGroup(props: {
  readonly entries: readonly ResolvedActionEntry[];
  readonly overflowEntries: readonly ResolvedActionEntry[];
  readonly overflowOpen: () => boolean;
  readonly onToggleOverflow?: () => void;
  readonly onOverflowDismiss?: () => void;
  readonly isDark: () => boolean;
  readonly themeMode: () => VenireThemeMode;
  readonly height?: number;
  readonly showLabels?: boolean;
}) {
  const height = props.height ?? 36;
  const showLabels = props.showLabels ?? true;
  const palette = () => resolveChromePalette(props.isDark(), props.themeMode());

  const renderActionControl = (entry: ResolvedActionEntry) => {
    const act = entry.item;
    const isSel = () => (act.selected ? act.selected() : false);
    const hasLabel = showLabels && Boolean(act.label);
    const glyphColor = () =>
      isSel() ? palette().onSecondaryContainer : palette().onSurfaceVariant;
    const actionA11yLabel = () => {
      const base = act.label ?? act.id;
      return isSel() ? `${base}，已选中` : base;
    };

    if (hasLabel) {
      return (
        <Button
          label={act.label!}
          accessibilityLabel={actionA11yLabel()}
          variant={isSel() ? "tonal" : "outlined"}
          size={height}
          shape="round"
          leadingIcon={
            <ChromeGlyphSlot
              glyph={act.glyph}
              size={16}
              color={glyphColor}
              filled={isSel}
            />
          }
          onPress={act.onPress}
        />
      );
    }

    return (
      <IconButton
        accessibilityLabel={actionA11yLabel()}
        variant={isSel() ? "tonal" : "outlined"}
        size={height}
        shape="round"
        selected={isSel()}
        onPress={act.onPress}
      >
        <ChromeGlyphSlot
          glyph={act.glyph}
          size={16}
          color={glyphColor}
          filled={isSel}
        />
      </IconButton>
    );
  };

  return (
    <View class="flex-row items-center" style={{ gap: 2 }}>
      {partitionActionRuns(props.entries).map((run) =>
        run.connected ? (
          <ButtonGroup variant="connected" size={height} spacing={2}>
            {run.entries.map((entry) => renderActionControl(entry))}
          </ButtonGroup>
        ) : (
          renderActionControl(run.entries[0])
        ),
      )}

      {props.overflowEntries.length > 0 ? (
        <View
          onKeyDown={(e) => {
            if (e.key === "Escape" && props.overflowOpen()) {
              props.onToggleOverflow?.();
              props.onOverflowDismiss?.();
            }
          }}
        >
        <Menu
          open={props.overflowOpen()}
          presentation="popover"
          placement="bottom"
          align="end"
          onOpenChange={(e) => {
            if (e.open !== props.overflowOpen()) {
              props.onToggleOverflow?.();
              if (!e.open) props.onOverflowDismiss?.();
            }
          }}
          trigger={
            <IconButton
              accessibilityLabel={`更多操作 (${props.overflowEntries.length})，${props.overflowOpen() ? "已展开" : "已收起"}`}
              variant={props.overflowOpen() ? "tonal" : "outlined"}
              size={height}
              shape="round"
              selected={props.overflowOpen()}
            >
              <ChromeGlyphSlot
                glyph="more"
                size={16}
                color={() =>
                  props.overflowOpen()
                    ? palette().onSecondaryContainer
                    : palette().onSurfaceVariant
                }
                filled={props.overflowOpen}
              />
            </IconButton>
          }
        >
          {props.overflowEntries.map((entry) => {
            const isItemSel = () =>
              entry.item.selected ? entry.item.selected() : false;
            return (
              <MenuItem
                label={entry.item.label ?? entry.item.id}
                leadingIcon={
                  <ChromeGlyphSlot
                    glyph={entry.item.glyph}
                    size={16}
                    color={() =>
                      isItemSel()
                        ? palette().onSecondaryContainer
                        : palette().onSurfaceVariant
                    }
                    filled={isItemSel}
                  />
                }
                onSelect={() => {
                  entry.item.onPress();
                  if (props.overflowOpen()) {
                    props.onToggleOverflow?.();
                    props.onOverflowDismiss?.();
                  }
                }}
              />
            );
          })}
        </Menu>
        </View>
      ) : null}
    </View>
  );
}

function PtiloInlineSearchPillView(props: {
  readonly hint: string;
  readonly isDark: () => boolean;
  readonly themeMode: () => VenireThemeMode;
  readonly onPress?: () => void;
}) {
  const palette = () => resolveChromePalette(props.isDark(), props.themeMode());
  const searchA11yLabel = () =>
    props.hint.includes("搜索") ? props.hint : `搜索：${props.hint}`;
  return (
    <Chip
      variant="assist"
      label={props.hint}
      accessibilityLabel={searchA11yLabel()}
      leadingIcon={
        <ChromeGlyphSlot
          glyph="search"
          size={14}
          color={() => palette().onSurfaceVariant}
        />
      }
      onPress={() => props.onPress?.()}
    />
  );
}

function PtiloBubbleSlotPill(props: {
  readonly text: () => string;
}) {
  return (
    <Badge
      inline={true}
      label={props.text()}
      accessibilityLabel={`工作区气泡 ${props.text()}`}
      containerColor="secondaryContainer"
      contentColor="onSecondaryContainer"
    />
  );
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
