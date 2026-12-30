/**
 * Flutter -> NSH 1:1 parity for:
 * - `notify/venire_notify_gateway.dart`
 * - `context_menu/venire_context_menu_model.dart`
 */
import { CalmToast, CalmTone, type VoidCallback } from "./calm_feedback";

// ---------------------------------------------------------------------------
// notify/venire_notify_gateway.dart
// ---------------------------------------------------------------------------

export enum VenireNotifyPolicy {
  actionFeedback = "actionFeedback",
  ambient = "ambient",
  selfManaged = "selfManaged",
}

export class VenireNotifyTopic {
  readonly id: string;
  readonly policy: VenireNotifyPolicy;
  readonly throttleMs: number | null;
  constructor(init: { id: string; policy?: VenireNotifyPolicy; throttleMs?: number | null }) {
    this.id = init.id;
    this.policy = init.policy ?? VenireNotifyPolicy.ambient;
    this.throttleMs = init.throttleMs ?? null;
  }
  static readonly action = new VenireNotifyTopic({ id: "action", policy: VenireNotifyPolicy.actionFeedback, throttleMs: 2000 });
  equals(other: unknown): boolean { return other instanceof VenireNotifyTopic && other.id === this.id; }
}

export class VenireNotifyEvent {
  readonly topic: VenireNotifyTopic;
  readonly title: string;
  readonly message?: string;
  readonly tone: CalmTone;
  readonly actionLabel?: string;
  readonly onAction?: VoidCallback;
  readonly durationMs?: number;
  readonly userInitiated: boolean;
  readonly merged: number;
  constructor(init: {
    topic: VenireNotifyTopic; title: string; message?: string; tone?: CalmTone;
    actionLabel?: string; onAction?: VoidCallback; durationMs?: number; userInitiated?: boolean; merged?: number;
  }) {
    this.topic = init.topic; this.title = init.title; this.message = init.message;
    this.tone = init.tone ?? CalmTone.info; this.actionLabel = init.actionLabel;
    this.onAction = init.onAction; this.durationMs = init.durationMs;
    this.userInitiated = init.userInitiated ?? false; this.merged = init.merged ?? 0;
  }
  get dedupKey(): string { return `${this.topic.id}|${this.title}|${this.message ?? ""}`; }
  withMerged(count: number): VenireNotifyEvent {
    return new VenireNotifyEvent({
      topic: this.topic, title: this.title, message: this.message, tone: this.tone,
      actionLabel: this.actionLabel, onAction: this.onAction, durationMs: this.durationMs,
      userInitiated: this.userInitiated, merged: count,
    });
  }
}

export type VenireNotifyRenderer = (event: VenireNotifyEvent) => void;
export type VenireNotifyAllows = (topic: VenireNotifyTopic) => boolean;

/** 应用内提示唯一判定口：门禁 -> 节流 -> 渲染（提取自 Rossi `NotifyGateway`）。 */
export class VenireNotifyGateway {
  static readonly instance = new VenireNotifyGateway();
  private _allowsAmbient: VenireNotifyAllows;
  private readonly _now: () => number;
  private _renderer: VenireNotifyRenderer;
  mergedSuffix?: (count: number) => string;
  private readonly _lastShownAt = new Map<string, number>();
  private readonly _suppressed = new Map<string, number>();

