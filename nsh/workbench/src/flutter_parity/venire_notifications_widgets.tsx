/**
 * Flutter -> NSH 1:1 parity for `flutter/packages/venire_notifications/lib/src/`:
 * - `notification_center.dart`: `VenireNotificationScope`, `VenireFloatingNotificationHost`
 * - `notification_settings_widgets.dart`: `VenireToastPositionPicker`, `VenireNotifyTopicsSection`
 * - `system_notifier.dart`: `VenireSystemNotificationAction`, `VenireSystemNotificationTap`,
 *   `VenireSystemNotificationHandler`, `VenireSystemNotificationChannel`, `VenireSystemNotifier`
 * - `toast_card.dart`: `VenireToastCard`
 * - `toast_overlay.dart`: `VenireToastHostView`
 */
import { View, Text, context, signal, effect, token, type JSX, type ViewStyle } from "nsh";
import {
  VENIRE_TOAST_ALIGNMENTS, VenireActiveToast, VenireAppNotification, VenireNotificationCenter,
  VenireNotifyPolicy, VenireNotifySettings, VenireNotifyTopic, VenireToastOverlayController,
  VenireToastOverlaySpec, VenireToastPosition, VenireTone, VenireTopNotificationPosition,
  type VoidCallback,
} from "./venire_notifications_core";

interface ToneStyleColors {
  readonly accent: string;
  readonly container: string;
  readonly onContainer: string;
  readonly badgeGlyph: string;
}

function resolveToneColors(tone: VenireTone): ToneStyleColors {
  switch (tone) {
    case "success": return { accent: "#2e7d32", container: token("secondary"), onContainer: token("secondary-foreground"), badgeGlyph: "✓" };
    case "warning": return { accent: "#ed6c02", container: token("muted"), onContainer: token("foreground"), badgeGlyph: "!" };
    case "error": return { accent: token("destructive"), container: token("muted"), onContainer: token("destructive"), badgeGlyph: "×" };
    case "info": return { accent: token("primary"), container: token("secondary"), onContainer: token("secondary-foreground"), badgeGlyph: "i" };
    default: return { accent: token("primary"), container: token("secondary"), onContainer: token("secondary-foreground"), badgeGlyph: "•" };
  }
}

const TOAST_POSITIONS: readonly VenireToastPosition[] = [
  VenireToastPosition.topLeft, VenireToastPosition.topCenter, VenireToastPosition.topRight,
  VenireToastPosition.middleLeft, VenireToastPosition.center, VenireToastPosition.middleRight,
  VenireToastPosition.bottomLeft, VenireToastPosition.bottomCenter, VenireToastPosition.bottomRight,
];
const alignSelfFromX = (x: number): "flex-start" | "center" | "flex-end" => (x < 0 ? "flex-start" : x > 0 ? "flex-end" : "center");
const justifyFromY = (y: number): "flex-start" | "center" | "flex-end" => (y < 0 ? "flex-start" : y > 0 ? "flex-end" : "center");

// ---------------------------------------------------------------------------
// notification_center.dart: VenireNotificationScope & VenireFloatingNotificationHost
// ---------------------------------------------------------------------------

const NotificationCenterContext = context<VenireNotificationCenter | null>(null);
export interface VenireNotificationScopeProps { center: VenireNotificationCenter; children?: JSX.Element; }
export function VenireNotificationScope(props: VenireNotificationScopeProps): JSX.Element {
  return <NotificationCenterContext.Provider value={props.center}>{props.children}</NotificationCenterContext.Provider>;
}
VenireNotificationScope.maybeOf = (): VenireNotificationCenter | null => NotificationCenterContext();
VenireNotificationScope.of = (): VenireNotificationCenter => {
  const center = NotificationCenterContext();
  if (!center) throw new Error("No VenireNotificationScope found in context");
  return center;
};

export interface VenireFloatingNotificationHostProps {
  center: VenireNotificationCenter;
  startInset?: number;
  onMuteForSession?: VoidCallback;
}

