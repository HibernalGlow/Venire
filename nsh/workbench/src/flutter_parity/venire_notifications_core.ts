/**
 * 1:1 TypeScript parity port of `flutter/packages/venire_notifications`.
 * Types/enums/constants/models live in `./venire_notifications_types` and are re-exported below.
 */
import {
  VenireActiveToast,
  VenireAppNotification,
  VenireNotifyAllows,
  VenireNotifyEvent,
  VenireNotifyPolicy,
  VenireNotifyRenderer,
  VenireNotifyTopic,
  VenireToastOverlaySpec,
  VenireToastStyleConfig,
  VenireToastStyleResolver,
  VenireTone,
  VenireTopNotificationPosition,
  VoidCallback,
  resolveVenireToastOverlaySpec,
} from './venire_notifications_types';

export * from './venire_notifications_types';

// ---------------------------------------------------------------------------
// notification_center.dart
// ---------------------------------------------------------------------------

function setEquals(a: ReadonlySet<string>, b: ReadonlySet<string>): boolean {
  if (a.size !== b.size) return false;
  for (const item of a) {
    if (!b.has(item)) return false;
  }
  return true;
}

export class VenireNotificationCenter {
  private _enabled: boolean;
  private _sessionMuted: boolean;
  private _suppressDuplicateWhenClaimed: boolean;
  private _topPosition: VenireTopNotificationPosition;
  private _durationSeconds: number;
  private _disabledChannels: Set<string>;
  private readonly _activeByChannel = new Map<string, VenireAppNotification>();
  private readonly _claims = new Map<string, ReadonlySet<string>>();
  private readonly _listeners = new Set<VoidCallback>();

  constructor(init?: {
    enabled?: boolean;
    sessionMuted?: boolean;
    suppressDuplicateWhenClaimed?: boolean;
    topPosition?: VenireTopNotificationPosition;
    durationSeconds?: number;
    disabledChannels?: Iterable<string>;
  }) {
    this._enabled = init?.enabled ?? true;
    this._sessionMuted = init?.sessionMuted ?? false;
    this._suppressDuplicateWhenClaimed = init?.suppressDuplicateWhenClaimed ?? true;
    this._topPosition = init?.topPosition ?? VenireTopNotificationPosition.topBarOverlay;
    this._durationSeconds = init?.durationSeconds ?? 0;
    this._disabledChannels = new Set(init?.disabledChannels ?? []);
  }

  get enabled(): boolean { return this._enabled; }
  get sessionMuted(): boolean { return this._sessionMuted; }
  get suppressDuplicateWhenClaimed(): boolean { return this._suppressDuplicateWhenClaimed; }
  get topPosition(): VenireTopNotificationPosition { return this._topPosition; }
  get durationSeconds(): number { return this._durationSeconds; }
  addListener(listener: VoidCallback): void { this._listeners.add(listener); }
  removeListener(listener: VoidCallback): void { this._listeners.delete(listener); }
  notifyListeners(): void { for (const listener of this._listeners) listener(); }

  updateConfig(patch: {
    enabled?: boolean;
    sessionMuted?: boolean;
    suppressDuplicateWhenClaimed?: boolean;
    topPosition?: VenireTopNotificationPosition;
    durationSeconds?: number;
    disabledChannels?: Iterable<string>;
  }): void {
    let changed = false;
    if (patch.enabled !== undefined && this._enabled !== patch.enabled) {
      this._enabled = patch.enabled;
      changed = true;
    }
    if (patch.sessionMuted !== undefined && this._sessionMuted !== patch.sessionMuted) {
      this._sessionMuted = patch.sessionMuted;
      changed = true;
    }
    if (
      patch.suppressDuplicateWhenClaimed !== undefined &&
      this._suppressDuplicateWhenClaimed !== patch.suppressDuplicateWhenClaimed
    ) {
      this._suppressDuplicateWhenClaimed = patch.suppressDuplicateWhenClaimed;
      changed = true;
    }
    if (patch.topPosition !== undefined && this._topPosition !== patch.topPosition) {
      this._topPosition = patch.topPosition;
      changed = true;
    }
    if (patch.durationSeconds !== undefined && this._durationSeconds !== patch.durationSeconds) {
      this._durationSeconds = patch.durationSeconds;
      changed = true;
    }
    if (patch.disabledChannels !== undefined) {
      const next = new Set(patch.disabledChannels);
      if (!setEquals(this._disabledChannels, next)) {
        this._disabledChannels = next;
        changed = true;
      }
    }
    if (changed) this.notifyListeners();
  }

  muteForSession(): void {
    if (this._sessionMuted) return;
    this._sessionMuted = true;
    this.notifyListeners();
  }

  unmuteForSession(): void {
    if (!this._sessionMuted) return;
    this._sessionMuted = false;
    this.notifyListeners();
  }

