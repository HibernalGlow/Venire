/**
 * Atomic 1:1 composition of `VenireSidebar` (`venire_sidebar_panes.dart`).
 * Supports both EnergyUI (`energy`) and Material 3 Expressive (`calm_m3e`).
 * Colors resolve through `resolveSidebarPalette` (`nsh-m3@0.3.3` + `venire_theme.ts`).
 * Motion aligns with `expressive_motion.tsx` / `nsh-m3@0.3.3` `MotionToken`
 * (critically-damped zero-overshoot springs) with strict `reducedMotion` degradation.
 */

import { computed, effect, Scroll, signal, Text, untracked, View, type JSX } from "nsh";
import { VenireWindowChromeContext } from "../chrome/venire_window_chrome_parity";
import { tr } from "../../i18n/nsh_i18n";
import { FREYA_PTILO_DEFAULTS } from "../../tokens/freya_defaults";
import type { VenireThemeMode } from "../../tokens/venire_theme";
import {
  buildVenireTransitionStyle,
  configureVenireLayoutSpring,
  resolveM3MotionToken,
  resolveVenireMotionSpec,
  useVenireMotion,
  type VenireMotionRole,
  type VenireMotionSpec,
  type VenireMotionTier,
  type VenireTransitionStyle,
} from "../expressive/expressive_motion";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { IconButton } from "nsh-m3";
import { VenireGlyph, type VenireGlyphName } from "../icons/VenireGlyph";
import { resolveSidebarPalette, rgbaColor } from "./sidebar_theme";
import { VenireNavigationLayers } from "../chrome/navigation_dock_parity_part2";
import type { VenireNavigationLayersSpec } from "./VenireNavigationMark";
import { VenireSidebarFooterRow } from "./VenireSidebarFooterRow";
import { VenireSidebarGroupHeader } from "./VenireSidebarGroupHeader";
import {
  VenireSidebarNavItem,
  type EnergyFamilyName,
} from "./VenireSidebarNavItem";
import {
  VenireSidebarWorkspaceHeader,
  type VenireSidebarWorkspaceSpec,
} from "./VenireSidebarWorkspaceHeader";
import { VenireSidebarWorkspaceQuickStrip } from "./VenireSidebarWorkspaceQuickStrip";

export type SidebarMotionTarget = "rail" | "navItem" | "workspace";

/** Maps sidebar interaction targets to canonical Venire semantic motion roles. */
export function resolveSidebarMotionRole(
  target: SidebarMotionTarget,
): VenireMotionRole {
  return target === "navItem" ? "navTab" : "navWorkspace";
}

/** Resolves the paired `nsh-m3@0.3.3` `MotionToken` for a sidebar target. */
export function resolveSidebarM3MotionToken(target: SidebarMotionTarget) {
  return resolveM3MotionToken(resolveSidebarMotionRole(target));
}

/**
 * Resolves the unified critically-damped `VenireMotionSpec` for sidebar rail,
 * nav item, and workspace transitions with strict `reducedMotion` degradation.
 */
export function resolveSidebarMotionSpec(
  target: SidebarMotionTarget,
  tier: VenireMotionTier,
  systemReducedMotion = false,
  explicitReducedMotion = false,
): VenireMotionSpec {
  return resolveVenireMotionSpec(
    resolveSidebarMotionRole(target),
    tier,
    systemReducedMotion || explicitReducedMotion,
  );
}

/**
 * Clamps or snaps the sidebar rail expansion progress. Under `reducedMotion`
 * or `tier === "off"`, snaps strictly to `expanded ? 1 : 0`.
 */
export function resolveSidebarRailProgress(
  rawProgress: number,
  expanded: boolean,
  spec: VenireMotionSpec,
): number {
  if (spec.isInstant || !spec.enableSpatialTransform) {
    return expanded ? 1 : 0;
  }
  return Math.max(0, Math.min(1, rawProgress));
}

/** Computes sidebar rail width from normalized progress and motion spec. */
export function computeSidebarRailWidth(
  rawProgress: number,
  expanded: boolean,
  spec: VenireMotionSpec,
  collapsedWidth = 64,
  expandedWidth = 220,
): number {
  const p = resolveSidebarRailProgress(rawProgress, expanded, spec);
  return Math.round(collapsedWidth + (expandedWidth - collapsedWidth) * p);
}

