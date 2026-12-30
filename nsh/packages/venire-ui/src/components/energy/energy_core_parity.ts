/**
 * 1:1 TypeScript parity port of Venire EnergyUI core state, shader bridge,
 * motion choreography, theme extension, and EnergyThemePack.
 * Sources: flutter/packages/venire_design_system/lib/src/energy/
 *   venire_energy_{state,shader_bridge,motion,theme,theme_pack}.dart
 */
import {
  hexToRgba, lerpColorHex, VENIRE_ENERGY_HALO_DARK,
  VENIRE_ENERGY_HALO_LIGHT, VENIRE_ENERGY_SPECTRUM,
} from "./energy_math";

export type EnergyBrightness = "dark" | "light";
export type EnergyColor = string;
export type VenirePalettePreset = "energy" | "expressive" | "dynamic";

const TOKENS = {
  darkSurface: "#000000", darkSurfaceLow: "#0D0E10", darkSurfaceContainer: "#151619", darkSurfaceContainerHigh: "#1E2024", darkSurfaceContainerHighest: "#282B30", darkOnSurface: "#F2F3F5", darkOnSurfaceVariant: "#9A9EA6", darkOutline: "#4B4F58", darkOutlineVariant: "#26292E",
  lightSurface: "#FFFFFF", lightSurfaceLow: "#F7F8FA", lightSurfaceContainer: "#F0F2F5", lightSurfaceContainerHigh: "#E7E9EE", lightSurfaceContainerHighest: "#DDE0E7", lightOnSurface: "#131518", lightOnSurfaceVariant: "#5B606B", lightOutline: "#7D838F", lightOutlineVariant: "#DFE2E8",
  blueBase: "#3186FF", blueHighlight: "#A6B2FF", redBase: "#FF443B", redHighlight: "#FF5E99", yellowBase: "#FFCA00", yellowHighlight: "#FFC4F0", greenBase: "#00B853", greenHighlight: "#6CD4FF",
  bluePairIgnitionCore: "#B5B0FF", bluePairIgnitionEdge: "#7B8EFF", recedeSettleMs: 480,
} as const;

function parseHexRgbUnit(hex: string): readonly [number, number, number] {
  const c = hex.replace("#", "");
  if (c.length < 6) return [0, 0, 0];
  return [
    parseInt(c.slice(0, 2), 16) / 255,
    parseInt(c.slice(2, 4), 16) / 255,
    parseInt(c.slice(4, 6), 16) / 255,
  ];
}

// 1. venire_energy_state.dart
export enum VenireEnergyState {
  idle = "idle", listening = "listening", thinking = "thinking",
  generating = "generating", completed = "completed", error = "error",
}

export enum VenireEnergyMode {
  utilityAmbient = "utilityAmbient",
  dialogueImmersive = "dialogueImmersive",
}

export enum VenireEnergyScene {
  spectrumShiftRibbon = "spectrumShiftRibbon",
  concentratedBlueHorizon = "concentratedBlueHorizon",
  radialVoiceBeacon = "radialVoiceBeacon",
  borealisNavyDome = "borealisNavyDome",
  thinkingMorphPolygons = "thinkingMorphPolygons",
  recededRest = "recededRest",
}

export interface VenireEnergyEventInit {
  state: VenireEnergyState;
  intensity?: number;
  progress?: number | null;
  targetRegionId?: string | null;
}

export class VenireEnergyEvent {
  readonly state: VenireEnergyState;
  readonly intensity: number;
  readonly progress: number | null;
  readonly targetRegionId: string | null;

  constructor(init: VenireEnergyEventInit) {
    this.state = init.state;
    this.intensity = init.intensity ?? 0.72;
    this.progress = init.progress ?? null;
    this.targetRegionId = init.targetRegionId ?? null;
  }

  get defaultScene(): VenireEnergyScene {
    switch (this.state) {
      case VenireEnergyState.idle:
      case VenireEnergyState.error:
        return VenireEnergyScene.concentratedBlueHorizon;
      case VenireEnergyState.listening:
        return VenireEnergyScene.radialVoiceBeacon;
      case VenireEnergyState.thinking:
        return VenireEnergyScene.thinkingMorphPolygons;
      case VenireEnergyState.generating:
        return VenireEnergyScene.spectrumShiftRibbon;
      case VenireEnergyState.completed:
        return VenireEnergyScene.recededRest;
    }
  }
}

