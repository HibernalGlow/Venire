// Standalone theme scheme for Group H Telegram adapters (decoupled from detail/ tokens).
import { VENIRE_EXPRESSIVE_SURFACES } from "../../tokens/venire_theme";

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
  readonly primaryContainer: string;
  readonly onPrimaryContainer: string;
  readonly secondaryContainer: string;
  readonly onSecondaryContainer: string;
  readonly error: string;
  readonly outlineVariant: string;
}

export function getTelegramUiScheme(isDark: boolean): TelegramUiScheme {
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
    primaryContainer: s.primaryContainer,
    onPrimaryContainer: s.onPrimaryContainer,
    secondaryContainer: s.secondaryContainer,
    onSecondaryContainer: s.onSecondaryContainer,
    error: s.error,
    outlineVariant: s.borderHex,
  };
}
