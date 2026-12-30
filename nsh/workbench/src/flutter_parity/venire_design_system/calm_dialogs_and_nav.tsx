/**
 * Flutter -> NSH 1:1 parity for `flutter/packages/venire_design_system/lib/src/calm/`:
 * - `calm_dialog.dart`: `CalmDialogSurface`, `showCalmDialog`, `showCalmSheet`
 * - `calm_multi_choice_dialog.dart`: `showCalmMultiChoiceDialog`, `VenireMultiChoiceOption`, `showVenireMultiChoiceDialog`
 * - `calm_overlay_actions.dart`: `CalmPopupMenuEntry`, `showCalmContextMenu`, `CalmPopupMenuButton`, `CalmBatchActionBar`, `CalmSpeedDial`
 * - Re-exports Part 2 (`calm_display.dart` & `calm_navigation.dart`) and theme helpers.
 */
import { Scroll, Text, View, cleanup, signal, type JSX } from "nsh";
import { Button, Divider, IconButton } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { VenireGlyph } from "../../../../packages/venire-ui/src/components/icons/VenireGlyph";
import {
  CALM_DESKTOP_METRICS,
  CalmLayoutMode,
  CalmTone,
  calmToneStyle,
  deriveCalmPalette,
  resolveCalmMetrics,
  withHexAlpha,
  type CalmIconInput,
  type CalmResolvedMetrics,
  type CalmSemanticPalette,
  type ValueChanged,
  type VoidCallback,
} from "./calm_dialogs_and_nav_theme";

export * from "./calm_dialogs_and_nav_part2";

// ---------------------------------------------------------------------------
// Imperative overlay coordinator for showCalmDialog / showCalmSheet / menu
// ---------------------------------------------------------------------------

export interface CalmDialogContext {
  pop<T>(result?: T | null): void;
}

interface OverlayRecord {
  readonly id: number;
  readonly render: () => JSX.Element;
}

let nextOverlayId = 1;
const activeOverlays: OverlayRecord[] = [];
const overlayListeners = new Set<VoidCallback>();

function notifyOverlays(): void {
  for (const listener of overlayListeners) listener();
}

function pushOverlay<T>(factory: (close: (result?: T | null) => void) => JSX.Element): Promise<T | null> {
  return new Promise<T | null>((resolve) => {
    const id = nextOverlayId++;
    let settled = false;
    const close = (result?: T | null) => {
      if (settled) return;
      settled = true;
      const idx = activeOverlays.findIndex((o) => o.id === id);
      if (idx >= 0) activeOverlays.splice(idx, 1);
      notifyOverlays();
      resolve(result ?? null);
    };
    activeOverlays.push({ id, render: () => factory(close) });
    notifyOverlays();
  });
}

/** 挂载在应用根节点，承接 `showCalmDialog` / `showCalmSheet` / `showCalmContextMenu`。 */
export function CalmOverlayHost(): JSX.Element {
  const tick = signal(0);
  const onSync = () => tick.update((n) => n + 1);
  overlayListeners.add(onSync);
  cleanup(() => overlayListeners.delete(onSync));
  tick();
  if (activeOverlays.length === 0) return <View style={{ width: 0, height: 0 }} />;
  return (
    <View testID="calm_overlay_host" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: 100 }}>
      {activeOverlays.map((entry) => (
        <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}>
          {entry.render()}
        </View>
      ))}
    </View>
  );
}

// ---------------------------------------------------------------------------
// calm_dialog.dart: CalmDialogSurface, showCalmDialog, showCalmSheet
// ---------------------------------------------------------------------------

export interface CalmDialogSurfaceProps {
  readonly title: string;
  readonly body: JSX.Element;
  readonly subtitle?: string;
  readonly icon?: CalmIconInput;
  readonly badge?: string;
  readonly tone?: CalmTone;
  readonly actions?: readonly JSX.Element[];
  readonly onClose?: VoidCallback;
  readonly isBottomSheet?: boolean;
  readonly layoutMode?: CalmLayoutMode;
}