// 2. venire_energy_shader_bridge.dart
export interface EnergyFragmentShader {
  setFloat(index: number, value: number): void;
  getFloats(): Float32Array;
}

export interface EnergyFragmentProgram {
  readonly asset: string;
  fragmentShader(): EnergyFragmentShader;
}

export type EnergyShaderLoader = (asset: string) => Promise<EnergyFragmentProgram | null>;

class DefaultEnergyFragmentShader implements EnergyFragmentShader {
  private readonly u: Float32Array;
  constructor(size = 16) { this.u = new Float32Array(size); }
  setFloat(index: number, value: number): void {
    if (index >= 0 && index < this.u.length) this.u[index] = value;
  }
  getFloats(): Float32Array { return new Float32Array(this.u); }
}

export function createEnergyFragmentProgram(
  asset: string,
  uniformCount = 16,
): EnergyFragmentProgram {
  return { asset, fragmentShader: () => new DefaultEnergyFragmentShader(uniformCount) };
}

export class VenireEnergyShaderBridge {
  static readonly I = new VenireEnergyShaderBridge();
  private static readonly _pkgPrefix = "packages/venire_design_system/";
  private static readonly _pkg = `${VenireEnergyShaderBridge._pkgPrefix}shaders/adapters/flutter`;
  private static readonly _assetMap: Partial<Record<VenireEnergyScene, string>> = {
    [VenireEnergyScene.spectrumShiftRibbon]: `${VenireEnergyShaderBridge._pkg}/energy_ribbon.frag`,
    [VenireEnergyScene.concentratedBlueHorizon]: `${VenireEnergyShaderBridge._pkg}/energy_ribbon.frag`,
    [VenireEnergyScene.radialVoiceBeacon]: `${VenireEnergyShaderBridge._pkg}/radial_voice_beacon.frag`,
    [VenireEnergyScene.borealisNavyDome]: `${VenireEnergyShaderBridge._pkg}/borealis_dome.frag`,
    [VenireEnergyScene.thinkingMorphPolygons]: `${VenireEnergyShaderBridge._pkg}/thinking_morph.frag`,
  };

  static readonly sweepAsset = `${VenireEnergyShaderBridge._pkg}/energy_sweep.frag`;
  static readonly dockPillAsset = `${VenireEnergyShaderBridge._pkg}/energy_dock_pill.frag`;
  static readonly dockAuraAsset = `${VenireEnergyShaderBridge._pkg}/energy_dock_aura.frag`;

  private readonly _programs = new Map<string, EnergyFragmentProgram>();
  private readonly _failedAssets = new Set<string>();
  private _warmedUp = false;
  private _warmingFuture: Promise<void> | null = null;
  private _loader: EnergyShaderLoader | null = null;

  private constructor() {}

  get isWarmedUp(): boolean { return this._warmedUp; }
  registerLoader(loader: EnergyShaderLoader): void { this._loader = loader; }
  registerProgram(asset: string, program: EnergyFragmentProgram): void {
    this._programs.set(asset, program);
    this._failedAssets.delete(asset);
  }

  warmUp(): Promise<void> {
    if (this._warmedUp) return Promise.resolve();
    return (this._warmingFuture ??= this._warmUpInternal());
  }

  private async _loadWithPackageFallback(asset: string): Promise<EnergyFragmentProgram | null> {
    const loader = this._loader;
    if (!loader) return null;
    try {
      const loaded = await loader(asset);
      if (loaded) return loaded;
    } catch { /* fallback without packages/<pkg>/ prefix */ }
    if (asset.startsWith(VenireEnergyShaderBridge._pkgPrefix)) {
      return await loader(asset.slice(VenireEnergyShaderBridge._pkgPrefix.length));
    }
    return null;
  }

  private async _warmUpInternal(): Promise<void> {
    const unique = new Set<string>(
      Object.values(VenireEnergyShaderBridge._assetMap).filter((v): v is string => !!v),
    );
    unique.add(VenireEnergyShaderBridge.sweepAsset);
    unique.add(VenireEnergyShaderBridge.dockPillAsset);
    unique.add(VenireEnergyShaderBridge.dockAuraAsset);
    for (const asset of unique) {
      if (this._programs.has(asset) || this._failedAssets.has(asset)) continue;
      try {
        const p = await this._loadWithPackageFallback(asset);
        if (p) this._programs.set(asset, p);
        else this._failedAssets.add(asset);
      } catch {
        this._failedAssets.add(asset);
      }
    }
    this._warmedUp = true;
    this._warmingFuture = null;
  }

