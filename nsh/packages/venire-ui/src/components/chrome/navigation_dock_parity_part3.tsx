/**
 * 1:1 Flutter -> NSH parity port (part 3: highlight & entries/layout helpers):
 * - `venire_navigation_highlight.dart` (`VenireNavigationHighlight`, `navigationDockHighlight`, `VenireNavigationSelection`)
 * - `venire_navigation_entries.dart` (`VenireNavigationEntryKind`, `VenireNavigationEntrySpec`,
 *   `VenireNavigationLayoutDraft`, `VenireNavigationLayout`, and all layout/mutation helpers)
 */

import { Canvas, View, type JSX } from "nsh";
import type { MaterialShape } from "nsh-m3";
import { materialShapePath } from "../icons/M3EShapes";
import { hexToRgba, lerpColorHex, type VenireEnergyAccentFamily } from "./chrome_tokens";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  VenireNavigationLayers,
  stableLayerSeed,
} from "./navigation_dock_parity_part2";

// ---------------------------------------------------------------------------
// 2. VenireNavigationHighlight (1:1 from `venire_navigation_highlight.dart`)
// ---------------------------------------------------------------------------

export interface VenireNavigationHighlightRect {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export class VenireNavigationHighlight {
  readonly layers: VenireNavigationLayers;
  readonly previous?: VenireNavigationLayers;
  readonly tint: string;
  readonly energy: boolean;
  readonly onSolid: boolean;
  readonly progress: number;
  readonly pulse: number;
  readonly strength: number;
  readonly radius: number;

  constructor(options: {
    readonly layers: VenireNavigationLayers;
    readonly tint: string;
    readonly energy: boolean;
    readonly previous?: VenireNavigationLayers;
    readonly progress?: number;
    readonly strength?: number;
    readonly onSolid?: boolean;
    readonly pulse?: number;
    readonly radius?: number;
  }) {
    this.layers = options.layers;
    this.previous = options.previous;
    this.tint = options.tint;
    this.energy = options.energy;
    this.onSolid = options.onSolid ?? false;
    this.progress = options.progress ?? 1;
    this.pulse = options.pulse ?? 0;
    this.strength = options.strength ?? 1;
    this.radius = options.radius ?? 999;
  }

  paint(ctx: any, size: { readonly width: number; readonly height: number }): void {
    this.paintIn(ctx, { left: 0, top: 0, width: size.width, height: size.height });
  }

  paintIn(ctx: any, rect: VenireNavigationHighlightRect): void {
    if (rect.width <= 0 || rect.height <= 0 || this.strength <= 0) return;
    const h = rect.height;
    const span = Math.min(rect.width, h * 2.1);
    const bend = this.energy ? 0.14 : 0.38;
    const startOverlap = (this.previous ?? this.layers).overlap ? 1.0 : 0.0;
    const overlap = startOverlap + ((this.layers.overlap ? 1.0 : 0.0) - startOverlap) * this.progress;
    const rearTint = this.onSolid ? this.tint : lerpColorHex(this.tint, "#FFFFFF", 0.26);
    const faceTint = this.onSolid ? (this.energy ? "#FFFFFF" : this.tint) : this.tint;
    const alpha = Math.max(0, Math.min(1, this.strength));
    const right = rect.left + rect.width;
    const backShape = this.previous && this.progress < 0.5 ? this.previous.back : this.layers.back;
    const frontShape = this.previous && this.progress < 0.5 ? this.previous.front : this.layers.front;

    const drawLayer = (
      shape: MaterialShape,
      color: string,
      opacity: number,
      x: number,
      y: number,
      w: number,
      hh: number,
      rot: number,
    ) => {
      ctx.save();
      ctx.translate(right - span * x, rect.top + h * y);
      ctx.rotate(rot);
      ctx.scale(w, hh);
      ctx.translate(-0.5, -0.5);
      ctx.fillStyle = hexToRgba(color, opacity * alpha);
      ctx.fill(materialShapePath(shape));
      ctx.restore();
    };

    ctx.save();
    ctx.beginPath();
    const r = Math.min(this.radius, rect.height / 2, rect.width / 2);
    ctx.roundRect(rect.left, rect.top, rect.width, rect.height, r);
    ctx.clip();
    drawLayer(
      backShape,
      lerpColorHex(faceTint, rearTint, overlap),
      (this.energy ? 0.25 : 0.21) - overlap * 0.09,
      0.24 + overlap * 0.14 + this.pulse * 0.08,
      0.73 - this.pulse * 0.12,
      span * 0.62,
      h * 1.06,
      -0.17 - this.pulse * bend,
    );
    if (overlap > 0) {
      drawLayer(
        frontShape,
        faceTint,
        (this.energy ? 0.21 : 0.18) * overlap,
        0.13 + this.pulse * 0.07,
        0.69 + this.pulse * 0.05,
        span * 0.54,
        h * 1.08,
        0.2 + this.pulse * bend,
      );
    }
    ctx.restore();
  }

