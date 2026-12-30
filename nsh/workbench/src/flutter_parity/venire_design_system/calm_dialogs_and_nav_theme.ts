/**
 * Shared types, responsive metrics, and semantic color palette helpers for
 * `calm_dialogs_and_nav.tsx` and `calm_dialogs_and_nav_part2.tsx`.
 */
import type { VenireResolvedColors } from "../../../../packages/venire-ui/src/components/expressive/expressive_theme";
import type { VenireGlyphName } from "../../../../packages/venire-ui/src/components/icons/VenireGlyph";

export type VoidCallback = () => void;
export type ValueChanged<T> = (value: T) => void;
export type CalmIconInput = VenireGlyphName;

/** Mirrors `calm_feedback.dart` `CalmTone`. */
export enum CalmTone {
  info = "info",
  success = "success",
  warning = "warning",
  danger = "danger",
}

/** Mirrors `calm_metrics.dart` `CalmLayoutMode`. */
export enum CalmLayoutMode {
  desktop = "desktop",
  tablet = "tablet",
  phone = "phone",
}

export interface CalmResolvedMetrics {
  readonly mode: CalmLayoutMode;
  readonly isPhone: boolean;
  readonly isMobile: boolean;
  readonly appBarTitle: number;
  readonly bodyLarge: number;
  readonly body: number;
  readonly bodyCompact: number;
  readonly label: number;
  readonly listSubtitle: number;
  readonly caption: number;
  readonly micro: number;
  readonly badge: number;
  readonly navLabel: number;
  readonly navBadge: number;
  readonly badgeHeight: number;
  readonly inputHeight: number;
  readonly menuRowHeight: number;
  readonly iconButtonSize: number;
  readonly iconButtonIconSize: number;
  readonly checkboxSize: number;
  readonly rowVPadding: number;
}

export const CALM_DESKTOP_METRICS: CalmResolvedMetrics = {
  mode: CalmLayoutMode.desktop, isPhone: false, isMobile: false,
  appBarTitle: 14.5, bodyLarge: 12.5, body: 12.5, bodyCompact: 12, label: 11.5,
  listSubtitle: 11, caption: 11, micro: 10.5, badge: 10.5, navLabel: 10, navBadge: 9,
  badgeHeight: 20, inputHeight: 36, menuRowHeight: 34,
  iconButtonSize: 32, iconButtonIconSize: 16, checkboxSize: 18, rowVPadding: 8,
};

export const CALM_TABLET_METRICS: CalmResolvedMetrics = {
  mode: CalmLayoutMode.tablet, isPhone: false, isMobile: true,
  appBarTitle: 20, bodyLarge: 16, body: 14, bodyCompact: 14, label: 14,
  listSubtitle: 14, caption: 12, micro: 12, badge: 11, navLabel: 12, navBadge: 11,
  badgeHeight: 22, inputHeight: 44, menuRowHeight: 42,
  iconButtonSize: 38, iconButtonIconSize: 20, checkboxSize: 19, rowVPadding: 10,
};

export const CALM_PHONE_METRICS: CalmResolvedMetrics = {
  mode: CalmLayoutMode.phone, isPhone: true, isMobile: true,
  appBarTitle: 20, bodyLarge: 16, body: 14, bodyCompact: 14, label: 14,
  listSubtitle: 14, caption: 12, micro: 12, badge: 11, navLabel: 12, navBadge: 11,
  badgeHeight: 22, inputHeight: 48, menuRowHeight: 44,
  iconButtonSize: 40, iconButtonIconSize: 22, checkboxSize: 20, rowVPadding: 12,
};

export function resolveCalmMetrics(mode?: CalmLayoutMode): CalmResolvedMetrics {
  if (mode === CalmLayoutMode.phone) return CALM_PHONE_METRICS;
  if (mode === CalmLayoutMode.tablet) return CALM_TABLET_METRICS;
  return CALM_DESKTOP_METRICS;
}

export function withHexAlpha(color: string, alpha: number): string {
  const clamped = Math.max(0, Math.min(1, alpha));
  const m = /^#([0-9a-fA-F]{6})$/.exec(color.trim());
  if (!m) return color;
  const v = m[1];
  return `rgba(${Number.parseInt(v.slice(0, 2), 16)}, ${Number.parseInt(v.slice(2, 4), 16)}, ${Number.parseInt(v.slice(4, 6), 16)}, ${clamped.toFixed(2)})`;
}

export interface CalmSemanticPalette {
  readonly bg: string;
  readonly surface: string;
  readonly surface2: string;
  readonly border: string;
  readonly borderStrong: string;
  readonly text: string;
  readonly text2: string;
  readonly text3: string;
  readonly accent: string;
  readonly accentFg: string;
  readonly accentSoft: string;
  readonly accentBorder: string;
  readonly success: string;
  readonly successSoft: string;
  readonly warning: string;
  readonly warningSoft: string;
  readonly danger: string;
  readonly dangerSoft: string;
  readonly scrim: string;
}

export function deriveCalmPalette(colors: VenireResolvedColors, isDark: boolean): CalmSemanticPalette {
  const success = isDark ? "#4ADE80" : "#10B981";
  const warning = isDark ? "#FBBF24" : "#D97706";
  const danger = colors.error;
  return {
    bg: colors.surfaceContainerLow,
    surface: colors.surfaceContainerLowest,
    surface2: colors.surfaceContainerHigh,
    border: withHexAlpha(colors.onSurfaceVariant, 0.16),
    borderStrong: withHexAlpha(colors.onSurfaceVariant, 0.30),
    text: colors.onSurface,
    text2: colors.onSurfaceVariant,
    text3: withHexAlpha(colors.onSurfaceVariant, 0.72),
    accent: colors.primary,
    accentFg: colors.onPrimary,
    accentSoft: withHexAlpha(colors.primaryContainer, isDark ? 0.65 : 0.72),
    accentBorder: withHexAlpha(colors.primary, 0.30),
    success,
    successSoft: withHexAlpha(success, 0.14),
    warning,
    warningSoft: withHexAlpha(warning, 0.15),
    danger,
    dangerSoft: withHexAlpha(danger, 0.14),
    scrim: colors.scrim,
  };
}

export function calmToneStyle(p: CalmSemanticPalette, tone: CalmTone): { readonly bg: string; readonly fg: string } {
  if (tone === CalmTone.danger) return { bg: p.dangerSoft, fg: p.danger };
  if (tone === CalmTone.warning) return { bg: p.warningSoft, fg: p.warning };
  if (tone === CalmTone.success) return { bg: p.successSoft, fg: p.success };
  return { bg: p.accentSoft, fg: p.accent };
}

export function formatBadgeCount(count: number): string {
  return count > 99 ? "99+" : String(count);
}
