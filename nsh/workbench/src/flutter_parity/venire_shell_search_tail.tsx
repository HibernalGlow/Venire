/**
 * Flutter -> NSH 1:1 parity tail for `venire_shell_ui` + `venire_search`:
 * - `venire_shell_ui/lib/src/venire_window_target_registry.dart`
 * - `venire_search/lib/src/scaffold/scaffold.dart`
 * - `venire_search/lib/src/scaffold/scaffold_actions.dart`
 * - `venire_search/lib/src/venire_search_host.dart`
 */
import {
  Scroll,
  Text,
  View,
  context,
  effect,
  signal,
  token,
  type JSX,
  type ViewStyle,
} from "nsh";
import { TextField } from "nsh-m3";
import type { VenireWindowTarget } from "./venire_shell_ui/host_shell_parity";

export type { VenireWindowTarget };

/** Result of removing a tracked window target. */
export enum VenireWindowRemovalResult {
  notFound = "notFound",
  removed = "removed",
  lastWindow = "lastWindow",
}

function windowTargetKey(target: VenireWindowTarget): string {
  return `${target.moduleId}\0${target.instanceId ?? ""}`;
}

/**
 * Identity registry used by the desktop host to coordinate windows.
 * Keeps creation idempotent and makes stale destroy callbacks harmless by
 * requiring the expected window object during removal.
 */
export class VenireWindowTargetRegistry<T extends object> {
  private readonly _windows = new Map<string, { target: VenireWindowTarget; value: T }>();
  private _focusedKey: string | null = null;

  get length(): number { return this._windows.size; }
  get isEmpty(): boolean { return this._windows.size === 0; }
  get values(): readonly T[] { return Object.freeze([...this._windows.values()].map((e) => e.value)); }
  get entries(): readonly (readonly [VenireWindowTarget, T])[] {
    return Object.freeze([...this._windows.values()].map((e) => [e.target, e.value] as const));
  }
  get targets(): readonly VenireWindowTarget[] {
    return Object.freeze([...this._windows.values()].map((e) => e.target));
  }
  get focusedTarget(): VenireWindowTarget | null {
    return this._focusedKey === null ? null : (this._windows.get(this._focusedKey)?.target ?? null);
  }
  /** Mirrors Dart `operator [](VenireWindowTarget target)`. */
  get(target: VenireWindowTarget): T | undefined {
    return this._windows.get(windowTargetKey(target))?.value;
  }
  getOrCreate(target: VenireWindowTarget, create: () => T): T {
    const key = windowTargetKey(target);
    const existing = this._windows.get(key);
    if (existing !== undefined) return existing.value;
    const created = create();
    this._windows.set(key, { target, value: created });
    if (this._focusedKey === null) this._focusedKey = key;
    return created;
  }
  focus(target: VenireWindowTarget): boolean {
    const key = windowTargetKey(target);
    if (!this._windows.has(key)) return false;
    this._focusedKey = key;
    return true;
  }
  clear(): void { this._windows.clear(); this._focusedKey = null; }
  remove(target: VenireWindowTarget, options: { expected: T }): VenireWindowRemovalResult {
    const key = windowTargetKey(target);
    const current = this._windows.get(key);
    if (current === undefined || current.value !== options.expected) {
      return VenireWindowRemovalResult.notFound;
    }
    this._windows.delete(key);
    if (this._focusedKey === key) {
      const next = this._windows.keys().next();
      this._focusedKey = next.done ? null : next.value;
    }
    return this._windows.size === 0
      ? VenireWindowRemovalResult.lastWindow
      : VenireWindowRemovalResult.removed;
  }
}