  publish(notification: VenireAppNotification): void {
    const prev = this._activeByChannel.get(notification.channel);
    if (
      prev &&
      prev.id === notification.id &&
      prev.title === notification.title &&
      prev.detailText === notification.detailText &&
      prev.isOngoing === notification.isOngoing
    ) {
      return;
    }
    this._activeByChannel.set(notification.channel, notification);
    this.notifyListeners();
  }

  clear(channel: string): void {
    if (this._activeByChannel.delete(channel)) this.notifyListeners();
  }

  claim(hostId: string, channels: Iterable<string>): void {
    const next = new Set(channels);
    if (next.size === 0) {
      this.release(hostId);
      return;
    }
    const prev = this._claims.get(hostId);
    if (prev && setEquals(prev, next)) return;
    this._claims.set(hostId, next);
    this.notifyListeners();
  }

  release(hostId: string): void {
    if (this._claims.delete(hostId)) this.notifyListeners();
  }

  isClaimed(channel: string): boolean {
    for (const claimed of this._claims.values()) {
      if (claimed.has(channel)) return true;
    }
    return false;
  }

  activeFor(channel: string): VenireAppNotification | null {
    if (!this._enabled || this._sessionMuted || this._disabledChannels.has(channel)) {
      return null;
    }
    return this._activeByChannel.get(channel) ?? null;
  }

  get activeNotifications(): VenireAppNotification[] {
    if (!this._enabled || this._sessionMuted) return [];
    const result: VenireAppNotification[] = [];
    for (const [channel, item] of this._activeByChannel.entries()) {
      if (!this._disabledChannels.has(channel)) result.push(item);
    }
    return result;
  }

  get standaloneOverlayNotifications(): VenireAppNotification[] {
    const result: VenireAppNotification[] = [];
    for (const item of this.activeNotifications) {
      if (this._suppressDuplicateWhenClaimed && this.isClaimed(item.channel)) continue;
      result.push(item);
    }
    return result;
  }

  shouldShowStandaloneOverlay(channel: string): boolean {
    if (this.activeFor(channel) === null) return false;
    return !(this._suppressDuplicateWhenClaimed && this.isClaimed(channel));
  }
}

export class VenireClaimNotificationChannel {
  private _center: VenireNotificationCenter | null;
  private _hostId: string;
  private _channels: Set<string>;
  private _enabled: boolean;

  constructor(init: {
    center?: VenireNotificationCenter | null;
    hostId: string;
    channels: Iterable<string>;
    enabled?: boolean;
  }) {
    this._center = init.center ?? null;
    this._hostId = init.hostId;
    this._channels = new Set(init.channels);
    this._enabled = init.enabled ?? true;
    this.sync();
  }

  update(patch: {
    center?: VenireNotificationCenter | null;
    hostId?: string;
    channels?: Iterable<string>;
    enabled?: boolean;
  }): void {
    const prevHostId = this._hostId;
    const prevCenter = this._center;
    if (patch.hostId !== undefined && patch.hostId !== prevHostId) {
      prevCenter?.release(prevHostId);
      this._hostId = patch.hostId;
    }
    if (patch.center !== undefined && patch.center !== prevCenter) {
      prevCenter?.release(prevHostId);
      this._center = patch.center;
    }
    if (patch.channels !== undefined) this._channels = new Set(patch.channels);
    if (patch.enabled !== undefined) this._enabled = patch.enabled;
    this.sync();
  }

  sync(): void {
    if (!this._center) return;
    if (this._enabled && this._channels.size > 0) {
      this._center.claim(this._hostId, this._channels);
    } else {
      this._center.release(this._hostId);
    }
  }

  dispose(): void {
    this._center?.release(this._hostId);
  }
}

// ---------------------------------------------------------------------------
// toast_overlay.dart
// ---------------------------------------------------------------------------

export class VenireToastOverlayController {
  static readonly instance = new VenireToastOverlayController();

  private readonly _toasts: VenireActiveToast[] = [];
  private readonly _timers = new Map<number, ReturnType<typeof setTimeout>>();
  private readonly _listeners = new Set<VoidCallback>();
  private _nextId = 1;

  get toasts(): readonly VenireActiveToast[] { return Object.freeze([...this._toasts]); }
  addListener(listener: VoidCallback): void { this._listeners.add(listener); }
  removeListener(listener: VoidCallback): void { this._listeners.delete(listener); }
  private _notify(): void { for (const listener of this._listeners) listener(); }