  shouldRepaint(old: VenireNavigationHighlight): boolean {
    return (
      !this.layers.equals(old.layers) ||
      this.tint !== old.tint ||
      this.energy !== old.energy ||
      this.onSolid !== old.onSolid ||
      this.progress !== old.progress ||
      this.pulse !== old.pulse ||
      this.strength !== old.strength ||
      this.radius !== old.radius
    );
  }
}

export function navigationDockHighlight(options: {
  readonly layers: readonly (VenireNavigationLayers | null | undefined)[];
  readonly from: number | null;
  readonly to: number | null;
  readonly progress: number;
  readonly dragPosition: number | null;
  readonly tint: string;
  readonly energy: boolean;
  readonly pulse: number;
}): VenireNavigationHighlight | null {
  const { layers } = options;
  if (layers.length === 0) return null;
  let from = options.from;
  let to = options.to;
  let progress = options.progress;
  if (options.dragPosition !== null) {
    const p = Math.max(0, Math.min(layers.length - 1, options.dragPosition));
    from = Math.floor(p);
    to = Math.ceil(p);
    progress = p - from;
  }
  if (to === null || to < 0 || to >= layers.length) return null;
  const target = layers[to] ?? null;
  const source = from !== null && from >= 0 && from < layers.length ? (layers[from] ?? target) : target;
  if (!target && !source) return null;
  return new VenireNavigationHighlight({
    layers: (target ?? source)!,
    previous: source ?? undefined,
    tint: options.tint,
    energy: options.energy,
    onSolid: true,
    progress,
    pulse: options.pulse,
    strength: target === null ? 1 - progress : source === null ? progress : 1,
  });
}

export interface VenireNavigationSelectionProps {
  readonly layers: VenireNavigationLayers;
  readonly selected: boolean;
  readonly reduceMotion: boolean;
  readonly tint: string;
  readonly radius?: number;
  readonly child: JSX.Element;
}

export function VenireNavigationSelection(props: VenireNavigationSelectionProps) {
  const theme = useVenireExpressiveTheme();
  const strength = () => (props.selected ? 1 : 0);
  const pulse = () => (props.reduceMotion ? 0 : Math.sin(strength() * Math.PI));

  return (
    <View style={{ position: "relative", overflow: "hidden", borderRadius: props.radius ?? 999 }}>
      <Canvas
        style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
        draw={(ctx: any, sz: { width: number; height: number }) => {
          const painter = new VenireNavigationHighlight({
            layers: props.layers,
            tint: props.tint,
            energy: theme().isEnergy,
            strength: strength(),
            pulse: pulse(),
            radius: props.radius ?? 999,
          });
          painter.paint(ctx, sz);
        }}
      />
      {props.child}
    </View>
  );
}

// ---------------------------------------------------------------------------
// 3. VenireNavigationEntries & Layout helpers (1:1 from `venire_navigation_entries.dart`)
// ---------------------------------------------------------------------------

export enum VenireNavigationEntryKind {
  page = "page",
  action = "action",
}

export class VenireNavigationEntrySpec {
  readonly id: string;
  readonly label: string;
  readonly icon: JSX.Element;
  readonly selectedIcon?: JSX.Element;
  readonly glyph?: string;
  readonly tooltip?: string;
  readonly group?: string;
  readonly badgeText?: string;
  readonly defaultLayers?: VenireNavigationLayers;
  readonly energyFamily?: VenireEnergyAccentFamily;
  readonly kind: VenireNavigationEntryKind;