  programFor(scene: VenireEnergyScene): EnergyFragmentProgram | null {
    const asset = VenireEnergyShaderBridge._assetMap[scene];
    return asset ? (this._programs.get(asset) ?? null) : null;
  }
  hasShaderFor(scene: VenireEnergyScene): boolean { return this.programFor(scene) !== null; }
  get sweepProgram(): EnergyFragmentProgram | null { return this._programs.get(VenireEnergyShaderBridge.sweepAsset) ?? null; }
  get dockPillProgram(): EnergyFragmentProgram | null { return this._programs.get(VenireEnergyShaderBridge.dockPillAsset) ?? null; }
  get dockAuraProgram(): EnergyFragmentProgram | null { return this._programs.get(VenireEnergyShaderBridge.dockAuraAsset) ?? null; }
}

// 3. venire_energy_motion.dart
export class Cubic {
  constructor(readonly a: number, readonly b: number, readonly c: number, readonly d: number) {}
  private static _eval(p1: number, p2: number, m: number): number {
    return 3 * p1 * (1 - m) * (1 - m) * m + 3 * p2 * (1 - m) * m * m + m * m * m;
  }
  transform(t: number): number {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let lo = 0, hi = 1;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) * 0.5;
      const est = Cubic._eval(this.a, this.c, mid);
      if (Math.abs(t - est) < 0.0005) return Cubic._eval(this.b, this.d, mid);
      if (est < t) lo = mid; else hi = mid;
    }
    return Cubic._eval(this.b, this.d, (lo + hi) * 0.5);
  }
}

export interface VenireEnergyAccentFamily {
  readonly topColor: EnergyColor;
  readonly midColor: EnergyColor;
  readonly highlightColor: EnergyColor;
  readonly onPillForeground: EnergyColor;
  readonly ambientGlow: EnergyColor;
  readonly ignitionCore: EnergyColor;
  readonly ignitionEdge: EnergyColor;
}

export const DEFAULT_ENERGY_ACCENT_FAMILY: VenireEnergyAccentFamily = {
  topColor: TOKENS.blueBase, midColor: "#5A9BFF", highlightColor: TOKENS.blueHighlight,
  onPillForeground: "#FFFFFF", ambientGlow: TOKENS.blueBase,
  ignitionCore: TOKENS.bluePairIgnitionCore, ignitionEdge: TOKENS.bluePairIgnitionEdge,
};

export const VenireEnergyMotion = {
  anticipationCurve: new Cubic(0.55, 0.085, 0.68, 0.53),
  ignitionCurve: new Cubic(0.34, 1.4, 0.64, 1.0),
  recedeCurve: new Cubic(0.05, 0.7, 0.1, 1.0),
  biolumCurve: new Cubic(0.2, 0.0, 0.0, 1.0),
  microIgnition: 180,
  haloBloom: 300,
  directionalSweep: 680,
  recedeSettle: TOKENS.recedeSettleMs,
} as const;

export interface VenireEnergySweepPainterInit {
  program: EnergyFragmentProgram;
  t: number; mode: number;
  core: EnergyColor; edge: EnergyColor;
  alpha?: number;
}

export class VenireEnergySweepPainter {
  readonly program: EnergyFragmentProgram;
  readonly t: number; readonly mode: number;
  readonly core: EnergyColor; readonly edge: EnergyColor; readonly alpha: number;

  constructor(init: VenireEnergySweepPainterInit) {
    this.program = init.program; this.t = init.t; this.mode = init.mode;
    this.core = init.core; this.edge = init.edge; this.alpha = init.alpha ?? 1.0;
  }