  constructor(init?: { allows?: VenireNotifyAllows; clock?: () => number; renderer?: VenireNotifyRenderer; mergedSuffix?: (count: number) => string; }) {
    this._allowsAmbient = init?.allows ?? (() => true);
    this._now = init?.clock ?? Date.now;
    this._renderer = init?.renderer ?? ((event) => this._renderOnCalmToast(event));
    this.mergedSuffix = init?.mergedSuffix;
  }
  configure(options: { allows?: VenireNotifyAllows }): void { if (options.allows) this._allowsAmbient = options.allows; }
  attach(renderer: VenireNotifyRenderer | null): void { this._renderer = renderer ?? ((event) => this._renderOnCalmToast(event)); }
  submit(event: VenireNotifyEvent): boolean {
    if (event.title.trim().length === 0 || !this._allows(event)) return false;
    const admitted = this._admit(event);
    if (!admitted) return false;
    this._renderer(admitted);
    return true;
  }
  resetForTest(): void {
    this._lastShownAt.clear(); this._suppressed.clear();
    this._renderer = (event) => this._renderOnCalmToast(event);
    this._allowsAmbient = () => true;
  }
  private _allows(event: VenireNotifyEvent): boolean {
    if (event.userInitiated) return true;
    if (event.topic.policy === VenireNotifyPolicy.actionFeedback || event.topic.policy === VenireNotifyPolicy.selfManaged) return true;
    return this._allowsAmbient(event.topic);
  }
  private _admit(event: VenireNotifyEvent): VenireNotifyEvent | null {
    const windowMs = event.topic.throttleMs;
    if (windowMs == null || windowMs <= 0) return event;
    const key = event.dedupKey, last = this._lastShownAt.get(key), now = this._now();
    if (last !== undefined && now - last < windowMs) { this._suppressed.set(key, (this._suppressed.get(key) ?? 0) + 1); return null; }
    this._lastShownAt.set(key, now);
    const merged = this._suppressed.get(key) ?? 0;
    this._suppressed.delete(key);
    return merged === 0 ? event : event.withMerged(merged);
  }
  private _renderOnCalmToast(event: VenireNotifyEvent): void {
    const suffix = event.merged > 0 ? this.mergedSuffix?.(event.merged) : undefined;
    const description = [event.message ?? "", suffix ?? ""].filter((s) => s.length > 0).join("");
    CalmToast.show({
      title: event.title, description: description.length > 0 ? description : undefined,
      tone: event.tone, actionLabel: event.actionLabel, onAction: event.onAction, durationMs: event.durationMs ?? 4000,
    });
  }
}

// ---------------------------------------------------------------------------
// context_menu/venire_context_menu_model.dart
// ---------------------------------------------------------------------------

export const kVenireContextMenuMaxStripItems = 6;
export enum VenireContextMenuVisibility { normal = "normal", collapsed = "collapsed", hidden = "hidden" }
export function parseVenireContextMenuVisibility(raw: unknown): VenireContextMenuVisibility {
  if (raw === VenireContextMenuVisibility.collapsed) return VenireContextMenuVisibility.collapsed;
  if (raw === VenireContextMenuVisibility.hidden) return VenireContextMenuVisibility.hidden;
  return VenireContextMenuVisibility.normal;
}
export enum VenireContextMenuPin { none = "none", top = "top", bottom = "bottom" }
export function parseVenireContextMenuPin(raw: unknown): VenireContextMenuPin {
  if (raw === VenireContextMenuPin.top) return VenireContextMenuPin.top;
  if (raw === VenireContextMenuPin.bottom) return VenireContextMenuPin.bottom;
  return VenireContextMenuPin.none;
}
export enum VenireContextMenuBucket { top = "top", list = "list", collapsed = "collapsed", bottom = "bottom", hidden = "hidden" }

export class VenireContextMenuCapabilities {
  readonly canPin: boolean; readonly canCollapse: boolean; readonly canHide: boolean; readonly canIconOnly: boolean;
  constructor(init?: { canPin?: boolean; canCollapse?: boolean; canHide?: boolean; canIconOnly?: boolean }) {
    this.canPin = init?.canPin ?? true; this.canCollapse = init?.canCollapse ?? true;
    this.canHide = init?.canHide ?? true; this.canIconOnly = init?.canIconOnly ?? true;
  }
  static readonly structural = new VenireContextMenuCapabilities({ canPin: false, canCollapse: false, canHide: false, canIconOnly: false });
}

export class VenireContextMenuEntry {
  readonly id: string; readonly group: number; readonly enabled: boolean; readonly danger: boolean;
  readonly available: boolean; readonly persistent: boolean; readonly defaultPin: VenireContextMenuPin;
  readonly defaultIconOnly: boolean; readonly capabilities: VenireContextMenuCapabilities;
  constructor(init: {
    id: string; group?: number; enabled?: boolean; danger?: boolean; available?: boolean;
    persistent?: boolean; defaultPin?: VenireContextMenuPin; defaultIconOnly?: boolean; capabilities?: VenireContextMenuCapabilities;
  }) {
    if (init.id.length === 0) throw new Error("VenireContextMenuEntry id must not be empty");
    this.id = init.id; this.group = init.group ?? 0; this.enabled = init.enabled ?? true;
    this.danger = init.danger ?? false; this.available = init.available ?? true;
    this.persistent = init.persistent ?? true; this.defaultPin = init.defaultPin ?? VenireContextMenuPin.none;
    this.defaultIconOnly = init.defaultIconOnly ?? false; this.capabilities = init.capabilities ?? new VenireContextMenuCapabilities();
  }
}