  constructor(options: {
    readonly id: string;
    readonly label: string;
    readonly icon: JSX.Element;
    readonly selectedIcon?: JSX.Element;
    readonly glyph?: string;
    readonly tooltip?: string;
    readonly group?: string;
    readonly badgeText?: string;
    readonly defaultLayers?: VenireNavigationLayers;
    readonly energyFamily?: VenireEnergyAccentFamily;
    readonly kind?: VenireNavigationEntryKind;
  }) {
    this.id = options.id;
    this.label = options.label;
    this.icon = options.icon;
    this.selectedIcon = options.selectedIcon;
    this.glyph = options.glyph;
    this.tooltip = options.tooltip;
    this.group = options.group;
    this.badgeText = options.badgeText;
    this.defaultLayers = options.defaultLayers;
    this.energyFamily = options.energyFamily;
    this.kind = options.kind ?? VenireNavigationEntryKind.page;
  }

  get isAction(): boolean {
    return this.kind === VenireNavigationEntryKind.action;
  }

  get isPage(): boolean {
    return this.kind === VenireNavigationEntryKind.page;
  }

  get effectiveTooltip(): string {
    return this.tooltip ?? this.label;
  }
}

export class VenireNavigationLayoutDraft {
  readonly main: readonly string[];
  readonly actions: readonly string[];
  readonly layers: Readonly<Record<string, VenireNavigationLayers>>;
  readonly layeredIcons: boolean;

  constructor(options: {
    readonly main: readonly string[];
    readonly actions: readonly string[];
    readonly layers?: Readonly<Record<string, VenireNavigationLayers>>;
    readonly layeredIcons?: boolean;
  }) {
    this.main = [...options.main];
    this.actions = [...options.actions];
    this.layers = options.layers ? { ...options.layers } : {};
    this.layeredIcons = options.layeredIcons ?? false;
  }

  copyWith(patch: {
    readonly main?: readonly string[];
    readonly actions?: readonly string[];
    readonly layers?: Readonly<Record<string, VenireNavigationLayers>>;
    readonly layeredIcons?: boolean;
  }): VenireNavigationLayoutDraft {
    return new VenireNavigationLayoutDraft({
      main: patch.main ?? this.main,
      actions: patch.actions ?? this.actions,
      layers: patch.layers ?? this.layers,
      layeredIcons: patch.layeredIcons ?? this.layeredIcons,
    });
  }

  equals(other: VenireNavigationLayoutDraft | null | undefined): boolean {
    if (!other) return false;
    if (this.layeredIcons !== other.layeredIcons) return false;
    if (this.main.length !== other.main.length || this.actions.length !== other.actions.length) return false;
    for (let i = 0; i < this.main.length; i++) if (this.main[i] !== other.main[i]) return false;
    for (let i = 0; i < this.actions.length; i++) if (this.actions[i] !== other.actions[i]) return false;
    const keysA = Object.keys(this.layers);
    const keysB = Object.keys(other.layers);
    if (keysA.length !== keysB.length) return false;
    return keysA.every((k) => this.layers[k]?.equals(other.layers[k]) ?? false);
  }

