/**
 * Flutter -> NSH 1:1 parity for `flutter/packages/venire_design_system/lib/src/calm/`:
 * - `calm_feedback.dart`: `CalmTone`, `CalmStatusBanner`, `CalmToastCard`, `CalmToast`
 * - `calm_feedback_loading.dart`: `CalmLoading`, `CalmBottomLoaderStatus`, `CalmBottomLoader`
 * - `calm_feedback_states.dart`: `CalmEmptyState`, `CalmErrorState`, `CalmSkeletonBox`
 */
import { Canvas, Text, View, cleanup, signal, type JSX, type ViewStyle } from "nsh";
import { Button } from "nsh-m3";
import {
  useVenireExpressiveTheme,
  type VenireResolvedColors,
} from "../../../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  VenireGlyph,
  type VenireGlyphName,
} from "../../../../packages/venire-ui/src/components/icons/VenireGlyph";

export type VoidCallback = () => void;

export enum CalmTone {
  info = "info",
  success = "success",
  warning = "warning",
  danger = "danger",
}

export enum CalmBottomLoaderStatus {
  loading = "loading",
  error = "error",
  noMore = "noMore",
}

interface CalmMetricsSlice {
  readonly isPhone: boolean;
  readonly isTablet: boolean;
  readonly bodyLarge: number;
  readonly bodyCompact: number;
  readonly label: number;
  readonly caption: number;
  readonly micro: number;
}

function resolveMetrics(isPhone = false, isTablet = false): CalmMetricsSlice {
  if (isPhone || isTablet) {
    return { isPhone, isTablet: !isPhone && isTablet, bodyLarge: 16, bodyCompact: 14, label: 14, caption: 12, micro: 12 };
  }
  return { isPhone: false, isTablet: false, bodyLarge: 12.5, bodyCompact: 12, label: 11.5, caption: 11, micro: 10.5 };
}

function withAlpha(hex: string, alpha: number): string {
  const c = Math.max(0, Math.min(1, alpha));
  const m = /^#([0-9a-fA-F]{6})$/.exec(hex.trim());
  if (!m) return hex;
  const v = m[1];
  return `rgba(${Number.parseInt(v.slice(0, 2), 16)}, ${Number.parseInt(v.slice(2, 4), 16)}, ${Number.parseInt(v.slice(4, 6), 16)}, ${c.toFixed(2)})`;
}

function lerpHex(from: string, to: string, t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const m1 = /^#([0-9a-fA-F]{6})$/.exec(from.trim());
  const m2 = /^#([0-9a-fA-F]{6})$/.exec(to.trim());
  if (!m1 || !m2) return clamped < 0.5 ? from : to;
  const ch = (s: string, i: number) => Number.parseInt(s.slice(i, i + 2), 16);
  const lerp = (a: number, b: number) => Math.round(a + (b - a) * clamped);
  return `rgb(${lerp(ch(m1[1], 0), ch(m2[1], 0))}, ${lerp(ch(m1[1], 2), ch(m2[1], 2))}, ${lerp(ch(m1[1], 4), ch(m2[1], 4))})`;
}

interface CalmPalette {
  readonly bg: string; readonly surface: string; readonly surface2: string; readonly surfaceHover: string;
  readonly borderStrong: string; readonly text: string; readonly text2: string; readonly text3: string;
  readonly accent: string; readonly accentSoft: string; readonly success: string; readonly successSoft: string;
  readonly warning: string; readonly warningSoft: string; readonly danger: string; readonly dangerSoft: string;
}

function deriveCalmPalette(colors: VenireResolvedColors, isDark: boolean): CalmPalette {
  const success = isDark ? "#66BB6A" : "#2E7D32";
  const warning = isDark ? "#FFB74D" : "#D97706";
  return {
    bg: colors.surfaceContainerLow,
    surface: colors.surfaceContainerLowest,
    surface2: colors.surfaceContainerHigh,
    surfaceHover: colors.surfaceContainerHighest,
    borderStrong: withAlpha(colors.onSurfaceVariant, 0.28),
    text: colors.onSurface,
    text2: colors.onSurfaceVariant,
    text3: withAlpha(colors.onSurfaceVariant, 0.72),
    accent: colors.primary,
    accentSoft: colors.primaryContainer,
    success,
    successSoft: withAlpha(success, isDark ? 0.18 : 0.12),
    warning,
    warningSoft: withAlpha(warning, isDark ? 0.18 : 0.14),
    danger: colors.error,
    dangerSoft: withAlpha(colors.error, isDark ? 0.2 : 0.14),
  };
}