/** 基础弹窗容器（桌面居中圆角卡片 / 手机底部带抓手滑出，头部严格居中对齐）。 */
export function CalmDialogSurface(props: CalmDialogSurfaceProps): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const c = deriveCalmPalette(theme().colors, theme().isDark);
  const m = resolveCalmMetrics(props.layoutMode);
  const isSheet = props.isBottomSheet ?? false;
  const badgeFontSize = m.isMobile ? m.badge : 10;
  const tone = calmToneStyle(c, props.tone ?? CalmTone.info);
  const iconBoxSize = m.isPhone ? 38 : 34;
  const actions = props.actions ?? [];

  return (
    <View
      testID="calm_dialog_surface"
      style={{
        backgroundColor: c.surface, borderColor: c.border, borderWidth: 1,
        borderTopLeftRadius: isSheet ? 24 : 20, borderTopRightRadius: isSheet ? 24 : 20,
        borderBottomLeftRadius: isSheet ? 0 : 20, borderBottomRightRadius: isSheet ? 0 : 20,
        overflow: "hidden", width: "100%",
      }}
    >
      {isSheet ? (
        <View style={{ alignItems: "center", paddingTop: 10 }}>
          <View style={{ width: 36, height: 4, borderRadius: 999, backgroundColor: c.borderStrong }} />
        </View>
      ) : null}

      <View style={{ flexDirection: "row", alignItems: "center", paddingLeft: 18, paddingRight: 14, paddingTop: 16, paddingBottom: 10, gap: 11 }}>
        {props.icon != null ? (
          <View style={{ width: iconBoxSize, height: iconBoxSize, borderRadius: 11, backgroundColor: tone.bg, alignItems: "center", justifyContent: "center" }}>
            <VenireGlyph name={props.icon} size={m.isPhone ? 20 : 18} color={() => tone.fg} />
          </View>
        ) : null}
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Text style={{ fontSize: m.appBarTitle, fontWeight: "600", color: c.text }}>{props.title}</Text>
            {props.badge != null ? (
              <View style={{ minHeight: m.isPhone ? 22 : 18, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999, backgroundColor: c.accentSoft, alignItems: "center", justifyContent: "center" }}>
                <Text style={{ fontSize: badgeFontSize, fontWeight: "600", color: c.accent }}>{props.badge}</Text>
              </View>
            ) : null}
          </View>
          {props.subtitle != null ? <Text style={{ fontSize: m.label, color: c.text3 }}>{props.subtitle}</Text> : null}
        </View>
        {props.onClose != null ? (
          <IconButton accessibilityLabel="关闭弹窗" variant="text" size={32} onPress={props.onClose}>
            <VenireGlyph name="close" size={16} color={() => c.text2} />
          </IconButton>
        ) : null}
      </View>

      <Scroll style={{ maxHeight: 460 }} contentStyle={{ paddingLeft: 18, paddingRight: 18, paddingTop: 4, paddingBottom: 16 }}>
        {props.body}
      </Scroll>

      {actions.length > 0 ? (
        <View style={{ width: "100%", backgroundColor: withHexAlpha(c.bg, 0.65), paddingLeft: 16, paddingRight: 16, paddingTop: 10, paddingBottom: 12, flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end", alignItems: "center", gap: 8 }}>
          {actions.map((a) => a)}
        </View>
      ) : null}
    </View>
  );
}

export interface ShowCalmDialogOptions {
  readonly title: string;
  readonly bodyBuilder: (dialogContext: CalmDialogContext) => JSX.Element;
  readonly subtitle?: string;
  readonly icon?: CalmIconInput;
  readonly badge?: string;
  readonly tone?: CalmTone;
  readonly actionsBuilder?: (dialogContext: CalmDialogContext) => readonly JSX.Element[];
  readonly maxWidth?: number;
  readonly barrierDismissible?: boolean;
  readonly preventPop?: boolean;
  readonly useRootNavigator?: boolean;
  readonly viewportWidth?: number;
}

/** 统一自适应弹窗入口：窄屏手机底部弹出，平板与桌面端居中卡片弹出。 */
export function showCalmDialog<T>(options: ShowCalmDialogOptions): Promise<T | null> {
  const isPhone = (options.viewportWidth ?? 960) < 600;
  const barrierDismissible = options.barrierDismissible ?? true;
  const maxWidth = options.maxWidth ?? 420;

  return pushOverlay<T>((close) => {
    const ctx: CalmDialogContext = {
      pop: <R,>(result?: R | null) => {
        if (options.preventPop && result === undefined) return;
        close((result as unknown as T | null) ?? null);
      },
    };
    const surface = (
      <CalmDialogSurface
        title={options.title} subtitle={options.subtitle} icon={options.icon} badge={options.badge} tone={options.tone}
        isBottomSheet={isPhone} layoutMode={isPhone ? CalmLayoutMode.phone : CalmLayoutMode.desktop}
        onClose={barrierDismissible && !options.preventPop ? () => close(null) : undefined}
        body={options.bodyBuilder(ctx)} actions={options.actionsBuilder?.(ctx) ?? []}
      />
    );
    return (
      <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, justifyContent: isPhone ? "flex-end" : "center", alignItems: "center", padding: isPhone ? 0 : 24 }}>
        <View
          role="button"
          accessibilityLabel="点击遮罩关闭弹窗"
          onPress={barrierDismissible && !options.preventPop ? () => close(null) : undefined}
          style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0, 0, 0, 0.28)" }}
        />
        <View style={{ width: "100%", maxWidth: isPhone ? undefined : maxWidth }}>{surface}</View>
      </View>
    );
  });
}