  buildUniforms(width: number, height: number): Float32Array {
    const [cr, cg, cb] = parseHexRgbUnit(this.core);
    const [er, eg, eb] = parseHexRgbUnit(this.edge);
    const s = this.program.fragmentShader();
    s.setFloat(0, width); s.setFloat(1, height); s.setFloat(2, this.t); s.setFloat(3, this.mode);
    s.setFloat(4, cr); s.setFloat(5, cg); s.setFloat(6, cb);
    s.setFloat(7, er); s.setFloat(8, eg); s.setFloat(9, eb);
    s.setFloat(10, this.alpha);
    return s.getFloats();
  }

  shouldRepaint(old: VenireEnergySweepPainter): boolean {
    return (
      old.t !== this.t || old.mode !== this.mode || old.core !== this.core ||
      old.edge !== this.edge || old.alpha !== this.alpha || old.program !== this.program
    );
  }
}

export interface VenireEnergyButtonProps {
  onPressed: (() => void) | null;
  label: string; icon?: string | null; height?: number;
  family?: VenireEnergyAccentFamily;
}

export class VenireEnergyButton {
  readonly onPressed: (() => void) | null;
  readonly label: string; readonly icon: string | null;
  readonly height: number; readonly family: VenireEnergyAccentFamily;

  constructor(props: VenireEnergyButtonProps) {
    this.onPressed = props.onPressed; this.label = props.label;
    this.icon = props.icon ?? null; this.height = props.height ?? 40;
    this.family = props.family ?? DEFAULT_ENERGY_ACCENT_FAMILY;
  }

  computeState(
    hovered: boolean, pressed: boolean, sweepT: number,
    energy: VenireEnergyTheme = VenireEnergyTheme.dark,
  ) {
    const enabled = this.onPressed !== null;
    const sweepActive = sweepT > 0 && sweepT < 1;
    const prog = VenireEnergyShaderBridge.I.sweepProgram;
    return {
      enabled,
      radius: pressed ? 14.0 : 999.0,
      scale: pressed ? 0.965 : hovered ? 1.015 : 1.0,
      height: this.height,
      foregroundColor: enabled ? this.family.onPillForeground : energy.onSurfaceVariant,
      gradientColors: enabled
        ? [this.family.topColor, this.family.midColor, this.family.highlightColor]
        : [energy.surfaceContainerHigh, energy.surfaceContainerHigh],
      gradientStops: enabled ? [0.0, 0.56, 1.0] : [0.0, 1.0],
      boxShadowColor: hovered && enabled ? hexToRgba(this.family.ambientGlow, 0.34) : null,
      sweepActive,
      sweepOffset: -0.4 + sweepT * 1.8,
      sweepPainter: sweepActive && prog
        ? new VenireEnergySweepPainter({
            program: prog, t: sweepT, mode: 0,
            core: this.family.ignitionCore, edge: this.family.ignitionEdge,
          })
        : null,
    };
  }
}

export interface VenireEnergyProgressBarProps {
  progress: number; height?: number; family?: VenireEnergyAccentFamily;
}

export class VenireEnergyProgressBar {
  readonly progress: number; readonly height: number;
  readonly family: VenireEnergyAccentFamily;

  constructor(props: VenireEnergyProgressBarProps) {
    this.progress = props.progress;
    this.height = props.height ?? 5.0;
    this.family = props.family ?? DEFAULT_ENERGY_ACCENT_FAMILY;
  }

  computeLayout(maxWidth: number, energy: VenireEnergyTheme = VenireEnergyTheme.dark) {
    const clamped = Math.max(0.0, Math.min(1.0, this.progress));
    const settled = clamped >= 0.995;
    const prog = VenireEnergyShaderBridge.I.sweepProgram;
    return {
      clamped, settled, height: this.height, width: maxWidth * clamped,
      trackColor: energy.surfaceContainerHigh,
      solidColor: settled ? TOKENS.greenBase : null,
      gradientStops: settled ? null : [0.0, 0.58, 0.88, 1.0],
      gradientColors: settled ? null : [
        this.family.topColor, this.family.midColor,
        this.family.highlightColor, this.family.ignitionCore,
      ],
      leadingEdgePainter: !settled && prog
        ? new VenireEnergySweepPainter({
            program: prog, t: 1.0, mode: 1,
            core: this.family.ignitionCore, edge: this.family.ignitionEdge, alpha: 0.9,
          })
        : null,
    };
  }
}