function resolveToneVisuals(
  palette: CalmPalette,
  tone: CalmTone,
): { readonly fg: string; readonly soft: string; readonly icon: VenireGlyphName } {
  if (tone === CalmTone.success) return { fg: palette.success, soft: palette.successSoft, icon: "checkCircle" };
  if (tone === CalmTone.warning) return { fg: palette.warning, soft: palette.warningSoft, icon: "warning" };
  if (tone === CalmTone.danger) return { fg: palette.danger, soft: palette.dangerSoft, icon: "error" };
  return { fg: palette.accent, soft: palette.accentSoft, icon: "info" };
}

const DEFAULT_STRINGS = {
  loadingMore: "Loading more…",
  loadFailed: "Failed to load",
  noMore: "No more items",
  retry: "Retry",
  refreshRetry: "Refresh and retry",
} as const;

// ---------------------------------------------------------------------------
// calm_feedback.dart: CalmStatusBanner & CalmToastCard
// ---------------------------------------------------------------------------

export interface CalmStatusBannerProps {
  readonly title: string;
  readonly tone?: CalmTone;
  readonly trailing?: JSX.Element;
  readonly isPhone?: boolean;
  readonly isTablet?: boolean;
}

/** 页面内语义横幅（低干扰柔和底色 + 左侧图标 + 可选右侧操作）。 */
export function CalmStatusBanner(props: CalmStatusBannerProps): JSX.Element {
  const state = useVenireExpressiveTheme()();
  const c = deriveCalmPalette(state.colors, state.isDark);
  const m = resolveMetrics(props.isPhone, props.isTablet);
  const vis = resolveToneVisuals(c, props.tone ?? CalmTone.info);
  const iconSize = m.isPhone ? 19 : m.isTablet ? 17.5 : 16;
  const containerStyle: ViewStyle = {
    flexDirection: "row", alignItems: "center", gap: 8,
    paddingHorizontal: 13, paddingVertical: m.isPhone ? 11 : 9,
    borderRadius: 13, backgroundColor: vis.soft,
  };
  return (
    <View testID="calm_status_banner" style={containerStyle}>
      <VenireGlyph name={vis.icon} size={iconSize} color={() => vis.fg} />
      <Text style={{ flex: 1, fontSize: m.bodyCompact, fontWeight: "500", color: vis.fg }}>{props.title}</Text>
      {props.trailing ?? null}
    </View>
  );
}

export interface CalmToastCardProps {
  readonly title: string;
  readonly description?: string;
  readonly tone?: CalmTone;
  readonly actionLabel?: string;
  readonly onAction?: VoidCallback;
  readonly onDismiss?: VoidCallback;
  readonly isPhone?: boolean;
  readonly isTablet?: boolean;
}

