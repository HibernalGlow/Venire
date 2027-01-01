/**
 * Reusable 3-tier / multi-detent expandable floating sheet (`VenireExpandableSheet`).
 *
 * Extracted from Flutter Rossi's `ReaderSettingsSheet` into `@venire/ui` so any
 * Venire reader, workbench, or inspector sheet can share the same:
 * - Multi-detent height progression (`0.50 -> 0.72 -> 0.90 -> 1.00`)
 * - Drag-handle / header vertical drag + top-of-scroll wheel handoff
 * - Smooth floating rounded card (`28px`) -> edge-to-edge fullscreen (`0px`) morph
 * - Connected `info` (global descriptions toggle) + `fullscreen` header buttons
 * - Scalloped `VenireShapedButton` close button
 * - Responsive navigation: floating pill dock (`< 720px`) vs collapsible sidebar (`>= 720px`)
 *
 * Zero hardcoded color literals: 100% reactive `useVenireExpressiveTheme()` + `nsh-m3`.
 */

import { Scroll, signal, Text, View, type JSX } from "nsh";
import { Button } from "nsh/base";
import { Icon, IconButton } from "nsh-m3";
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
  settleSheetFraction,
  stepSheetFractionDown,
  stepSheetFractionUp,
  toggleSheetFullscreenFraction,
  VENIRE_SHEET_DETENTS,
  VENIRE_SHEET_INITIAL_FRACTION,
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

