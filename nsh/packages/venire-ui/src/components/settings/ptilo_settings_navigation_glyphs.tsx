/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_navigation_glyphs.dart`.
 *
 * Compact mini-wireframe glyphs used inside navigation live-stage option chips.
 */

import { View, type JSX } from "nsh";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import type { Scope } from "../../ptiloBindings";

export type PtiloWorkspaceEntryPlacementMode = "headerOnly" | "dockOnly" | "both";
export type PtiloDockStyleMode = "floatingBottom" | "dockedBottom" | "sideRail";
export type PtiloMobileBubblePlacementMode = "inTopBar" | "inBottomDock" | "floatingAboveDock";
export type PtiloStageStyleMode = "floating" | "fused" | "sidebar";

export function Tree__MiniWorkspaceEntryGlyph__dot(
  props: { readonly scope?: Scope; readonly color?: string; readonly selected?: boolean } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const accent = props.color ?? (props.selected ? theme().colors.primary : theme().colors.onSurfaceVariant);
  return (
    <View
      style={{
        width: 5.5,
        height: 5.5,
        borderRadius: 999,
        backgroundColor: accent,
        opacity: props.selected ? 0.95 : 0.6,
      }}
    />
  );
}

export function Tree__MiniWorkspaceEntryGlyph_build(
  props: {
    readonly scope?: Scope;
    readonly placement?: PtiloWorkspaceEntryPlacementMode;
    readonly selected?: boolean;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const selected = props.selected ?? false;
  const placement = props.placement ?? "both";
  const accent = selected ? theme().colors.primary : theme().colors.onSurfaceVariant;
  const showHeader = placement === "headerOnly" || placement === "both";
  const showDock = placement === "dockOnly" || placement === "both";
  const placementLabel =
    placement === "headerOnly"
      ? "工作区入口仅在顶栏"
      : placement === "dockOnly"
        ? "工作区入口仅在底栏"
        : "工作区入口同时在顶栏与底栏";

  return (
    <View
      accessibilityLabel={placementLabel}
      accessibilityState={{ selected }}
      style={{
        width: 20,
        height: 16,
        padding: 2,
        borderRadius: 4,
        backgroundColor: theme().colors.surfaceContainerLowest,
        borderWidth: selected ? 1.2 : 0.9,
        borderColor: selected ? accent : theme().colors.outlineVariant,
        position: "relative",
        flexShrink: 0,
      }}
    >
      {showHeader ? (
        <View style={{ position: "absolute", top: 2, left: 2 }}>
          <Tree__MiniWorkspaceEntryGlyph__dot color={accent} selected={selected} />
        </View>
      ) : null}
      {showDock ? (
        <View style={{ position: "absolute", bottom: 2, right: 2 }}>
          <Tree__MiniWorkspaceEntryGlyph__dot color={accent} selected={selected} />
        </View>
      ) : null}
    </View>
  );
}

export function Tree__MiniDockMorphGlyph_build(
  props: {
    readonly scope?: Scope;
    readonly style?: PtiloDockStyleMode;
    readonly selected?: boolean;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const selected = props.selected ?? false;
  const mode = props.style ?? "floatingBottom";
  const accent = selected ? theme().colors.primary : theme().colors.onSurfaceVariant;
  const modeLabel =
    mode === "floatingBottom"
      ? "悬浮底栏导航"
      : mode === "dockedBottom"
        ? "贴底固定导航栏"
        : "侧边导航栏";

  return (
    <View
      accessibilityLabel={modeLabel}
      accessibilityState={{ selected }}
      style={{
        width: 24,
        height: 18,
        padding: 2,
        borderRadius: 4,
        backgroundColor: theme().colors.surfaceContainerLowest,
        borderWidth: selected ? 1.2 : 0.9,
        borderColor: selected ? accent : theme().colors.outlineVariant,
        justifyContent: mode === "sideRail" ? "center" : "flex-end",
        alignItems: mode === "sideRail" ? "flex-start" : "center",
        flexShrink: 0,
      }}
    >
      {mode === "floatingBottom" ? (
        <View
          style={{
            width: 14,
            height: 4.5,
            marginBottom: 1,
            borderRadius: 999,
            backgroundColor: accent,
            opacity: selected ? 0.9 : 0.55,
          }}
        />
      ) : null}
      {mode === "dockedBottom" ? (
        <View
          style={{
            width: "100%",
            height: 4.5,
            borderRadius: 1.5,
            backgroundColor: accent,
            opacity: selected ? 0.9 : 0.55,
          }}
        />
      ) : null}
      {mode === "sideRail" ? (
        <View
          style={{
            width: 5,
            height: "100%",
            borderRadius: 1.5,
            backgroundColor: accent,
            opacity: selected ? 0.9 : 0.55,
          }}
        />
      ) : null}
    </View>
  );
}

export function Tree__MiniBubblePlacementGlyph_build(
  props: {
    readonly scope?: Scope;
    readonly placement?: PtiloMobileBubblePlacementMode;
    readonly selected?: boolean;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const selected = props.selected ?? false;
  const placement = props.placement ?? "floatingAboveDock";
  const accent = selected ? theme().colors.secondary : theme().colors.onSurfaceVariant;

  const justifyContent =
    placement === "inTopBar"
      ? "flex-start"
      : placement === "inBottomDock"
        ? "flex-end"
        : "center";
  const alignItems = placement === "inBottomDock" ? "center" : "flex-end";
  const placementLabel =
    placement === "inTopBar"
      ? "悬浮球位于顶栏"
      : placement === "inBottomDock"
        ? "悬浮球位于底栏"
        : "悬浮球悬浮于底栏上方";

  return (
    <View
      accessibilityLabel={placementLabel}
      accessibilityState={{ selected }}
      style={{
        width: 20,
        height: 16,
        padding: 2,
        borderRadius: 4,
        backgroundColor: theme().colors.surfaceContainerLowest,
        borderWidth: selected ? 1.2 : 0.9,
        borderColor: selected ? accent : theme().colors.outlineVariant,
        justifyContent,
        alignItems,
        flexShrink: 0,
      }}
    >
      <View
        style={{
          width: 5.5,
          height: 5.5,
          borderRadius: 999,
          backgroundColor: accent,
          opacity: selected ? 0.95 : 0.6,
        }}
      />
    </View>
  );
}

export function Tree__MiniStageStyleGlyph_build(
  props: {
    readonly scope?: Scope;
    readonly mode?: PtiloStageStyleMode;
    readonly selected?: boolean;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const selected = props.selected ?? false;
  const mode = props.mode ?? "floating";
  const accent = selected ? theme().colors.tertiary : theme().colors.onSurfaceVariant;
  const fused = mode === "fused";
  const sidebar = mode === "sidebar";
  const modeLabel =
    mode === "floating" ? "悬浮舞台样式" : mode === "fused" ? "融合舞台样式" : "侧栏舞台样式";

  return (
    <View
      accessibilityLabel={modeLabel}
      accessibilityState={{ selected }}
      style={{
        width: 20,
        height: 16,
        padding: fused ? 1 : sidebar ? 1.5 : 2.5,
        borderRadius: 4,
        backgroundColor: theme().colors.surfaceContainerLowest,
        borderWidth: selected ? 1.2 : 0.9,
        borderColor: selected ? accent : theme().colors.outlineVariant,
        flexShrink: 0,
      }}
    >
      {sidebar ? (
        <View style={{ flex: 1, flexDirection: "row", alignItems: "stretch", gap: 2 }}>
          <View
            style={{
              width: 4.5,
              borderRadius: 1.5,
              backgroundColor: accent,
              opacity: selected ? 0.92 : 0.6,
            }}
          />
          <View
            style={{
              flex: 1,
              borderRadius: 2.5,
              backgroundColor: theme().colors.tertiaryContainer,
              borderWidth: 0.8,
              borderColor: accent,
              opacity: selected ? 0.85 : 0.45,
            }}
          />
        </View>
      ) : (
        <View
          style={{
            flex: 1,
            borderRadius: fused ? 1.5 : 3.5,
            backgroundColor: theme().colors.tertiaryContainer,
            borderWidth: 0.9,
            borderColor: accent,
            opacity: selected ? 0.9 : 0.5,
          }}
        />
      )}
    </View>
  );
}
