/**
 * Types, enums, constants, data models, and pure helpers for
 * `venire_notifications_core.ts` (1:1 parity port of `flutter/packages/venire_notifications`).
 */

export type VenireTone = 'primary' | 'info' | 'success' | 'warning' | 'error';
export type VoidCallback = () => void;

// ---------------------------------------------------------------------------
// notify_topic.dart
// ---------------------------------------------------------------------------

export enum VenireNotifyPolicy {
  actionFeedback = 'actionFeedback',
  ambient = 'ambient',
  selfManaged = 'selfManaged',
}

export interface VenireNotifyTopicInit {
  id: string;
  policy?: VenireNotifyPolicy;
  defaultEnabled?: boolean;
  throttleMs?: number | null;
  label?: string;
  hint?: string;
  icon?: string;
}

export class VenireNotifyTopic {
  readonly id: string;
  readonly policy: VenireNotifyPolicy;
  readonly defaultEnabled: boolean;
  readonly throttleMs: number | null;
  readonly label?: string;
  readonly hint?: string;
  readonly icon?: string;

  constructor(init: VenireNotifyTopicInit) {
    this.id = init.id;
    this.policy = init.policy ?? VenireNotifyPolicy.ambient;
    this.defaultEnabled = init.defaultEnabled ?? true;
    this.throttleMs = init.throttleMs ?? null;
    this.label = init.label;
    this.hint = init.hint;
    this.icon = init.icon;
  }

  static readonly action = new VenireNotifyTopic({
    id: 'action',
    policy: VenireNotifyPolicy.actionFeedback,
    throttleMs: 2000,
  });

  equals(other: unknown): boolean {
    return other instanceof VenireNotifyTopic && other.id === this.id;
  }
}

export class VenireNotifySettings {
  readonly enabled: boolean;
  readonly sessionMuted: boolean;
  readonly topicOverrides: Readonly<Record<string, boolean>>;

  constructor(init?: {
    enabled?: boolean;
    sessionMuted?: boolean;
    topicOverrides?: Record<string, boolean>;
  }) {
    this.enabled = init?.enabled ?? true;
    this.sessionMuted = init?.sessionMuted ?? false;
    this.topicOverrides = Object.freeze({ ...(init?.topicOverrides ?? {}) });
  }

  allowsTopic(topic: VenireNotifyTopic): boolean {
    if (topic.policy !== VenireNotifyPolicy.ambient) return true;
    if (!this.enabled || this.sessionMuted) return false;
    return this.topicOverrides[topic.id] ?? topic.defaultEnabled;
  }

  topicEnabled(topic: VenireNotifyTopic): boolean {
    return this.topicOverrides[topic.id] ?? topic.defaultEnabled;
  }

  setTopicEnabled(topic: VenireNotifyTopic, value: boolean): VenireNotifySettings {
    const next: Record<string, boolean> = { ...this.topicOverrides };
    if (value === topic.defaultEnabled) {
      delete next[topic.id];
    } else {
      next[topic.id] = value;
    }
    return this.copyWith({ topicOverrides: next });
  }

  copyWith(patch: {
    enabled?: boolean;
    sessionMuted?: boolean;
    topicOverrides?: Record<string, boolean>;
  }): VenireNotifySettings {
    return new VenireNotifySettings({
      enabled: patch.enabled ?? this.enabled,
      sessionMuted: patch.sessionMuted ?? this.sessionMuted,
      topicOverrides: patch.topicOverrides ?? { ...this.topicOverrides },
    });
  }

  toJson(): { enabled: boolean; topics: Record<string, boolean> } {
    return { enabled: this.enabled, topics: { ...this.topicOverrides } };
  }

  static fromJson(json: Record<string, unknown>): VenireNotifySettings {
    const rawTopics = json.topics;
    const overrides: Record<string, boolean> = {};
    if (rawTopics && typeof rawTopics === 'object' && !Array.isArray(rawTopics)) {
      for (const [key, value] of Object.entries(rawTopics)) {
        if (key.length > 0 && typeof value === 'boolean') overrides[key] = value;
      }
    }
    return new VenireNotifySettings({
      enabled: typeof json.enabled === 'boolean' ? json.enabled : true,
      topicOverrides: overrides,
    });
  }
}

