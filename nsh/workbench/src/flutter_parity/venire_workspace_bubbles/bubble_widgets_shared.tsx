/**
 * Shared palette, types, and real in-memory controller/policy primitives for the
 * 1:1 NSH port of `flutter/packages/venire_workspace_bubbles/lib/src/`.
 */

export interface BubblePalette {
  readonly isDark: boolean;
  readonly primary: string;
  readonly onPrimary: string;
  readonly primaryContainer: string;
  readonly onPrimaryContainer: string;
  readonly secondary: string;
  readonly onSecondary: string;
  readonly secondaryContainer: string;
  readonly onSecondaryContainer: string;
  readonly tertiary: string;
  readonly onTertiary: string;
  readonly tertiaryContainer: string;
  readonly onTertiaryContainer: string;
  readonly surfaceContainerLowest: string;
  readonly surfaceContainerLow: string;
  readonly surfaceContainer: string;
  readonly surfaceContainerHigh: string;
  readonly onSurface: string;
  readonly onSurfaceVariant: string;
  readonly hairline: string;
  readonly danger: string;
  readonly onDanger: string;
  readonly dangerSurface: string;
  readonly onDangerSurface: string;
  readonly inverseSurface: string;
  readonly onInverseSurface: string;
  readonly scrim: string;
}

export function resolveBubblePalette(isDark = false): BubblePalette {
  if (isDark) {
    return {
      isDark: true,
      primary: "#ACD28B",
      onPrimary: "#1B3704",
      primaryContainer: "#314E19",
      onPrimaryContainer: "#C9EEA7",
      secondary: "#BFCBAD",
      onSecondary: "#2A331E",
      secondaryContainer: "#414B35",
      onSecondaryContainer: "#DDEAC9",
      tertiary: "#A0CFD0",
      onTertiary: "#003738",
      tertiaryContainer: "#1E4E4F",
      onTertiaryContainer: "#BCEBEC",
      surfaceContainerLowest: "#0C0F0A",
      surfaceContainerLow: "#1A1D16",
      surfaceContainer: "#1E211A",
      surfaceContainerHigh: "#282B24",
      onSurface: "#E2E3D8",
      onSurfaceVariant: "#C4C8BA",
      hairline: "rgba(196,200,186,0.22)",
      danger: "#FFB4AB",
      onDanger: "#690005",
      dangerSurface: "#93000A",
      onDangerSurface: "#FFDAD6",
      inverseSurface: "#E2E3D8",
      onInverseSurface: "#2E3229",
      scrim: "rgba(0,0,0,0.24)",
    };
  }
  return {
    isDark: false,
    primary: "#47672E",
    onPrimary: "#FFFFFF",
    primaryContainer: "#C9EEA7",
    onPrimaryContainer: "#0C2000",
    secondary: "#57624A",
    onSecondary: "#FFFFFF",
    secondaryContainer: "#DDEAC9",
    onSecondaryContainer: "#161E0C",
    tertiary: "#386667",
    onTertiary: "#FFFFFF",
    tertiaryContainer: "#BCEBEC",
    onTertiaryContainer: "#002021",
    surfaceContainerLowest: "#FFFFFF",
    surfaceContainerLow: "#F3F5EA",
    surfaceContainer: "#EDEFE4",
    surfaceContainerHigh: "#E7E9DE",
    onSurface: "#191D16",
    onSurfaceVariant: "#44483E",
    hairline: "rgba(68,72,62,0.22)",
    danger: "#BA1A1A",
    onDanger: "#FFFFFF",
    dangerSurface: "#FFDAD6",
    onDangerSurface: "#410002",
    inverseSurface: "#2E3229",
    onInverseSurface: "#F0F1E6",
    scrim: "rgba(0,0,0,0.16)",
  };
}