/** 顶部通知 Toast 卡片：严格垂直居中 + 内收圆头 3px 左侧色条 + 标题与详细内容。 */
export function CalmToastCard(props: CalmToastCardProps): JSX.Element {
  const state = useVenireExpressiveTheme()();
  const c = deriveCalmPalette(state.colors, state.isDark);
  const m = resolveMetrics(props.isPhone, props.isTablet);
  const vis = resolveToneVisuals(c, props.tone ?? CalmTone.info);
  const iconBoxSize = m.isPhone ? 36 : m.isTablet ? 34 : 32;
  const dismissSize = m.isPhone ? 30 : 26;
  const hasDesc = Boolean(props.description && props.description.length > 0);
  const cardStyle: ViewStyle = {
    flexDirection: "row", alignItems: "stretch", borderRadius: 16,
    backgroundColor: c.surface, borderWidth: 1, borderColor: c.borderStrong,
  };
  const stripeStyle: ViewStyle = { width: 3, minHeight: 24, borderRadius: 999, backgroundColor: vis.fg };
  const iconBoxStyle: ViewStyle = {
    width: iconBoxSize, height: iconBoxSize, borderRadius: 10,
    backgroundColor: vis.soft, alignItems: "center", justifyContent: "center",
  };
  const dismissStyle: ViewStyle = {
    width: dismissSize, height: dismissSize, borderRadius: dismissSize / 2,
    alignItems: "center", justifyContent: "center",
  };

  return (
    <View testID="calm_toast_card" style={cardStyle}>
      <View style={{ paddingLeft: 6, paddingTop: 12, paddingBottom: 12, justifyContent: "center" }}>
        <View style={stripeStyle} />
      </View>
      <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 11, paddingHorizontal: 10, paddingVertical: 11 }}>
        <View style={iconBoxStyle}>
          <VenireGlyph name={vis.icon} size={iconBoxSize * 0.53} color={() => vis.fg} />
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: hasDesc ? 2 : 0 }}>
          <Text style={{ fontSize: m.bodyLarge, fontWeight: "600", color: c.text, lineHeight: Math.round(m.bodyLarge * 1.3) }}>
            {props.title}
          </Text>
          {hasDesc ? (
            <Text style={{ fontSize: m.label, color: c.text2, lineHeight: Math.round(m.label * 1.35) }}>
              {props.description}
            </Text>
          ) : null}
        </View>
        {props.actionLabel && props.onAction ? (
          <Button
            variant="tonal"
            size="small"
            label={props.actionLabel}
            accessibilityLabel={props.actionLabel}
            onPress={() => { props.onAction?.(); props.onDismiss?.(); }}
          />
        ) : null}
        {props.onDismiss ? (
          <View role="button" accessibilityLabel="关闭通知" onPress={props.onDismiss} style={dismissStyle}>
            <VenireGlyph name="close" size={m.isPhone ? 17 : 15} color={() => c.text3} />
          </View>
        ) : null}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// calm_feedback.dart: CalmToast & CalmToastHost
// ---------------------------------------------------------------------------

export interface CalmToastShowOptions {
  readonly title: string;
  readonly description?: string;
  readonly tone?: CalmTone;
  readonly actionLabel?: string;
  readonly onAction?: VoidCallback;
  readonly durationMs?: number;
}

export interface CalmToastItem {
  readonly id: number;
  readonly title: string;
  readonly description?: string;
  readonly tone: CalmTone;
  readonly actionLabel?: string;
  readonly onAction?: VoidCallback;
  readonly durationMs: number;
  dismissing: boolean;
}

/** 顶部悬浮 Toast 控制器：最多同时显示 4 条，超出时旧通知退场。 */
export class CalmToast {
  static readonly maxVisibleToasts = 4;
  private static _items: CalmToastItem[] = [];
  private static _listeners = new Set<VoidCallback>();
  private static _nextId = 0;
  private constructor() {}

  static get items(): readonly CalmToastItem[] { return CalmToast._items.slice(); }
  static get count(): number { return CalmToast._items.length; }
  static subscribe(listener: VoidCallback): VoidCallback {
    CalmToast._listeners.add(listener);
    return () => { CalmToast._listeners.delete(listener); };
  }
  private static notify(): void {
    for (const listener of CalmToast._listeners) listener();
  }

  static show(options: CalmToastShowOptions): number {
    const item: CalmToastItem = {
      id: ++CalmToast._nextId,
      title: options.title,
      description: options.description,
      tone: options.tone ?? CalmTone.info,
      actionLabel: options.actionLabel,
      onAction: options.onAction,
      durationMs: Math.max(0, options.durationMs ?? 4000),
      dismissing: false,
    };
    CalmToast._items.push(item);
    const active = CalmToast._items.filter((e) => !e.dismissing);
    if (active.length > CalmToast.maxVisibleToasts) {
      const overflow = active.length - CalmToast.maxVisibleToasts;
      for (let i = 0; i < overflow; i++) active[i].dismissing = true;
      CalmToast._items = CalmToast._items.filter((e) => !e.dismissing);
    }
    if (CalmToast._items.length > CalmToast.maxVisibleToasts + 4) {
      CalmToast._items.splice(0, CalmToast._items.length - (CalmToast.maxVisibleToasts + 4));
    }
    CalmToast.notify();
    return item.id;
  }