/** 独立顶部悬浮通知宿主（对齐原版 `PtiloTopNotificationOverlayHost`）。 */
export function VenireFloatingNotificationHost(props: VenireFloatingNotificationHostProps): JSX.Element {
  const tick = signal(0);
  let autoDismissTimer: ReturnType<typeof setTimeout> | null = null;
  let timerTargetId: string | null = null;

  const clearTimer = () => {
    if (autoDismissTimer !== null) { clearTimeout(autoDismissTimer); autoDismissTimer = null; }
    timerTargetId = null;
  };
  const scheduleAutoDismiss = () => {
    const items = props.center.standaloneOverlayNotifications;
    const top: VenireAppNotification | null = items.length > 0 ? items[0] : null;
    const sec = props.center.durationSeconds;
    if (!top || top.isOngoing || sec <= 0) { clearTimer(); return; }
    if (timerTargetId === top.id && autoDismissTimer !== null) return;
    clearTimer();
    timerTargetId = top.id;
    autoDismissTimer = setTimeout(() => {
      autoDismissTimer = null; timerTargetId = null;
      const current = props.center.activeFor(top.channel);
      if (current && current.id === top.id && !current.isOngoing) {
        if (current.onDismiss) current.onDismiss(); else props.center.clear(top.channel);
      }
    }, Math.min(30, Math.max(3, sec)) * 1000);
  };

  effect(() => {
    const onChanged = () => { scheduleAutoDismiss(); tick.update((n) => n + 1); };
    props.center.addListener(onChanged);
    scheduleAutoDismiss();
    return () => { clearTimer(); props.center.removeListener(onChanged); };
  });

  tick();
  const items = props.center.standaloneOverlayNotifications;
  if (items.length === 0) return <View style={{ width: 0, height: 0 }} />;

  const active = items[0];
  const colors = resolveToneColors(active.tone);
  const topOffset = props.center.topPosition === VenireTopNotificationPosition.belowTopBar ? 60 : 10;
  const alignItems: "center" | "flex-end" = props.center.topPosition === VenireTopNotificationPosition.topEnd ? "flex-end" : "center";
  const muteHandler = active.onMuteForSession ?? props.onMuteForSession;
  const handleMute = () => { if (muteHandler) muteHandler(); props.center.muteForSession(); };
  const handleDismiss = () => { if (active.onDismiss) active.onDismiss(); else props.center.clear(active.channel); };

  const overlayStyle: ViewStyle = { position: "absolute", top: 0, left: 0, right: 0, paddingLeft: (props.startInset ?? 0) + 12, paddingRight: 12, paddingTop: topOffset, alignItems };
  const pillStyle: ViewStyle = { maxWidth: 440, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: colors.container, borderWidth: 1, borderColor: colors.accent };
  const actionBtnStyle: ViewStyle = { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: token("primary") };
  const iconBtnStyle: ViewStyle = { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" };

  return (
    <View style={overlayStyle}>
      <View style={pillStyle}>
        <Text style={{ color: colors.accent, fontSize: 14, fontWeight: "700" }}>{colors.badgeGlyph}</Text>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ color: colors.onContainer, fontSize: 13, fontWeight: "700" }}>{active.title}</Text>
          {active.detailText.length > 0 && active.detailText !== active.title ? (
            <Text style={{ color: token("muted-foreground"), fontSize: 11 }}>{active.detailText}</Text>
          ) : null}
        </View>
        {active.actionLabel && active.onPrimaryAction ? (
          <View role="button" accessibilityLabel={active.actionLabel} onPress={active.onPrimaryAction} style={actionBtnStyle}>
            <Text style={{ color: token("primary-foreground"), fontSize: 12, fontWeight: "600" }}>{active.actionLabel}</Text>
          </View>
        ) : null}
        {muteHandler ? (
          <View role="button" accessibilityLabel="本次运行静音" onPress={handleMute} style={iconBtnStyle}>
            <Text style={{ color: colors.onContainer, fontSize: 12 }}>静</Text>
          </View>
        ) : null}
        {!active.isOngoing ? (
          <View role="button" accessibilityLabel="关闭通知" onPress={handleDismiss} style={iconBtnStyle}>
            <Text style={{ color: colors.onContainer, fontSize: 14 }}>×</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// notification_settings_widgets.dart:
// VenireToastPositionPicker & VenireNotifyTopicsSection
// ---------------------------------------------------------------------------

export interface VenireToastPositionPickerProps {
  value: VenireToastPosition;
  onChanged: (position: VenireToastPosition) => void;
  labelBuilder?: (position: VenireToastPosition) => string;
}

const DEFAULT_POSITION_LABELS: Readonly<Record<VenireToastPosition, string>> = {
  [VenireToastPosition.topLeft]: "左上", [VenireToastPosition.topCenter]: "顶部居中", [VenireToastPosition.topRight]: "右上",
  [VenireToastPosition.middleLeft]: "左中", [VenireToastPosition.center]: "居中", [VenireToastPosition.middleRight]: "右中",
  [VenireToastPosition.bottomLeft]: "左下", [VenireToastPosition.bottomCenter]: "底部居中", [VenireToastPosition.bottomRight]: "右下",
};

/** 九宫格提示条停靠位置选择器（提取自 Rossi `ToastSettingPage`）。 */
export function VenireToastPositionPicker(props: VenireToastPositionPickerProps): JSX.Element {
  const labelOf = props.labelBuilder ?? VenireToastPositionPicker.defaultLabel;
  const gridStyle: ViewStyle = { flexDirection: "row", flexWrap: "wrap", gap: 8, maxWidth: 192 };
  return (
    <View style={{ gap: 10 }}>
      <Text style={{ color: token("primary"), fontSize: 13, fontWeight: "700" }}>{labelOf(props.value)}</Text>
      <View style={gridStyle}>
        {TOAST_POSITIONS.map((pos) => {
          const selected = pos === props.value;
          const label = labelOf(pos);
          const align = VENIRE_TOAST_ALIGNMENTS[pos];
          const cellStyle: ViewStyle = {
            width: 56, height: 38, padding: 5, borderRadius: 10,
            backgroundColor: selected ? token("secondary") : token("muted"),
            borderWidth: selected ? 2 : 1, borderColor: selected ? token("primary") : token("border"),
            justifyContent: justifyFromY(align.y), alignItems: alignSelfFromX(align.x),
          };
          const barStyle: ViewStyle = { width: 16, height: 6, borderRadius: 2, backgroundColor: selected ? token("primary") : token("muted-foreground") };
          return (
            <View role="button" accessibilityLabel={`停靠位置：${label}`} accessibilityState={{ selected }} onPress={() => props.onChanged(pos)} style={cellStyle}>
              <View style={barStyle} />
            </View>
          );
        })}
      </View>
    </View>
  );
}
VenireToastPositionPicker.defaultLabel = (pos: VenireToastPosition): string => DEFAULT_POSITION_LABELS[pos];

export interface VenireNotifyTopicsSectionProps {
  topics: readonly VenireNotifyTopic[];
  settings: VenireNotifySettings;
  onTopicChanged: (topic: VenireNotifyTopic, enabled: boolean) => void;
  onReset?: VoidCallback;
  title?: string;
  masterOffNote?: string;
  actionFeedbackNote?: string;
  resetLabel?: string;
}

/** 逐事项后台通知开关面板（提取自 Rossi `NotifySettingPage`）。 */
export function VenireNotifyTopicsSection(props: VenireNotifyTopicsSectionProps): JSX.Element {
  const title = props.title ?? "后台提示逐事项开关";
  const masterOffNote = props.masterOffNote ?? "当前应用内通知总开关已关闭，下方逐事项配置已保留但暂不弹出。";
  const actionFeedbackNote = props.actionFeedbackNote ?? "操作反馈（收藏、保存、复制、手动同步）不受静音影响，确保每次点击都有回应。";
  const resetLabel = props.resetLabel ?? "恢复默认提示策略";
  const ambientTopics = props.topics.filter((t) => t.policy === VenireNotifyPolicy.ambient);
  const sectionStyle: ViewStyle = { padding: 14, borderRadius: 20, backgroundColor: token("card"), borderWidth: 1, borderColor: token("border"), gap: 8 };

  return (
    <View style={sectionStyle}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Text style={{ flex: 1, color: token("foreground"), fontSize: 14, fontWeight: "700" }}>{title}</Text>
        {props.onReset ? (
          <View role="button" accessibilityLabel={resetLabel} onPress={props.onReset} style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 }}>
            <Text style={{ color: token("primary"), fontSize: 12, fontWeight: "600" }}>{resetLabel}</Text>
          </View>
        ) : null}
      </View>
      {!props.settings.enabled || props.settings.sessionMuted ? (
        <View style={{ paddingHorizontal: 10, paddingVertical: 8, borderRadius: 12, backgroundColor: token("secondary") }}>
          <Text style={{ color: token("secondary-foreground"), fontSize: 12 }}>{masterOffNote}</Text>
        </View>
      ) : null}
      {ambientTopics.map((topic) => {
        const enabled = props.settings.topicEnabled(topic);
        const label = topic.label ?? topic.id;
        const switchTrackStyle: ViewStyle = {
          width: 44, height: 26, borderRadius: 13, padding: 3,
          backgroundColor: enabled ? token("primary") : token("muted"),
          borderWidth: 1, borderColor: enabled ? token("primary") : token("border"),
          justifyContent: "center", alignItems: enabled ? "flex-end" : "flex-start",
        };
        const thumbStyle: ViewStyle = { width: 18, height: 18, borderRadius: 9, backgroundColor: enabled ? token("primary-foreground") : token("muted-foreground") };
        return (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 4 }}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={{ color: token("foreground"), fontSize: 14, fontWeight: "600" }}>{label}</Text>
              {topic.hint && topic.hint.length > 0 ? <Text style={{ color: token("muted-foreground"), fontSize: 12 }}>{topic.hint}</Text> : null}
            </View>
            <View role="button" accessibilityLabel={`${enabled ? "关闭" : "开启"}${label}`} accessibilityState={{ checked: enabled }} onPress={() => props.onTopicChanged(topic, !enabled)} style={switchTrackStyle}>
              <View style={thumbStyle} />
            </View>
          </View>
        );
      })}
      <Text style={{ color: token("muted-foreground"), fontSize: 12 }}>{actionFeedbackNote}</Text>
    </View>
  );
}