export function withAlpha(hex: string, alpha: number): string {
  const clamped = Math.max(0, Math.min(1, alpha));
  const raw = hex.replace("#", "").trim();
  if (raw.length !== 6) return hex;
  const r = Number.parseInt(raw.slice(0, 2), 16);
  const g = Number.parseInt(raw.slice(2, 4), 16);
  const b = Number.parseInt(raw.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return hex;
  return `rgba(${r},${g},${b},${clamped})`;
}

export enum WorkspaceBubbleKind {
  artist = "artist",
  novel = "novel",
  novelSeries = "novelSeries",
  manga = "manga",
  specialPanel = "specialPanel",
  custom = "custom",
}

export enum BubbleBarVisualState {
  stashed = "stashed",
  collapsed = "collapsed",
  expanded = "expanded",
}

export enum WorkspaceWindowMode {
  collapsed = "collapsed",
  floating = "floating",
  fullscreen = "fullscreen",
}

export enum SpecialPanelKind {
  recommendedArtists = "recommendedArtists",
  quickReview = "quickReview",
  search = "search",
  localRanking = "localRanking",
  settings = "settings",
}

const SPECIAL_PANEL_SUBTITLE: Record<SpecialPanelKind, string> = {
  [SpecialPanelKind.recommendedArtists]: "按创作者分组预览作品",
  [SpecialPanelKind.quickReview]: "补看关注更新与收藏历史",
  [SpecialPanelKind.search]: "插画、画师与小说搜索",
  [SpecialPanelKind.localRanking]: "按搜索预设持续采集与排序",
  [SpecialPanelKind.settings]: "外观、网络、导航与同步偏好",
};

export interface WorkspaceBubbleItem {
  readonly workspaceId: string;
  readonly displayTitle: string;
  readonly kind: WorkspaceBubbleKind;
  readonly customKind?: string;
  readonly artistId?: string;
  readonly avatarUrl?: string;
  readonly itemCount?: number;
  readonly progress?: number;
  readonly chapterCount?: number;
  readonly specialPanelKind?: SpecialPanelKind;
  readonly lastUsedAt?: number;
  readonly dormant?: boolean;
  readonly backgroundLoading?: boolean;
  readonly pinnedAsBubble?: boolean;
  readonly preferredWindowMode?: WorkspaceWindowMode;
  readonly localDetailStack?: readonly string[];
  readonly metadata?: Readonly<Record<string, string>>;
}

export function isSquareBubble(item: WorkspaceBubbleItem): boolean {
  return (
    item.kind === WorkspaceBubbleKind.novel ||
    item.kind === WorkspaceBubbleKind.novelSeries ||
    item.kind === WorkspaceBubbleKind.manga
  );
}

export function workspaceBubbleSubtitle(item: WorkspaceBubbleItem): string {
  const parts: string[] = [];
  const pct = Math.max(0, Math.min(100, Math.round((item.progress ?? 0) * 100)));
  switch (item.kind) {
    case WorkspaceBubbleKind.specialPanel:
      parts.push(
        item.specialPanelKind
          ? SPECIAL_PANEL_SUBTITLE[item.specialPanelKind]
          : "特殊界面",
      );
      break;
    case WorkspaceBubbleKind.novel:
      parts.push(`小说 ${pct}%`);
      break;
    case WorkspaceBubbleKind.novelSeries:
      parts.push(
        (item.chapterCount ?? 0) > 0
          ? `小说系列 · ${item.chapterCount} 章`
          : "小说系列",
      );
      break;
    case WorkspaceBubbleKind.manga:
      parts.push(`漫画 ${pct}%`);
      break;
    case WorkspaceBubbleKind.artist:
      if ((item.itemCount ?? 0) > 0) parts.push(`${item.itemCount} 作品`);
      break;
    case WorkspaceBubbleKind.custom: {
      const label = item.metadata?.subtitle ?? item.customKind ?? "";
      if (label.length > 0) parts.push(label);
      break;
    }
  }
  if (item.dormant) {
    parts.push("休眠");
  } else if (item.backgroundLoading) {
    parts.push("加载中");
  }
  return parts.join(" · ");
}

function workspaceInstanceGroup(item: WorkspaceBubbleItem): string | null {
  switch (item.kind) {
    case WorkspaceBubbleKind.artist:
      return item.artistId ? `artist:${item.artistId}` : null;
    case WorkspaceBubbleKind.specialPanel:
      return `panel:${item.specialPanelKind ?? item.workspaceId}`;
    case WorkspaceBubbleKind.custom:
      return `custom:${item.customKind ?? item.workspaceId}`;
    case WorkspaceBubbleKind.novel:
      return "novel";
    case WorkspaceBubbleKind.novelSeries:
      return "novelSeries";
    case WorkspaceBubbleKind.manga:
      return "manga";
  }
}

export function workspaceInstanceOrdinal(
  item: WorkspaceBubbleItem,
  all: readonly WorkspaceBubbleItem[],
): number | null {
  const group = workspaceInstanceGroup(item);
  if (!group) return null;
  const peers = all.filter((ws) => workspaceInstanceGroup(ws) === group);
  if (peers.length < 2) return null;
  const idx = peers.findIndex((ws) => ws.workspaceId === item.workspaceId);
  return idx < 0 ? null : idx + 1;
}

export enum MobileBubblePlacement {
  inTopBar = "inTopBar",
  inBottomDock = "inBottomDock",
  floatingAboveDock = "floatingAboveDock",
}

export interface MobileBubblePlacementDecision {
  readonly showInTopBar: boolean;
  readonly showInBottomDock: boolean;
  readonly showFloatingCapsule: boolean;
  readonly hideBottomDock: boolean;
  readonly showQuickReviewBottomBarBubble: boolean;
  readonly topBarHandlesExpandedBubble: boolean;
}

export function resolveMobileBubblePlacement(params: {
  readonly isPhone: boolean;
  readonly hasWorkspaces: boolean;
  readonly placement: MobileBubblePlacement;
  readonly barState: BubbleBarVisualState;
  readonly topBarCollapsed?: boolean;
  readonly workspaceBubblesInBottomDock?: boolean;
  readonly isWorkspaceFocused?: boolean;
}): MobileBubblePlacementDecision {
  const {
    isPhone,
    hasWorkspaces,
    placement,
    barState,
    topBarCollapsed = false,
    workspaceBubblesInBottomDock = false,
    isWorkspaceFocused = false,
  } = params;

  if (!hasWorkspaces) {
    return {
      showInTopBar: false,
      showInBottomDock: false,
      showFloatingCapsule: false,
      hideBottomDock: false,
      showQuickReviewBottomBarBubble: false,
      topBarHandlesExpandedBubble: false,
    };
  }

  const hideBottomDock =
    barState === BubbleBarVisualState.expanded &&
    (!isPhone ||
      placement !== MobileBubblePlacement.inTopBar ||
      topBarCollapsed);

  if (!isPhone) {
    return {
      showInTopBar: false,
      showInBottomDock: workspaceBubblesInBottomDock,
      showFloatingCapsule: !workspaceBubblesInBottomDock,
      hideBottomDock,
      showQuickReviewBottomBarBubble: workspaceBubblesInBottomDock,
      topBarHandlesExpandedBubble: false,
    };
  }

  const effectiveInTopBar =
    placement === MobileBubblePlacement.inTopBar && !topBarCollapsed;
  const effectiveInBottomDock =
    placement === MobileBubblePlacement.inBottomDock;
  const effectiveFloating =
    placement === MobileBubblePlacement.floatingAboveDock ||
    (placement === MobileBubblePlacement.inTopBar && topBarCollapsed);
  const topBarHandlesExpandedBubble =
    effectiveInTopBar && !effectiveFloating && !isWorkspaceFocused;

  return {
    showInTopBar: effectiveInTopBar,
    showInBottomDock: effectiveInBottomDock,
    showFloatingCapsule: effectiveFloating,
    hideBottomDock,
    showQuickReviewBottomBarBubble: placement !== MobileBubblePlacement.inTopBar,
    topBarHandlesExpandedBubble,
  };
}

export class WorkspaceBubbleController {
  static readonly maxVisibleExpanded = 5;
  static readonly maxVisibleCollapsed = 2;

  private _workspaces: WorkspaceBubbleItem[];
  private _focusStack: string[] = [];
  private _selectedWorkspaceId: string | null;
  private _windowMode: WorkspaceWindowMode;
  private _barState: BubbleBarVisualState = BubbleBarVisualState.collapsed;
  private _overflowOpen = false;
  private _listeners = new Set<() => void>();

  constructor(options?: {
    readonly initialWorkspaces?: readonly WorkspaceBubbleItem[];
    readonly initialSelectedId?: string | null;
    readonly initialWindowMode?: WorkspaceWindowMode;
  }) {
    this._workspaces = [...(options?.initialWorkspaces ?? [])];
    this._selectedWorkspaceId = options?.initialSelectedId ?? null;
    this._windowMode =
      options?.initialWindowMode ?? WorkspaceWindowMode.collapsed;
    if (this._selectedWorkspaceId) {
      this._focusStack.push(this._selectedWorkspaceId);
    }
  }

  get workspaces(): readonly WorkspaceBubbleItem[] {
    return this._workspaces;
  }

  get barState(): BubbleBarVisualState {
    return this._barState;
  }

  get windowMode(): WorkspaceWindowMode {
    return this._windowMode;
  }

  get overflowOpen(): boolean {
    return this._overflowOpen;
  }

  get selectedWorkspaceId(): string | null {
    if (this._windowMode === WorkspaceWindowMode.collapsed) {
      return this._focusStack.length === 0
        ? null
        : this._focusStack[this._focusStack.length - 1];
    }
    return (
      this._selectedWorkspaceId ??
      (this._focusStack.length === 0
        ? null
        : this._focusStack[this._focusStack.length - 1])
    );
  }

  get activeWorkspace(): WorkspaceBubbleItem | null {
    const id = this.selectedWorkspaceId;
    if (!id) return null;
    return this._workspaces.find((w) => w.workspaceId === id) ?? null;
  }

  get isWorkspaceFocused(): boolean {
    return (
      this._windowMode !== WorkspaceWindowMode.collapsed &&
      this.selectedWorkspaceId !== null
    );
  }

  addListener(listener: () => void): void {
    this._listeners.add(listener);
  }

  removeListener(listener: () => void): void {
    this._listeners.delete(listener);
  }

  private emit(): void {
    for (const listener of this._listeners) {
      listener();
    }
  }

  visibleCollapsedBubbles(): readonly WorkspaceBubbleItem[] {
    return this._workspaces.slice(0, WorkspaceBubbleController.maxVisibleCollapsed);
  }

  visibleExpandedBubbles(): readonly WorkspaceBubbleItem[] {
    return this._workspaces.slice(0, WorkspaceBubbleController.maxVisibleExpanded);
  }

  overflowWorkspaces(): readonly WorkspaceBubbleItem[] {
    return this._workspaces.length > WorkspaceBubbleController.maxVisibleExpanded
      ? this._workspaces.slice(WorkspaceBubbleController.maxVisibleExpanded)
      : [];
  }

  selectWorkspace(
    workspaceId: string,
    options?: { readonly collapseBar?: boolean; readonly recordCurrentInBackStack?: boolean },
  ): void {
    const target = this._workspaces.find((w) => w.workspaceId === workspaceId);
    if (!target) return;
    if (options?.recordCurrentInBackStack !== false) {
      this._focusStack = [
        ...this._focusStack.filter((id) => id !== workspaceId),
        workspaceId,
      ];
    }
    this._selectedWorkspaceId = workspaceId;
    if (this._windowMode === WorkspaceWindowMode.collapsed) {
      this._windowMode =
        target.preferredWindowMode ?? WorkspaceWindowMode.fullscreen;
    }
    if (options?.collapseBar) {
      this._barState = BubbleBarVisualState.collapsed;
      this._overflowOpen = false;
    }
    this.emit();
  }

  swipeCycleWorkspace(step: number): boolean {
    if (this._workspaces.length === 0) return false;
    if (this._workspaces.length === 1) {
      if (this.isWorkspaceFocused) {
        this.collapseToFeed();
      } else {
        this.selectWorkspace(this._workspaces[0].workspaceId, {
          collapseBar: true,
        });
      }
      return true;
    }
    const curIdx = this._workspaces.findIndex(
      (w) => w.workspaceId === this.selectedWorkspaceId,
    );
    const safeIdx = curIdx < 0 ? 0 : curIdx;
    const nextIdx =
      (safeIdx + (step >= 0 ? 1 : -1) + this._workspaces.length) %
      this._workspaces.length;
    this.selectWorkspace(this._workspaces[nextIdx].workspaceId, {
      collapseBar: true,
    });
    return true;
  }

  setWindowMode(mode: WorkspaceWindowMode): void {
    if (this._windowMode === mode) return;
    this._windowMode = mode;
    this.emit();
  }

  toggleFloatingMode(): void {
    this.setWindowMode(
      this._windowMode === WorkspaceWindowMode.floating
        ? WorkspaceWindowMode.fullscreen
        : WorkspaceWindowMode.floating,
    );
  }

  collapseToFeed(): void {
    this._focusStack = [];
    this._windowMode = WorkspaceWindowMode.collapsed;
    this._overflowOpen = false;
    if (this._barState === BubbleBarVisualState.expanded) {
      this._barState = BubbleBarVisualState.collapsed;
    }
    this.emit();
  }

  dismissWorkspace(workspaceId: string): void {
    const next = this._workspaces.filter((w) => w.workspaceId !== workspaceId);
    if (next.length === this._workspaces.length) return;
    this._workspaces = next;
    this._focusStack = this._focusStack.filter((id) => id !== workspaceId);
    if (this._selectedWorkspaceId === workspaceId) {
      this._selectedWorkspaceId =
        this._focusStack.length > 0
          ? this._focusStack[this._focusStack.length - 1]
          : null;
      if (!this._selectedWorkspaceId) {
        this._windowMode = WorkspaceWindowMode.collapsed;
      }
    }
    if (this._workspaces.length === 0) {
      this._barState = BubbleBarVisualState.collapsed;
      this._overflowOpen = false;
    } else if (this.overflowWorkspaces().length === 0) {
      this._overflowOpen = false;
    }
    this.emit();
  }

  setBarState(state: BubbleBarVisualState): void {
    if (this._barState === state) return;
    this._barState = state;
    if (state !== BubbleBarVisualState.expanded) {
      this._overflowOpen = false;
    }
    this.emit();
  }

  toggleBarExpanded(): void {
    this.setBarState(
      this._barState === BubbleBarVisualState.expanded
        ? BubbleBarVisualState.collapsed
        : BubbleBarVisualState.expanded,
    );
  }

  toggleOverflow(): void {
    this._overflowOpen =
      this.overflowWorkspaces().length > 0 ? !this._overflowOpen : false;
    this.emit();
  }
}

export enum WorkspaceBottomBarPlacement {
  visible = "visible",
  overflow = "overflow",
  hidden = "hidden",
}

export interface WorkspaceBottomBarAction {
  readonly id: string;
  readonly label: string;
  readonly icon: unknown;
  readonly tooltip?: string;
  readonly selected?: boolean;
  readonly enabled?: boolean;
  readonly isDestructive?: boolean;
  readonly defaultPlacement?: WorkspaceBottomBarPlacement;
  readonly onPressed?: () => void;
  readonly testID?: string;
}

export interface WorkspaceBottomBarRule {
  readonly id: string;
  readonly placement: WorkspaceBottomBarPlacement;
}

export interface WorkspaceBottomBarConfig {
  readonly showLabels: boolean;
  readonly rules: readonly WorkspaceBottomBarRule[];
}

export function normalizeBottomBarRules(
  config: WorkspaceBottomBarConfig,
  available: readonly WorkspaceBottomBarAction[],
): WorkspaceBottomBarRule[] {
  const validIds = new Set(available.map((a) => a.id));
  const result: WorkspaceBottomBarRule[] = [];
  const seen = new Set<string>();
  for (const rule of config.rules) {
    if (validIds.has(rule.id) && !seen.has(rule.id)) {
      seen.add(rule.id);
      result.push(rule);
    }
  }
  for (const action of available) {
    if (!seen.has(action.id)) {
      seen.add(action.id);
      result.push({
        id: action.id,
        placement: action.defaultPlacement ?? WorkspaceBottomBarPlacement.visible,
      });
    }
  }
  return result;
}

export class WorkspaceBottomBarCustomizationController {
  static readonly instance = new WorkspaceBottomBarCustomizationController();
  private _byScope = new Map<string, WorkspaceBottomBarConfig>();
  private _listeners = new Set<() => void>();

  configFor(scopeId: string): WorkspaceBottomBarConfig {
    return (
      this._byScope.get(scopeId) ?? {
        showLabels: false,
        rules: [],
      }
    );
  }

  updateScope(scopeId: string, config: WorkspaceBottomBarConfig): void {
    this._byScope.set(scopeId, config);
    for (const listener of this._listeners) listener();
  }

  resetScope(scopeId: string): void {
    if (this._byScope.delete(scopeId)) {
      for (const listener of this._listeners) listener();
    }
  }

  addListener(listener: () => void): void {
    this._listeners.add(listener);
  }

  removeListener(listener: () => void): void {
    this._listeners.delete(listener);
  }
}