  static dismissById(id: number): void {
    const before = CalmToast._items.length;
    CalmToast._items = CalmToast._items.filter((e) => e.id !== id);
    if (CalmToast._items.length !== before) CalmToast.notify();
  }

  static dismiss(options?: { immediate?: boolean }): void {
    if (!options?.immediate) {
      for (const item of CalmToast._items) item.dismissing = true;
    }
    CalmToast._items = [];
    CalmToast.notify();
  }
}

export interface CalmToastHostProps {
  readonly isWide?: boolean;
  readonly topInset?: number;
}

/** 渲染当前活跃的 `CalmToast` 队列，支持自动倒计时关闭与手动关闭。 */
export function CalmToastHost(props: CalmToastHostProps): JSX.Element {
  const version = signal(0);
  const timers = new Map<number, ReturnType<typeof setTimeout>>();
  const syncTimers = () => {
    const items = CalmToast.items;
    const aliveIds = new Set(items.map((it) => it.id));
    for (const [id, handle] of timers.entries()) {
      if (!aliveIds.has(id)) { clearTimeout(handle); timers.delete(id); }
    }
    for (const it of items) {
      if (it.durationMs > 0 && !timers.has(it.id)) {
        timers.set(it.id, setTimeout(() => { timers.delete(it.id); CalmToast.dismissById(it.id); }, it.durationMs));
      }
    }
  };
  const unsubscribe = CalmToast.subscribe(() => { syncTimers(); version.update((n) => n + 1); });
  syncTimers();
  cleanup(() => {
    unsubscribe();
    for (const handle of timers.values()) clearTimeout(handle);
    timers.clear();
  });

  version();
  const items = CalmToast.items;
  if (items.length === 0) return <View style={{ width: 0, height: 0 }} />;
  const isWide = props.isWide ?? true;
  const hostStyle: ViewStyle = {
    position: "absolute", top: (props.topInset ?? 0) + (isWide ? 56 : 12),
    right: isWide ? 16 : 12, left: isWide ? undefined : 12, maxWidth: 368, gap: 8,
  };
  return (
    <View testID="calm_toast_host" style={hostStyle}>
      {items.map((item) => (
        <CalmToastCard
          title={item.title}
          description={item.description}
          tone={item.tone}
          actionLabel={item.actionLabel}
          onAction={item.onAction}
          isPhone={!isWide}
          onDismiss={() => CalmToast.dismissById(item.id)}
        />
      ))}
    </View>
  );
}

// ---------------------------------------------------------------------------
// calm_feedback_loading.dart: CalmLoading & CalmBottomLoader
// ---------------------------------------------------------------------------

export interface CalmLoadingProps {
  readonly label?: string;
  readonly size?: number;
  readonly isPhone?: boolean;
}

/** 轻盈环形加载指示器（可带右侧短提示文案）。 */
export function CalmLoading(props: CalmLoadingProps): JSX.Element {
  const state = useVenireExpressiveTheme()();
  const c = deriveCalmPalette(state.colors, state.isDark);
  const m = resolveMetrics(props.isPhone, false);
  const size = props.size ?? 18;
  const phase = signal(0);
  const timer = setInterval(() => phase.update((p) => (p + 0.16) % (Math.PI * 2)), 32);
  cleanup(() => clearInterval(timer));
  const hasLabel = Boolean(props.label && props.label.length > 0);
  return (
    <View testID="calm_loading" style={{ flexDirection: "row", alignItems: "center", gap: hasLabel ? 9 : 0 }}>
      <Canvas
        style={{ width: size, height: size }}
        draw={(cx, box) => {
          const dim = Math.min(box.width, box.height);
          const stroke = Math.max(2, dim * 0.12);
          const radius = Math.max(2, (dim - stroke) / 2);
          const start = phase();
          cx.lineWidth = stroke; cx.lineCap = "round";
          cx.strokeStyle = withAlpha(c.accent, 0.2);
          cx.beginPath(); cx.arc(box.width / 2, box.height / 2, radius, 0, Math.PI * 2, false); cx.stroke();
          cx.strokeStyle = c.accent;
          cx.beginPath(); cx.arc(box.width / 2, box.height / 2, radius, start, start + Math.PI * 1.15, false); cx.stroke();
        }}
      />
      {hasLabel ? (
        <Text style={{ fontSize: m.bodyCompact, color: c.text2, lineHeight: Math.round(m.bodyCompact * 1.2) }}>
          {props.label}
        </Text>
      ) : null}
    </View>
  );
}

