/**
 * Shared EnergyUI tokens, 6-family 1+1=3 optical palettes, critically damped
 * spring math (`VenireSpringCurve`), and vector glyph drawing helpers for
 * `chrome/` atomic components.
 *
 * Grounded 1:1 in:
 * - `flutter/packages/venire_design_system/lib/src/energy/venire_energy_tokens.dart`
 * - `flutter/packages/venire_design_system/lib/src/energy/venire_energy_theme.dart`
 * - `flutter/packages/venire_design_system/lib/src/energy/widgets/energy_decorators.dart`
 * - `flutter/packages/venire_design_system/lib/src/expressive_motion.dart`
 */

import type { CanvasRenderingContext2D } from "nsh";

export type VenireEnergyAccentFamily =
  | "blue"
  | "red"
  | "yellow"
  | "green"
  | "violet"
  | "cyan";

export interface VenireEnergyFamilySpec {
  readonly basePlane: string;
  readonly topColor: string;
  readonly midColor: string;
  readonly highlightColor: string;
  readonly pillStartColor: string;
  readonly pillEndColor: string;
  readonly ignitionCore: string;
  readonly ignitionEdge: string;
  readonly ambientGlow: string;
  readonly iconAlignX: number;
  readonly iconAlignY: number;
}

/** Exact 1:1 hex values from `VenireEnergyAccentFamily` in `energy_decorators.dart`. */
export const VENIRE_ENERGY_FAMILIES: Readonly<
  Record<VenireEnergyAccentFamily, VenireEnergyFamilySpec>
> = {
  blue: {
    basePlane: "#B5DCFF",
    topColor: "#006AFF",
    midColor: "#3396FF",
    highlightColor: "#8EA8FF",
    pillStartColor: "#006AFF",
    pillEndColor: "#8EA8FF",
    ignitionCore: "#DCE2FF",
    ignitionEdge: "#8F9CFF",
    ambientGlow: "#2D82FF",
    iconAlignX: 0.0,
    iconAlignY: 0.12,
  },
  red: {
    basePlane: "#FFB8D8",
    topColor: "#FF1F3A",
    midColor: "#FF3E6C",
    highlightColor: "#FF68A8",
    pillStartColor: "#FF1F3A",
    pillEndColor: "#FF68A8",
    ignitionCore: "#FFB8E4",
    ignitionEdge: "#FF59A6",
    ambientGlow: "#FF3868",
    iconAlignX: 0.08,
    iconAlignY: 0.02,
  },
  yellow: {
    basePlane: "#FF9800",
    topColor: "#FFA800",
    midColor: "#FFC926",
    highlightColor: "#FFB8E6",
    pillStartColor: "#F58A00",
    pillEndColor: "#FF6E9C",
    ignitionCore: "#FFE8FA",
    ignitionEdge: "#FFA9E8",
    ambientGlow: "#FFB800",
    iconAlignX: 0.0,
    iconAlignY: -0.06,
  },
  green: {
    basePlane: "#00D676",
    topColor: "#00AD44",
    midColor: "#00C968",
    highlightColor: "#42E6D6",
    pillStartColor: "#00AD44",
    pillEndColor: "#42E6D6",
    ignitionCore: "#B8FCFF",
    ignitionEdge: "#4BE4FF",
    ambientGlow: "#00C86B",
    iconAlignX: 0.0,
    iconAlignY: 0.08,
  },
  violet: {
    basePlane: "#C5CEFF",
    topColor: "#5A5BFF",
    midColor: "#7B82FF",
    highlightColor: "#AAB8FF",
    pillStartColor: "#5A5BFF",
    pillEndColor: "#AAB8FF",
    ignitionCore: "#E6EAFF",
    ignitionEdge: "#99A6FF",
    ambientGlow: "#6E74FF",
    iconAlignX: 0.14,
    iconAlignY: 0.0,
  },
  cyan: {
    basePlane: "#B3F4FF",
    topColor: "#009CEB",
    midColor: "#2CC8FF",
    highlightColor: "#7AF2FF",
    pillStartColor: "#008AD8",
    pillEndColor: "#1EC8E8",
    ignitionCore: "#D8FBFF",
    ignitionEdge: "#56E4FF",
    ambientGlow: "#10B8FF",
    iconAlignX: -0.1,
    iconAlignY: 0.02,
  },
} as const;

/** Exact canonical 6-stop spectrum from `VenireEnergyTheme._canonicalSpectrum`. */
export const VENIRE_ENERGY_SPECTRUM: readonly string[] = [
  "#3186FF",
  "#A6B2FF",
  "#FF5E99",
  "#FFCA00",
  "#00B853",
  "#6CD4FF",
] as const;

export interface VenireChromePalette {
  readonly surface: string;
  readonly surfaceLow: string;
  readonly surfaceContainer: string;
  readonly surfaceContainerHigh: string;
  readonly surfaceContainerHighest: string;
  readonly secondaryContainer: string;
  readonly onSecondaryContainer: string;
  readonly onSurface: string;
  readonly onSurfaceVariant: string;
  readonly outline: string;
  readonly outlineVariant: string;
  readonly error: string;
}