export interface ShowCalmSheetOptions {
  readonly title: string;
  readonly builder: (sheetContext: CalmDialogContext) => JSX.Element;
  readonly desktopWidth?: number;
  readonly viewportWidth?: number;
}

/** 自适应抽屉：手机底部滑出 BottomSheet，平板与桌面右侧滑出 SideSheet。 */
export function showCalmSheet<T>(options: ShowCalmSheetOptions): Promise<T | null> {
  const isPhone = (options.viewportWidth ?? 960) < 600;
  const desktopWidth = options.desktopWidth ?? 340;
  return pushOverlay<T>((close) => {
    const ctx: CalmDialogContext = { pop: <R,>(result?: R | null) => close((result as unknown as T | null) ?? null) };
    if (isPhone) {
      return (
        <View style={{ flex: 1, justifyContent: "flex-end" }}>
          <View role="button" accessibilityLabel="点击遮罩关闭抽屉" onPress={() => close(null)} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0, 0, 0, 0.26)" }} />
          <CalmDialogSurface title={options.title} isBottomSheet={true} layoutMode={CalmLayoutMode.phone} onClose={() => close(null)} body={options.builder(ctx)} />
        </View>
      );
    }
    return (
      <View style={{ flex: 1, flexDirection: "row", justifyContent: "flex-end" }}>
        <View role="button" accessibilityLabel="点击遮罩关闭侧边抽屉" onPress={() => close(null)} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0, 0, 0, 0.26)" }} />
        <CalmSideSheetPanel title={options.title} width={desktopWidth} onClose={() => close(null)}>{options.builder(ctx)}</CalmSideSheetPanel>
      </View>
    );
  });
}