  hashCode(): number {
    const layerSig = Object.keys(this.layers)
      .sort()
      .map((k) => `${k}:${this.layers[k].hashCode()}`)
      .join(",");
    return stableLayerSeed(`${this.layeredIcons}|${this.main.join(",")}|${this.actions.join(",")}|${layerSig}`);
  }
}

export enum VenireNavigationLayout {
  sidebar = "sidebar",
  mobile = "mobile",
}

export const kDefaultNarrowNavigationWidth = 600.0;
export const kMinNarrowNavigationWidth = 320.0;
export const kMaxNarrowNavigationWidth = 1600.0;

export function clampNarrowNavigationWidth(width: number): number {
  return Math.max(kMinNarrowNavigationWidth, Math.min(kMaxNarrowNavigationWidth, width));
}

export function resolveVenireNavigationLayout(options: {
  readonly sidebarCapable: boolean;
  readonly width: number;
  readonly autoSwitchOnNarrow: boolean;
  readonly narrowWidth: number;
}): VenireNavigationLayout {
  if (!options.sidebarCapable) return VenireNavigationLayout.mobile;
  if (!options.autoSwitchOnNarrow) return VenireNavigationLayout.sidebar;
  return options.width < clampNarrowNavigationWidth(options.narrowWidth)
    ? VenireNavigationLayout.mobile
    : VenireNavigationLayout.sidebar;
}

export function resolveVenireMainEntryIds(options: {
  readonly stored: readonly string[];
  readonly allowed: readonly VenireNavigationEntrySpec[];
  readonly fallback: readonly string[];
}): string[] {
  const byId = new Map(options.allowed.map((spec) => [spec.id, spec]));
  const parsed: string[] = [];
  const seen = new Set<string>();
  for (const id of options.stored) {
    if (!byId.has(id) || seen.has(id)) continue;
    seen.add(id);
    parsed.push(id);
  }
  if (parsed.length === 0 || parsed.every((id) => byId.get(id)!.isAction)) {
    const fb: string[] = [];
    const fbSeen = new Set<string>();
    for (const id of options.fallback) {
      if (byId.has(id) && !fbSeen.has(id)) {
        fbSeen.add(id);
        fb.push(id);
      }
    }
    return fb.length > 0 ? fb : options.allowed.map((spec) => spec.id);
  }
  return parsed;
}

export function resolveVenireActionEntryIds(options: {
  readonly stored: readonly string[] | null;
  readonly allowed: readonly VenireNavigationEntrySpec[];
  readonly fallback: readonly string[];
}): string[] {
  const byId = new Map(options.allowed.map((spec) => [spec.id, spec]));
  const source = options.stored ?? options.fallback;
  const parsed: string[] = [];
  const seen = new Set<string>();
  for (const id of source) {
    const spec = byId.get(id);
    if (!spec || !spec.isAction || seen.has(id)) continue;
    seen.add(id);
    parsed.push(id);
  }
  return parsed;
}

export function dedupeVenireNavigationDraft(options: {
  readonly main: readonly string[];
  readonly actions: readonly string[];
}): VenireNavigationLayoutDraft {
  const mainSet = new Set(options.main);
  return new VenireNavigationLayoutDraft({
    main: Object.freeze([...options.main]),
    actions: Object.freeze(options.actions.filter((id) => !mainSet.has(id))),
  });
}

export function canRemoveVenireMainEntry(options: {
  readonly current: readonly string[];
  readonly id: string;
  readonly entriesById: Readonly<Record<string, VenireNavigationEntrySpec>>;
  readonly minPages?: number;
}): boolean {
  if (!options.current.includes(options.id)) return false;
  const minPages = options.minPages ?? 1;
  const spec = options.entriesById[options.id];
  if (spec && spec.isPage) {
    const pageCount = options.current.filter((item) => options.entriesById[item]?.isPage ?? true).length;
    if (pageCount <= minPages) return false;
  }
  return true;
}

export function toggleVenireMainEntry(options: {
  readonly current: readonly string[];
  readonly id: string;
  readonly entriesById: Readonly<Record<string, VenireNavigationEntrySpec>>;
  readonly minPages?: number;
}): string[] | null {
  if (!options.current.includes(options.id)) return [...options.current, options.id];
  if (!canRemoveVenireMainEntry(options)) return null;
  return options.current.filter((item) => item !== options.id);
}

export function toggleVenireActionEntry(current: readonly string[], id: string): string[] {
  return current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
}

export function reorderVenireEntries(
  current: readonly string[],
  oldIndex: number,
  newIndex: number,
): string[] {
  if (oldIndex < 0 || oldIndex >= current.length) return [...current];
  const clamped = Math.max(0, Math.min(current.length - 1, newIndex));
  if (oldIndex === clamped) return [...current];
  const next = [...current];
  const [item] = next.splice(oldIndex, 1);
  next.splice(clamped, 0, item);
  return next;
}

export function moveVenireActionBetweenSections(options: {
  readonly draft: VenireNavigationLayoutDraft;
  readonly id: string;
  readonly fromMain: boolean;
}): VenireNavigationLayoutDraft {
  const { draft, id, fromMain } = options;
  if (fromMain) {
    return draft.copyWith({
      main: draft.main.filter((item) => item !== id),
      actions: draft.actions.includes(id) ? draft.actions : [...draft.actions, id],
    });
  }
  return draft.copyWith({
    main: draft.main.includes(id) ? draft.main : [...draft.main, id],
    actions: draft.actions.filter((item) => item !== id),
  });
}