export class VenireContextMenuDefinition {
  readonly scope: string; readonly entries: readonly VenireContextMenuEntry[]; readonly supportsIconStrip: boolean;
  constructor(init: { scope: string; entries: readonly VenireContextMenuEntry[]; supportsIconStrip?: boolean }) {
    this.scope = init.scope; this.entries = init.entries; this.supportsIconStrip = init.supportsIconStrip ?? true;
  }
  entryById(id: string): VenireContextMenuEntry | null {
    for (const entry of this.entries) if (entry.id === id) return entry;
    return null;
  }
  get orderableEntries(): readonly VenireContextMenuEntry[] { return this.entries.filter((e) => e.persistent); }
}

export class VenireContextMenuOverride {
  readonly visibility: VenireContextMenuVisibility; readonly pin: VenireContextMenuPin | null; readonly iconOnly: boolean | null;
  constructor(init?: { visibility?: VenireContextMenuVisibility; pin?: VenireContextMenuPin | null; iconOnly?: boolean | null }) {
    this.visibility = init?.visibility ?? VenireContextMenuVisibility.normal;
    this.pin = init?.pin ?? null; this.iconOnly = init?.iconOnly ?? null;
  }
  get isDefault(): boolean { return this.visibility === VenireContextMenuVisibility.normal && this.pin === null && this.iconOnly === null; }
  copyWith(patch: { visibility?: VenireContextMenuVisibility; pin?: VenireContextMenuPin | null; iconOnly?: boolean | null }): VenireContextMenuOverride {
    return new VenireContextMenuOverride({
      visibility: patch.visibility ?? this.visibility,
      pin: patch.pin !== undefined ? patch.pin : this.pin,
      iconOnly: patch.iconOnly !== undefined ? patch.iconOnly : this.iconOnly,
    });
  }
  static fromJson(json: Record<string, unknown>): VenireContextMenuOverride {
    return new VenireContextMenuOverride({
      visibility: parseVenireContextMenuVisibility(json.visibility),
      pin: json.pin == null ? null : parseVenireContextMenuPin(json.pin),
      iconOnly: typeof json.iconOnly === "boolean" ? json.iconOnly : null,
    });
  }
  toJson(): Record<string, unknown> {
    const out: Record<string, unknown> = { visibility: this.visibility };
    if (this.pin !== null) out.pin = this.pin;
    if (this.iconOnly !== null) out.iconOnly = this.iconOnly;
    return out;
  }
}

export class VenireContextMenuLayout {
  readonly order: readonly string[]; readonly overrides: Readonly<Record<string, VenireContextMenuOverride>>;
  constructor(init?: { order?: readonly string[]; overrides?: Readonly<Record<string, VenireContextMenuOverride>> }) {
    this.order = init?.order ?? []; this.overrides = init?.overrides ?? {};
  }
  get isPristine(): boolean { return this.order.length === 0 && Object.keys(this.overrides).length === 0; }
  static fromJson(raw: unknown): VenireContextMenuLayout {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return new VenireContextMenuLayout();
    const record = raw as Record<string, unknown>;
    const order: string[] = [];
    if (Array.isArray(record.order)) {
      for (const item of record.order) {
        if (typeof item !== "string") continue;
        const id = item.trim();
        if (id.length > 0 && !order.includes(id)) order.push(id);
      }
    }
    const overrides: Record<string, VenireContextMenuOverride> = {};
    if (record.overrides && typeof record.overrides === "object" && !Array.isArray(record.overrides)) {
      for (const [k, v] of Object.entries(record.overrides as Record<string, unknown>)) {
        if (!v || typeof v !== "object" || Array.isArray(v)) continue;
        const parsed = VenireContextMenuOverride.fromJson(v as Record<string, unknown>);
        if (!parsed.isDefault) overrides[k.trim()] = parsed;
      }
    }
    return new VenireContextMenuLayout({ order, overrides });
  }
  toJson(): Record<string, unknown> {
    const overrides: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(this.overrides)) overrides[k] = v.toJson();
    return { order: [...this.order], overrides };
  }
}

export class VenireContextMenuPlannedEntry {
  readonly entry: VenireContextMenuEntry; readonly pin: VenireContextMenuPin; readonly iconOnly: boolean;
  constructor(entry: VenireContextMenuEntry, pin: VenireContextMenuPin, iconOnly: boolean) {
    this.entry = entry; this.pin = pin; this.iconOnly = iconOnly;
  }
}