// 4. venire_energy_theme.dart
export interface VenireEnergyThemeFields {
  brightness: EnergyBrightness;
  seedColor: EnergyColor; primaryAccent: EnergyColor;
  primaryHighlight: EnergyColor; intersectionCore: EnergyColor;
  surface: EnergyColor; surfaceLow: EnergyColor;
  surfaceContainer: EnergyColor; surfaceContainerHigh: EnergyColor;
  surfaceContainerHighest: EnergyColor;
  onSurface: EnergyColor; onSurfaceVariant: EnergyColor;
  outline: EnergyColor; outlineVariant: EnergyColor;
  haloColors: readonly EnergyColor[]; spectrumColors: readonly EnergyColor[];
  blueGradient: readonly EnergyColor[]; redGradient: readonly EnergyColor[];
  yellowGradient: readonly EnergyColor[]; greenGradient: readonly EnergyColor[];
}

export class VenireEnergyTheme implements VenireEnergyThemeFields {
  readonly brightness!: EnergyBrightness;
  readonly seedColor!: EnergyColor; readonly primaryAccent!: EnergyColor;
  readonly primaryHighlight!: EnergyColor; readonly intersectionCore!: EnergyColor;
  readonly surface!: EnergyColor; readonly surfaceLow!: EnergyColor;
  readonly surfaceContainer!: EnergyColor; readonly surfaceContainerHigh!: EnergyColor;
  readonly surfaceContainerHighest!: EnergyColor;
  readonly onSurface!: EnergyColor; readonly onSurfaceVariant!: EnergyColor;
  readonly outline!: EnergyColor; readonly outlineVariant!: EnergyColor;
  readonly haloColors!: readonly EnergyColor[]; readonly spectrumColors!: readonly EnergyColor[];
  readonly blueGradient!: readonly EnergyColor[]; readonly redGradient!: readonly EnergyColor[];
  readonly yellowGradient!: readonly EnergyColor[]; readonly greenGradient!: readonly EnergyColor[];

  constructor(fields: VenireEnergyThemeFields) { Object.assign(this, fields); }

  static readonly dark = new VenireEnergyTheme({
    brightness: "dark", seedColor: TOKENS.blueBase, primaryAccent: TOKENS.blueBase,
    primaryHighlight: TOKENS.blueHighlight, intersectionCore: TOKENS.bluePairIgnitionCore,
    surface: TOKENS.darkSurface, surfaceLow: TOKENS.darkSurfaceLow,
    surfaceContainer: TOKENS.darkSurfaceContainer,
    surfaceContainerHigh: TOKENS.darkSurfaceContainerHigh,
    surfaceContainerHighest: TOKENS.darkSurfaceContainerHighest,
    onSurface: TOKENS.darkOnSurface, onSurfaceVariant: TOKENS.darkOnSurfaceVariant,
    outline: TOKENS.darkOutline, outlineVariant: TOKENS.darkOutlineVariant,
    haloColors: VENIRE_ENERGY_HALO_DARK, spectrumColors: VENIRE_ENERGY_SPECTRUM,
    blueGradient: [TOKENS.blueBase, TOKENS.blueHighlight],
    redGradient: [TOKENS.redBase, TOKENS.redHighlight],
    yellowGradient: [TOKENS.yellowBase, TOKENS.yellowHighlight],
    greenGradient: [TOKENS.greenBase, TOKENS.greenHighlight],
  });

  static readonly light = new VenireEnergyTheme({
    brightness: "light", seedColor: TOKENS.blueBase, primaryAccent: TOKENS.blueBase,
    primaryHighlight: TOKENS.blueHighlight, intersectionCore: TOKENS.bluePairIgnitionCore,
    surface: TOKENS.lightSurface, surfaceLow: TOKENS.lightSurfaceLow,
    surfaceContainer: TOKENS.lightSurfaceContainer,
    surfaceContainerHigh: TOKENS.lightSurfaceContainerHigh,
    surfaceContainerHighest: TOKENS.lightSurfaceContainerHighest,
    onSurface: TOKENS.lightOnSurface, onSurfaceVariant: TOKENS.lightOnSurfaceVariant,
    outline: TOKENS.lightOutline, outlineVariant: TOKENS.lightOutlineVariant,
    haloColors: VENIRE_ENERGY_HALO_LIGHT, spectrumColors: VENIRE_ENERGY_SPECTRUM,
    blueGradient: [TOKENS.blueBase, TOKENS.blueHighlight],
    redGradient: [TOKENS.redBase, TOKENS.redHighlight],
    yellowGradient: [TOKENS.yellowBase, TOKENS.yellowHighlight],
    greenGradient: [TOKENS.greenBase, TOKENS.greenHighlight],
  });

