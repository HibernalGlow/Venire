// Standalone theme scheme for X/Twitter adapters (Dark / Light / Energy).
// Resolves strictly from Venire token tables with zero hardcoded hex literals.
import {
  VENIRE_ENERGY_SURFACES,
  VENIRE_EXPRESSIVE_SURFACES,
} from "../../tokens/venire_theme";

export interface XUiScheme {
  readonly isDark: boolean;
  readonly isEnergy: boolean;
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
  readonly outlineVariant: string;
  readonly onOverlay: string;
  readonly overlayScrim: string;
  readonly overlayMask: string;
}

export function getXUiScheme(isDark: boolean, isEnergy = false): XUiScheme {
  const expressive = isDark
    ? VENIRE_EXPRESSIVE_SURFACES.dark
    : VENIRE_EXPRESSIVE_SURFACES.light;

  if (isEnergy) {
    const energy = isDark
      ? VENIRE_ENERGY_SURFACES.dark
      : VENIRE_ENERGY_SURFACES.light;
    return {
      isDark,
      isEnergy: true,
      surface: energy.canvas,
      surfaceLow: energy.surfaceLow,
      surfaceContainer: energy.surfaceContainer,
      surfaceHigh: energy.surfaceHigh,
      surfaceHighest: energy.neutralTonal,
      onSurface: energy.neutralInk,
      onSurfaceVariant: expressive.onSurfaceVariant,
      primary: energy.neutralInk,
      onPrimary: energy.canvas,
      primaryContainer: energy.neutralTonal,
      onPrimaryContainer: energy.neutralInk,
      secondaryContainer: energy.surfaceHigh,
      onSecondaryContainer: energy.neutralInk,
      error: expressive.error,
      outlineVariant: energy.outlineHairline,
      onOverlay: VENIRE_ENERGY_SURFACES.light.canvas,
      overlayScrim: "rgba(0,0,0,0.65)",
      overlayMask: "rgba(0,0,0,0.45)",
    };
  }

  return {
    isDark,
    isEnergy: false,
    surface: expressive.canvas,
    surfaceLow: expressive.surfaceLow,
    surfaceContainer: expressive.surfaceContainer,
    surfaceHigh: expressive.surfaceHigh,
    surfaceHighest: expressive.surfaceHighest,
    onSurface: expressive.onSurface,
    onSurfaceVariant: expressive.onSurfaceVariant,
    primary: expressive.primary,
    onPrimary: expressive.onPrimary,
    primaryContainer: expressive.primaryContainer,
    onPrimaryContainer: expressive.onPrimaryContainer,
    secondaryContainer: expressive.secondaryContainer,
    onSecondaryContainer: expressive.onSecondaryContainer,
    error: expressive.error,
    outlineVariant: expressive.borderHex,
    onOverlay: VENIRE_ENERGY_SURFACES.light.canvas,
    overlayScrim: "rgba(0,0,0,0.65)",
    overlayMask: "rgba(0,0,0,0.45)",
  };
}