function CalmSideSheetPanel(props: { readonly title: string; readonly width: number; readonly onClose: VoidCallback; readonly children: JSX.Element }): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const c = deriveCalmPalette(theme().colors, theme().isDark);
  return (
    <View style={{ width: props.width, height: "100%", backgroundColor: c.surface }}>
      <View style={{ flexDirection: "row", alignItems: "center", paddingLeft: 18, paddingRight: 12, paddingTop: 14, paddingBottom: 12, gap: 8 }}>
        <Text style={{ flex: 1, fontSize: CALM_DESKTOP_METRICS.appBarTitle, fontWeight: "600", color: c.text }}>{props.title}</Text>
        <IconButton accessibilityLabel="关闭侧边抽屉" variant="text" size={32} onPress={props.onClose}>
          <VenireGlyph name="close" size={16} color={() => c.text2} />
        </IconButton>
      </View>
      <Divider />
      <Scroll style={{ flex: 1 }} contentStyle={{ padding: 18 }}>{props.children}</Scroll>
    </View>
  );
}

// ---------------------------------------------------------------------------
// calm_multi_choice_dialog.dart
// ---------------------------------------------------------------------------

export interface CalmMultiChoiceOptionItem<T> {
  readonly value: T;
  readonly label: string;
  readonly subtitle?: string | null;
}

export interface ShowCalmMultiChoiceDialogOptions<T> {
  readonly title: string;
  readonly subtitle?: string;
  readonly options: readonly CalmMultiChoiceOptionItem<T>[];
  readonly initialSelected?: Iterable<T>;
  readonly confirmLabel?: string;
  readonly cancelLabel?: string;
  readonly maxWidth?: number;
}

/** 封装好的滚动多选列表弹窗（支持全选/清空、实时已选数量）。 */
export function showCalmMultiChoiceDialog<T>(options: ShowCalmMultiChoiceDialogOptions<T>): Promise<Set<T> | null> {
  const selected = new Set<T>(options.initialSelected ?? []);
  const cancelLabel = options.cancelLabel ?? "取消";
  const confirmLabel = options.confirmLabel ?? "确定";
  return showCalmDialog<Set<T>>({
    title: options.title,
    subtitle: options.subtitle,
    maxWidth: options.maxWidth ?? 420,
    bodyBuilder: () => <CalmMultiChoiceBody options={options.options} selected={selected} />,
    actionsBuilder: (ctx) => [
      <Button variant="text" label={cancelLabel} accessibilityLabel={cancelLabel} onPress={() => ctx.pop(null)} />,
      <Button variant="filled" label={confirmLabel} accessibilityLabel={confirmLabel} onPress={() => ctx.pop(new Set(selected))} />,
    ],
  });
}

function CalmMultiChoiceBody<T>(props: { readonly options: readonly CalmMultiChoiceOptionItem<T>[]; readonly selected: Set<T> }): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const c = deriveCalmPalette(theme().colors, theme().isDark);
  const m = CALM_DESKTOP_METRICS;
  const tick = signal(0);
  tick();
  const allSelected = props.options.length > 0 && props.selected.size === props.options.length;
  return (
    <View style={{ width: "100%", gap: 6 }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text style={{ fontSize: m.label, color: c.text3 }}>{`已选 ${props.selected.size} / ${props.options.length}`}</Text>
        <Button
          variant="text"
          label={allSelected ? "取消全选" : "全选"}
          accessibilityLabel={allSelected ? "取消全选选项" : "全选全部选项"}
          onPress={() => {
            if (allSelected) props.selected.clear();
            else for (const opt of props.options) props.selected.add(opt.value);
            tick.update((n) => n + 1);
          }}
        />
      </View>
      <Scroll style={{ maxHeight: 280 }} contentStyle={{ gap: 2 }}>
        {props.options.map((opt, idx) => {
          const checked = props.selected.has(opt.value);
          return (
            <View
              role="button"
              accessibilityLabel={`${checked ? "取消选择" : "选择"}${opt.label}`}
              accessibilityState={{ checked }}
              onPress={() => {
                if (props.selected.has(opt.value)) props.selected.delete(opt.value);
                else props.selected.add(opt.value);
                tick.update((n) => n + 1);
              }}
              style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 11, paddingVertical: m.rowVPadding, borderRadius: 11, backgroundColor: checked ? c.accentSoft : "transparent" }}
            >
              <View style={{ width: m.checkboxSize, height: m.checkboxSize, borderRadius: 5.5, backgroundColor: checked ? c.accent : c.surface, borderWidth: 1.4, borderColor: checked ? c.accent : c.borderStrong, alignItems: "center", justifyContent: "center" }}>
                {checked ? <VenireGlyph name="check" size={13} color={() => c.accentFg} /> : null}
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ fontSize: m.bodyLarge, fontWeight: checked ? "600" : "400", color: checked ? c.accent : c.text }}>{opt.label}</Text>
                {opt.subtitle ? <Text style={{ fontSize: m.listSubtitle, color: c.text3 }}>{opt.subtitle}</Text> : null}
              </View>
            </View>
          );
        })}
      </Scroll>
    </View>
  );
}

