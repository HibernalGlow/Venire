/**
 * 1:1 NSH TSX parity parts for:
 * - `reader_video_controls_scope.dart`
 * - `video_surface_portal.dart`
 * - `webview_video_surface.dart`
 */

import { Text, View, cleanup, context, signal, type JSX } from "nsh";
import { CircularProgressIndicator } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { DEFAULT_VIDEO_LABELS, type VideoPanelController } from "./media_player_extra_views_parts";

export interface ReaderVideoControls {
  readonly owner: object;
  readonly isCurrent: () => boolean;
  readonly builder: (embedded: boolean, visible: boolean) => JSX.Element;
  readonly pinned: boolean;
  readonly visible: boolean;
  readonly panelsOpen: VideoPanelController;
}

export class ReaderVideoControlsSlot {
  private _value: ReaderVideoControls | null = null;
  private readonly listeners = new Set<(value: ReaderVideoControls | null) => void>();
  private disposed = false;

  get value(): ReaderVideoControls | null {
    return this._value;
  }

  addListener(listener: (value: ReaderVideoControls | null) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  publish(controls: ReaderVideoControls): void {
    queueMicrotask(() => {
      if (!this.disposed && controls.isCurrent()) {
        this._value = controls;
        for (const fn of [...this.listeners]) fn(this._value);
      }
    });
  }

  release(owner: object): void {
    queueMicrotask(() => {
      if (!this.disposed && this._value?.owner === owner) {
        this._value = null;
        for (const fn of [...this.listeners]) fn(null);
      }
    });
  }

  dispose(): void {
    this.disposed = true;
    this.listeners.clear();
  }
}

export interface ReaderVideoControlsScopeValue {
  readonly enabled: boolean;
  readonly slot: ReaderVideoControlsSlot;
  readonly onToggleControls: () => void;
}

export const ReaderVideoControlsScope = context<ReaderVideoControlsScopeValue | null>(() => null);

export function useReaderVideoControlsScope(): ReaderVideoControlsScopeValue | null {
  return ReaderVideoControlsScope();
}

export interface ReaderVideoControlsHostProps {
  readonly enabled?: boolean;
  readonly onToggleControls: () => void;
  readonly children?: JSX.Element;
}

export function ReaderVideoControlsHost(props: ReaderVideoControlsHostProps): JSX.Element {
  const slot = new ReaderVideoControlsSlot();
  cleanup(() => slot.dispose());
  return (
    <ReaderVideoControlsScope.Provider
      value={{ enabled: props.enabled ?? true, slot, onToggleControls: props.onToggleControls }}
    >
      {props.children}
    </ReaderVideoControlsScope.Provider>
  );
}

interface PortalSlotRegistration {
  readonly isReaderSlot: boolean;
  active: boolean;
}

export class VideoSurfacePortalController {
  private readonly slots: PortalSlotRegistration[] = [];
  private readonly listeners = new Set<() => void>();
  private _mediaIdentity: string;
  private _surface: JSX.Element | null = null;
  private _activeSlot: PortalSlotRegistration | null = null;
  private _disposed = false;
  private _readerOwned = false;
  private _sourceDisposed = false;
  private _releaseSource: (() => Promise<void>) | null = null;

  constructor(mediaIdentity = "") {
    this._mediaIdentity = mediaIdentity.trim();
  }

  get mediaIdentity(): string { return this._mediaIdentity; }
  get isAvailable(): boolean { return !this._disposed && this._mediaIdentity.length > 0 && this._activeSlot !== null; }
  get isReaderOwned(): boolean { return this._readerOwned; }

  addListener(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  }

  updateMediaIdentity(identity: string): void {
    if (this._disposed) return;
    const next = identity.trim();
    if (this._mediaIdentity === next) return;
    this._mediaIdentity = next;
    this.notify();
  }

  setSurface(surface: JSX.Element | null): void {
    if (this._disposed) return;
    this._surface = surface;
    this.notify();
  }

  setReleaseSource(callback: (() => Promise<void>) | null): void {
    this._releaseSource = callback;
  }

  buildSurface(active: boolean): JSX.Element | null {
    if (this._disposed || this._surface == null) return null;
    return (
      <VideoSurfacePortalActivity.Provider value={active}>
        {this._surface}
      </VideoSurfacePortalActivity.Provider>
    );
  }

  claimForReader(): boolean {
    if (!this.isAvailable) return false;
    this._readerOwned = true;
    this.reselect();
    return true;
  }

  async releaseFromReader(): Promise<void> {
    if (!this._readerOwned) return;
    this._readerOwned = false;
    if (this._sourceDisposed) await this.finishSourceRelease();
    this.reselect();
  }

  async releaseSource(): Promise<void> {
    this._sourceDisposed = true;
    if (!this._readerOwned) await this.finishSourceRelease();
  }

  private async finishSourceRelease(): Promise<void> {
    const release = this._releaseSource;
    this._releaseSource = null;
    this._surface = null;
    await release?.();
    if (this.slots.length === 0) this.dispose();
  }