// ---------------------------------------------------------------------------
// system_notifier.dart
// ---------------------------------------------------------------------------

export class VenireSystemNotificationAction {
  readonly id: string;
  readonly label: string;
  readonly opensApp: boolean;
  constructor(init: { id: string; label: string; opensApp?: boolean }) {
    this.id = init.id; this.label = init.label; this.opensApp = init.opensApp ?? true;
  }
}

export class VenireSystemNotificationTap {
  readonly payload: string;
  readonly actionId: string | null;
  constructor(init: { payload: string; actionId?: string | null }) {
    this.payload = init.payload; this.actionId = init.actionId ?? null;
  }
}

export type VenireSystemNotificationHandler = (tap: VenireSystemNotificationTap) => void | Promise<void>;

export class VenireSystemNotificationChannel {
  readonly id: string;
  readonly name: string;
  readonly description?: string;
  readonly highImportance: boolean;
  constructor(init: { id: string; name: string; description?: string; highImportance?: boolean }) {
    this.id = init.id; this.name = init.name; this.description = init.description; this.highImportance = init.highImportance ?? false;
  }
  static readonly downloadProgress = new VenireSystemNotificationChannel({ id: "venire_download_progress", name: "Download progress" });
  static readonly downloadResult = new VenireSystemNotificationChannel({ id: "venire_download_result", name: "Download result", highImportance: true });
}