  static fromSeed(opts: { brightness: EnergyBrightness; seedColor?: EnergyColor }): VenireEnergyTheme {
    return opts.brightness === "dark" ? VenireEnergyTheme.dark : VenireEnergyTheme.light;
  }

  static buildThemeData(opts: {
    brightness: EnergyBrightness; seedColor?: EnergyColor; amoledBlack?: boolean;
  }): EnergyThemeData {
    return new EnergyThemePack().buildTheme({
      brightness: opts.brightness, amoledBlack: opts.amoledBlack ?? false,
    });
  }

  copyWith(patch: Partial<VenireEnergyThemeFields>): VenireEnergyTheme {
    return new VenireEnergyTheme({ ...this, ...patch });
  }

  lerp(other: VenireEnergyTheme | null, t: number): VenireEnergyTheme {
    if (!other) return this;
    const l = (a: string, b: string) => lerpColorHex(a, b, t);
    return new VenireEnergyTheme({
      brightness: t < 0.5 ? this.brightness : other.brightness,
      seedColor: l(this.seedColor, other.seedColor),
      primaryAccent: l(this.primaryAccent, other.primaryAccent),
      primaryHighlight: l(this.primaryHighlight, other.primaryHighlight),
      intersectionCore: l(this.intersectionCore, other.intersectionCore),
      surface: l(this.surface, other.surface),
      surfaceLow: l(this.surfaceLow, other.surfaceLow),
      surfaceContainer: l(this.surfaceContainer, other.surfaceContainer),
      surfaceContainerHigh: l(this.surfaceContainerHigh, other.surfaceContainerHigh),
      surfaceContainerHighest: l(this.surfaceContainerHighest, other.surfaceContainerHighest),
      onSurface: l(this.onSurface, other.onSurface),
      onSurfaceVariant: l(this.onSurfaceVariant, other.onSurfaceVariant),
      outline: l(this.outline, other.outline),
      outlineVariant: l(this.outlineVariant, other.outlineVariant),
      haloColors: t < 0.5 ? this.haloColors : other.haloColors,
      spectrumColors: t < 0.5 ? this.spectrumColors : other.spectrumColors,
      blueGradient: t < 0.5 ? this.blueGradient : other.blueGradient,
      redGradient: t < 0.5 ? this.redGradient : other.redGradient,
      yellowGradient: t < 0.5 ? this.yellowGradient : other.yellowGradient,
      greenGradient: t < 0.5 ? this.greenGradient : other.greenGradient,
    });
  }
}

export const VenireEnergyContextX = {
  venireEnergy(theme?: EnergyThemeData | null): VenireEnergyTheme {
    if (theme?.extensions.venireEnergy) return theme.extensions.venireEnergy;
    return theme?.brightness === "light" ? VenireEnergyTheme.light : VenireEnergyTheme.dark;
  },
  isVenireEnergyTheme(theme?: EnergyThemeData | null): boolean {
    return theme?.extensions.venireEnergy !== undefined;
  },
} as const;

// 5. venire_energy_theme_pack.dart
export interface EnergyColorScheme {
  brightness: EnergyBrightness;
  primary: EnergyColor; onPrimary: EnergyColor;
  primaryContainer: EnergyColor; onPrimaryContainer: EnergyColor;
  secondary: EnergyColor; onSecondary: EnergyColor;
  secondaryContainer: EnergyColor; onSecondaryContainer: EnergyColor;
  tertiary: EnergyColor; onTertiary: EnergyColor;
  tertiaryContainer: EnergyColor; onTertiaryContainer: EnergyColor;
  surface: EnergyColor; surfaceDim: EnergyColor; surfaceBright: EnergyColor;
  surfaceContainerLowest: EnergyColor; surfaceContainerLow: EnergyColor;
  surfaceContainer: EnergyColor; surfaceContainerHigh: EnergyColor;
  surfaceContainerHighest: EnergyColor; surfaceTint: EnergyColor;
  onSurface: EnergyColor; onSurfaceVariant: EnergyColor;
  outline: EnergyColor; outlineVariant: EnergyColor;
  inverseSurface: EnergyColor; onInverseSurface: EnergyColor;
}