/** 通用多选弹窗条目（统一替代 Rossi `MultiChoiceDialogOption`）。 */
export class VenireMultiChoiceOption {
  readonly label: string;
  readonly value: string;
  constructor(init: { label: string; value: string }) {
    this.label = init.label;
    this.value = init.value;
  }
}

export interface ShowVenireMultiChoiceDialogOptions {
  readonly title: string;
  readonly options: readonly VenireMultiChoiceOption[];
  readonly initialSelected?: Iterable<string>;
  readonly cancelText?: string;
  readonly confirmText?: string;
  readonly useFilledConfirmButton?: boolean;
  readonly width?: number;
  readonly height?: number;
}

/** 通用滚动多选列表弹窗（统一委托给 `showCalmMultiChoiceDialog`）。 */
export function showVenireMultiChoiceDialog(options: ShowVenireMultiChoiceDialogOptions): Promise<Set<string> | null> {
  return showCalmMultiChoiceDialog<string>({
    title: options.title,
    options: options.options.map((o) => ({ value: o.value, label: o.label, subtitle: null })),
    initialSelected: options.initialSelected,
    cancelLabel: options.cancelText,
    confirmLabel: options.confirmText,
    maxWidth: options.width,
  });
}

// ---------------------------------------------------------------------------
// calm_overlay_actions.dart
// ---------------------------------------------------------------------------

/** 上下文弹出菜单项（支持图标、快捷键、分割线与危险态）。 */
export class CalmPopupMenuEntry<T> {
  readonly value: T | null;
  readonly label: string | null;
  readonly icon?: CalmIconInput;
  readonly shortcut?: string;
  readonly danger: boolean;
  readonly isDivider: boolean;

  private constructor(init: { value: T | null; label: string | null; icon?: CalmIconInput; shortcut?: string; danger: boolean; isDivider: boolean }) {
    this.value = init.value;
    this.label = init.label;
    this.icon = init.icon;
    this.shortcut = init.shortcut;
    this.danger = init.danger;
    this.isDivider = init.isDivider;
  }

  static item<T>(init: { value: T; label: string; icon?: CalmIconInput; shortcut?: string; danger?: boolean }): CalmPopupMenuEntry<T> {
    return new CalmPopupMenuEntry<T>({ value: init.value, label: init.label, icon: init.icon, shortcut: init.shortcut, danger: init.danger ?? false, isDivider: false });
  }
  static divider<T = never>(): CalmPopupMenuEntry<T> {
    return new CalmPopupMenuEntry<T>({ value: null, label: null, danger: false, isDivider: true });
  }
}

function measureMenuWidth<T>(entries: readonly CalmPopupMenuEntry<T>[], minWidth = 132, maxWidth = 260): number {
  let maxRow = minWidth;
  for (const e of entries) {
    if (e.isDivider) continue;
    const row = 48 + (e.label?.length ?? 0) * 12 + (e.icon ? 24 : 0) + (e.shortcut ? 12 + e.shortcut.length * 7 : 0);
    if (row > maxRow) maxRow = row;
  }
  return Math.max(minWidth, Math.min(maxWidth, maxRow));
}