export interface SystemNotificationDispatchPayload {
  readonly id: number; readonly title: string; readonly body?: string; readonly payload?: string;
  readonly channel: VenireSystemNotificationChannel; readonly ongoing?: boolean;
  readonly progress?: number | null; readonly actions?: readonly VenireSystemNotificationAction[];
}

export interface SystemNotificationBridge {
  initialize(): Promise<boolean>;
  requestPermission(): Promise<boolean>;
  show(notification: SystemNotificationDispatchPayload): Promise<void>;
  cancel(id: number): Promise<void>;
}

interface PendingNotificationResponse { readonly payload?: string; readonly actionId?: string | null; }
const defaultBridge: SystemNotificationBridge = {
  async initialize(): Promise<boolean> { return typeof globalThis !== "undefined"; },
  async requestPermission(): Promise<boolean> { return true; },
  async show(): Promise<void> { /* 无原生桥时安全降级 */ },
  async cancel(): Promise<void> { /* 安全降级 */ },
};

/** 跨 Rossi / Ptilo / Unified 共享的系统通知后端。 */
export class VenireSystemNotifier {
  private static _instance: VenireSystemNotifier | null = null;
  private readonly _plugin: SystemNotificationBridge;
  private readonly _handlers = new Map<string, VenireSystemNotificationHandler>();
  private _initPromise: Promise<boolean> | null = null;
  private _pendingLaunch: PendingNotificationResponse | null = null;

  constructor(plugin: SystemNotificationBridge = defaultBridge) { this._plugin = plugin; }
  static get instance(): VenireSystemNotifier { return (VenireSystemNotifier._instance ??= new VenireSystemNotifier(defaultBridge)); }
  static overrideInstance(notifier: VenireSystemNotifier | null): void { VenireSystemNotifier._instance = notifier; }
  get plugin(): SystemNotificationBridge { return this._plugin; }
  static get isSupportedPlatform(): boolean { return true; }
  static encodePayload(prefix: string, payload: string): string { return `${prefix}|${payload}`; }