export interface EnergyThemeData {
  brightness: EnergyBrightness;
  scaffoldBackgroundColor: EnergyColor;
  canvasColor: EnergyColor;
  colorScheme: EnergyColorScheme;
  activeNeutralBorderColor: EnergyColor;
  focusedBorderColor: EnergyColor;
  pillFieldColor: EnergyColor;
  selectionColor: EnergyColor;
  extensions: { venireEnergy: VenireEnergyTheme; venireDesignTokens: "energy" };
}

export interface VenireThemePack {
  readonly id: string;
  readonly displayName: string;
  readonly description: string;
  buildTheme(opts: {
    brightness: EnergyBrightness; preset?: VenirePalettePreset;
    customSeedColor?: EnergyColor; amoledBlack?: boolean; systemScheme?: EnergyColorScheme;
  }): EnergyThemeData;
}

export class EnergyThemePack implements VenireThemePack {
  static readonly packId = "venire_energy";
  get id(): string { return EnergyThemePack.packId; }
  get displayName(): string { return "Venire EnergyUI"; }
  get description(): string {
    return "Canonical muted grayscale M3E chrome with neutral-ink controls and Energy optics";
  }

  buildTheme(opts: {
    brightness: EnergyBrightness; preset?: VenirePalettePreset;
    customSeedColor?: EnergyColor; amoledBlack?: boolean; systemScheme?: EnergyColorScheme;
  }): EnergyThemeData {
    const isDark = opts.brightness === "dark";
    const e = isDark ? VenireEnergyTheme.dark : VenireEnergyTheme.light;
    const primaryInk = isDark ? "#F2F3F5" : "#181A1F";
    const onPrimaryInk = isDark ? "#0D0E10" : "#FFFFFF";
    const opticalFocusAccent = isDark ? "#8AAEFF" : "#2B6BE6";
    const colorScheme: EnergyColorScheme = {
      brightness: opts.brightness,
      primary: primaryInk, onPrimary: onPrimaryInk,
      primaryContainer: isDark ? "#23262C" : "#E7E9EF",
      onPrimaryContainer: isDark ? "#F5F6F8" : "#131518",
      secondary: isDark ? "#B5BAC4" : "#4D525D",
      onSecondary: isDark ? "#131518" : "#FFFFFF",
      secondaryContainer: isDark ? "#1D1F24" : "#ECEEF3",
      onSecondaryContainer: e.onSurface,
      tertiary: opticalFocusAccent,
      onTertiary: isDark ? "#0E1526" : "#FFFFFF",
      tertiaryContainer: isDark ? "#202430" : "#EAEFF9",
      onTertiaryContainer: isDark ? "#D7E2FF" : "#1D3566",
      surface: opts.amoledBlack && isDark ? "#000000" : e.surface,
      surfaceDim: isDark ? "#000000" : "#E7E9EE",
      surfaceBright: isDark ? "#282B30" : "#FFFFFF",
      surfaceContainerLowest: e.surface,
      surfaceContainerLow: e.surfaceLow,
      surfaceContainer: e.surfaceContainer,
      surfaceContainerHigh: e.surfaceContainerHigh,
      surfaceContainerHighest: e.surfaceContainerHighest,
      surfaceTint: "transparent",
      onSurface: e.onSurface, onSurfaceVariant: e.onSurfaceVariant,
      outline: e.outline, outlineVariant: e.outlineVariant,
      inverseSurface: isDark ? "#F2F3F5" : "#151619",
      onInverseSurface: isDark ? "#131518" : "#F2F3F5",
    };
    return {
      brightness: opts.brightness,
      scaffoldBackgroundColor: colorScheme.surface,
      canvasColor: colorScheme.surface,
      colorScheme,
      activeNeutralBorderColor: isDark ? "#454954" : "#B8BECB",
      focusedBorderColor: opticalFocusAccent,
      pillFieldColor: isDark ? "#121419" : "#FFFFFF",
      selectionColor: hexToRgba(opticalFocusAccent, 0.22),
      extensions: { venireEnergy: e, venireDesignTokens: "energy" },
    };
  }
}