// ---------------------------------------------------------------------------
// notify_style.dart
// ---------------------------------------------------------------------------

export interface VenireToastAlignment {
  readonly x: number;
  readonly y: number;
}

export enum VenireToastPosition {
  topLeft = 'topLeft',
  topCenter = 'topCenter',
  topRight = 'topRight',
  middleLeft = 'middleLeft',
  center = 'center',
  middleRight = 'middleRight',
  bottomLeft = 'bottomLeft',
  bottomCenter = 'bottomCenter',
  bottomRight = 'bottomRight',
}

export const VENIRE_TOAST_ALIGNMENTS: Readonly<Record<VenireToastPosition, VenireToastAlignment>> = {
  [VenireToastPosition.topLeft]: { x: -1, y: -1 },
  [VenireToastPosition.topCenter]: { x: 0, y: -1 },
  [VenireToastPosition.topRight]: { x: 1, y: -1 },
  [VenireToastPosition.middleLeft]: { x: -1, y: 0 },
  [VenireToastPosition.center]: { x: 0, y: 0 },
  [VenireToastPosition.middleRight]: { x: 1, y: 0 },
  [VenireToastPosition.bottomLeft]: { x: -1, y: 1 },
  [VenireToastPosition.bottomCenter]: { x: 0, y: 1 },
  [VenireToastPosition.bottomRight]: { x: 1, y: 1 },
};

export function venireToastPositionFromStorage(
  raw: string | null | undefined,
  fallback: VenireToastPosition = VenireToastPosition.topRight,
): VenireToastPosition {
  if (!raw) return fallback;
  if ((Object.values(VenireToastPosition) as string[]).includes(raw)) {
    return raw as VenireToastPosition;
  }
  switch (raw.toUpperCase()) {
    case 'TOP_BAR_OVERLAY':
    case 'BELOW_TOP_BAR':
      return VenireToastPosition.topCenter;
    case 'TOP_END':
      return VenireToastPosition.topRight;
    default:
      return fallback;
  }
}

export const VenireToastStyleLimits = {
  minEdgePadding: 0,
  maxEdgePadding: 64,
  minDurationMs: 0,
  maxDurationMs: 20000,
  minWidth: 220,
  maxWidth: 720,
  minOpacityPercent: 30,
  maxOpacityPercent: 100,
  minVisible: 1,
  maxVisible: 8,
  minAnimationMs: 0,
  maxAnimationMs: 800,
} as const;

export class VenireToastStyleConfig {
  readonly position: VenireToastPosition;
  readonly edgePadding: number;
  readonly topInsetOffset: number;
  readonly durationMs: number;
  readonly maxWidth: number;
  readonly opacityPercent: number;
  readonly maxVisible: number;
  readonly animationDurationMs: number;
  readonly showProgressBar: boolean;
  readonly showIcon: boolean;
  readonly showCloseButton: boolean;

  constructor(init?: Partial<VenireToastStyleConfig>) {
    this.position = init?.position ?? VenireToastPosition.topRight;
    this.edgePadding = init?.edgePadding ?? 16;
    this.topInsetOffset = init?.topInsetOffset ?? 0;
    this.durationMs = init?.durationMs ?? 4000;
    this.maxWidth = init?.maxWidth ?? 380;
    this.opacityPercent = init?.opacityPercent ?? 100;
    this.maxVisible = init?.maxVisible ?? 4;
    this.animationDurationMs = init?.animationDurationMs ?? 240;
    this.showProgressBar = init?.showProgressBar ?? true;
    this.showIcon = init?.showIcon ?? true;
    this.showCloseButton = init?.showCloseButton ?? true;
  }

  copyWith(patch: Partial<VenireToastStyleConfig>): VenireToastStyleConfig {
    return new VenireToastStyleConfig({ ...this, ...patch });
  }
}

export class VenireToastOverlaySpec {
  readonly alignment: VenireToastAlignment;
  readonly edgePadding: number;
  readonly topInsetOffset: number;
  readonly durationMs: number;
  readonly maxWidth: number;
  readonly opacity: number;
  readonly maxVisible: number;
  readonly animationDurationMs: number;
  readonly showProgressBar: boolean;
  readonly showIcon: boolean;
  readonly showClose: boolean;