  /** 由稳定键派生 31 位正整数通知 ID（FNV-1a）。 */
  static stableId(key: string): number {
    let hash = 0x811c9dc5;
    for (let i = 0; i < key.length; i++) { hash ^= key.charCodeAt(i); hash = Math.imul(hash, 0x01000193) >>> 0; }
    return hash & 0x7fffffff;
  }

  async ensureInitialized(): Promise<boolean> {
    if (!this._initPromise) this._initPromise = this._plugin.initialize().catch(() => false);
    return this._initPromise;
  }
  async requestPermission(): Promise<boolean> {
    if (!(await this.ensureInitialized())) return false;
    try { return await this._plugin.requestPermission(); } catch { return false; }
  }
  registerHandler(prefix: string, handler: VenireSystemNotificationHandler): void {
    this._handlers.set(prefix, handler);
    const pending = this._pendingLaunch;
    if (pending && (pending.payload ?? "").startsWith(`${prefix}|`)) { this._pendingLaunch = null; this.dispatchResponse(pending); }
  }
  unregisterHandler(prefix: string): void { this._handlers.delete(prefix); }

  dispatchResponse(response: PendingNotificationResponse): void {
    const raw = response.payload ?? "";
    const sep = raw.indexOf("|");
    if (sep <= 0) return;
    const handler = this._handlers.get(raw.slice(0, sep));
    if (!handler) { this._pendingLaunch = response; return; }
    const actionId = response.actionId && response.actionId.length > 0 ? response.actionId : null;
    void Promise.resolve().then(() => handler(new VenireSystemNotificationTap({ payload: raw.slice(sep + 1), actionId }))).catch(() => undefined);
  }

  async showProgress(params: {
    key: string; title: string; body?: string; progress?: number | null;
    channel?: VenireSystemNotificationChannel; payload?: string; actions?: readonly VenireSystemNotificationAction[];
  }): Promise<void> {
    if (!(await this.ensureInitialized())) return;
    const progress = params.progress == null ? null : Math.min(1, Math.max(0, params.progress));
    await this._safeShow({ id: VenireSystemNotifier.stableId(params.key), title: params.title, body: params.body, payload: params.payload, channel: params.channel ?? VenireSystemNotificationChannel.downloadProgress, ongoing: true, progress, actions: params.actions });
  }
  async showResult(params: {
    key: string; title: string; body?: string; channel?: VenireSystemNotificationChannel;
    payload?: string; actions?: readonly VenireSystemNotificationAction[];
  }): Promise<void> {
    if (!(await this.ensureInitialized())) return;
    await this._safeShow({ id: VenireSystemNotifier.stableId(params.key), title: params.title, body: params.body, payload: params.payload, channel: params.channel ?? VenireSystemNotificationChannel.downloadResult, ongoing: false, actions: params.actions });
  }
  async cancel(key: string): Promise<void> {
    if (!(await this.ensureInitialized())) return;
    try { await this._plugin.cancel(VenireSystemNotifier.stableId(key)); } catch { /* 安全降级 */ }
  }
  private async _safeShow(payload: SystemNotificationDispatchPayload): Promise<void> {
    try { await this._plugin.show(payload); } catch { /* 安全降级 */ }
  }
}

// ---------------------------------------------------------------------------
// toast_card.dart & toast_overlay.dart
// ---------------------------------------------------------------------------

export interface VenireToastCardProps {
  title: string; spec: VenireToastOverlaySpec; onDismiss: VoidCallback;
  message?: string; tone?: VenireTone; icon?: string; actionLabel?: string;
  onAction?: VoidCallback; onMuteForSession?: VoidCallback; muteTooltip?: string;
}