export interface ViewScopeValue {
  readonly width: number;
  readonly height: number;
  readonly isMobile: boolean;
}
const ViewScopeContext = context<ViewScopeValue | null>(null);
export interface ViewScopeProps extends ViewScopeValue { readonly children?: JSX.Element; }
export function ViewScope(props: ViewScopeProps): JSX.Element {
  return (
    <ViewScopeContext.Provider value={{ width: props.width, height: props.height, isMobile: props.isMobile }}>
      {props.children}
    </ViewScopeContext.Provider>
  );
}
ViewScope.maybeOf = (): ViewScopeValue | null => ViewScopeContext();
ViewScope.isMobileOf = (): boolean => ViewScopeContext()?.isMobile ?? false;

export interface VenireSearchHostProps {
  readonly child?: JSX.Element;
  readonly children?: JSX.Element;
  /** Width below this value is treated as mobile when no ancestor ViewScope exists. */
  readonly mobileBreakpoint?: number;
  readonly viewportWidth?: number;
  readonly viewportHeight?: number;
}
/** Provides `ViewScope` and theme bridge surface for FlClash bar search scaffolds. */
export function VenireSearchHost(props: VenireSearchHostProps): JSX.Element {
  const breakpoint = props.mobileBreakpoint ?? 600;
  const content = props.child ?? props.children;
  const hostStyle: ViewStyle = { flex: 1, backgroundColor: token("background") };
  if (ViewScope.maybeOf() !== null) return <View style={hostStyle}>{content}</View>;
  const width = props.viewportWidth ?? 960;
  const height = props.viewportHeight ?? 720;
  return (
    <ViewScope width={width} height={height} isMobile={width < breakpoint}>
      <View style={hostStyle}>{content}</View>
    </ViewScope>
  );
}

export interface PopupMenuItem {
  readonly label: string;
  readonly glyph?: string;
  readonly checked?: boolean;
  readonly onPressed?: (() => void) | null;
  readonly subItems?: readonly PopupMenuItem[];
}
export interface IconButtonData {
  readonly glyph: string;
  readonly tooltip?: string;
  readonly onPressed?: (() => void) | null;
  readonly isLoading?: boolean;
  readonly isSelected?: boolean;
  readonly menuItems?: () => readonly PopupMenuItem[];
}

export class AppBarSearchState {
  readonly onSearch: (query: string) => void;
  readonly query: string | null;
  constructor(options: { onSearch: (query: string) => void; query?: string | null }) {
    this.onSearch = options.onSearch;
    this.query = options.query ?? null;
  }
  withQuery(query: string | null): AppBarSearchState {
    return new AppBarSearchState({ onSearch: this.onSearch, query });
  }
}

export class ScaffoldKeyword {
  readonly key: unknown;
  readonly label: string;
  readonly onDeleted: () => void;
  constructor(options: { key: unknown; label: string; onDeleted: () => void }) {
    this.key = options.key;
    this.label = options.label;
    this.onDeleted = options.onDeleted;
  }
}

export type AppBarSearchStateBuilder = (state: AppBarSearchState | null) => AppBarSearchState | null;

export interface ScaffoldProps {
  readonly body: JSX.Element;
  readonly backgroundColor?: string;
  readonly title?: string;
  readonly titleWidget?: JSX.Element;
  readonly titleMenuItems?: readonly PopupMenuItem[];
  readonly isLoading?: boolean;
  readonly actions?: readonly JSX.Element[];
  readonly statusActions?: readonly JSX.Element[];
  readonly primaryAction?: IconButtonData;
  readonly iconActions?: readonly IconButtonData[];
  readonly menuItems?: readonly PopupMenuItem[];
  readonly confirmationAction?: IconButtonData;
  readonly searchState?: AppBarSearchState | null;
  readonly searchActions?: readonly IconButtonData[];
  readonly searchInBar?: boolean;
  readonly selectionActions?: readonly IconButtonData[];
  readonly keywords?: readonly ScaffoldKeyword[];
  readonly keywordsCaption?: JSX.Element;
  readonly header?: JSX.Element;
  readonly resizeToAvoidBottomInset?: boolean;
  readonly backAction?: () => void;
  readonly canSort?: boolean;
  readonly isCompact?: boolean;
  readonly isModalSheet?: boolean;
  readonly onCloseSheet?: () => void;
}