export function resolveChromePalette(isDark: boolean): VenireChromePalette {
  return isDark
    ? {
        surface: "#000000",
        surfaceLow: "#0D0E10",
        surfaceContainer: "#151619",
        surfaceContainerHigh: "#1E2024",
        surfaceContainerHighest: "#282B30",
        secondaryContainer: "#282B30",
        onSecondaryContainer: "#F2F3F5",
        onSurface: "#F2F3F5",
        onSurfaceVariant: "#9A9EA6",
        outline: "#4B4F58",
        outlineVariant: "#26292E",
        error: "#FF5E57",
      }
    : {
        surface: "#FFFFFF",
        surfaceLow: "#F7F8FA",
        surfaceContainer: "#F0F2F5",
        surfaceContainerHigh: "#E7E9EE",
        surfaceContainerHighest: "#DDE0E7",
        secondaryContainer: "#DDE0E7",
        onSecondaryContainer: "#131518",
        onSurface: "#131518",
        onSurfaceVariant: "#5B606B",
        outline: "#7D838F",
        outlineVariant: "#DFE2E8",
        error: "#BA1A1A",
      };
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, alpha)).toFixed(4)})`;
}

export function lerpColorHex(a: string, b: string, t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const ca = a.replace("#", "");
  const cb = b.replace("#", "");
  const ar = parseInt(ca.slice(0, 2), 16);
  const ag = parseInt(ca.slice(2, 4), 16);
  const ab = parseInt(ca.slice(4, 6), 16);
  const br = parseInt(cb.slice(0, 2), 16);
  const bg = parseInt(cb.slice(2, 4), 16);
  const bb = parseInt(cb.slice(4, 6), 16);
  const r = Math.round(ar + (br - ar) * clamped);
  const g = Math.round(ag + (bg - ag) * clamped);
  const bl = Math.round(ab + (bb - ab) * clamped);
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${bl.toString(16).padStart(2, "0")}`;
}

/**
 * Closed-form critically/over-damped spring evaluation matching Flutter's
 * `VenireSpringCurve(SpringDescription(mass, stiffness, damping), seconds: 0.55)`.
 */
export function evaluateVenireSpringCurve(
  t: number,
  stiffness = 620.0,
  damping = 49.85,
  mass = 1.0,
  seconds = 0.55,
): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;

  const evalX = (sec: number): number => {
    const disc = damping * damping - 4 * mass * stiffness;
    if (disc >= 0) {
      const sqrtDisc = Math.sqrt(disc);
      const r1 = (-damping + sqrtDisc) / (2 * mass);
      const r2 = (-damping - sqrtDisc) / (2 * mass);
      if (Math.abs(r1 - r2) < 1e-6) {
        const r = -damping / (2 * mass);
        return 1 - (1 - r * sec) * Math.exp(r * sec);
      }
      const c1 = (-r2) / (r1 - r2);
      const c2 = r1 / (r1 - r2);
      return 1 - (c1 * Math.exp(r1 * sec) + c2 * Math.exp(r2 * sec));
    }
    const r = -damping / (2 * mass);
    const w = Math.sqrt(-disc) / (2 * mass);
    return 1 - Math.exp(r * sec) * (Math.cos(w * sec) - (r / w) * Math.sin(w * sec));
  };

  const residual = 1 - evalX(seconds);
  return Math.max(0, Math.min(1, evalX(t * seconds) + residual * t));
}

export type ChromeGlyphName =
  | "apps"
  | "sparkle"
  | "leaderboard"
  | "layers"
  | "search"
  | "refresh"
  | "settings"
  | "list"
  | "edit"
  | "more"
  | "heart"
  | "play";

