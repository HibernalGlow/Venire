/**
 * Canonical design tokens aligned with `/venire.DESIGN` (v0.3.0).
 * Used to override `nsh-ui` 0.2.x default neutral/shadcn theme tokens.
 */

export type VenireThemeMode = 'calm_m3e' | 'energy';

export interface VenireDesktopFeel {
  readonly hoverAlpha: number;
  readonly pressAlpha: number;
  readonly rippleEnabled: false;
  readonly hoverBounceEnabled: false;
  readonly bottomSheetDisallowed: true;
  readonly springOvershoot: false;
}

export const VENIRE_DESKTOP_FEEL: VenireDesktopFeel = {
  hoverAlpha: 0.08,
  pressAlpha: 0.12,
  rippleEnabled: false,
  hoverBounceEnabled: false,
  bottomSheetDisallowed: true,
  springOvershoot: false,
} as const;

export const VENIRE_CALM_SEEDS = {
  fuyunjian: '#4F6D7A',
  ptiloSage: '#5D7A44',
  energyBlue: '#3186FF',
} as const;

/**
 * Radical muted grayscale surfaces & neutral-ink resting controls for EnergyUI.
 * Energy light appears strictly on active AI touchpoints and recedes within 480ms.
 */
export const VENIRE_ENERGY_SURFACES = {
  dark: {
    canvas: '#000000',
    surfaceLow: '#0D0E10',
    surfaceContainer: '#151619',
    surfaceHigh: '#1E2024',
    outlineHairline: '#26292E',
    neutralInk: '#F2F3F5',
    neutralTonal: '#23262C',
  },
  light: {
    canvas: '#FFFFFF',
    surfaceLow: '#F7F8FA',
    surfaceContainer: '#F0F2F5',
    surfaceHigh: '#E7E9EE',
    outlineHairline: '#DFE2E8',
    neutralInk: '#181A1F',
    neutralTonal: '#E7E9EF',
  },
} as const;

export const VENIRE_ENERGY_HUE_PAIRS = {
  blue: { core: '#3186FF', shifted: '#5CC8FF', soft: '#A6B2FF' },
  red: { core: '#FF443B', shifted: '#FF5E99' },
  yellow: { core: '#FFCA00', shifted: '#FFC4F0' },
  green: { core: '#00B853', shifted: '#6CD4FF' },
} as const;
