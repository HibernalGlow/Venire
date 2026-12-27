/**
 * Shared EnergyUI mathematical helpers, color utilities, and critically damped
 * spring curve evaluation (`VenireSpringCurve`) used across `energy/`, `chrome/`,
 * and `search_workspace/`.
 *
 * Grounded 1:1 in:
 * - `flutter/packages/venire_design_system/lib/src/energy/venire_energy_theme.dart`
 * - `flutter/packages/venire_design_system/lib/src/energy/widgets/energy_decorators.dart`
 * - `flutter/packages/venire_design_system/lib/src/expressive_motion.dart`
 */

/** Exact canonical 6-stop spectrum from `VenireEnergyTheme._canonicalSpectrum`. */
export const VENIRE_ENERGY_SPECTRUM: readonly string[] = [
  "#3186FF",
  "#A6B2FF",
  "#FF5E99",
  "#FFCA00",
  "#00B853",
  "#6CD4FF",
] as const;

/** Exact canonical `VenireEnergyTheme.haloColors` from `venire_energy_theme.dart`. */
export const VENIRE_ENERGY_HALO_DARK: readonly string[] = [
  "rgba(49,134,255,0.40)",   // #663186FF
  "rgba(166,178,255,0.32)",  // #52A6B2FF
  "rgba(255,94,153,0.30)",   // #4DFF5E99
] as const;

export const VENIRE_ENERGY_HALO_LIGHT: readonly string[] = [
  "rgba(156,196,255,0.80)",  // #CC9CC4FF
  "rgba(203,182,255,0.72)",  // #B8CBB6FF
  "rgba(247,184,228,0.70)",  // #B3F7B8E4
] as const;

/** Abramowitz & Stegun 7.1.26 approximation of erf(x), max error < 1.5e-7. */
export function erfApprox(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const y =
    1 -
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t -
      0.284496736) *
      t +
      0.254829592) *
      t) *
      Math.exp(-ax * ax);
  return sign * y;
}

/** Exact 1D Gaussian blur of a box of height `thickness` at offset `dy` from center. */
export function gaussianBoxAlpha(
  dy: number,
  thickness: number,
  sigma: number,
): number {
  const half = thickness * 0.5;
  const inv = 1 / (sigma * Math.SQRT2);
  return 0.5 * (erfApprox((dy + half) * inv) - erfApprox((dy - half) * inv));
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, alpha)).toFixed(4)})`;
}

/** Parse `rgba(r,g,b,a)` string and return a version with scaled alpha. */
export function scaleRgbaAlpha(rgba: string, scale: number): string {
  const m = rgba.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
  if (!m) return rgba;
  const r = Number(m[1]);
  const g = Number(m[2]);
  const b = Number(m[3]);
  const a = m[4] !== undefined ? Number(m[4]) : 1;
  return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, a * scale)).toFixed(4)})`;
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
      const c1 = -r2 / (r1 - r2);
      const c2 = r1 / (r1 - r2);
      return 1 - (c1 * Math.exp(r1 * sec) + c2 * Math.exp(r2 * sec));
    }
    const r = -damping / (2 * mass);
    const w = Math.sqrt(-disc) / (2 * mass);
    return (
      1 - Math.exp(r * sec) * (Math.cos(w * sec) - (r / w) * Math.sin(w * sec))
    );
  };

  const residual = 1 - evalX(seconds);
  return Math.max(0, Math.min(1, evalX(t * seconds) + residual * t));
}