  constructor(init: {
    alignment: VenireToastAlignment;
    edgePadding: number;
    topInsetOffset: number;
    durationMs: number;
    maxWidth: number;
    opacity: number;
    maxVisible: number;
    animationDurationMs: number;
    showProgressBar: boolean;
    showIcon: boolean;
    showClose: boolean;
  }) {
    this.alignment = init.alignment;
    this.edgePadding = init.edgePadding;
    this.topInsetOffset = init.topInsetOffset;
    this.durationMs = init.durationMs;
    this.maxWidth = init.maxWidth;
    this.opacity = init.opacity;
    this.maxVisible = init.maxVisible;
    this.animationDurationMs = init.animationDurationMs;
    this.showProgressBar = init.showProgressBar;
    this.showIcon = init.showIcon;
    this.showClose = init.showClose;
  }

  get permanent(): boolean {
    return this.durationMs === 0;
  }

  get showsCountdown(): boolean {
    return this.showProgressBar && !this.permanent;
  }

  withDuration(durationMs: number): VenireToastOverlaySpec {
    return new VenireToastOverlaySpec({
      ...this,
      durationMs,
      showClose: this.showClose || durationMs === 0,
    });
  }
}

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

export function resolveVenireToastOverlaySpec(
  config: VenireToastStyleConfig,
): VenireToastOverlaySpec {
  const durationMs = clamp(
    config.durationMs,
    VenireToastStyleLimits.minDurationMs,
    VenireToastStyleLimits.maxDurationMs,
  );
  const permanent = durationMs === 0;
  return new VenireToastOverlaySpec({
    alignment: VENIRE_TOAST_ALIGNMENTS[config.position],
    edgePadding: clamp(
      config.edgePadding,
      VenireToastStyleLimits.minEdgePadding,
      VenireToastStyleLimits.maxEdgePadding,
    ),
    topInsetOffset: clamp(config.topInsetOffset, 0, 120),
    durationMs,
    maxWidth: clamp(
      config.maxWidth,
      VenireToastStyleLimits.minWidth,
      VenireToastStyleLimits.maxWidth,
    ),
    opacity:
      clamp(
        config.opacityPercent,
        VenireToastStyleLimits.minOpacityPercent,
        VenireToastStyleLimits.maxOpacityPercent,
      ) / 100,
    maxVisible: clamp(
      config.maxVisible,
      VenireToastStyleLimits.minVisible,
      VenireToastStyleLimits.maxVisible,
    ),
    animationDurationMs: clamp(
      config.animationDurationMs,
      VenireToastStyleLimits.minAnimationMs,
      VenireToastStyleLimits.maxAnimationMs,
    ),
    showProgressBar: config.showProgressBar,
    showIcon: config.showIcon,
    showClose: permanent || config.showCloseButton,
  });
}

// ---------------------------------------------------------------------------
// notification_center.dart (types, constants, model)
// ---------------------------------------------------------------------------

export const VenireNotificationChannels = {
  resumeProgress: 'resume_progress',
  syncStatus: 'sync_status',
  downloadProgress: 'download_progress',
} as const;

export enum VenireTopNotificationPosition {
  topBarOverlay = 'TOP_BAR_OVERLAY',
  belowTopBar = 'BELOW_TOP_BAR',
  topEnd = 'TOP_END',
}

export function venireTopNotificationPositionFromStorage(
  raw: string | null | undefined,
): VenireTopNotificationPosition {
  switch (raw?.toUpperCase()) {
    case 'BELOW_TOP_BAR':
      return VenireTopNotificationPosition.belowTopBar;
    case 'TOP_END':
      return VenireTopNotificationPosition.topEnd;
    default:
      return VenireTopNotificationPosition.topBarOverlay;
  }
}

export class VenireAppNotification {
  readonly id: string;
  readonly channel: string;
  readonly title: string;
  readonly compactLabel: string;
  readonly detailText: string;
  readonly actionLabel?: string;
  readonly icon: string;
  readonly tone: VenireTone;
  readonly isOngoing: boolean;
  readonly onPrimaryAction?: VoidCallback;
  readonly onDismiss?: VoidCallback;
  readonly onMuteForSession?: VoidCallback;