  registerSlot(slot: PortalSlotRegistration): void {
    if (this._disposed || this.slots.includes(slot)) return;
    this.slots.push(slot);
    this.reselect();
  }

  unregisterSlot(slot: PortalSlotRegistration): void {
    const i = this.slots.indexOf(slot);
    if (i < 0) return;
    this.slots.splice(i, 1);
    this.reselect();
    if (this._sourceDisposed && !this._readerOwned && this.slots.length === 0) this.dispose();
  }

  setSlotActive(slot: PortalSlotRegistration, active: boolean): void {
    if (!this.slots.includes(slot) || slot.active === active) return;
    slot.active = active;
    this.notify();
  }

  isSelected(slot: PortalSlotRegistration): boolean {
    return this._activeSlot === slot;
  }

  isActiveAt(slot: PortalSlotRegistration): boolean {
    return this.isSelected(slot) && slot.active && (!this._readerOwned || slot.isReaderSlot);
  }

  private reselect(): void {
    let next: PortalSlotRegistration | null = null;
    for (let i = this.slots.length - 1; i >= 0; i -= 1) {
      const slot = this.slots[i];
      if (slot.isReaderSlot) {
        if (this._readerOwned) { next = slot; break; }
        continue;
      }
      next ??= slot;
    }
    if (next === this._activeSlot) return;
    this._activeSlot = next;
    this.notify();
  }

  private notify(): void {
    if (this._disposed) return;
    for (const fn of [...this.listeners]) fn();
  }

  dispose(): void {
    if (this._disposed) return;
    this._disposed = true;
    this.slots.length = 0;
    this._activeSlot = null;
    this.listeners.clear();
  }
}

export const VideoSurfacePortalActivity = context<boolean | null>(() => null);

export function useVideoSurfacePortalActivity(): boolean | null {
  return VideoSurfacePortalActivity();
}

export function VideoSurfacePortal(props: {
  readonly controller: VideoSurfacePortalController;
  readonly active?: boolean;
  readonly children?: JSX.Element;
}): JSX.Element {
  const revision = signal(0);
  const slot: PortalSlotRegistration = { isReaderSlot: false, active: props.active ?? true };
  props.controller.setSurface(props.children ?? null);
  props.controller.registerSlot(slot);
  const unsub = props.controller.addListener(() => revision.update((n) => n + 1));
  cleanup(() => {
    unsub();
    props.controller.unregisterSlot(slot);
  });
  void revision();
  props.controller.setSlotActive(slot, props.active ?? true);
  if (!props.controller.isSelected(slot)) return <View style={{ flex: 1 }} />;
  return (
    <View style={{ flex: 1 }}>
      {props.controller.buildSurface(props.controller.isActiveAt(slot))}
    </View>
  );
}

export function VideoSurfacePortalSlot(props: {
  readonly controller: VideoSurfacePortalController;
  readonly fallback: JSX.Element;
  readonly active?: boolean;
}): JSX.Element {
  const revision = signal(0);
  const slot: PortalSlotRegistration = { isReaderSlot: true, active: props.active ?? true };
  if (props.controller.claimForReader()) props.controller.registerSlot(slot);
  const unsub = props.controller.addListener(() => revision.update((n) => n + 1));
  cleanup(() => {
    unsub();
    props.controller.unregisterSlot(slot);
  });
  void revision();
  props.controller.setSlotActive(slot, props.active ?? true);
  return (
    <View style={{ flex: 1 }}>
      {props.controller.isSelected(slot)
        ? props.controller.buildSurface(props.controller.isActiveAt(slot))
        : props.fallback}
    </View>
  );
}

export interface WebViewVideoSurfaceProps {
  readonly source?: string;
  readonly autoplay?: boolean;
  readonly playbackError?: string;
  readonly fit?: "contain" | "cover" | "fill";
  readonly loading?: boolean;
  readonly failed?: boolean;
}

export function WebViewVideoSurface(props: WebViewVideoSurfaceProps): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const colors = theme().colors;
  if (props.failed) {
    return (
      <View
        testID="webview-video-surface-error"
        style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24, backgroundColor: colors.surfaceContainerHighest }}
      >
        <Text style={{ fontSize: 14, color: colors.error, textAlign: "center" }}>
          {props.playbackError ?? DEFAULT_VIDEO_LABELS.cannotPlay}
        </Text>
      </View>
    );
  }
  if (props.loading) {
    return (
      <View
        testID="webview-video-surface-loading"
        style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.surfaceContainerHighest }}
      >
        <CircularProgressIndicator />
      </View>
    );
  }
  return (
    <View
      testID="webview-video-surface"
      accessibilityLabel="内嵌网页视频播放区"
      style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.surfaceContainerHighest }}
    >
      <Text style={{ fontSize: 12, color: colors.onSurfaceVariant }}>
        {props.source && props.source.length > 0 ? props.source : `WebView (${props.fit ?? "contain"})`}
      </Text>
    </View>
  );
}

WebViewVideoSurface.isSupported = true;
