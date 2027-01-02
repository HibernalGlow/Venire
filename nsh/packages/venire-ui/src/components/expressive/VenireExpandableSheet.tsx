/**
 * Reusable 3-tier / multi-detent expandable floating sheet (`VenireExpandableSheet`).
 *
 * Built directly atop `nsh-m3 0.5.0` `<BottomSheet detents={...}>` so spring snapping,
 * 28dp -> 0dp fullscreen corner morphing, width expansion, top safe area, drag handle,
 * scrim dismissal, and continuous scroll/drag/wheel handoff come from upstream.
 *
 * Venire owns only the header controls (info + fullscreen + scalloped close button)
 * and responsive navigation (floating pill dock vs collapsible sidebar).
 *
 * Zero hardcoded color literals: 100% reactive `useVenireExpressiveTheme()` + `nsh-m3`.
 */

import { effect, signal, Text, View, type JSX } from "nsh";
import { Button } from "nsh/base";
import { BottomSheet, Icon, IconButton, type SheetDetent } from "nsh-m3";
import {
  VenireSuperellipseConnectedGroup,
  VenireSuperellipseConnectedItem,
} from "./VenireSuperellipseButtons";
import {
  CHEVRON_LEFT,
  CHEVRON_RIGHT,
  CLOSE,
  FULLSCREEN,
  FULLSCREEN_EXIT,
  INFO,
} from "nsh-m3/icons/rounded";
import { VenireGlyph, type VenireGlyphName } from "../icons/VenireGlyph";
import { VenireFloatingDock, type VenireDockDestination } from "./VenireFloatingDock";
import { VenireShapedButton } from "./VenireShapedWidgets";
import { useVenireExpressiveTheme } from "./expressive_theme";
import {
  computeVenireSheetGeometry,
  resolveVenireSheetDetentIndex,
  resolveVenireSheetFractionForIndex,
  stepSheetFractionDown,
  stepSheetFractionUp,
  VENIRE_M3_SHEET_DETENTS,
  VENIRE_SHEET_DETENTS,
  VENIRE_SHEET_INITIAL_FRACTION,
  VENIRE_SHEET_SIDEBAR_BREAKPOINT,
} from "./venire_expandable_sheet_contract";

export interface VenireExpandableSheetTab {
  readonly id: string;
  readonly label: string;
  readonly iconSource?: string;
  readonly glyph?: VenireGlyphName;
}

export interface VenireExpandableSheetProps {
  readonly open: boolean;
  readonly title?: string;
  readonly tabs: readonly VenireExpandableSheetTab[];
  readonly activeTabId: string;
  readonly onSelectTab: (id: string) => void;
  readonly onClose: () => void;
  readonly viewportWidth: number;
  readonly viewportHeight: number;
  readonly safeAreaTop?: number;
  readonly safeAreaBottom?: number;
  /** Controlled or initial height fraction (0.5 / 0.72 / 0.9 / 1.0). */
  readonly initialFraction?: number;
  readonly fraction?: number;
  readonly onFractionChange?: (fraction: number) => void;
  /** Global progressive description toggle state. */
  readonly showDescriptions?: boolean;
  readonly onToggleDescriptions?: () => void;
  readonly showDescriptionsToggle?: boolean;
  readonly testID?: string;
  readonly children: JSX.Element;
}

function fractionToDetent(fraction: number): SheetDetent {
  return fraction >= 0.97 ? "fullscreen" : { fraction };
}