/** 统一应用内通知卡片（同步倒计时进度条、强调色条与操作按钮）。 */
export function VenireToastCard(props: VenireToastCardProps): JSX.Element {
  const colors = resolveToneColors(props.tone ?? "info");
  const progress = signal(1);
  const totalMs = props.spec.durationMs;
  const hasBody = Boolean(props.message && props.message.trim().length > 0);
  const muteTooltip = props.muteTooltip ?? "本次运行静音";

  effect(() => {
    if (!props.spec.showsCountdown || totalMs <= 0) return;
    const startedAt = Date.now();
    const timer = setInterval(() => {
      const ratio = Math.max(0, 1 - (Date.now() - startedAt) / totalMs);
      progress.set(ratio);
      if (ratio <= 0) clearInterval(timer);
    }, 80);
    return () => clearInterval(timer);
  });

  const cardStyle: ViewStyle = { minHeight: 48, maxWidth: props.spec.maxWidth, opacity: props.spec.opacity, borderRadius: 16, backgroundColor: token("card"), borderWidth: 1, borderColor: token("border"), overflow: "hidden" };
  const actionBtnStyle: ViewStyle = { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: token("primary") };
  const iconBtnStyle: ViewStyle = { padding: 5, borderRadius: 8 };
  const progressFillStyle: ViewStyle = { height: 3, width: `${Math.round(progress() * 100)}%`, backgroundColor: colors.accent };

  return (
    <View style={cardStyle}>
      <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 10, paddingVertical: 10, gap: 10 }}>
        <View style={{ width: 3, minHeight: 22, borderRadius: 2, backgroundColor: colors.accent }} />
        {props.spec.showIcon ? (
          <View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: colors.container, alignItems: "center", justifyContent: "center" }}>
            <Text style={{ color: colors.accent, fontSize: 15, fontWeight: "700" }}>{colors.badgeGlyph}</Text>
          </View>
        ) : null}
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Text style={{ color: token("foreground"), fontSize: 13, fontWeight: "700" }}>{props.title}</Text>
          {hasBody ? <Text style={{ color: token("muted-foreground"), fontSize: 12 }}>{props.message}</Text> : null}
        </View>
        {props.actionLabel && props.onAction ? (
          <View role="button" accessibilityLabel={props.actionLabel} onPress={() => { props.onAction?.(); props.onDismiss(); }} style={actionBtnStyle}>
            <Text style={{ color: token("primary-foreground"), fontSize: 12, fontWeight: "600" }}>{props.actionLabel}</Text>
          </View>
        ) : null}
        {props.onMuteForSession ? (
          <View role="button" accessibilityLabel={muteTooltip} onPress={() => { props.onMuteForSession?.(); props.onDismiss(); }} style={iconBtnStyle}>
            <Text style={{ color: token("muted-foreground"), fontSize: 12 }}>静</Text>
          </View>
        ) : null}
        {props.spec.showClose ? (
          <View role="button" accessibilityLabel="关闭提示条" onPress={props.onDismiss} style={iconBtnStyle}>
            <Text style={{ color: token("muted-foreground"), fontSize: 14 }}>×</Text>
          </View>
        ) : null}
      </View>
      {props.spec.showsCountdown ? (
        <View style={{ height: 3, backgroundColor: token("muted") }}><View style={progressFillStyle} /></View>
      ) : null}
    </View>
  );
}

export interface VenireToastHostViewProps { controller: VenireToastOverlayController; }

/** 九宫格浮层本体：按对齐分组，各自堆叠并支持关闭。 */
export function VenireToastHostView(props: VenireToastHostViewProps): JSX.Element {
  const tick = signal(0);
  effect(() => {
    const onChanged = () => tick.update((n) => n + 1);
    props.controller.addListener(onChanged);
    return () => props.controller.removeListener(onChanged);
  });

  tick();
  const groups = new Map<string, VenireActiveToast[]>();
  for (const toast of props.controller.toasts) {
    const key = `${toast.spec.alignment.x},${toast.spec.alignment.y}`;
    const list = groups.get(key) ?? [];
    list.push(toast);
    groups.set(key, list);
  }
  if (groups.size === 0) return <View style={{ width: 0, height: 0 }} />;

  return (
    <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}>
      {[...groups.entries()].map(([key, toasts]) => {
        const latest = toasts[toasts.length - 1].spec;
        const align = latest.alignment;
        const ordered = align.y >= 0 ? [...toasts].reverse() : toasts;
        const groupStyle: ViewStyle = {
          position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
          paddingLeft: latest.edgePadding, paddingRight: latest.edgePadding,
          paddingTop: latest.edgePadding + (align.y < 0 ? latest.topInsetOffset : 0),
          paddingBottom: latest.edgePadding,
          justifyContent: justifyFromY(align.y), alignItems: alignSelfFromX(align.x), gap: 8,
        };
        return (
          <View style={groupStyle}>
            {ordered.map((toast) => (
              <VenireToastCard
                title={toast.title} message={toast.message} tone={toast.tone}
                icon={toast.icon} spec={toast.spec} actionLabel={toast.actionLabel}
                onAction={toast.onAction} onMuteForSession={toast.onMuteForSession}
                onDismiss={() => props.controller.dismiss(toast.id)}
              />
            ))}
          </View>
        );
      })}
    </View>
  );
}