export function VenireExpandableSheet(props: VenireExpandableSheetProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;

  const internalFraction = signal(props.initialFraction ?? VENIRE_SHEET_INITIAL_FRACTION);
  const sidebarExpanded = signal(true);
  const dragStartY = signal<number | null>(null);
  const dragStartFraction = signal(props.initialFraction ?? VENIRE_SHEET_INITIAL_FRACTION);
  const scrollAtTop = signal(true);

  const currentFraction = () => props.fraction ?? internalFraction();
  const setFraction = (next: number) => {
    internalFraction.set(next);
    props.onFractionChange?.(next);
  };

  const geom = () =>
    computeVenireSheetGeometry(
      currentFraction(),
      props.viewportWidth,
      props.viewportHeight,
      VENIRE_SHEET_DETENTS,
    );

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
    const next = toggleSheetFullscreenFraction(
      currentFraction(),
      props.initialFraction ?? VENIRE_SHEET_INITIAL_FRACTION,
    );
    setFraction(next);
  };

  const handleStepUp = () => {
    setFraction(stepSheetFractionUp(currentFraction(), VENIRE_SHEET_DETENTS));
  };

  const handleStepDown = () => {
    const next = stepSheetFractionDown(currentFraction(), VENIRE_SHEET_DETENTS);
    if (next === null) props.onClose();
    else setFraction(next);
  };

  const handleWheelOnSheet = (e: { deltaY?: number }) => {
    const dy = e.deltaY ?? 0;
    if (Math.abs(dy) < 4) return;
    // When scrolled to top, scrolling down/up expands or collapses sheet tiers first.
    if (dy > 0 && currentFraction() < 0.98) {
      const next = Math.min(1.0, currentFraction() + Math.min(0.18, Math.abs(dy) / 420));
      setFraction(settleSheetFraction(next, 0, VENIRE_SHEET_DETENTS) ?? 1.0);
    } else if (dy < 0 && scrollAtTop() && currentFraction() > 0.52) {
      const next = Math.max(0.5, currentFraction() - Math.min(0.18, Math.abs(dy) / 420));
      const settled = settleSheetFraction(next, 0, VENIRE_SHEET_DETENTS);
      if (settled !== null) setFraction(settled);
    }
  };

  const topSafePadding = () => (geom().applyTopSafeArea ? (props.safeAreaTop ?? 0) : 0);
  const bottomSafePadding = () => Math.max(16, props.safeAreaBottom ?? 0);

  return (
    <>
      {props.open ? (
    <View
      testID={props.testID ?? "venire-expandable-sheet"}
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 60,
        justifyContent: "flex-end",
        alignItems: "center",
      }}
    >
      {/* Dimmed backdrop scrim (clicking dismisses sheet) */}
      <View
        testID="venire-expandable-sheet-scrim"
        role="button"
        accessibilityLabel="关闭设置面板"
        onPress={props.onClose}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: c().surfaceContainerLowest,
          opacity: geom().isFullscreen ? 0.95 : 0.45,
        }}
      />

      {/* Main Sheet Surface */}
      <View
        testID="venire-expandable-sheet-surface"
        accessibilityLabel={headerTitle()}
        onWheel={handleWheelOnSheet}
        style={{
          width: geom().cardWidth,
          height: geom().cardHeight,
          backgroundColor: c().surfaceContainerLow,
          borderTopLeftRadius: geom().topRadius,
          borderTopRightRadius: geom().topRadius,
          borderWidth: geom().isFullscreen ? 0 : 1,
          borderBottomWidth: 0,
          borderColor: c().outlineVariant,
          overflow: "hidden",
          flexDirection: "column",
          paddingTop: topSafePadding(),
        }}
      >
        {/* Drag handle pill (tap steps up tier; supports vertical drag) */}
        {!geom().isFullscreen ? (
          <View
            testID="venire-expandable-sheet-drag-handle"
            role="button"
            accessibilityLabel="拖动或点击展开更多高度"
            onPress={handleStepUp}
            onPressDown={(e: { position?: { y?: number } }) => {
              dragStartY.set(e?.position?.y ?? 0);
              dragStartFraction.set(currentFraction());
            }}
            onPressUp={(e: { position?: { y?: number } }) => {
              const startY = dragStartY();
              if (startY === null) return;
              dragStartY.set(null);
              const endY = e?.position?.y ?? startY;
              const delta = endY - startY;
              if (Math.abs(delta) < 12) return;
              const raw = dragStartFraction() - delta / Math.max(320, props.viewportHeight);
              const settled = settleSheetFraction(raw, delta * 3, VENIRE_SHEET_DETENTS);
              if (settled === null) props.onClose();
              else setFraction(settled);
            }}
            style={{
              alignItems: "center",
              justifyContent: "center",
              paddingTop: 8,
              paddingBottom: 2,
            }}
          >
            <View
              style={{
                width: 36,
                height: 4,
                borderRadius: 999,
                backgroundColor: c().outlineVariant,
                opacity: 0.72,
              }}
            />
          </View>
        ) : null}

        {/* Header Row: Title + Connected Info/Fullscreen Group + Scalloped Close Button */}
        <View
          testID="venire-expandable-sheet-header"
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingLeft: 16,
            paddingRight: 12,
            paddingTop: geom().isFullscreen ? 12 : 6,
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
              onPress={props.onClose}
            />
          </View>
        </View>

        {/* Responsive Body: Narrow floating dock on top vs Wide collapsible sidebar on left */}
        {geom().useSidebar ? (
          <View class="flex-1 flex-row" style={{ minHeight: 0 }}>
            {/* Left Collapsible Navigation Sidebar */}
            <View
              testID="venire-expandable-sheet-sidebar"
              style={{
                width: sidebarExpanded() ? 188 : 68,
                borderRightWidth: 1,
                borderColor: c().outlineVariant,
                paddingHorizontal: 10,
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

            {/* Right Scrollable Content */}
            <Scroll
              testID="venire-expandable-sheet-scroll"
              class="flex-1"
              onScroll={(e: { offset?: { y?: number } }) => {
                scrollAtTop.set((e?.offset?.y ?? 0) <= 2);
              }}
            >
              <View
                style={{
                  width: "100%",
                  maxWidth: 880,
                  alignSelf: "center",
                  paddingLeft: 16,
                  paddingRight: 16,
                  paddingTop: 6,
                  paddingBottom: bottomSafePadding() + 12,
                }}
              >
                {props.children}
              </View>
            </Scroll>
          </View>
        ) : (
          <View class="flex-1 flex-col" style={{ minHeight: 0 }}>
            {/* Narrow Floating Pill Dock (primaryContainer capsule matching Flutter Rossi) */}
            <View
              testID="venire-expandable-sheet-dock-row"
              style={{
                paddingHorizontal: 14,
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

            {/* Narrow Scrollable Content */}
            <Scroll
              testID="venire-expandable-sheet-scroll"
              class="flex-1"
              onScroll={(e: { offset?: { y?: number } }) => {
                scrollAtTop.set((e?.offset?.y ?? 0) <= 2);
              }}
            >
              <View
                style={{
                  width: "100%",
                  maxWidth: 880,
                  alignSelf: "center",
                  paddingLeft: 14,
                  paddingRight: 14,
                  paddingTop: 2,
                  paddingBottom: bottomSafePadding() + 12,
                }}
              >
                {props.children}
              </View>
            </Scroll>
          </View>
        )}
      </View>
    </View>
      ) : null}
    </>
  );
}