export class VenireContextMenuPlan {
  readonly topStrip: readonly VenireContextMenuPlannedEntry[]; readonly topRows: readonly VenireContextMenuPlannedEntry[];
  readonly list: readonly VenireContextMenuPlannedEntry[]; readonly collapsed: readonly VenireContextMenuPlannedEntry[];
  readonly bottomRows: readonly VenireContextMenuPlannedEntry[]; readonly bottomStrip: readonly VenireContextMenuPlannedEntry[];
  readonly hidden: readonly string[];
  constructor(init?: {
    topStrip?: readonly VenireContextMenuPlannedEntry[]; topRows?: readonly VenireContextMenuPlannedEntry[];
    list?: readonly VenireContextMenuPlannedEntry[]; collapsed?: readonly VenireContextMenuPlannedEntry[];
    bottomRows?: readonly VenireContextMenuPlannedEntry[]; bottomStrip?: readonly VenireContextMenuPlannedEntry[];
    hidden?: readonly string[];
  }) {
    this.topStrip = init?.topStrip ?? []; this.topRows = init?.topRows ?? []; this.list = init?.list ?? [];
    this.collapsed = init?.collapsed ?? []; this.bottomRows = init?.bottomRows ?? [];
    this.bottomStrip = init?.bottomStrip ?? []; this.hidden = init?.hidden ?? [];
  }
  idsOf(bucket: VenireContextMenuBucket): readonly string[] {
    if (bucket === VenireContextMenuBucket.top) return [...this.topStrip, ...this.topRows].map((p) => p.entry.id);
    if (bucket === VenireContextMenuBucket.list) return this.list.map((p) => p.entry.id);
    if (bucket === VenireContextMenuBucket.collapsed) return this.collapsed.map((p) => p.entry.id);
    if (bucket === VenireContextMenuBucket.bottom) return [...this.bottomRows, ...this.bottomStrip].map((p) => p.entry.id);
    return this.hidden;
  }
}

export function materializeVenireContextMenuOrder(def: VenireContextMenuDefinition, layout?: VenireContextMenuLayout | null): string[] {
  const valid = new Set(def.orderableEntries.map((e) => e.id));
  const order: string[] = [];
  for (const raw of layout?.order ?? []) {
    const id = raw.trim();
    if (valid.has(id) && !order.includes(id)) order.push(id);
  }
  for (const e of def.orderableEntries) if (!order.includes(e.id)) order.push(e.id);
  return order;
}

const pinOf = (e: VenireContextMenuEntry, o: VenireContextMenuOverride): VenireContextMenuPin =>
  e.capabilities.canPin ? (o.pin ?? e.defaultPin) : VenireContextMenuPin.none;

function visibilityOf(e: VenireContextMenuEntry, o: VenireContextMenuOverride): VenireContextMenuVisibility {
  if (o.visibility === VenireContextMenuVisibility.hidden && e.capabilities.canHide) return VenireContextMenuVisibility.hidden;
  if (o.visibility === VenireContextMenuVisibility.collapsed && e.capabilities.canCollapse) return VenireContextMenuVisibility.collapsed;
  return VenireContextMenuVisibility.normal;
}

export function resolveVenireContextMenu(
  def: VenireContextMenuDefinition, layout?: VenireContextMenuLayout | null, options?: { maxStripItems?: number },
): VenireContextMenuPlan {
  const maxStripItems = options?.maxStripItems ?? kVenireContextMenuMaxStripItems;
  const topStrip: VenireContextMenuPlannedEntry[] = [], topRows: VenireContextMenuPlannedEntry[] = [];
  const list: VenireContextMenuPlannedEntry[] = [], collapsed: VenireContextMenuPlannedEntry[] = [];
  const bottomRows: VenireContextMenuPlannedEntry[] = [], bottomStrip: VenireContextMenuPlannedEntry[] = [];
  const hidden: string[] = [];
  for (const id of materializeVenireContextMenuOrder(def, layout)) {
    const e = def.entryById(id); if (!e) continue;
    const o = layout?.overrides[id] ?? new VenireContextMenuOverride();
    const vis = visibilityOf(e, o);
    if (vis === VenireContextMenuVisibility.hidden) { hidden.push(e.id); continue; }
    if (!e.available) continue;
    const pin = pinOf(e, o);
    const iconOnly = pin !== VenireContextMenuPin.none && def.supportsIconStrip && e.capabilities.canIconOnly && (o.iconOnly ?? e.defaultIconOnly);
    const planned = new VenireContextMenuPlannedEntry(e, pin, iconOnly);
    if (pin === VenireContextMenuPin.top) (iconOnly && topStrip.length < maxStripItems ? topStrip : topRows).push(planned);
    else if (pin === VenireContextMenuPin.bottom) (iconOnly && bottomStrip.length < maxStripItems ? bottomStrip : bottomRows).push(planned);
    else (vis === VenireContextMenuVisibility.collapsed ? collapsed : list).push(planned);
  }
  for (const e of def.entries) if (!e.persistent && e.available) list.push(new VenireContextMenuPlannedEntry(e, VenireContextMenuPin.none, false));
  return new VenireContextMenuPlan({ topStrip, topRows, list, collapsed, bottomRows, bottomStrip, hidden });
}