  show(params: {
    title: string;
    message?: string | null;
    tone?: VenireTone;
    icon?: string;
    actionLabel?: string;
    onAction?: VoidCallback;
    onDismiss?: VoidCallback;
    onMuteForSession?: VoidCallback;
    spec: VenireToastOverlaySpec;
    durationOverrideMs?: number | null;
  }): VenireActiveToast | null {
    const trimmedTitle = params.title.trim();
    const trimmedMessage = params.message?.trim() ?? '';
    if (!trimmedTitle && !trimmedMessage) return null;

    const effectiveSpec =
      params.durationOverrideMs !== undefined && params.durationOverrideMs !== null
        ? params.spec.withDuration(params.durationOverrideMs)
        : params.spec;

    const toast = new VenireActiveToast({
      id: this._nextId++,
      title: trimmedTitle || trimmedMessage,
      message: trimmedTitle && trimmedMessage ? trimmedMessage : undefined,
      tone: params.tone ?? 'info',
      icon: params.icon,
      actionLabel: params.actionLabel,
      onAction: params.onAction,
      onDismiss: params.onDismiss,
      onMuteForSession: params.onMuteForSession,
      spec: effectiveSpec,
    });
    this._toasts.push(toast);

    const active = this._toasts.filter((t) => !t.exiting);
    const overflow = active.length - effectiveSpec.maxVisible;
    if (overflow > 0) {
      for (const stale of active.slice(0, overflow)) this._beginExit(stale);
    }

    if (effectiveSpec.durationMs > 0) {
      const expireTimer = setTimeout(() => this.dismiss(toast.id), effectiveSpec.durationMs);
      this._timers.set(toast.id, expireTimer);
    }

    this._notify();
    return toast;
  }

  dismiss(id: number): void {
    const toast = this._toasts.find((t) => t.id === id);
    if (toast) this._beginExit(toast);
  }

  dismissAll(): void {
    for (const toast of [...this._toasts]) this._beginExit(toast);
  }

  private _beginExit(toast: VenireActiveToast): void {
    if (toast.exiting) return;
    const prevTimer = this._timers.get(toast.id);
    if (prevTimer) clearTimeout(prevTimer);
    this._timers.delete(toast.id);

    toast.exiting = true;
    toast.visible = false;
    toast.onDismiss?.();
    this._notify();

    const delay = toast.spec.animationDurationMs === 0 ? 1 : toast.spec.animationDurationMs;
    const removeTimer = setTimeout(() => {
      const idx = this._toasts.indexOf(toast);
      if (idx >= 0) {
        this._toasts.splice(idx, 1);
        this._timers.delete(toast.id);
        this._notify();
      }
    }, delay);
    this._timers.set(toast.id, removeTimer);
  }

  resetForTest(): void {
    for (const timer of this._timers.values()) clearTimeout(timer);
    this._timers.clear();
    this._toasts.length = 0;
    this._notify();
  }
}

// ---------------------------------------------------------------------------
// notify_gateway.dart
// ---------------------------------------------------------------------------

export class VenireNotifyGateway {
  static readonly instance = new VenireNotifyGateway();

  private _allowsAmbient: VenireNotifyAllows;
  private _isSessionMuted: () => boolean;
  private _styleResolver: VenireToastStyleResolver;
  private _defaultOnMuteForSession?: VoidCallback;
  private readonly _now: () => number;
  private _renderer: VenireNotifyRenderer;
  mergedSuffix?: (count: number) => string;

  private readonly _lastShownAt = new Map<string, number>();
  private readonly _suppressed = new Map<string, number>();

  constructor(init?: {
    allows?: VenireNotifyAllows;
    isSessionMuted?: () => boolean;
    styleResolver?: VenireToastStyleResolver;
    onMuteForSession?: VoidCallback;
    clock?: () => number;
    renderer?: VenireNotifyRenderer;
    mergedSuffix?: (count: number) => string;
  }) {
    this._allowsAmbient = init?.allows ?? (() => true);
    this._isSessionMuted = init?.isSessionMuted ?? (() => false);
    this._styleResolver =
      init?.styleResolver ?? (() => resolveVenireToastOverlaySpec(new VenireToastStyleConfig()));
    this._defaultOnMuteForSession = init?.onMuteForSession;
    this._now = init?.clock ?? Date.now;
    this._renderer = init?.renderer ?? ((e) => this._renderOnToastOverlay(e));
    this.mergedSuffix = init?.mergedSuffix;
  }

  configure(params: {
    allows?: VenireNotifyAllows;
    isSessionMuted?: () => boolean;
    styleResolver?: VenireToastStyleResolver;
    onMuteForSession?: VoidCallback;
  }): void {
    if (params.allows) this._allowsAmbient = params.allows;
    if (params.isSessionMuted) this._isSessionMuted = params.isSessionMuted;
    if (params.styleResolver) this._styleResolver = params.styleResolver;
    if (params.onMuteForSession) this._defaultOnMuteForSession = params.onMuteForSession;
  }