const MAX_BAR_BUTTONS = 3;
const MAX_GROUPED_ACTIONS = 2;

export function sortModeAction(options: {
  sorting: boolean;
  onPressed: (() => void) | null;
  tooltip?: string;
}): IconButtonData {
  return {
    glyph: "sort",
    onPressed: options.onPressed,
    tooltip: options.tooltip ?? "排序",
    isSelected: options.sorting,
  };
}

function foldBarActions(options: {
  hasLead: boolean;
  primary?: IconButtonData;
  icons?: readonly IconButtonData[];
  confirmation?: IconButtonData;
  widgetCount?: number;
  menuItems?: readonly PopupMenuItem[];
}): { readonly shown: readonly IconButtonData[]; readonly overflow: readonly PopupMenuItem[] } {
  const foldable: IconButtonData[] = [];
  if (options.primary) foldable.push(options.primary);
  if (options.icons) foldable.push(...options.icons);
  const menuItems = options.menuItems ?? [];
  const fixed = (options.hasLead ? 1 : 0) + (options.widgetCount ?? 0) + (options.confirmation ? 1 : 0);
  if (fixed + foldable.length + (menuItems.length === 0 ? 0 : 1) <= MAX_BAR_BUTTONS) {
    return { shown: options.confirmation ? [...foldable, options.confirmation] : foldable, overflow: menuItems };
  }
  const rawSlots = MAX_BAR_BUTTONS - 1 - fixed;
  const kept = new Set(foldable.slice(0, rawSlots < 0 ? 0 : rawSlots));
  const shown: IconButtonData[] = [];
  const overflow: PopupMenuItem[] = [];
  for (const data of foldable) {
    if (kept.has(data)) shown.push(data);
    else overflow.push({
      glyph: data.glyph,
      label: data.tooltip ?? data.glyph,
      checked: data.isSelected,
      onPressed: data.isLoading ? null : data.onPressed,
      subItems: data.isLoading ? [] : (data.menuItems?.() ?? []),
    });
  }
  if (options.confirmation) shown.push(options.confirmation);
  overflow.push(...menuItems);
  return { shown, overflow };
}

/** Stateful controller mirroring Dart `ScaffoldState`. */
export class ScaffoldState {
  private _appBarState: AppBarSearchState | null;
  private _loading: boolean;
  private _sorting = false;
  private _searchQueryText = "";
  private _canSort: boolean;
  private _searchDocked = false;
  private readonly _listeners = new Set<() => void>();

