/**
 * Shared models, enums, tonal helpers, and action row for the 1:1 Flutter→NSH
 * Navigation Sidebar & Workspace Switcher parity module.
 */

import { View, signal, type JSX } from "nsh";
import { Icon } from "nsh-m3";
import {
  CHECK,
  DOWNLOAD,
  OPEN_IN_NEW,
  SETTINGS,
} from "nsh-m3/icons/rounded";
import type { VenireGlyphName } from "../icons/VenireGlyph";
import type { VenireNavigationLayersSpec } from "./VenireNavigationMark";
import type { EnergyFamilyName } from "./VenireSidebarNavItem";
import type { VenireSidebarWorkspaceSpec } from "./VenireSidebarWorkspaceHeader";
import {
  alphaBlendCss,
  rgbaColor,
  type SidebarResolvedPalette,
} from "./sidebar_theme";

// ── 1. venire_sidebar.dart models & enums ───────────────────────────────────

export const VenireSidebarLabelMode = {
  always: "always",
  selected: "selected",
  none: "none",
} as const;
export type VenireSidebarLabelMode =
  (typeof VenireSidebarLabelMode)[keyof typeof VenireSidebarLabelMode];

export const VenireSidebarTogglePlacement = {
  top: "top",
  bottom: "bottom",
} as const;
export type VenireSidebarTogglePlacement =
  (typeof VenireSidebarTogglePlacement)[keyof typeof VenireSidebarTogglePlacement];

const materialTranslucentStack: boolean[] = [];

export const VenireSidebarMaterialScope = {
  isTranslucentOf(): boolean {
    return materialTranslucentStack.length > 0
      ? materialTranslucentStack[materialTranslucentStack.length - 1]
      : false;
  },
  render(props: { translucent: boolean; children: JSX.Element }): JSX.Element {
    materialTranslucentStack.push(props.translucent);
    try {
      return <View>{props.children}</View>;
    } finally {
      materialTranslucentStack.pop();
    }
  },
};

export interface VenireSidebarDestination {
  readonly id: string;
  readonly label: string;
  readonly glyph?: VenireGlyphName;
  readonly group?: string;
  readonly badgeText?: string;
  readonly tooltip?: string;
  readonly energyFamily?: EnergyFamilyName;
  readonly layers?: VenireNavigationLayersSpec;
  readonly layeredIcon?: boolean;
  readonly isAction?: boolean;
}

export interface VenireSidebarAction {
  readonly id: string;
  readonly label: string;
  readonly glyph?: VenireGlyphName;
  readonly tooltip?: string;
  readonly onTap: () => void;
}

// ── 2. venire_sidebar_workspace.dart models & enums ─────────────────────────

export interface VenireSidebarWorkspaceItem {
  readonly id: string;
  readonly name: string;
  readonly iconText: string;
  readonly subtitle?: string;
  readonly badgeText?: string;
  readonly accentColor?: string;
  readonly pinned?: boolean;
  readonly leading?: JSX.Element;
  readonly onEdit?: () => void;
  readonly editTooltip?: string;
  readonly onOpenInNewWindow?: () => void;
  readonly openInNewWindowTooltip?: string;
  readonly onToggle?: () => void;
  readonly toggleActive?: boolean;
  readonly toggleTooltip?: string;
}

export const VenireWorkspaceSwitcherMode = {
  fullscreen: "fullscreen",
  compact: "compact",
} as const;
export type VenireWorkspaceSwitcherMode =
  (typeof VenireWorkspaceSwitcherMode)[keyof typeof VenireWorkspaceSwitcherMode];

export interface VenireSidebarWorkspaceConfig {
  readonly workspaces: readonly VenireSidebarWorkspaceItem[];
  readonly activeWorkspaceId: string;
  readonly onSelectWorkspace: (id: string) => void;
  readonly onManageWorkspaces?: () => void;
  readonly menuTitle?: string;
  readonly manageLabel?: string;
  readonly currentBadgeLabel?: string;
  readonly showQuickSwitchStrip?: boolean;
  readonly showHeader?: boolean;
  readonly activeLeading?: JSX.Element;
  readonly switcherMode?: VenireWorkspaceSwitcherMode;
}

export class VenireWorkspaceSwitcherResult {
  readonly selectedWorkspaceId: string | null;
  readonly manageRequested: boolean;

  private constructor(selectedWorkspaceId: string | null, manageRequested: boolean) {
    this.selectedWorkspaceId = selectedWorkspaceId;
    this.manageRequested = manageRequested;
  }

  static select(id: string): VenireWorkspaceSwitcherResult {
    return new VenireWorkspaceSwitcherResult(id, false);
  }

  static manage(): VenireWorkspaceSwitcherResult {
    return new VenireWorkspaceSwitcherResult(null, true);
  }
}

export interface VenireWorkspaceSwitcherRequest {
  readonly workspaces: readonly VenireSidebarWorkspaceItem[];
  readonly activeWorkspaceId: string;
  readonly initialMode?: VenireWorkspaceSwitcherMode;
  readonly menuTitle?: string;
  readonly manageLabel?: string;
  readonly currentBadgeLabel?: string;
  readonly showManageAction?: boolean;
  readonly activeLeading?: JSX.Element;
  readonly reduceMotion?: boolean;
}

export const VenireWorkspaceWidgetDensity = {
  auto: "auto",
  compact: "compact",
  wide: "wide",
  medium: "medium",
  expanded: "expanded",
} as const;
export type VenireWorkspaceWidgetDensity =
  (typeof VenireWorkspaceWidgetDensity)[keyof typeof VenireWorkspaceWidgetDensity];