function MenuActionRow(props: { readonly label: string; readonly icon?: CalmIconInput; readonly shortcut?: string; readonly danger: boolean; readonly calm: CalmSemanticPalette; readonly metrics: CalmResolvedMetrics; readonly onTap: VoidCallback }): JSX.Element {
  const c = props.calm;
  const m = props.metrics;
  const fg = props.danger ? c.danger : c.text;
  const iconColor = props.danger ? c.danger : c.text2;
  const iconSize = m.isPhone ? 20 : m.mode === CalmLayoutMode.tablet ? 18 : 15;
  return (
    <View role="button" accessibilityLabel={props.label} onPress={props.onTap} style={{ minHeight: m.menuRowHeight, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, flexDirection: "row", alignItems: "center", gap: 9 }}>
      {props.icon != null ? <VenireGlyph name={props.icon} size={iconSize} color={() => iconColor} /> : null}
      <Text style={{ flex: 1, fontSize: m.bodyCompact, fontWeight: props.danger ? "500" : "400", color: fg }}>{props.label}</Text>
      {props.shortcut ? <Text style={{ fontSize: m.isMobile ? 12 : 10, color: c.text3 }}>{props.shortcut}</Text> : null}
    </View>
  );
}

function MenuSurfaceCard<T>(props: { readonly entries: readonly CalmPopupMenuEntry<T>[]; readonly width: number; readonly onSelect: ValueChanged<T> }): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const c = deriveCalmPalette(theme().colors, theme().isDark);
  return (
    <View style={{ width: props.width, padding: 6, borderRadius: 14, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border }}>
      {props.entries.map((entry, idx) =>
        entry.isDivider ? (
          <View style={{ paddingVertical: 4 }}><Divider /></View>
        ) : (
          <MenuActionRow label={entry.label ?? ""} icon={entry.icon} shortcut={entry.shortcut} danger={entry.danger} calm={c} metrics={CALM_DESKTOP_METRICS} onTap={() => props.onSelect(entry.value as T)} />
        ),
      )}
    </View>
  );
}

export interface ShowCalmContextMenuOptions<T> {
  readonly globalPosition: { readonly x: number; readonly y: number };
  readonly entries: readonly CalmPopupMenuEntry<T>[];
  readonly menuWidth?: number;
  readonly overlayWidth?: number;
  readonly overlayHeight?: number;
}

/** 在任意全局坐标处弹出轻盈右键/上下文菜单（自动避让屏幕边缘）。 */
export function showCalmContextMenu<T>(options: ShowCalmContextMenuOptions<T>): Promise<T | null> {
  const desiredWidth = options.menuWidth ?? measureMenuWidth(options.entries);
  const overlayW = options.overlayWidth ?? 960;
  const overlayH = options.overlayHeight ?? 720;
  const estimatedH = options.entries.reduce((acc, e) => acc + (e.isDivider ? 9 : 34), 14);
  const left = Math.max(10, Math.min(options.globalPosition.x, overlayW - desiredWidth - 10));
  const openUp = options.globalPosition.y + estimatedH > overlayH - 10 && options.globalPosition.y > estimatedH;
  const top = Math.max(10, openUp ? options.globalPosition.y - estimatedH : options.globalPosition.y);
  return pushOverlay<T>((close) => (
    <View style={{ flex: 1 }}>
      <View role="button" accessibilityLabel="关闭上下文菜单" onPress={() => close(null)} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} />
      <View style={{ position: "absolute", left, top }}>
        <MenuSurfaceCard entries={options.entries} width={desiredWidth} onSelect={(v) => close(v)} />
      </View>
    </View>
  ));
}

export interface CalmPopupMenuButtonProps<T> {
  readonly entries: readonly CalmPopupMenuEntry<T>[];
  readonly onSelected: ValueChanged<T>;
  readonly child: JSX.Element;
  readonly menuWidth?: number;
  readonly accessibilityLabel?: string;
}