  attach(renderer: VenireNotifyRenderer | null): void {
    this._renderer = renderer ?? ((e) => this._renderOnToastOverlay(e));
  }

  detach(): void {
    this._renderer = (e) => this._renderOnToastOverlay(e);
    this._lastShownAt.clear();
    this._suppressed.clear();
  }

  submit(event: VenireNotifyEvent): boolean {
    if (!event.title.trim() && !(event.message?.trim() ?? '')) return false;
    if (!this._allows(event)) return false;
    const admitted = this._admit(event);
    if (!admitted) return false;
    this._renderer(admitted);
    return true;
  }

  resetForTest(): void {
    this._lastShownAt.clear();
    this._suppressed.clear();
    this._renderer = (e) => this._renderOnToastOverlay(e);
    this._allowsAmbient = () => true;
    this._isSessionMuted = () => false;
    this._styleResolver = () => resolveVenireToastOverlaySpec(new VenireToastStyleConfig());
    this._defaultOnMuteForSession = undefined;
  }

  private _allows(event: VenireNotifyEvent): boolean {
    if (event.userInitiated) return true;
    if (
      event.topic.policy === VenireNotifyPolicy.actionFeedback ||
      event.topic.policy === VenireNotifyPolicy.selfManaged
    ) {
      return true;
    }
    return !this._isSessionMuted() && this._allowsAmbient(event.topic);
  }

  private _admit(event: VenireNotifyEvent): VenireNotifyEvent | null {
    const windowMs = event.topic.throttleMs;
    if (windowMs === null || windowMs <= 0) return event;
    const key = event.dedupKey;
    const last = this._lastShownAt.get(key);
    const now = this._now();
    if (last !== undefined && now - last < windowMs) {
      this._suppressed.set(key, (this._suppressed.get(key) ?? 0) + 1);
      return null;
    }
    this._lastShownAt.set(key, now);
    const merged = this._suppressed.get(key) ?? 0;
    this._suppressed.delete(key);
    return merged === 0 ? event : event.withMerged(merged);
  }

  private _renderOnToastOverlay(event: VenireNotifyEvent): void {
    const suffix = event.merged > 0 ? this.mergedSuffix?.(event.merged) : undefined;
    const description = [event.message ?? '', suffix ?? ''].filter(Boolean).join('');
    const muteCallback =
      event.onMuteForSession ??
      (event.topic.policy === VenireNotifyPolicy.ambient ? this._defaultOnMuteForSession : undefined);
    VenireToastOverlayController.instance.show({
      title: event.title,
      message: description || null,
      tone: event.tone,
      icon: event.icon,
      actionLabel: event.actionLabel,
      onAction: event.onAction,
      onDismiss: event.onDismiss,
      onMuteForSession: muteCallback,
      spec: this._styleResolver(),
      durationOverrideMs: event.durationMs,
    });
  }
}

export function venireNotifyAmbient(
  topic: VenireNotifyTopic,
  title: string,
  options?: {
    message?: string;
    tone?: VenireTone;
    icon?: string;
    actionLabel?: string;
    onAction?: VoidCallback;
    durationMs?: number;
    userInitiated?: boolean;
  },
): boolean {
  return VenireNotifyGateway.instance.submit(
    new VenireNotifyEvent({
      topic,
      title,
      message: options?.message,
      tone: options?.tone ?? 'info',
      icon: options?.icon,
      actionLabel: options?.actionLabel,
      onAction: options?.onAction,
      durationMs: options?.durationMs,
      userInitiated: options?.userInitiated ?? false,
    }),
  );
}

const showActionToast = (
  tone: VenireTone,
  title: string,
  options?: { message?: string; durationMs?: number; actionLabel?: string; onAction?: VoidCallback },
): boolean =>
  VenireNotifyGateway.instance.submit(
    new VenireNotifyEvent({
      topic: VenireNotifyTopic.action,
      title,
      message: options?.message,
      tone,
      durationMs: options?.durationMs,
      actionLabel: options?.actionLabel,
      onAction: options?.onAction,
    }),
  );

export const venireShowInfoToast = (
  title: string,
  options?: { message?: string; durationMs?: number; actionLabel?: string; onAction?: VoidCallback },
): boolean => showActionToast('info', title, options);

export const venireShowSuccessToast = (
  title: string,
  options?: { message?: string; durationMs?: number; actionLabel?: string; onAction?: VoidCallback },
): boolean => showActionToast('success', title, options);

export const venireShowWarningToast = (
  title: string,
  options?: { message?: string; durationMs?: number; actionLabel?: string; onAction?: VoidCallback },
): boolean => showActionToast('warning', title, options);

export const venireShowErrorToast = (
  title: string,
  options?: { message?: string; durationMs?: number; actionLabel?: string; onAction?: VoidCallback },
): boolean => showActionToast('error', title, options);