  constructor(init: { searchState?: AppBarSearchState | null; isLoading?: boolean; canSort?: boolean }) {
    this._appBarState = init.searchState ?? null;
    this._loading = init.isLoading ?? false;
    this._canSort = init.canSort ?? false;
  }
  get appBarState(): AppBarSearchState | null { return this._appBarState; }
  get isSearch(): boolean { return this._appBarState?.query !== null && this._appBarState?.query !== undefined; }
  get sorting(): boolean { return this._sorting; }
  get loading(): boolean { return this._loading; }
  get searchQuery(): string { return this._searchQueryText; }
  setSearchDocked(docked: boolean): void { this._searchDocked = docked; }
  addListener(listener: () => void): () => void {
    this._listeners.add(listener);
    return () => { this._listeners.delete(listener); };
  }
  private notify(): void { for (const listener of this._listeners) listener(); }
  updateSearchState(builder: AppBarSearchStateBuilder): void {
    this._appBarState = builder(this._appBarState);
    this.notify();
  }
  handleToSearch(): void { this.updateSearchState((s) => (s ? s.withQuery("") : null)); }
  setSearchText(value: string): void {
    this._searchQueryText = value;
    this._appBarState?.onSearch(value);
    if (this._appBarState && this._appBarState.query !== null) {
      this._appBarState = this._appBarState.withQuery(value);
    }
    this.notify();
  }
  handleClearInput(): void {
    this._searchQueryText = "";
    this._appBarState?.onSearch("");
    this.notify();
  }
  handleExitSearching(): void {
    if (!this.isSearch) return;
    this._searchQueryText = "";
    this._appBarState?.onSearch("");
    this._appBarState = this._appBarState?.withQuery(null) ?? null;
    this.notify();
  }
  handleCancelDockedSearch(): void { this.handleClearInput(); }
  toggleSorting(): void { this._sorting = !this._sorting; this.notify(); }
  handleExitAppBarLayer(): void {
    this.handleExitSearching();
    if (this._sorting) this.toggleSorting();
  }
  handleSearchShortcut(key: string, ctrlOrMeta: boolean): boolean {
    if (!ctrlOrMeta || key.toLowerCase() !== "f" || !this._appBarState || this._sorting) return false;
    if (!this.isSearch && !this._searchDocked) this.handleToSearch();
    return true;
  }
  syncProps(next: { searchState?: AppBarSearchState | null; isLoading?: boolean; canSort?: boolean }): void {
    const nextSearch = next.searchState ?? null;
    const prevQuery = this._appBarState?.query ?? null;
    this._appBarState = nextSearch ? nextSearch.withQuery(prevQuery) : null;
    this._loading = next.isLoading ?? false;
    if (this._canSort && !next.canSort) this._sorting = false;
    this._canSort = next.canSort ?? false;
    this.notify();
  }
  dispose(): void { this._listeners.clear(); }
}

const iconBtnBaseStyle: ViewStyle = {
  minWidth: 34, height: 34, paddingHorizontal: 8, borderRadius: 17,
  alignItems: "center", justifyContent: "center", backgroundColor: token("secondary"),
};
const iconBtnSelectedStyle: ViewStyle = { ...iconBtnBaseStyle, backgroundColor: token("primary") };
const menuStyle: ViewStyle = {
  position: "absolute", top: 48, right: 12, minWidth: 168, borderRadius: 12,
  paddingVertical: 6, backgroundColor: token("card"), borderWidth: 1, borderColor: token("border"), zIndex: 30,
};

function renderGlyphLabel(glyph: string): string {
  const map: Record<string, string> = { search: "搜索", close: "关闭", back: "返回", sort: "排序", more: "更多" };
  return map[glyph] ?? glyph;
}

function renderActionButton(data: IconButtonData, keySuffix: string): JSX.Element {
  const label = data.tooltip ?? renderGlyphLabel(data.glyph);
  const style = data.isSelected ? iconBtnSelectedStyle : iconBtnBaseStyle;
  const textColor = data.isSelected ? token("primary-foreground") : token("foreground");
  return (
    <View
      role="button"
      accessibilityLabel={label}
      onPress={data.isLoading || !data.onPressed ? undefined : data.onPressed}
      style={style}
    >
      <Text style={{ color: textColor, fontSize: 12, fontWeight: "500" }}>{data.isLoading ? "..." : label}</Text>
    </View>
  );
}

function renderPopupMenu(items: readonly PopupMenuItem[], onDismiss: () => void): JSX.Element {
  return (
    <View style={menuStyle}>
      {items.map((item, idx) => (
        <View
          role="button"
          accessibilityLabel={item.label}
          onPress={() => { onDismiss(); item.onPressed?.(); }}
          style={{ paddingHorizontal: 14, paddingVertical: 9, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}
        >
          <Text style={{ color: token("foreground"), fontSize: 13 }}>{item.label}</Text>
          {item.checked ? <Text style={{ color: token("primary"), fontSize: 12 }}>已选</Text> : null}
        </View>
      ))}
    </View>
  );
}

function renderKeywordStrip(keywords: readonly ScaffoldKeyword[], caption?: JSX.Element): JSX.Element {
  return (
    <View style={{ paddingTop: 4, paddingBottom: 12, gap: 6 }}>
      <Scroll horizontal={true} style={{ paddingHorizontal: 12 }}>
        <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
          {keywords.map((kw) => (
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: token("secondary") }}
            >
              <Text style={{ color: token("foreground"), fontSize: 12 }}>{kw.label}</Text>
              <View role="button" accessibilityLabel={`删除关键词 ${kw.label}`} onPress={kw.onDeleted} style={{ paddingHorizontal: 2 }}>
                <Text style={{ color: token("muted-foreground"), fontSize: 12 }}>×</Text>
              </View>
            </View>
          ))}
        </View>
      </Scroll>
      {caption ? <View style={{ paddingHorizontal: 14 }}>{caption}</View> : null}
    </View>
  );
}