export interface CalmBottomLoaderProps {
  readonly status: CalmBottomLoaderStatus;
  readonly loadingText?: string;
  readonly errorText?: string;
  readonly noMoreText?: string;
  readonly retryLabel?: string;
  readonly onRetry?: VoidCallback;
  readonly isPhone?: boolean;
}

/** 分页列表通用底部状态条（加载中 / 加载失败点击重试 / 已全部加载）。 */
export function CalmBottomLoader(props: CalmBottomLoaderProps): JSX.Element {
  const state = useVenireExpressiveTheme()();
  const c = deriveCalmPalette(state.colors, state.isDark);
  const m = resolveMetrics(props.isPhone, false);
  return (
    <View testID="calm_bottom_loader" style={{ paddingVertical: 14, alignItems: "center", justifyContent: "center" }}>
      {props.status === CalmBottomLoaderStatus.loading ? (
        <CalmLoading label={props.loadingText ?? DEFAULT_STRINGS.loadingMore} size={m.isPhone ? 18 : 16} isPhone={props.isPhone} />
      ) : props.status === CalmBottomLoaderStatus.error ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <VenireGlyph name="error" size={m.isPhone ? 17 : 15} color={() => c.danger} />
          <Text style={{ fontSize: m.bodyCompact, color: c.text2 }}>{props.errorText ?? DEFAULT_STRINGS.loadFailed}</Text>
          {props.onRetry ? (
            <Button
              variant="tonal"
              size="small"
              label={props.retryLabel ?? DEFAULT_STRINGS.retry}
              accessibilityLabel={props.retryLabel ?? "重试加载"}
              onPress={props.onRetry}
            />
          ) : null}
        </View>
      ) : (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <View style={{ width: 24, height: 1, backgroundColor: c.borderStrong }} />
          <Text style={{ fontSize: m.caption, color: c.text3 }}>{props.noMoreText ?? DEFAULT_STRINGS.noMore}</Text>
          <View style={{ width: 24, height: 1, backgroundColor: c.borderStrong }} />
        </View>
      )}
    </View>
  );
}

// ---------------------------------------------------------------------------
// calm_feedback_states.dart: CalmEmptyState, CalmErrorState, CalmSkeletonBox
// ---------------------------------------------------------------------------

export interface CalmEmptyStateProps {
  readonly icon: VenireGlyphName;
  readonly title: string;
  readonly subtitle?: string;
  readonly action?: JSX.Element;
  readonly isPhone?: boolean;
  readonly isTablet?: boolean;
}

/** 轻盈空状态占位。 */
export function CalmEmptyState(props: CalmEmptyStateProps): JSX.Element {
  const state = useVenireExpressiveTheme()();
  const c = deriveCalmPalette(state.colors, state.isDark);
  const m = resolveMetrics(props.isPhone, props.isTablet);
  const iconCircle = m.isPhone ? 44 : m.isTablet ? 42 : 38;
  return (
    <View testID="calm_empty_state" style={{ paddingHorizontal: 16, paddingVertical: 22, borderRadius: 16, backgroundColor: c.bg, alignItems: "center", gap: 6 }}>
      <View style={{ width: iconCircle, height: iconCircle, borderRadius: iconCircle / 2, backgroundColor: c.surface, alignItems: "center", justifyContent: "center", marginBottom: 4 }}>
        <VenireGlyph name={props.icon} size={iconCircle * 0.48} color={() => c.text3} />
      </View>
      <Text style={{ fontSize: m.bodyLarge, fontWeight: "600", color: c.text }}>{props.title}</Text>
      {props.subtitle ? <Text style={{ fontSize: m.caption, color: c.text3, textAlign: "center" }}>{props.subtitle}</Text> : null}
      {props.action ? <View style={{ marginTop: 6 }}>{props.action}</View> : null}
    </View>
  );
}