function withOverride(layout: VenireContextMenuLayout | null | undefined, id: string, o: VenireContextMenuOverride): VenireContextMenuLayout {
  const base = layout ?? new VenireContextMenuLayout();
  const next: Record<string, VenireContextMenuOverride> = { ...base.overrides };
  if (o.isDefault) delete next[id]; else next[id] = o;
  return new VenireContextMenuLayout({ order: base.order, overrides: next });
}

export function setVenireContextMenuPin(
  def: VenireContextMenuDefinition, layout: VenireContextMenuLayout | null | undefined, id: string, pin: VenireContextMenuPin,
): VenireContextMenuLayout {
  const e = def.entryById(id);
  if (!e || !e.persistent || !e.capabilities.canPin) return layout ?? new VenireContextMenuLayout();
  const cur = layout?.overrides[id] ?? new VenireContextMenuOverride();
  return withOverride(layout, id, new VenireContextMenuOverride({
    visibility: cur.visibility, pin: pin === e.defaultPin ? null : pin, iconOnly: pin === VenireContextMenuPin.none ? null : cur.iconOnly,
  }));
}

export function setVenireContextMenuVisibility(
  def: VenireContextMenuDefinition, layout: VenireContextMenuLayout | null | undefined, id: string, visibility: VenireContextMenuVisibility,
): VenireContextMenuLayout {
  const e = def.entryById(id);
  if (!e || !e.persistent) return layout ?? new VenireContextMenuLayout();
  const cur = layout?.overrides[id] ?? new VenireContextMenuOverride();
  return withOverride(layout, id, cur.copyWith({ visibility }));
}

export function setVenireContextMenuIconOnly(
  def: VenireContextMenuDefinition, layout: VenireContextMenuLayout | null | undefined, id: string, iconOnly: boolean,
): VenireContextMenuLayout {
  const e = def.entryById(id);
  if (!e || !e.persistent) return layout ?? new VenireContextMenuLayout();
  const cur = layout?.overrides[id] ?? new VenireContextMenuOverride();
  if (pinOf(e, cur) === VenireContextMenuPin.none) return layout ?? new VenireContextMenuLayout();
  return withOverride(layout, id, new VenireContextMenuOverride({
    visibility: cur.visibility, pin: cur.pin, iconOnly: iconOnly === e.defaultIconOnly ? null : iconOnly,
  }));
}

export function reorderVenireContextMenuBucket(
  def: VenireContextMenuDefinition, layout: VenireContextMenuLayout | null | undefined,
  bucket: VenireContextMenuBucket, oldIndex: number, newIndex: number,
): VenireContextMenuLayout {
  const base = new VenireContextMenuLayout({ order: materializeVenireContextMenuOrder(def, layout), overrides: layout?.overrides ?? {} });
  if (bucket === VenireContextMenuBucket.hidden) return base;
  const plan = resolveVenireContextMenu(def, base, { maxStripItems: 1 << 20 });
  const members = [...plan.idsOf(bucket)];
  if (oldIndex < 0 || oldIndex >= members.length) return base;
  const target = Math.max(0, Math.min(members.length - 1, newIndex));
  if (target === oldIndex) return base;
  const [moved] = members.splice(oldIndex, 1); members.splice(target, 0, moved);
  const ids = (b: VenireContextMenuBucket): readonly string[] => (b === bucket ? members : plan.idsOf(b));
  const placed = [...ids(VenireContextMenuBucket.top), ...ids(VenireContextMenuBucket.list), ...ids(VenireContextMenuBucket.collapsed), ...ids(VenireContextMenuBucket.bottom)];
  const placedSet = new Set(placed);
  return new VenireContextMenuLayout({ order: [...placed, ...base.order.filter((id) => !placedSet.has(id))], overrides: base.overrides });
}
