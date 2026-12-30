/**
 * Flutter -> NSH 1:1 parity color helpers, geometry, and painter models for:
 * `flutter/packages/venire_settings_kit/lib/src/venire_settings_live_preview_painters.dart`
 */

export interface VenirePreviewColorSchemeLike {
  readonly isDark?: boolean;
  readonly brightness?: "light" | "dark";
  readonly primary: string;
  readonly secondary: string;
  readonly tertiary: string;
  readonly error?: string;
}

interface RgbColor {
  readonly r: number;
  readonly g: number;
  readonly b: number;
}

interface HslColor {
  readonly h: number;
  readonly s: number;
  readonly l: number;
}

function clampUnit(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function parseHexColor(hex: string): RgbColor | null {
  const clean = hex.trim().replace(/^#/, "");
  if (clean.length !== 6 && clean.length !== 8) return null;
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
  return { r, g, b };
}

function rgbToHex(rgb: RgbColor): string {
  const toByte = (n: number): string =>
    Math.round(clampUnit(n, 0, 255)).toString(16).padStart(2, "0").toUpperCase();
  return `#${toByte(rgb.r)}${toByte(rgb.g)}${toByte(rgb.b)}`;
}

function rgbToHsl(rgb: RgbColor): HslColor {
  const r = rgb.r / 255;
  const g = rgb.g / 255;
  const b = rgb.b / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return { h: (h * 60) % 360, s, l };
}

function hslToRgb(hsl: HslColor): RgbColor {
  const h = ((hsl.h % 360) + 360) % 360;
  const s = clampUnit(hsl.s, 0, 1);
  const l = clampUnit(hsl.l, 0, 1);
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let rp = 0;
  let gp = 0;
  let bp = 0;
  if (h < 60) [rp, gp, bp] = [c, x, 0];
  else if (h < 120) [rp, gp, bp] = [x, c, 0];
  else if (h < 180) [rp, gp, bp] = [0, c, x];
  else if (h < 240) [rp, gp, bp] = [0, x, c];
  else if (h < 300) [rp, gp, bp] = [x, 0, c];
  else [rp, gp, bp] = [c, 0, x];
  return { r: (rp + m) * 255, g: (gp + m) * 255, b: (bp + m) * 255 };
}

function lerpHex(a: string, b: string, t: number): string {
  const ra = parseHexColor(a);
  const rb = parseHexColor(b);
  if (!ra || !rb) return a;
  const f = clampUnit(t, 0, 1);
  return rgbToHex({
    r: ra.r + (rb.r - ra.r) * f,
    g: ra.g + (rb.g - ra.g) * f,
    b: ra.b + (rb.b - ra.b) * f,
  });
}

export function withColorAlpha(hex: string, alpha: number): string {
  const rgb = parseHexColor(hex);
  if (!rgb) return hex;
  return `rgba(${rgb.r},${rgb.g},${rgb.b},${clampUnit(alpha, 0, 1).toFixed(3)})`;
}

/** 基于当前主题 ColorScheme 派生 6 个和谐的 Expressive 透色基准。 */
export function venireExpressiveAccentPalette(
  scheme: VenirePreviewColorSchemeLike,
): readonly string[] {
  const isDark = scheme.brightness ? scheme.brightness === "dark" : Boolean(scheme.isDark);
  const primaryRgb = parseHexColor(scheme.primary) ?? { r: 79, g: 102, b: 67 };
  const primaryHsl = rgbToHsl(primaryRgb);

  const shift = (hueDelta: number, satFactor = 1.0): string => {
    const hue = (((primaryHsl.h + hueDelta) % 360) + 360) % 360;
    const sat = clampUnit(primaryHsl.s * satFactor, 0.42, 0.78);
    return rgbToHex(hslToRgb({ h: hue, s: sat, l: isDark ? 0.72 : 0.46 }));
  };

  const tooClose = (a: string, b: string): boolean => {
    const ra = parseHexColor(a);
    const rb = parseHexColor(b);
    if (!ra || !rb) return false;
    const ha = rgbToHsl(ra);
    const hb = rgbToHsl(rb);
    if (ha.s < 0.12 || hb.s < 0.12) return true;
    const diff = Math.abs(ha.h - hb.h);
    return (diff > 180 ? 360 - diff : diff) < 26;
  };

  const primary = scheme.primary;
  const tertiary = tooClose(scheme.tertiary, primary) ? shift(48) : scheme.tertiary;
  const peach = isDark ? "#F2B8A2" : "#D07A5B";
  const teal = shift(-72, 1.05);
  const secondary =
    tooClose(scheme.secondary, primary) || tooClose(scheme.secondary, tertiary)
      ? shift(155)
      : scheme.secondary;
  const errorColor = scheme.error ?? (isDark ? "#FFB4AB" : "#BA1A1A");
  return [primary, tertiary, peach, teal, secondary, lerpHex(errorColor, primary, 0.25)];
}

/** 估算背景色亮度并返回高对比度前景色。 */
export function venireContrastOn(bg: string): string {
  const rgb = parseHexColor(bg);
  if (!rgb) return "#FFFFFF";
  const lin = (c: number): number => {
    const n = c / 255;
    return n <= 0.03928 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4);
  };
  const lum = 0.2126 * lin(rgb.r) + 0.7152 * lin(rgb.g) + 0.0722 * lin(rgb.b);
  return (lum + 0.05) * (lum + 0.05) < 0.15 ? "#FFFFFF" : "#1A1C1E";
}

export interface PreviewOffset {
  readonly dx: number;
  readonly dy: number;
}

export interface PreviewSize {
  readonly width: number;
  readonly height: number;
}

export interface PreviewRect {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export interface VenirePreviewLeadInit {
  readonly id: string;
  readonly from: PreviewOffset;
  readonly to: PreviewOffset;
  readonly color: string;
  readonly isOrphan: boolean;
  readonly isVertical?: boolean;
  readonly railX?: number;
}

/** 实时预览引线几何端点与强调色。 */
export class VenirePreviewLead {
  readonly id: string;
  readonly from: PreviewOffset;
  readonly to: PreviewOffset;
  readonly color: string;
  readonly isOrphan: boolean;
  readonly isVertical: boolean;
  readonly railX?: number;

  constructor(init: VenirePreviewLeadInit) {
    this.id = init.id;
    this.from = init.from;
    this.to = init.to;
    this.color = init.color;
    this.isOrphan = init.isOrphan;
    this.isVertical = init.isVertical ?? false;
    this.railX = init.railX;
  }

  toSvgPath(): string {
    const f = (n: number): string => n.toFixed(2);
    if (this.railX !== undefined) {
      const x = this.railX;
      const dy = this.to.dy - this.from.dy;
      const dir = dy === 0 ? 0 : dy > 0 ? 1 : -1;
      const fromDx = this.from.dx - x;
      const toDx = this.to.dx - x;
      const fromSign = fromDx === 0 ? 0 : fromDx > 0 ? 1 : -1;
      const toSign = toDx === 0 ? 0 : toDx > 0 ? 1 : -1;
      const bend = Math.min(Math.abs(fromDx) / 2, Math.abs(toDx) / 2, Math.abs(dy) / 2, 5.0);
      return [
        `M ${f(this.from.dx)} ${f(this.from.dy)}`,
        `L ${f(x + fromSign * bend)} ${f(this.from.dy)}`,
        `L ${f(x)} ${f(this.from.dy + dir * bend)}`,
        `L ${f(x)} ${f(this.to.dy - dir * bend)}`,
        `L ${f(x + toSign * bend)} ${f(this.to.dy)}`,
        `L ${f(this.to.dx)} ${f(this.to.dy)}`,
      ].join(" ");
    }
    const halfDx = (this.to.dx - this.from.dx) / 2;
    const halfDy = (this.to.dy - this.from.dy) / 2;
    const ax = this.isVertical ? this.from.dx : this.from.dx + halfDx;
    const ay = this.isVertical ? this.from.dy + halfDy : this.from.dy;
    const bx = this.isVertical ? this.to.dx : this.to.dx - halfDx;
    const by = this.isVertical ? this.to.dy - halfDy : this.to.dy;
    return `M ${f(this.from.dx)} ${f(this.from.dy)} C ${f(ax)} ${f(ay)}, ${f(bx)} ${f(by)}, ${f(this.to.dx)} ${f(this.to.dy)}`;
  }

  path(): string {
    return this.toSvgPath();
  }

  equals(other: VenirePreviewLead | null | undefined): boolean {
    if (!other) return false;
    return (
      other.id === this.id &&
      other.from.dx === this.from.dx &&
      other.from.dy === this.from.dy &&
      other.to.dx === this.to.dx &&
      other.to.dy === this.to.dy &&
      other.color === this.color &&
      other.isOrphan === this.isOrphan &&
      other.isVertical === this.isVertical &&
      other.railX === this.railX
    );
  }
}

export interface VenireLeadRenderCommand {
  readonly id: string;
  readonly d: string;
  readonly strokeColor: string;
  readonly haloColor?: string;
  readonly strokeWidth: number;
  readonly haloWidth?: number;
  readonly dashArray?: string;
  readonly from: PreviewOffset;
  readonly fromRadius: number;
  readonly to: PreviewOffset;
  readonly toRadius: number;
}

/** 透色贝塞尔引线画笔。 */
export class VenirePreviewLeadPainter {
  readonly leads: readonly VenirePreviewLead[];
  readonly highlight: string | null;

  constructor(params: { readonly leads: readonly VenirePreviewLead[]; readonly highlight: string | null }) {
    this.leads = params.leads;
    this.highlight = params.highlight;
  }

  buildCommands(): VenireLeadRenderCommand[] {
    const hasHighlight = this.highlight !== null;
    return this.leads.map((l) => {
      const hi = l.id === this.highlight;
      return {
        id: l.id,
        d: l.toSvgPath(),
        strokeColor: withColorAlpha(l.color, hi ? 0.95 : hasHighlight ? 0.22 : 0.64),
        haloColor: l.isOrphan ? undefined : withColorAlpha(l.color, hi ? 0.2 : hasHighlight ? 0.04 : 0.1),
        strokeWidth: l.isOrphan ? (hi ? 2.2 : 1.5) : hi ? 2.5 : 1.75,
        haloWidth: l.isOrphan ? undefined : hi ? 5.5 : 3.8,
        dashArray: l.isOrphan ? "5 4" : undefined,
        from: l.from,
        fromRadius: hi ? 4.2 : 3.5,
        to: l.to,
        toRadius: hi ? 3.0 : 2.2,
      };
    });
  }

  shouldRepaint(old: VenirePreviewLeadPainter): boolean {
    if (old.highlight !== this.highlight || old.leads.length !== this.leads.length) return true;
    for (let i = 0; i < this.leads.length; i += 1) {
      if (!this.leads[i].equals(old.leads[i])) return true;
    }
    return false;
  }
}

/** 原地气泡防裁切定位代理。 */
export class VenirePreviewPopoverLayout {
  readonly anchor: PreviewRect;
  readonly gap: number;

  constructor(params: { readonly anchor: PreviewRect; readonly gap: number }) {
    this.anchor = params.anchor;
    this.gap = params.gap;
  }

  getConstraintsForChild(constraints: PreviewSize): PreviewSize {
    return { width: constraints.width, height: constraints.height };
  }

  getPositionForChild(size: PreviewSize, childSize: PreviewSize): PreviewOffset {
    const anchorBottom = this.anchor.top + this.anchor.height;
    const anchorCenterX = this.anchor.left + this.anchor.width / 2;
    const fitsBelow = anchorBottom + this.gap + childSize.height <= size.height;
    const fitsAbove = this.anchor.top - this.gap - childSize.height >= 0;
    const top = fitsBelow || !fitsAbove ? anchorBottom + this.gap : this.anchor.top - this.gap - childSize.height;
    const maxLeft = size.width - childSize.width - 8;
    const left = clampUnit(anchorCenterX - childSize.width / 2, 8, maxLeft < 8 ? 8 : maxLeft);
    return { dx: left, dy: top };
  }

  shouldRelayout(old: VenirePreviewPopoverLayout): boolean {
    return (
      old.gap !== this.gap ||
      old.anchor.left !== this.anchor.left ||
      old.anchor.top !== this.anchor.top ||
      old.anchor.width !== this.anchor.width ||
      old.anchor.height !== this.anchor.height
    );
  }
}

/** 预览锚点虚线命中框画笔。 */
export class VenirePreviewDashedBorderPainter {
  readonly color: string;
  readonly strokeWidth = 1.6;
  readonly dashArray = "4.5 3.5";
  readonly cornerRadius = 10;

  constructor(params: { readonly color: string }) {
    this.color = params.color;
  }

  toBorderStyle(): {
    borderWidth: number;
    borderStyle: "dashed";
    borderColor: string;
    borderRadius: number;
  } {
    return {
      borderWidth: this.strokeWidth,
      borderStyle: "dashed",
      borderColor: this.color,
      borderRadius: this.cornerRadius,
    };
  }

  shouldRepaint(old: VenirePreviewDashedBorderPainter): boolean {
    return old.color !== this.color;
  }
}