export function Scaffold(props: ScaffoldProps): JSX.Element {
  const tick = signal(0);
  const overflowOpen = signal(false);
  const titleMenuOpen = signal(false);
  const state = new ScaffoldState({ searchState: props.searchState, isLoading: props.isLoading, canSort: props.canSort });

  effect(() => {
    const off = state.addListener(() => tick.update((n) => n + 1));
    return () => { off(); state.dispose(); };
  });

  tick();
  const isCompact = props.isCompact ?? false;
  const isMobile = ViewScope.isMobileOf();
  const docksSearch = (isCompact || (!props.searchInBar && !props.isModalSheet && isMobile)) && props.searchState != null;
  state.setSearchDocked(docksSearch);

  const appBarSearch = state.appBarState;
  const barSearchActive = appBarSearch !== null && !docksSearch;
  const isSearching = barSearchActive && state.isSearch;
  const isSorting = state.sorting;
  const atFootConfirmation = Boolean(props.isModalSheet) && Boolean(props.confirmationAction) && appBarSearch === null;

  const selection = props.selectionActions ?? [];
  const selectionSlots = (selection.length === 0 ? 0 : 1) + Math.max(0, selection.length - MAX_GROUPED_ACTIONS);
  const extraWidgets = props.actions ?? [];
  const statusWidgets = props.statusActions ?? [];

  const fold = foldBarActions({
    hasLead: barSearchActive,
    primary: props.primaryAction,
    icons: [...(props.canSort ? [sortModeAction({ sorting: isSorting, onPressed: () => state.toggleSorting() })] : []), ...(props.iconActions ?? [])],
    confirmation: atFootConfirmation ? undefined : props.confirmationAction,
    widgetCount: statusWidgets.length + extraWidgets.length + selectionSlots,
    menuItems: props.menuItems,
  });

  const barStyle: ViewStyle = {
    height: isCompact ? 50 : 56, paddingHorizontal: 12, flexDirection: "row", alignItems: "center",
    justifyContent: "space-between", gap: 8, backgroundColor: props.backgroundColor ?? token("card"),
    borderBottomWidth: 1, borderBottomColor: token("border"),
  };
  const titleMenuItems = props.titleMenuItems ?? [];
  const titleNode = props.titleWidget ?? (
    titleMenuItems.length === 0 ? (
      <Text style={{ color: token("foreground"), fontSize: isCompact ? 15 : 17, fontWeight: "600" }}>{props.title ?? ""}</Text>
    ) : (
      <View
        role="button"
        accessibilityLabel={`打开标题菜单 ${props.title ?? ""}`}
        onPress={() => titleMenuOpen.update((v) => !v)}
        style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
      >
        <Text style={{ color: token("foreground"), fontSize: isCompact ? 15 : 17, fontWeight: "600" }}>{props.title ?? ""}</Text>
        <Text style={{ color: token("muted-foreground"), fontSize: 12 }}>▾</Text>
      </View>
    )
  );

  const searchInputRow = (
    <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 8 }}>
      <View style={{ flex: 1 }}>
        <TextField
          variant="filled"
          size="compact"
          shape="full"
          value={state.searchQuery}
          placeholder="搜索..."
          onChange={(e) => state.setSearchText(e.value)}
        />
      </View>
      <View
        role="button"
        accessibilityLabel={docksSearch ? "取消底部搜索" : "退出搜索"}
        onPress={() => (docksSearch ? state.handleCancelDockedSearch() : state.handleExitAppBarLayer())}
        style={iconBtnBaseStyle}
      >
        <Text style={{ color: token("foreground"), fontSize: 12 }}>取消</Text>
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: props.backgroundColor ?? token("background") }}>
      <View style={barStyle}>
        {isSearching ? searchInputRow : (
          <>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flex: 1 }}>
              {props.backAction || props.onCloseSheet ? (
                <View
                  role="button"
                  accessibilityLabel={props.isModalSheet ? "关闭面板" : "返回"}
                  onPress={props.isModalSheet ? props.onCloseSheet : props.backAction}
                  style={iconBtnBaseStyle}
                >
                  <Text style={{ color: token("foreground"), fontSize: 13 }}>{props.isModalSheet ? "×" : "‹"}</Text>
                </View>
              ) : null}
              {titleNode}
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              {isSorting && props.canSort
                ? renderActionButton(sortModeAction({ sorting: true, onPressed: () => state.toggleSorting() }), "sort-active")
                : (
                  <>
                    {statusWidgets}
                    {barSearchActive ? renderActionButton({ glyph: "search", tooltip: "搜索", onPressed: () => state.handleToSearch() }, "search-lead") : null}
                    {fold.shown.map((data, idx) => renderActionButton(data, `fold-${idx}`))}
                    {selection.slice(0, MAX_GROUPED_ACTIONS).map((data, idx) => renderActionButton(data, `sel-g-${idx}`))}
                    {selection.slice(MAX_GROUPED_ACTIONS).map((data, idx) => renderActionButton(data, `sel-s-${idx}`))}
                    {extraWidgets}
                    {fold.overflow.length > 0 ? (
                      <View role="button" accessibilityLabel="更多操作" onPress={() => overflowOpen.update((v) => !v)} style={iconBtnBaseStyle}>
                        <Text style={{ color: token("foreground"), fontSize: 13 }}>⋯</Text>
                      </View>
                    ) : null}
                  </>
                )}
            </View>
          </>
        )}
      </View>

      {titleMenuOpen() && titleMenuItems.length > 0 ? renderPopupMenu(titleMenuItems, () => titleMenuOpen.set(false)) : null}
      {overflowOpen() && fold.overflow.length > 0 ? renderPopupMenu(fold.overflow, () => overflowOpen.set(false)) : null}
      {state.loading ? <View style={{ height: 2, backgroundColor: token("primary") }} /> : null}
      {props.header ? props.header : props.keywords && props.keywords.length > 0 ? renderKeywordStrip(props.keywords, props.keywordsCaption) : null}
      <View style={{ flex: 1 }}>{props.body}</View>

      {docksSearch && !isSorting ? (
        <View style={{ paddingHorizontal: 12, paddingVertical: 10, backgroundColor: token("card"), borderTopWidth: 1, borderTopColor: token("border") }}>
          {searchInputRow}
        </View>
      ) : null}

      {atFootConfirmation && props.confirmationAction ? (
        <View style={{ paddingHorizontal: 16, paddingVertical: 12, flexDirection: "row", justifyContent: "flex-end", gap: 10, borderTopWidth: 1, borderTopColor: token("border") }}>
          <View role="button" accessibilityLabel="取消" onPress={props.onCloseSheet} style={iconBtnBaseStyle}>
            <Text style={{ color: token("foreground"), fontSize: 13 }}>取消</Text>
          </View>
          {renderActionButton(props.confirmationAction, "foot-confirm")}
        </View>
      ) : null}
    </View>
  );
}

export interface BaseScaffoldProps {
  readonly title: string;
  readonly body: JSX.Element;
}
export function BaseScaffold(props: BaseScaffoldProps): JSX.Element {
  return <Scaffold title={props.title} body={props.body} />;
}
