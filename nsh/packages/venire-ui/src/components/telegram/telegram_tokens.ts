// Standalone dynamic theme scheme for Telegram adapters (`nsh-m3@0.3.3` bridge + fallback).
import { VENIRE_EXPRESSIVE_SURFACES } from "../../tokens/venire_theme";
import type { VenireExpressiveThemeState } from "../expressive/expressive_theme";

export interface TelegramUiScheme {
  readonly isDark: boolean;
  readonly surface: string;
  readonly surfaceLow: string;
  readonly surfaceContainer: string;
  readonly surfaceHigh: string;
  readonly surfaceHighest: string;
  readonly onSurface: string;
  readonly onSurfaceVariant: string;
  readonly primary: string;
  readonly onPrimary: string;
  readonly primaryContainer: string;
  readonly onPrimaryContainer: string;
  readonly secondaryContainer: string;
  readonly onSecondaryContainer: string;
  readonly error: string;
  readonly onError: string;
  readonly outlineVariant: string;
}

/**
 * Resolves Telegram semantic tokens from the enclosing `VenireExpressiveThemeProvider`
 * (`nsh-m3@0.3.3` `M3.theme()` bridge), preserving dynamic seed & light/dark switches.
 */
export function resolveTelegramUiScheme(state: VenireExpressiveThemeState): TelegramUiScheme {
  const c = state.colors;
  return {
    isDark: state.isDark,
    surface: c.surface,
    surfaceLow: c.surfaceContainerLow,
    surfaceContainer: c.surfaceContainer,
    surfaceHigh: c.surfaceContainerHigh,
    surfaceHighest: c.surfaceContainerHighest,
    onSurface: c.onSurface,
    onSurfaceVariant: c.onSurfaceVariant,
    primary: c.primary,
    onPrimary: c.onPrimary,
    primaryContainer: c.primaryContainer,
    onPrimaryContainer: c.onPrimaryContainer,
    secondaryContainer: c.secondaryContainer,
    onSecondaryContainer: c.onSecondaryContainer,
    error: c.error,
    onError: c.onError,
    outlineVariant: c.outlineVariant,
  };
}

/**
 * Returns semantic Telegram tokens for a given brightness, optionally preferring an active
 * `VenireExpressiveThemeState` when its brightness matches.
 */
export function getTelegramUiScheme(
  isDark: boolean,
  expressive?: VenireExpressiveThemeState | null,
): TelegramUiScheme {
  if (expressive && expressive.isDark === isDark) {
    return resolveTelegramUiScheme(expressive);
  }
  const s = isDark ? VENIRE_EXPRESSIVE_SURFACES.dark : VENIRE_EXPRESSIVE_SURFACES.light;
  return {
    isDark,
    surface: s.canvas,
    surfaceLow: s.surfaceLow,
    surfaceContainer: s.surfaceContainer,
    surfaceHigh: s.surfaceHigh,
    surfaceHighest: s.surfaceHighest,
    onSurface: s.onSurface,
    onSurfaceVariant: s.onSurfaceVariant,
    primary: s.primary,
    onPrimary: s.onPrimary,
    primaryContainer: s.primaryContainer,
    onPrimaryContainer: s.onPrimaryContainer,
    secondaryContainer: s.secondaryContainer,
    onSecondaryContainer: s.onSecondaryContainer,
    error: s.error,
    onError: s.onPrimary,
    outlineVariant: s.borderHex,
  };
}
