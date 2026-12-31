/**
 * Local barrel for Venire Material 3 Expressive (M3E) foundations & thin adapters.
 * Layered strictly over `nsh-m3@0.3.3` — does NOT re-implement generic M3 controls.
 *
 * Kept separate from `nsh/packages/venire-ui/src/index.ts` (coordinator-owned hotspot).
 */

export * from "./expressive_theme";
export * from "./expressive_motion";
export * from "./expressive_shapes";
export * from "./VenireShapedWidgets";
export * from "./VenireExpressiveAvatar";
export * from "./VenireSettingsToggleList";
export * from "./VenireFloatingDock";
export * from "./VenireSuperellipse";
export * from "./VenireSuperellipseButtons";
export * from "./VenireSurfaceTint";
export * from "./VenireCoverTintedBentoCard";

// Batch 3/4 Expressive controls, overlays, motion & EnergyUI decorators.
export * from "./VenireTriCheckbox";
export * from "./VenireSwipeToggleCapsule";
export * from "./VenireMetaphorSegmentedSlider";
export * from "./VenireTactileDockCluster";
export * from "./VenireControlDial";
export * from "./VenireNonModalSideDrawer";
export * from "./VenireActionGlowLayer";
export * from "./VenireAutoMotion";
export * from "./VenireEnergyDecorators";