export function VenireExpandableSheet(props: VenireExpandableSheetProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;

  const internalFraction = signal(props.initialFraction ?? VENIRE_SHEET_INITIAL_FRACTION);
  const pinnedDetent = signal<SheetDetent | null>(null);
  const sidebarExpanded = signal(true);

  effect(() => {
    if (!props.open) {
      pinnedDetent.set(null);
      internalFraction.set(props.initialFraction ?? VENIRE_SHEET_INITIAL_FRACTION);
    }
  });

  const currentFraction = () => props.fraction ?? internalFraction();
  const setFraction = (next: number) => {
    internalFraction.set(next);
    props.onFractionChange?.(next);
  };

  const activeDetents = (): SheetDetent[] => {
    if (props.fraction !== undefined) {
      return [fractionToDetent(props.fraction)];
    }
    const pinned = pinnedDetent();
    return pinned ? [pinned] : [...VENIRE_M3_SHEET_DETENTS];
  };

  const initialDetentIndex = () =>
    resolveVenireSheetDetentIndex(props.initialFraction ?? VENIRE_SHEET_INITIAL_FRACTION);

  const geom = () =>
    computeVenireSheetGeometry(
      currentFraction(),
      props.viewportWidth,
      props.viewportHeight,
      VENIRE_SHEET_DETENTS,
    );

  // `nsh-m3` BottomSheet caps floating width at 640dp and expands edge-to-edge at fullscreen.
  const useSidebar = () =>
    geom().isFullscreen && props.viewportWidth >= VENIRE_SHEET_SIDEBAR_BREAKPOINT;

  const activeTab = () =>
    props.tabs.find((t) => t.id === props.activeTabId) ?? props.tabs[0];

  const headerTitle = () => props.title ?? activeTab()?.label ?? "";

  const dockDestinations = (): readonly VenireDockDestination[] =>
    props.tabs.map((tab) => ({
      id: tab.id,
      label: tab.label,
      iconSource: tab.iconSource,
      glyph: tab.glyph,
    }));

  const handleToggleFullscreen = () => {
    const initialFrac = props.initialFraction ?? VENIRE_SHEET_INITIAL_FRACTION;
    if (geom().isFullscreen) {
      if (props.fraction === undefined) {
        if (pinnedDetent() === "fullscreen") pinnedDetent.set(null);
        else pinnedDetent.set({ fraction: initialFrac });
      }
      setFraction(initialFrac);
    } else {
      if (props.fraction === undefined) pinnedDetent.set("fullscreen");
      setFraction(1.0);
    }
  };

  const handleStepUp = () => {
    const next = stepSheetFractionUp(currentFraction(), VENIRE_SHEET_DETENTS);
    if (props.fraction === undefined) pinnedDetent.set(fractionToDetent(next));
    setFraction(next);
  };

  const handleStepDown = () => {
    const next = stepSheetFractionDown(currentFraction(), VENIRE_SHEET_DETENTS);
    if (next === null) {
      pinnedDetent.set(null);
      props.onClose();
      return;
    }
    if (props.fraction === undefined) pinnedDetent.set(fractionToDetent(next));
    setFraction(next);
  };

  const bottomSafePadding = () => Math.max(16, props.safeAreaBottom ?? 0);

  return (
    <BottomSheet
      testID={props.testID ?? "venire-expandable-sheet"}
      open={props.open}
      modal={true}
      showHandle={true}
      detents={activeDetents()}
      initialDetent={initialDetentIndex()}
      accessibilityLabel={headerTitle()}
      onDetentChange={({ index }) => {
        if (pinnedDetent() !== null || props.fraction !== undefined) return;
        setFraction(resolveVenireSheetFractionForIndex(index));
      }}
      onDismiss={() => {
        pinnedDetent.set(null);
        props.onClose();
      }}
    >
      <View
        testID="venire-expandable-sheet-surface"
        style={{
          flexDirection: "column",
          width: "100%",
          minWidth: 0,
        }}
      >
        {/* Header Row: Title + Connected Info/Fullscreen Group + Scalloped Close Button */}
        <View
          testID="venire-expandable-sheet-header"
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingTop: geom().isFullscreen ? 12 : 2,
            paddingBottom: 10,
            columnGap: 8,
          }}
        >
          <View class="flex-1 flex-row items-center" style={{ columnGap: 8, minWidth: 0 }}>
            <Text
              testID="venire-expandable-sheet-title"
              style={{
                fontSize: 22,
                lineHeight: 28,
                fontWeight: "700",
                color: c().onSurface,
              }}
            >
              {headerTitle()}
            </Text>
          </View>

          <View class="flex-row items-center" style={{ columnGap: 8, flexShrink: 0 }}>
            {/* Connected Button Group: Info toggle + Fullscreen toggle */}
            <VenireSuperellipseConnectedGroup perItemContours spacing={2}>
              {props.showDescriptionsToggle !== false && props.onToggleDescriptions ? (
                <VenireSuperellipseConnectedItem
                  index={0}
                  count={2}
                  size={40}
                  outerRadius={20}
                  testID="venire-expandable-sheet-info-toggle"
                  label=""
                  leadingIcon={
                    <Icon
                      source={INFO}
                      size={18}
                      color={props.showDescriptions ? "onPrimary" : "onSurfaceVariant"}
                    />
                  }
                  selected={Boolean(props.showDescriptions)}
                  accessibilityLabel={props.showDescriptions ? "隐藏设置说明" : "显示全部设置说明"}
                  onPress={props.onToggleDescriptions}
                />
              ) : null}
              <VenireSuperellipseConnectedItem
                index={props.showDescriptionsToggle !== false && props.onToggleDescriptions ? 1 : 0}
                count={props.showDescriptionsToggle !== false && props.onToggleDescriptions ? 2 : 1}
                size={40}
                outerRadius={20}
                testID="venire-expandable-sheet-fullscreen-toggle"
                label=""
                leadingIcon={
                  <Icon
                    source={geom().isFullscreen ? FULLSCREEN_EXIT : FULLSCREEN}
                    size={18}
                    color={geom().isFullscreen ? "onPrimary" : "onSurfaceVariant"}
                  />
                }
                selected={geom().isFullscreen}
                accessibilityLabel={geom().isFullscreen ? "还原悬浮窗大小" : "全屏展开设置"}
                onPress={handleToggleFullscreen}
              />
            </VenireSuperellipseConnectedGroup>

            {/* Scalloped Flower Close Button (surface="hero", salt=4) */}
            <VenireShapedButton
              testID="venire-expandable-sheet-close"
              iconSource={CLOSE}
              accessibilityLabel="关闭"
              surface="hero"
              salt={4}
              size={42}
              containerColor="primaryContainer"
              contentColor="onPrimaryContainer"
              onPress={() => {
                pinnedDetent.set(null);
                props.onClose();
              }}
            />
          </View>
        </View>

        {/* Responsive Body: Floating dock (compact/floating) vs Collapsible sidebar (wide fullscreen) */}
        {/* Note: BottomSheet with `detents` owns vertical scrolling; do NOT nest a vertical <Scroll> here. */}
        {useSidebar() ? (
          <View class="flex-row" style={{ width: "100%", minWidth: 0, columnGap: 16 }}>
            {/* Left Collapsible Navigation Sidebar */}
            <View
              testID="venire-expandable-sheet-sidebar"
              style={{
                width: sidebarExpanded() ? 188 : 68,
                flexShrink: 0,
                borderRightWidth: 1,
                borderColor: c().outlineVariant,
                paddingRight: 10,
                paddingTop: 4,
                paddingBottom: bottomSafePadding(),
                flexDirection: "column",
                justifyContent: "space-between",
                rowGap: 6,
              }}
            >
              <View class="flex-col" style={{ rowGap: 4 }}>
                {props.tabs.map((tab) => {
                  const selected = () => tab.id === props.activeTabId;
                  return (
                    <Button
                      testID={`venire-sheet-sidebar-tab-${tab.id}`}
                      role="tab"
                      selected={selected()}
                      accessibilityLabel={tab.label}
                      accessibilityState={{ selected: selected() }}
                      onPress={() => props.onSelectTab(tab.id)}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: sidebarExpanded() ? "flex-start" : "center",
                        height: 44,
                        borderRadius: 999,
                        paddingHorizontal: sidebarExpanded() ? 14 : 0,
                        columnGap: sidebarExpanded() ? 10 : 0,
                        backgroundColor: selected() ? c().primaryContainer : "transparent",
                      }}
                    >
                      {tab.glyph ? (
                        <VenireGlyph
                          name={tab.glyph}
                          size={19}
                          color={() => (selected() ? c().onPrimaryContainer : c().onSurfaceVariant)}
                          filled={selected}
                        />
                      ) : tab.iconSource ? (
                        <Icon
                          source={tab.iconSource}
                          size={19}
                          color={selected() ? "onPrimaryContainer" : "onSurfaceVariant"}
                        />
                      ) : null}
                      {sidebarExpanded() ? (
                        <Text
                          style={{
                            fontSize: 13,
                            fontWeight: selected() ? "700" : "500",
                            color: selected() ? c().onPrimaryContainer : c().onSurfaceVariant,
                          }}
                        >
                          {tab.label}
                        </Text>
                      ) : null}
                    </Button>
                  );
                })}
              </View>

              {/* Sidebar collapse/expand + tier step controls */}
              <View class="flex-row items-center justify-between" style={{ paddingHorizontal: 4 }}>
                <IconButton
                  testID="venire-expandable-sheet-sidebar-collapse"
                  variant="standard"
                  size="small"
                  accessibilityLabel={sidebarExpanded() ? "收起侧边栏" : "展开侧边栏"}
                  onPress={() => sidebarExpanded.update((v) => !v)}
                >
                  <Icon
                    source={sidebarExpanded() ? CHEVRON_LEFT : CHEVRON_RIGHT}
                    size={18}
                    color="onSurfaceVariant"
                  />
                </IconButton>
                {sidebarExpanded() ? (
                  <Button
                    testID="venire-expandable-sheet-tier-step"
                    accessibilityLabel={geom().isFullscreen ? "收起高度" : "展开更高"}
                    onPress={geom().isFullscreen ? handleStepDown : handleStepUp}
                    style={{
                      paddingHorizontal: 8,
                      paddingVertical: 4,
                      borderRadius: 999,
                      backgroundColor: c().surfaceContainerHigh,
                    }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: "600", color: c().onSurfaceVariant }}>
                      {`${Math.round(geom().fraction * 100)}%`}
                    </Text>
                  </Button>
                ) : null}
              </View>
            </View>

            {/* Right Content (scrolled by BottomSheet) */}
            <View
              testID="venire-expandable-sheet-scroll"
              style={{
                flex: 1,
                minWidth: 0,
                maxWidth: 880,
                paddingTop: 6,
                paddingBottom: bottomSafePadding() + 12,
              }}
            >
              {props.children}
            </View>
          </View>
        ) : (
          <View class="flex-col" style={{ width: "100%", minWidth: 0 }}>
            {/* Narrow Floating Pill Dock (primaryContainer capsule matching Flutter Rossi) */}
            <View
              testID="venire-expandable-sheet-dock-row"
              style={{
                paddingBottom: 12,
                alignItems: "center",
              }}
            >
              <View
                style={{
                  borderRadius: 999,
                  backgroundColor: c().primaryContainer,
                  paddingHorizontal: 6,
                  paddingVertical: 4,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <VenireFloatingDock
                  testID="venire-expandable-sheet-dock"
                  destinations={dockDestinations()}
                  selectedId={props.activeTabId}
                  onSelect={props.onSelectTab}
                  labelMode="selectedOnly"
                  accessibilityLabel="阅读设置分组导航"
                />
              </View>
            </View>

            {/* Narrow Content (scrolled by BottomSheet) */}
            <View
              testID="venire-expandable-sheet-scroll"
              style={{
                width: "100%",
                maxWidth: 880,
                alignSelf: "center",
                paddingTop: 2,
                paddingBottom: bottomSafePadding() + 12,
              }}
            >
              {props.children}
            </View>
          </View>
        )}
      </View>
    </BottomSheet>
  );
}