/** Resolves CSS-style transition tokens for the sidebar rail container. */
export function resolveSidebarTransitionStyle(spec: VenireMotionSpec): VenireTransitionStyle {
  return buildVenireTransitionStyle(spec, "opacity", "opacity");
}

export interface VenireSidebarDestinationSpec {
  readonly testID?: string;
  readonly id: string;
  readonly label: string;
  readonly glyph: VenireGlyphName;
  readonly group: string;
  readonly family: EnergyFamilyName;
  readonly layers?: VenireNavigationLayersSpec;
}

export function VenireSidebar(props: {
  compactWidth?: number;
  expandedWidth?: number;
  togglePlacement?: "top" | "bottom";
  toggleTestID?: string;
  customizeLabel?: string;
  customizeTestID?: string;
  destinations: readonly VenireSidebarDestinationSpec[];
  selectedId: () => string;
  onSelect: (id: string) => void;
  workspaces: readonly VenireSidebarWorkspaceSpec[];
  activeWorkspaceId: () => string;
  onSelectWorkspace: (id: string) => void;
  onManageWorkspaces?: () => void;
  expanded: () => boolean;
  progress?: () => number;
  onToggleExpand: () => void;
  canRestoreDetail?: () => boolean;
  onRestoreDetail?: () => void;
  onCustomize?: () => void;
  isDark: () => boolean;
  themeMode?: () => VenireThemeMode;
  backgroundShapes?: () => boolean;
  overlapShapes?: () => boolean;
  randomShapes?: () => boolean;
  layeredIcon?: () => boolean;
  motionTier?: () => VenireMotionTier;
  reducedMotion?: () => boolean;
  materialTranslucent?: () => boolean;
  materialOpacity?: () => number;
  footer?: JSX.Element;
}) {
  const theme = useVenireExpressiveTheme();
  const motion = useVenireMotion();
  const chrome = VenireWindowChromeContext();
  const fusedInset = () => chrome().contentUnderTitleBar && chrome().topInset > 0 ? chrome().trafficLightsArea.height : 0;
  const effectiveTier = (): VenireMotionTier =>
    props.motionTier ? props.motionTier() : motion().tier;
  const isReduced = (): boolean =>
    motion().systemReducedMotion || Boolean(props.reducedMotion?.());
  const railSpec = () => resolveSidebarMotionSpec("rail", effectiveTier(), isReduced());

  const mode = () =>
    props.themeMode ? props.themeMode() : FREYA_PTILO_DEFAULTS.appearance.themeMode;
  const isCalm = () => mode() === "calm_m3e";
  const palette = () => resolveSidebarPalette(isCalm(), props.isDark(), theme());
  const materialActive = () => Boolean(props.materialTranslucent?.());
  const materialAlpha = () => {
    const raw = props.materialOpacity
      ? props.materialOpacity()
      : FREYA_PTILO_DEFAULTS.appearance.sidebarMaterialOpacity;
    return Math.max(0, Math.min(1, raw / 100));
  };
  // AppKit and GPUI already supply the window material. Paint only its tint here.
  const sidebarBg = () =>
    materialActive()
      ? rgbaColor(palette().paneBg, materialAlpha())
      : palette().paneBg;
  const rawProgress = () =>
    props.progress ? props.progress() : props.expanded() ? 1 : 0;
  const effectiveProgress = () =>
    resolveSidebarRailProgress(rawProgress(), props.expanded(), railSpec());
  const compactW = props.compactWidth ?? 64;
  const sideInset = Math.min(12, Math.max(4, (compactW - 40) / 2));
  const itemWidth = compactW - sideInset * 2;
  const iconInset = Math.max(0, (itemWidth - 24) / 2);
  const paneWidth = () =>
    computeSidebarRailWidth(rawProgress(), props.expanded(), railSpec(), compactW, props.expandedWidth);

  const handleSelectNav = (id: string) => {
    configureVenireLayoutSpring("navTab", effectiveTier(), isReduced());
    props.onSelect(id);
  };

  const handleSelectWorkspace = (id: string) => {
    configureVenireLayoutSpring("navWorkspace", effectiveTier(), isReduced());
    props.onSelectWorkspace(id);
  };

  const handleToggleExpand = () => {
    configureVenireLayoutSpring("navWorkspace", effectiveTier(), isReduced());
    props.onToggleExpand();
  };

  const activeWs = () =>
    props.workspaces.find((w) => w.id === props.activeWorkspaceId()) ??
    props.workspaces[0];
  const activeWsIndex = () =>
    Math.max(
      0,
      props.workspaces.findIndex((w) => w.id === props.activeWorkspaceId()),
    );

  // 1:1 VenireNavigationLayerBuilder semantics: one random draw per actual
  // destination change; retain last draw on inactive items for smooth exits.
  const drawnLayers = signal<Record<string, VenireNavigationLayersSpec>>({});
  let prevDrawnWorkspace = "";
  let prevDrawnNavId = "";
  effect(() => {
    const wsId = props.activeWorkspaceId();
    const activeId = props.selectedId();
    const list = props.destinations;
    const base = wsId !== prevDrawnWorkspace ? {} : { ...untracked(drawnLayers) };
    if (wsId !== prevDrawnWorkspace) {
      prevDrawnWorkspace = wsId;
      prevDrawnNavId = "";
    }
    if (activeId !== prevDrawnNavId) {
      prevDrawnNavId = activeId;
      const item = list.find((d) => d.id === activeId);
      const lyr = item?.layers;
      if (lyr && (props.randomShapes?.() || lyr.randomOnSelect)) {
        const prev = base[activeId] ?? lyr;
        const overlap = props.overlapShapes?.() ?? lyr.overlap ?? false;
        const next = new VenireNavigationLayers(prev.back, prev.front, {
          overlap,
          randomOnSelect: true,
        }).shuffled(activeId);
        base[activeId] = {
          back: next.back,
          front: next.front,
          overlap: next.overlap,
          randomOnSelect: next.randomOnSelect,
        };
      }
    }
    drawnLayers.set(base);
  });

  // The rail survives workspace changes. Track its destinations while mounted.
  const groups = computed(() => {
    const result: { title: string; items: VenireSidebarDestinationSpec[] }[] = [];
    for (const d of props.destinations) {
      const existing = result.find((g) => g.title === d.group);
      if (existing) existing.items.push(d);
      else result.push({ title: d.group, items: [d] });
    }
    return result;
  });

  const toggle = () => (
    <VenireSidebarFooterRow
      testID={props.toggleTestID ?? "sidebar-toggle-expand"}
      glyph="sidebar"
      label={effectiveProgress() >= 0.5 ? tr("common.collapse") : tr("common.expand")}
      accessibilityLabel={effectiveProgress() >= 0.5 ? tr("sidebar.collapse_rail") : tr("sidebar.expand_rail")}
      progress={effectiveProgress}
      isDark={props.isDark}
      themeMode={mode}
      sideInset={sideInset}
      iconInset={iconInset}
      fontWeight="semibold"
      accessibilityState={() => ({ expanded: effectiveProgress() >= 0.5 })}
      onPress={handleToggleExpand}
    />
  );

  return (
    <View
      testID="venire-sidebar"
      accessibilityLabel={
        effectiveProgress() >= 0.5
          ? tr("sidebar.rail_expanded_a11y")
          : tr("sidebar.rail_collapsed_a11y")
      }
      accessibilityState={{ expanded: effectiveProgress() >= 0.5 }}
      class="h-full border-r overflow-hidden"
      windows={materialActive() ? { backdrop: { material: "blur" } } : undefined}
      style={{
        width: paneWidth(),
        flexShrink: 0,
        backgroundColor: sidebarBg(),
        borderColor: palette().paneBorder,
        ...resolveSidebarTransitionStyle(railSpec()),
      }}
    >
      {/* Only a fused desktop title bar shares space with the sidebar header. */}
      <View
        desktop={chrome().contentUnderTitleBar ? { windowDrag: true } : undefined}
        style={{ height: 4 + (props.togglePlacement === "top" ? 0 : fusedInset()), flexShrink: 0 }}
      />

      {/* Workspace Header Card (guarded against empty workspaces) */}
      {props.workspaces.length > 0 ? (
        <View class={effectiveProgress() >= 0.8 ? "flex-row items-center" : "flex-col items-center"}>
          <View class={effectiveProgress() >= 0.8 ? "flex-1 min-w-0" : "w-full"}>
            <VenireSidebarWorkspaceHeader
              workspace={activeWs}
              workspaceIndex={activeWsIndex}
              progress={effectiveProgress}
              isDark={props.isDark}
              themeMode={mode}
              sideInset={sideInset}
              itemWidth={itemWidth}
              onPress={() => props.onManageWorkspaces?.()}
            />
          </View>
          {props.canRestoreDetail?.() && props.onRestoreDetail ? (
            <IconButton testID="desktop_detail_sidebar_expand_btn" variant="text" size="small"
              accessibilityLabel={tr("detail.sidebar_expand")} onPress={props.onRestoreDetail}>
              <VenireGlyph name="sidebar" size={20} color={() => palette().onSurfaceVariant} />
            </IconButton>
          ) : null}
        </View>
      ) : null}

      {props.togglePlacement === "top" ? <View style={{ paddingBottom: 8 }}>{toggle()}</View> : null}

      {/* Scrollable Destination List */}
      <Scroll class="flex-1">
        <View>
          {groups().length === 0 ? (
            effectiveProgress() >= 0.5 ? (
              <View class="px-[16px] py-[20px] items-center justify-center">
                <Text
                  class="text-[12px] text-center"
                  style={{ color: palette().onSurfaceVariant }}
                >
                  暂无导航项
                </Text>
              </View>
            ) : null
          ) : (
            groups().map((grp) => (
              <View>
                {grp.title ? <VenireSidebarGroupHeader
                  title={grp.title}
                  progress={effectiveProgress}
                  isDark={props.isDark}
                  themeMode={mode}
                  sideInset={sideInset}
                /> : null}
                {grp.items.map((item) => (
                  <VenireSidebarNavItem
                    testID={item.testID ?? "sidebar-nav-" + item.id}
                    glyph={item.glyph}
                    label={item.label}
                    family={item.family}
                    selected={() => props.selectedId() === item.id}
                    progress={effectiveProgress}
                    isDark={props.isDark}
                    themeMode={mode}
                    sideInset={sideInset}
                    iconInset={iconInset}
                    layers={() => {
                      if (!props.backgroundShapes?.() || !item.layers) return undefined;
                      const drawn = drawnLayers()[item.id] ?? item.layers;
                      return {
                        back: drawn.back,
                        front: drawn.front,
                        overlap: props.overlapShapes?.() ?? drawn.overlap ?? false,
                        randomOnSelect: props.randomShapes?.() ?? drawn.randomOnSelect ?? false,
                      };
                    }}
                    layeredIcon={() => props.layeredIcon?.() ?? false}
                    onPress={() => handleSelectNav(item.id)}
                  />
                ))}
              </View>
            ))
          )}
        </View>
      </Scroll>

      {/* Optional Footer Slot (e.g. Workspace Bubbles) */}
      {props.footer ?? null}

      {/* Workspace Quick Switcher Strip */}
      {props.workspaces.length ? <VenireSidebarWorkspaceQuickStrip
        workspaces={props.workspaces}
        activeId={props.activeWorkspaceId}
        progress={effectiveProgress}
        isDark={props.isDark}
        themeMode={mode}
        sideInset={sideInset}
        onSelect={handleSelectWorkspace}
        onManage={props.onManageWorkspaces}
      /> : null}

      {/* Customize Row */}
      {props.onCustomize ? (
        <VenireSidebarFooterRow
          glyph="sliders"
          testID={props.customizeTestID}
          label={props.customizeLabel ?? tr("sidebar.dock_customize")}
          progress={effectiveProgress}
          isDark={props.isDark}
          themeMode={mode}
          sideInset={sideInset}
          iconInset={iconInset}
          onPress={() => props.onCustomize?.()}
        />
      ) : null}

      {props.togglePlacement !== "top" ? <View style={{ paddingTop: 8 }}>{toggle()}</View> : null}

      {/* Bottom vertical inset: 4px (_kSidebarVerticalInset) */}
      <View class="h-[4px]" />
    </View>
  );
}