export interface CalmErrorStateProps {
  readonly title: string;
  readonly errorDetail: string;
  readonly subtitle?: string;
  readonly primaryLabel?: string;
  readonly onPrimary?: VoidCallback;
  readonly onRetry?: VoidCallback;
  readonly onCopied?: VoidCallback;
  readonly retryLabel?: string;
  readonly errorDetailMaxLines?: number;
  readonly isPhone?: boolean;
}

/** 友好错误态组件：带一键复制错误详情 + 主次双按钮。 */
export function CalmErrorState(props: CalmErrorStateProps): JSX.Element {
  const state = useVenireExpressiveTheme()();
  const c = deriveCalmPalette(state.colors, state.isDark);
  const m = resolveMetrics(props.isPhone, false);
  const iconDim = m.isPhone ? 34 : 30;
  const copied = signal(false);

  const handleCopy = () => {
    const clip = (globalThis as { navigator?: { clipboard?: { writeText?: (t: string) => Promise<void> } } }).navigator?.clipboard;
    if (clip?.writeText) void clip.writeText(props.errorDetail).catch(() => undefined);
    copied.set(true);
    props.onCopied?.();
    setTimeout(() => copied.set(false), 1200);
  };

  return (
    <View testID="calm_error_state" style={{ padding: 14, borderRadius: 16, backgroundColor: c.bg, gap: 10 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 9 }}>
        <View style={{ width: iconDim, height: iconDim, borderRadius: iconDim / 2, backgroundColor: c.warningSoft, alignItems: "center", justifyContent: "center" }}>
          <VenireGlyph name="wifiOff" size={m.isPhone ? 17 : 15} color={() => c.warning} />
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
          <Text style={{ fontSize: m.bodyLarge, fontWeight: "600", color: c.text }}>{props.title}</Text>
          {props.subtitle ? <Text style={{ fontSize: m.micro, color: c.text3 }}>{props.subtitle}</Text> : null}
        </View>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, backgroundColor: c.surface }}>
        <Text style={{ flex: 1, fontSize: m.caption, color: c.text2, fontFamily: "monospace" }}>{props.errorDetail}</Text>
        <View role="button" accessibilityLabel="复制错误详情" onPress={handleCopy} style={{ padding: 4, borderRadius: 6 }}>
          <VenireGlyph name={copied() ? "check" : "copy"} size={m.isPhone ? 16 : 13.5} color={() => (copied() ? c.success : c.text3)} />
        </View>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {props.primaryLabel && props.onPrimary ? (
          <Button variant="filled" size="small" label={props.primaryLabel} accessibilityLabel={props.primaryLabel} onPress={props.onPrimary} />
        ) : null}
        {props.onRetry ? (
          <Button variant="tonal" size="small" label={props.retryLabel ?? DEFAULT_STRINGS.refreshRetry} accessibilityLabel={props.retryLabel ?? "刷新并重试"} onPress={props.onRetry} />
        ) : null}
      </View>
    </View>
  );
}

export interface CalmSkeletonBoxProps {
  readonly width?: number;
  readonly height: number;
  readonly radius?: number;
  readonly disableAnimations?: boolean;
}

/** 轻盈脉冲骨架占位块（1100ms 往返插值）。 */
export function CalmSkeletonBox(props: CalmSkeletonBoxProps): JSX.Element {
  const state = useVenireExpressiveTheme()();
  const c = deriveCalmPalette(state.colors, state.isDark);
  const progress = signal(0);
  if (!props.disableAnimations) {
    let forward = true;
    const step = 64 / 1100;
    const timer = setInterval(() => {
      const next = progress() + (forward ? step : -step);
      if (next >= 1) { forward = false; progress.set(1); }
      else if (next <= 0) { forward = true; progress.set(0); }
      else progress.set(next);
    }, 64);
    cleanup(() => clearInterval(timer));
  }
  const boxStyle: ViewStyle = {
    width: props.width, height: props.height, borderRadius: props.radius ?? 8,
    backgroundColor: lerpHex(c.surface2, c.surfaceHover, progress()),
  };
  return <View testID="calm_skeleton_box" style={boxStyle} />;
}
