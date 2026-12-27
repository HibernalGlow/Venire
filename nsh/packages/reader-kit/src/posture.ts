/**
 * Four-posture Reader state machine + Wulfperl unified session contract stub.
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
  readonly inspectorOpen: boolean;
  readonly activeInspectorTab: InspectorTab;
  readonly activeSession: ReaderSessionSummary | null;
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