  constructor(init: {
    id: string;
    channel: string;
    title: string;
    compactLabel: string;
    detailText: string;
    actionLabel?: string;
    icon?: string;
    tone?: VenireTone;
    isOngoing?: boolean;
    onPrimaryAction?: VoidCallback;
    onDismiss?: VoidCallback;
    onMuteForSession?: VoidCallback;
  }) {
    this.id = init.id;
    this.channel = init.channel;
    this.title = init.title;
    this.compactLabel = init.compactLabel;
    this.detailText = init.detailText;
    this.actionLabel = init.actionLabel;
    this.icon = init.icon ?? 'notifications_active_rounded';
    this.tone = init.tone ?? 'primary';
    this.isOngoing = init.isOngoing ?? false;
    this.onPrimaryAction = init.onPrimaryAction;
    this.onDismiss = init.onDismiss;
    this.onMuteForSession = init.onMuteForSession;
  }
}

// ---------------------------------------------------------------------------
// toast_overlay.dart (data model)
// ---------------------------------------------------------------------------

export class VenireActiveToast {
  readonly id: number;
  readonly title: string;
  readonly message?: string;
  readonly tone: VenireTone;
  readonly icon?: string;
  readonly actionLabel?: string;
  readonly onAction?: VoidCallback;
  readonly onDismiss?: VoidCallback;
  readonly onMuteForSession?: VoidCallback;
  readonly spec: VenireToastOverlaySpec;
  visible = true;
  exiting = false;

  constructor(init: {
    id: number;
    title: string;
    spec: VenireToastOverlaySpec;
    message?: string;
    tone?: VenireTone;
    icon?: string;
    actionLabel?: string;
    onAction?: VoidCallback;
    onDismiss?: VoidCallback;
    onMuteForSession?: VoidCallback;
  }) {
    this.id = init.id;
    this.title = init.title;
    this.spec = init.spec;
    this.message = init.message;
    this.tone = init.tone ?? 'info';
    this.icon = init.icon;
    this.actionLabel = init.actionLabel;
    this.onAction = init.onAction;
    this.onDismiss = init.onDismiss;
    this.onMuteForSession = init.onMuteForSession;
  }
}

// ---------------------------------------------------------------------------
// notify_gateway.dart (event & callback types)
// ---------------------------------------------------------------------------

export class VenireNotifyEvent {
  readonly topic: VenireNotifyTopic;
  readonly title: string;
  readonly message?: string | null;
  readonly tone: VenireTone;
  readonly icon?: string;
  readonly actionLabel?: string;
  readonly onAction?: VoidCallback;
  readonly onDismiss?: VoidCallback;
  readonly onMuteForSession?: VoidCallback;
  readonly durationMs?: number | null;
  readonly userInitiated: boolean;
  readonly merged: number;

  constructor(init: {
    topic: VenireNotifyTopic;
    title: string;
    message?: string | null;
    tone?: VenireTone;
    icon?: string;
    actionLabel?: string;
    onAction?: VoidCallback;
    onDismiss?: VoidCallback;
    onMuteForSession?: VoidCallback;
    durationMs?: number | null;
    userInitiated?: boolean;
    merged?: number;
  }) {
    this.topic = init.topic;
    this.title = init.title;
    this.message = init.message ?? null;
    this.tone = init.tone ?? 'info';
    this.icon = init.icon;
    this.actionLabel = init.actionLabel;
    this.onAction = init.onAction;
    this.onDismiss = init.onDismiss;
    this.onMuteForSession = init.onMuteForSession;
    this.durationMs = init.durationMs ?? null;
    this.userInitiated = init.userInitiated ?? false;
    this.merged = init.merged ?? 0;
  }

  get dedupKey(): string {
    return `${this.topic.id}|${this.title}|${this.message ?? ''}`;
  }

  withMerged(count: number): VenireNotifyEvent {
    return new VenireNotifyEvent({ ...this, merged: count });
  }
}

export type VenireNotifyRenderer = (event: VenireNotifyEvent) => void;
export type VenireNotifyAllows = (topic: VenireNotifyTopic) => boolean;
export type VenireToastStyleResolver = () => VenireToastOverlaySpec;
