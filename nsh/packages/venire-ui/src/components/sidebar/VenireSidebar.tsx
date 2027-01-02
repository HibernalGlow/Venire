/**
 * Atomic 1:1 composition of `VenireSidebar` (`venire_sidebar_panes.dart`).
 * Supports both EnergyUI (`energy`) and Material 3 Expressive (`calm_m3e`).
 * Colors resolve through `resolveSidebarPalette` (`nsh-m3@0.3.3` + `venire_theme.ts`).
 * Motion aligns with `expressive_motion.tsx` / `nsh-m3@0.3.3` `MotionToken`
 * (critically-damped zero-overshoot springs) with strict `reducedMotion` degradation.
 */

import { cleanup, computed, effect, Scroll, signal, Text, untracked, View, type JSX } from "nsh";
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
import { venireStandardSpatialCurve } from "../icons/M3EShapes";
import { VenireGlyph, type VenireGlyphName } from "../icons/VenireGlyph";
import { lerpColorCss, resolveSidebarPalette, rgbaColor } from "./sidebar_theme";
import { VenireNavigationLayers } from "../chrome/navigation_dock_parity_part2";
import type { VenireNavigationLayersSpec } from "./VenireNavigationMark";
import { VenireSidebarFooterRow } from "./VenireSidebarFooterRow";
import { VenireSidebarGroupHeader } from "./VenireSidebarGroupHeader";
import {
  ENERGY_FAMILIES,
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

export const SIDEBAR_ITEM_STRIDE_PX = 44;
export const SIDEBAR_GROUP_HEADER_HEIGHT_PX = 28;
export const SIDEBAR_INDICATOR_HEIGHT_PX = 16;
export const SIDEBAR_INDICATOR_INSET_TOP_PX = 14;
export const SIDEBAR_INDICATOR_DURATION_MS = 260;
const SIDEBAR_RAIL_DURATION_MS = 300;

function toLayerSpec(raw: VenireNavigationLayers): VenireNavigationLayersSpec {
  return {
    back: raw.back,
    front: raw.front,
    overlap: raw.overlap,
    randomOnSelect: raw.randomOnSelect,
  };
}

function easeOutCubic(x: number): number {
  const t = Math.max(0, Math.min(1, x));
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(x: number): number {
  const t = Math.max(0, Math.min(1, x));
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Computes the elastic sliding selection indicator top/height across nav rows.
 * Leading edge accelerates ahead while trailing edge glides smoothly.
 */
export function computeElasticIndicatorFrame(
  fromTop: number,
  toTop: number,
  progress: number,
): { top: number; height: number; pulse: number } {
  const t = Math.max(0, Math.min(1, progress));
  if (Math.abs(toTop - fromTop) < 0.001) {
    return { top: toTop, height: SIDEBAR_INDICATOR_HEIGHT_PX, pulse: 0 };
  }
  const leadT = easeOutCubic(Math.min(1, t / 0.62));
  const trailT = easeInOutCubic(Math.max(0, Math.min(1, (t - 0.18) / 0.82)));
  const movingDown = toTop >= fromTop;
  const fromBottom = fromTop + SIDEBAR_INDICATOR_HEIGHT_PX;
  const toBottom = toTop + SIDEBAR_INDICATOR_HEIGHT_PX;
  const top = movingDown
    ? fromTop + (toTop - fromTop) * trailT
    : fromTop + (toTop - fromTop) * leadT;
  const bottom = movingDown
    ? fromBottom + (toBottom - fromBottom) * leadT
    : fromBottom + (toBottom - fromBottom) * trailT;
  return {
    top,
    height: Math.max(SIDEBAR_INDICATOR_HEIGHT_PX, bottom - top),
    pulse: Math.sin(t * Math.PI),
  };
}

/** Resolves the resting top offset (px) of the selected destination indicator. */
export function computeSidebarSelectedIndicatorTop(
  groups: readonly { readonly title: string; readonly items: readonly VenireSidebarDestinationSpec[] }[],
  selectedId: string,
): { top: number; item: VenireSidebarDestinationSpec } | null {
  let y = 0;
  for (const grp of groups) {
    if (grp.title) y += SIDEBAR_GROUP_HEADER_HEIGHT_PX;
    for (const item of grp.items) {
      if (item.id === selectedId) {
        return { top: y + SIDEBAR_INDICATOR_INSET_TOP_PX, item };
      }
      y += SIDEBAR_ITEM_STRIDE_PX;
    }
  }
  return null;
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
  const isCalm = () => mode() !== "energy";
  const palette = () => resolveSidebarPalette(isCalm(), props.isDark(), theme(), mode());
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

  // Animate rail expand/collapse over 300ms when `props.progress` is omitted.
  const animatedProgress = signal(props.expanded() ? 1 : 0);
  let railRaf = 0;
  const cancelRailRaf = () => {
    if (railRaf && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(railRaf);
      railRaf = 0;
    }
  };
  cleanup(cancelRailRaf);
  effect(() => {
    const target = props.expanded() ? 1 : 0;
    if (props.progress) {
      cancelRailRaf();
      return;
    }
    const spec = railSpec();
    cancelRailRaf();
    if (spec.isInstant || typeof requestAnimationFrame !== "function") {
      animatedProgress.set(target);
      return;
    }
    const from = untracked(animatedProgress);
    if (Math.abs(target - from) < 0.001) {
      animatedProgress.set(target);
      return;
    }
    const start = typeof performance !== "undefined" ? performance.now() : Date.now();
    const tick = (now: number) => {
      const elapsed = Math.max(0, (typeof now === "number" ? now : Date.now()) - start);
      const p = Math.min(1, elapsed / SIDEBAR_RAIL_DURATION_MS);
      animatedProgress.set(from + (target - from) * venireStandardSpatialCurve(p));
      if (p < 1) {
        railRaf = requestAnimationFrame(tick);
      } else {
        railRaf = 0;
      }
    };
    railRaf = requestAnimationFrame(tick);
  });

  const rawProgress = () =>
    props.progress ? props.progress() : animatedProgress();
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
      const lyr = item
        ? (item.layers ?? toLayerSpec(VenireNavigationLayers.forId(activeId)))
        : undefined;
      if (lyr && (props.randomShapes?.() || lyr.randomOnSelect)) {
        const prev = base[activeId] ?? lyr;
        const overlap = props.overlapShapes?.() ?? lyr.overlap ?? false;
        const next = new VenireNavigationLayers(prev.back, prev.front, {
          overlap,
          randomOnSelect: true,
        }).shuffled(activeId);
        base[activeId] = toLayerSpec(next);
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

  // Shared elastic sliding selection indicator state across nav rows.
  const selectedIndicator = computed(() =>
    computeSidebarSelectedIndicatorTop(groups(), props.selectedId()),
  );
  const initialInd = untracked(selectedIndicator);
  const indFromTop = signal(initialInd?.top ?? SIDEBAR_INDICATOR_INSET_TOP_PX);
  const indToTop = signal(initialInd?.top ?? SIDEBAR_INDICATOR_INSET_TOP_PX);
  const indFromFamily = signal<EnergyFamilyName>(initialInd?.item.family ?? "blue");
  const indToFamily = signal<EnergyFamilyName>(initialInd?.item.family ?? "blue");
  const indProgress = signal(1);
  let indRaf = 0;
  let lastIndId = props.selectedId();
  const cancelIndRaf = () => {
    if (indRaf && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(indRaf);
      indRaf = 0;
    }
  };
  cleanup(cancelIndRaf);
  effect(() => {
    const target = selectedIndicator();
    const activeId = props.selectedId();
    if (!target) return;
    if (activeId === lastIndId) {
      if (indRaf === 0) {
        indFromTop.set(target.top);
        indToTop.set(target.top);
        indFromFamily.set(target.item.family);
        indToFamily.set(target.item.family);
        indProgress.set(1);
      }
      return;
    }
    const curFrame = computeElasticIndicatorFrame(
      untracked(indFromTop),
      untracked(indToTop),
      untracked(indProgress),
    );
    const prevFam = untracked(indToFamily);
    lastIndId = activeId;
    cancelIndRaf();
    if (railSpec().isInstant || typeof requestAnimationFrame !== "function") {
      indFromTop.set(target.top);
      indToTop.set(target.top);
      indFromFamily.set(target.item.family);
      indToFamily.set(target.item.family);
      indProgress.set(1);
      return;
    }
    indFromTop.set(curFrame.top);
    indToTop.set(target.top);
    indFromFamily.set(prevFam);
    indToFamily.set(target.item.family);
    indProgress.set(0);
    const start = typeof performance !== "undefined" ? performance.now() : Date.now();
    const tick = (now: number) => {
      const elapsed = Math.max(0, (typeof now === "number" ? now : Date.now()) - start);
      const p = Math.min(1, elapsed / SIDEBAR_INDICATOR_DURATION_MS);
      indProgress.set(p);
      if (p < 1) {
        indRaf = requestAnimationFrame(tick);
      } else {
        indFromTop.set(target.top);
        indFromFamily.set(target.item.family);
        indRaf = 0;
      }
    };
    indRaf = requestAnimationFrame(tick);
  });
  const indicatorFrame = () =>
    computeElasticIndicatorFrame(indFromTop(), indToTop(), indProgress());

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
        <View class="relative">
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
            <>
              {groups().map((grp) => (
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
                      hideLocalIndicator={true}
                      layers={() => {
                        if (!props.backgroundShapes?.()) return undefined;
                        const fallback = item.layers ?? toLayerSpec(VenireNavigationLayers.forId(item.id));
                        const drawn = drawnLayers()[item.id] ?? fallback;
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
              ))}
              {selectedIndicator() ? (() => {
                const frame = indicatorFrame();
                const t = easeInOutCubic(indProgress());
                const fromFam = ENERGY_FAMILIES[indFromFamily()];
                const toFam = ENERGY_FAMILIES[indToFamily()];
                const hi = lerpColorCss(fromFam.highlightColor, toFam.highlightColor, t);
                const topC = lerpColorCss(fromFam.topColor, toFam.topColor, t);
                const midC = lerpColorCss(fromFam.midColor, toFam.midColor, t);
                return (
                  <View
                    testID="venire-sidebar-selection-indicator"
                    style={{
                      position: "absolute",
                      left: sideInset,
                      top: frame.top,
                      height: frame.height,
                      width: isCalm() ? 3 : 3.5,
                      borderRadius: isCalm() ? 1.5 : 1.75,
                      pointerEvents: "none",
                      backgroundColor: isCalm() ? palette().primary : undefined,
                      backgroundImage: isCalm() ? undefined : `linear-gradient(180deg, ${hi}, ${topC})`,
                      boxShadow: isCalm() ? "none" : [
                        { x: 0, y: 0, blur: 10, color: rgbaColor(midC, props.isDark() ? 0.76 : 0.52) },
                      ],
                    }}
                  />
                );
              })() : null}
            </>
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
