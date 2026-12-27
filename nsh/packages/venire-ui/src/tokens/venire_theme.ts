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

/**
 * Canonical Material 3 Expressive (`calm_m3e`) surface & tonal accent tokens.
 * Shared across `sidebar/`, `chrome/`, `search_workspace/`, `bubbles/`, and `detail/`
 * to mirror Flutter's `ExpressiveThemePack` (`venire_theme.dart`).
 */
export const VENIRE_EXPRESSIVE_SURFACES = {
  dark: {
    canvas: '#131823',
    sidebarBg: '#161C29',
    surfaceLow: '#161C29',
    surfaceContainer: '#1B202E',
    surfaceHigh: '#232B3E',
    surfaceHighest: '#2C364D',
    outlineHairline: 'rgba(255,255,255,0.08)',
    borderHex: '#2C364D',
    onSurface: '#F1F5F9',
    onSurfaceVariant: '#A5B4CB',
    primary: '#68B5FF',
    onPrimary: '#0B1929',
    secondaryContainer: '#233A57',
    onSecondaryContainer: '#CDE5FF',
    error: '#FB7185',
  },
  light: {
    canvas: '#F6F9FD',
    sidebarBg: '#EFF4FB',
    surfaceLow: '#F6F9FD',
    surfaceContainer: '#FFFFFF',
    surfaceHigh: '#EDF3FA',
    surfaceHighest: '#E1EAF6',
    outlineHairline: 'rgba(15,23,42,0.08)',
    borderHex: '#D6E0EE',
    onSurface: '#1E293B',
    onSurfaceVariant: '#52627A',
    primary: '#2B8CEE',
    onPrimary: '#FFFFFF',
    secondaryContainer: '#D6E7FB',
    onSecondaryContainer: '#0B3C6F',
    error: '#E11D48',
  },
} as const;