// ── 3. Shared helpers ───────────────────────────────────────────────────────

export function getActiveWorkspace(
  workspaces: readonly VenireSidebarWorkspaceItem[],
  activeWorkspaceId: string,
): VenireSidebarWorkspaceItem | undefined {
  return (
    workspaces.find((w) => w.id === activeWorkspaceId) ??
    (workspaces.length > 0 ? workspaces[0] : undefined)
  );
}

export function toBaseWorkspaceSpec(
  item: VenireSidebarWorkspaceItem,
  fallbackAccent: string,
): VenireSidebarWorkspaceSpec {
  return {
    id: item.id,
    name: item.name,
    iconText: item.iconText,
    subtitle: item.subtitle ?? "",
    accentColor: item.accentColor ?? fallbackAccent,
    pinned: item.pinned,
  };
}

export function resolveTonalSurface(
  accent: string,
  palette: SidebarResolvedPalette,
  isDark: boolean,
  isCurrent: boolean,
  isFocused: boolean,
) {
  const fillAlpha = isCurrent ? (isDark ? 0.24 : 0.14) : isFocused ? 0.1 : 0.03;
  const borderAlpha = isCurrent ? 0.56 : isFocused ? 0.34 : 0.18;
  return {
    container:
      isCurrent || isFocused
        ? alphaBlendCss(accent, fillAlpha, palette.surfaceContainer)
        : palette.surfaceContainer,
    borderColor: rgbaColor(
      isCurrent || isFocused ? accent : palette.border,
      borderAlpha,
    ),
    onContainer: isCurrent ? accent : palette.onSurface,
    badgeFill: isCurrent ? accent : palette.secondaryContainer,
    badgeForeground: isCurrent ? palette.onPrimary : palette.onSecondaryContainer,
  };
}

export function groupRadiusStyle(index: number, count: number) {
  const top = index === 0 ? 18 : 6;
  const bottom = index === count - 1 ? 18 : 6;
  return {
    borderTopLeftRadius: top,
    borderTopRightRadius: top,
    borderBottomLeftRadius: bottom,
    borderBottomRightRadius: bottom,
  };
}

export function buildCategories(
  workspaces: readonly VenireSidebarWorkspaceItem[],
  minCount: number,
): readonly { label: string; count: number }[] {
  if (workspaces.length <= minCount) return [];
  const counts = new Map<string, number>();
  for (const ws of workspaces) {
    const label = (ws.badgeText ?? "").trim() || "其他";
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  if (counts.size < 2 || !Array.from(counts.values()).some((c) => c >= 2)) {
    return [];
  }
  return Array.from(counts.entries()).map(([label, count]) => ({ label, count }));
}

export function resolveWidgetDensity(
  density: VenireWorkspaceWidgetDensity,
  width = 340,
  height = 180,
): VenireWorkspaceWidgetDensity {
  if (density !== VenireWorkspaceWidgetDensity.auto) return density;
  if (width < 170 && height < 170) return VenireWorkspaceWidgetDensity.compact;
  if (height < 120) return VenireWorkspaceWidgetDensity.wide;
  if (width >= 340 && height >= 210) return VenireWorkspaceWidgetDensity.expanded;
  return VenireWorkspaceWidgetDensity.medium;
}

export function WorkspaceActionRow(props: {
  item: VenireSidebarWorkspaceItem;
  palette: SidebarResolvedPalette;
}) {
  const { item, palette } = props;
  if (!item.onToggle && !item.onEdit && !item.onOpenInNewWindow) return null;
  const toggleOn = signal(Boolean(item.toggleActive));
  const toggleLabel =
    item.toggleTooltip ??
    (toggleOn() ? `关闭${item.name}边看边存` : `开启${item.name}边看边存`);
  return (
    <View class="flex-row items-center gap-[4px]">
      {item.onToggle ? (
        <View
          role="button"
          accessibilityLabel={toggleLabel}
          accessibilityState={{ selected: toggleOn() }}
          onPress={() => {
            toggleOn.set(!toggleOn());
            item.onToggle?.();
          }}
          class="w-[28px] h-[28px] rounded-full items-center justify-center"
          style={{
            backgroundColor: toggleOn() ? palette.secondaryContainer : "transparent",
          }}
        >
          <Icon
            source={toggleOn() ? CHECK : DOWNLOAD}
            size={15}
            color={toggleOn() ? palette.onSecondaryContainer : palette.onSurfaceVariant}
          />
        </View>
      ) : null}
      {item.onEdit ? (
        <View
          role="button"
          accessibilityLabel={item.editTooltip ?? `编辑工作空间${item.name}`}
          onPress={item.onEdit}
          class="w-[28px] h-[28px] rounded-full items-center justify-center"
        >
          <Icon source={SETTINGS} size={15} color={palette.onSurfaceVariant} />
        </View>
      ) : null}
      {item.onOpenInNewWindow ? (
        <View
          role="button"
          accessibilityLabel={item.openInNewWindowTooltip ?? `在新窗口打开${item.name}`}
          onPress={item.onOpenInNewWindow}
          class="w-[28px] h-[28px] rounded-full items-center justify-center"
        >
          <Icon source={OPEN_IN_NEW} size={15} color={palette.onSurfaceVariant} />
        </View>
      ) : null}
    </View>
  );
}