/** 轻盈动作弹出菜单（锚定触发按钮，自动按内容测宽并支持收起）。 */
export function CalmPopupMenuButton<T>(props: CalmPopupMenuButtonProps<T>): JSX.Element {
  const open = signal(false);
  const width = props.menuWidth ?? measureMenuWidth(props.entries);
  return (
    <View style={{ position: "relative" }}>
      <View role="button" accessibilityLabel={props.accessibilityLabel ?? "打开操作菜单"} onPress={() => open.update((v) => !v)}>{props.child}</View>
      {open() ? (
        <View style={{ position: "absolute", top: 38, right: 0, zIndex: 40 }}>
          <MenuSurfaceCard entries={props.entries} width={width} onSelect={(v) => { open.set(false); props.onSelected(v); }} />
        </View>
      ) : null}
    </View>
  );
}

export interface CalmBatchActionBarProps {
  readonly selectedCount: number;
  readonly actions: readonly JSX.Element[];
  readonly onClose?: VoidCallback;
  readonly layoutMode?: CalmLayoutMode;
}

/** 多选态底部悬浮批量操作胶囊栏。 */
export function CalmBatchActionBar(props: CalmBatchActionBarProps): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const c = deriveCalmPalette(theme().colors, theme().isDark);
  const m = resolveCalmMetrics(props.layoutMode);
  return (
    <View testID="calm_batch_action_bar" style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: c.surface, borderWidth: 1, borderColor: c.borderStrong, flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
      <Text style={{ paddingHorizontal: 4, fontSize: m.bodyCompact, fontWeight: "600", color: c.accent }}>{`已选 ${props.selectedCount} 项`}</Text>
      <View style={{ width: 1, height: 16, backgroundColor: c.borderStrong }} />
      {props.actions.map((a) => a)}
      {props.onClose != null ? (
        <IconButton accessibilityLabel="退出批量选择" variant="text" size={m.isPhone ? 30 : 26} onPress={props.onClose}>
          <VenireGlyph name="close" size={m.isPhone ? 16 : 14} color={() => c.text2} />
        </IconButton>
      ) : null}
    </View>
  );
}

export interface CalmSpeedDialAction {
  readonly label: string;
  readonly icon: CalmIconInput;
  readonly onTap: VoidCallback;
}

export interface CalmSpeedDialProps {
  readonly actions: readonly CalmSpeedDialAction[];
  readonly label?: string;
  readonly initiallyOpen?: boolean;
  readonly alignLeft?: boolean;
  readonly layoutMode?: CalmLayoutMode;
}

/** 轻盈胶囊悬浮按钮 & 可展开紧凑菜单卡。 */
export function CalmSpeedDial(props: CalmSpeedDialProps): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const c = deriveCalmPalette(theme().colors, theme().isDark);
  const m = resolveCalmMetrics(props.layoutMode);
  const open = signal(props.initiallyOpen ?? false);
  const alignLeft = props.alignLeft ?? false;
  const deckWidth = measureMenuWidth(props.actions.map((a, i) => CalmPopupMenuEntry.item({ value: i, label: a.label, icon: a.icon })), 120, 240);
  const isOpen = open();
  return (
    <View testID="calm_speed_dial" style={{ alignItems: alignLeft ? "flex-start" : "flex-end", gap: 8 }}>
      {isOpen ? (
        <View style={{ width: deckWidth, padding: 6, borderRadius: 14, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border }}>
          {props.actions.map((a, i) => (
            <MenuActionRow label={a.label} icon={a.icon} danger={false} calm={c} metrics={m} onTap={() => { open.set(false); a.onTap(); }} />
          ))}
        </View>
      ) : null}
      <Button variant="filled" label={isOpen ? "收起" : (props.label ?? "快捷操作")} accessibilityLabel={isOpen ? "收起快捷操作菜单" : (props.label ?? "展开快捷操作菜单")} onPress={() => open.update((v) => !v)} />
    </View>
  );
}