/** Draw crisp vector glyph centered at `(cxCenter, cyCenter)` with given `iconSize`. */
export function drawChromeGlyph(
  cx: CanvasRenderingContext2D,
  name: ChromeGlyphName,
  cxCenter: number,
  cyCenter: number,
  iconSize: number,
  color: string,
  filled = false,
): void {
  const u = iconSize / 24;
  cx.save();
  cx.translate(cxCenter - iconSize / 2, cyCenter - iconSize / 2);
  cx.strokeStyle = color;
  cx.fillStyle = color;
  cx.lineWidth = 1.8 * u;
  cx.lineCap = "round";
  cx.lineJoin = "round";

  switch (name) {
    case "apps": {
      const coords = [6, 12, 18];
      const r = 1.9 * u;
      for (const y of coords) {
        for (const x of coords) {
          cx.beginPath();
          cx.arc(x * u, y * u, r, 0, Math.PI * 2);
          cx.fill();
        }
      }
      break;
    }
    case "sparkle": {
      cx.beginPath();
      cx.moveTo(10.5 * u, 4.5 * u);
      cx.quadraticCurveTo(10.5 * u, 11.5 * u, 17.5 * u, 11.5 * u);
      cx.quadraticCurveTo(10.5 * u, 11.5 * u, 10.5 * u, 18.5 * u);
      cx.quadraticCurveTo(10.5 * u, 11.5 * u, 3.5 * u, 11.5 * u);
      cx.quadraticCurveTo(10.5 * u, 11.5 * u, 10.5 * u, 4.5 * u);
      cx.closePath();
      if (filled) cx.fill();
      else cx.stroke();
      cx.beginPath();
      cx.moveTo(18 * u, 3.5 * u);
      cx.lineTo(18 * u, 7.5 * u);
      cx.moveTo(16 * u, 5.5 * u);
      cx.lineTo(20 * u, 5.5 * u);
      cx.stroke();
      break;
    }
    case "leaderboard": {
      cx.beginPath();
      cx.roundRect(4.5 * u, 10 * u, 4 * u, 9.5 * u, 1.2 * u);
      cx.roundRect(10 * u, 5 * u, 4 * u, 14.5 * u, 1.2 * u);
      cx.roundRect(15.5 * u, 13 * u, 4 * u, 6.5 * u, 1.2 * u);
      if (filled) cx.fill();
      else cx.stroke();
      break;
    }
    case "layers": {
      cx.beginPath();
      cx.moveTo(12 * u, 4.5 * u);
      cx.lineTo(19.5 * u, 8.5 * u);
      cx.lineTo(12 * u, 12.5 * u);
      cx.lineTo(4.5 * u, 8.5 * u);
      cx.closePath();
      if (filled) cx.fill();
      else cx.stroke();
      cx.beginPath();
      cx.moveTo(4.5 * u, 12.5 * u);
      cx.lineTo(12 * u, 16.5 * u);
      cx.lineTo(19.5 * u, 12.5 * u);
      cx.moveTo(4.5 * u, 16.2 * u);
      cx.lineTo(12 * u, 20.2 * u);
      cx.lineTo(19.5 * u, 16.2 * u);
      cx.stroke();
      break;
    }
    case "search": {
      cx.beginPath();
      cx.arc(10.8 * u, 10.8 * u, 6.0 * u, 0, Math.PI * 2);
      cx.stroke();
      cx.beginPath();
      cx.moveTo(15.3 * u, 15.3 * u);
      cx.lineTo(19.5 * u, 19.5 * u);
      cx.stroke();
      break;
    }
    case "refresh": {
      cx.beginPath();
      cx.arc(12 * u, 12 * u, 6.8 * u, -Math.PI * 0.78, Math.PI * 0.82);
      cx.stroke();
      cx.beginPath();
      cx.moveTo(15.8 * u, 4.4 * u);
      cx.lineTo(17.6 * u, 7.6 * u);
      cx.lineTo(14.0 * u, 7.8 * u);
      cx.stroke();
      break;
    }
    case "settings": {
      cx.beginPath();
      cx.arc(12 * u, 12 * u, 3.2 * u, 0, Math.PI * 2);
      cx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        cx.beginPath();
        cx.moveTo((12 + Math.cos(a) * 5.2) * u, (12 + Math.sin(a) * 5.2) * u);
        cx.lineTo((12 + Math.cos(a) * 8.2) * u, (12 + Math.sin(a) * 8.2) * u);
        cx.stroke();
      }
      break;
    }
    case "list": {
      for (const y of [7, 12, 17]) {
        cx.beginPath();
        cx.moveTo(5 * u, y * u);
        cx.lineTo(19 * u, y * u);
        cx.stroke();
      }
      break;
    }
    case "edit": {
      cx.beginPath();
      cx.moveTo(5 * u, 19 * u);
      cx.lineTo(8.5 * u, 18.2 * u);
      cx.lineTo(18.5 * u, 8.2 * u);
      cx.lineTo(15.8 * u, 5.5 * u);
      cx.lineTo(5.8 * u, 15.5 * u);
      cx.closePath();
      cx.stroke();
      break;
    }
    case "more": {
      for (const x of [6.5, 12, 17.5]) {
        cx.beginPath();
        cx.arc(x * u, 12 * u, 1.5 * u, 0, Math.PI * 2);
        cx.fill();
      }
      break;
    }
    case "heart": {
      cx.beginPath();
      cx.moveTo(12 * u, 19.2 * u);
      cx.bezierCurveTo(5.2 * u, 14.4 * u, 4.2 * u, 9.2 * u, 7.2 * u, 6.6 * u);
      cx.bezierCurveTo(9.2 * u, 4.9 * u, 11.4 * u, 6.2 * u, 12 * u, 7.8 * u);
      cx.bezierCurveTo(12.6 * u, 6.2 * u, 14.8 * u, 4.9 * u, 16.8 * u, 6.6 * u);
      cx.bezierCurveTo(19.8 * u, 9.2 * u, 18.8 * u, 14.4 * u, 12 * u, 19.2 * u);
      cx.closePath();
      if (filled) cx.fill();
      else cx.stroke();
      break;
    }
    case "play": {
      cx.beginPath();
      cx.moveTo(7.5 * u, 5.5 * u);
      cx.lineTo(18.5 * u, 12 * u);
      cx.lineTo(7.5 * u, 18.5 * u);
      cx.closePath();
      if (filled) cx.fill();
      else cx.stroke();
      break;
    }
  }
  cx.restore();
}
