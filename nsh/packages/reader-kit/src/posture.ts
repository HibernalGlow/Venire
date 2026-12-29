/**
 * Four-posture Reader state machine + Wulfperl unified session contract.
 *
 * Pure TypeScript (zero NSH / DOM / FRB imports) so it is unit-testable in
 * Bun/Node and maps 1:1 to Rust `venire_state_core` (Crux) / `nshm`.
 */

export type ReaderPosture = 'docked' | 'focus' | 'mini_dock' | 'bar_only';

export type InspectorTab = 'details' | 'render_params' | 'inline_ai';

export interface ReaderSessionSummary {
  readonly sessionId: string;
  readonly mediaSourceId: string;
  readonly title: string;
  readonly originLabel: string;
  readonly currentPage: number;
  readonly totalPages: number;
}

export interface ReaderShellState {
  readonly posture: ReaderPosture;
  readonly previousPosture?: ReaderPosture | null;
  readonly inspectorOpen: boolean;
  readonly activeInspectorTab: InspectorTab;
  readonly activeSession: ReaderSessionSummary | null;
}

export interface ReaderPostureTransition {
  readonly posture: ReaderPosture;
  readonly previousPosture: ReaderPosture | null;
}

export interface ReaderChromeVisibility {
  readonly topBar: boolean;
  readonly bottomBar: boolean;
  readonly compactBottomBar: boolean;
}

/**
 * When two site swimlanes are pinned side-by-side or Skwir enters full-screen
 * library mode, a docked reader yields cleanly into the floating mini-dock.
 */
export function resolvePostureForWorkspaceChange(
  current: ReaderPosture,
  requiresWideWorkspace: boolean,
): ReaderPosture {
  if (requiresWideWorkspace && current === 'docked') {
    return 'mini_dock';
  }
  return current;
}

/**
 * Workspace-change transition with explicit `previousPosture` memory so
 * leaving a wide split/fullscreen workspace can restore `docked` cleanly.
 */
export function resolvePostureTransition(
  current: ReaderPosture,
  requiresWideWorkspace: boolean,
  previousPosture: ReaderPosture | null = null,
): ReaderPostureTransition {
  if (requiresWideWorkspace && current === 'docked') {
    return { posture: 'mini_dock', previousPosture: 'docked' };
  }
  if (!requiresWideWorkspace && current === 'mini_dock' && previousPosture === 'docked') {
    return { posture: 'docked', previousPosture: null };
  }
  return { posture: current, previousPosture };
}

/**
 * Maps four-posture state + user chrome toggle to Rossi TopBar / BottomBar
 * visibility and compact layout override.
 */
export function resolveChromeVisibilityForPosture(
  posture: ReaderPosture,
  chromeVisible: boolean,
): ReaderChromeVisibility {
  switch (posture) {
    case 'bar_only':
      return { topBar: false, bottomBar: true, compactBottomBar: false };
    case 'mini_dock':
      return { topBar: false, bottomBar: true, compactBottomBar: true };
    case 'focus':
    case 'docked':
    default:
      return {
        topBar: chromeVisible,
        bottomBar: chromeVisible,
        compactBottomBar: false,
      };
  }
}
