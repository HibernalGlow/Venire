// Rewritten NSH TSX implementation of vendor/ptilo/flutter/lib/shell/ptilo_structural_back_policy.dart
import { context, type Accessor, type JSX } from "nsh";

export type PtiloBubbleBarVisualState = "collapsed" | "compact" | "expanded";

export type PtiloStructuralBackAction =
  | "collapseBubbleBar"
  | "navigateBackInWorkspace"
  | "closeModalDetail"
  | "closeQuickHub"
  | "closeRecommendR18"
  | "popTab"
  | "confirmExit";

export interface ResolvePtiloStructuralBackInput {
  readonly bubbleBarState: PtiloBubbleBarVisualState;
  readonly isWorkspaceFocused: boolean;
  readonly hasModalDetail: boolean;
  readonly hasQuickHub: boolean;
  readonly hasRecommendR18: boolean;
  readonly hasTabHistory: boolean;
  readonly confirmExitEnabled: boolean;
}

/**
 * Resolves foreground-priority structural back navigation:
 * quickHub -> expanded bubble bar -> focused workspace -> modal detail -> R18 -> tab history -> confirmExit.
 */
export function resolvePtiloStructuralBackAction(
  input: ResolvePtiloStructuralBackInput,
): PtiloStructuralBackAction | null {
  if (input.hasQuickHub) return "closeQuickHub";
  if (input.bubbleBarState === "expanded") return "collapseBubbleBar";
  if (input.isWorkspaceFocused) return "navigateBackInWorkspace";
  if (input.hasModalDetail) return "closeModalDetail";
  if (input.hasRecommendR18) return "closeRecommendR18";
  if (input.hasTabHistory) return "popTab";
  if (input.confirmExitEnabled) return "confirmExit";
  return null;
}

export interface PtiloNestedBackScopeValue {
  readonly onConsume: () => void;
}

export const PtiloNestedBackContext = context<PtiloNestedBackScopeValue | null>(null);

export interface PtiloNestedBackScopeProps {
  readonly onConsume: () => void;
  readonly children?: JSX.Element;
}

export function PtiloNestedBackScope(props: PtiloNestedBackScopeProps) {
  return (
    <PtiloNestedBackContext.Provider value={{ onConsume: props.onConsume }}>
      {props.children}
    </PtiloNestedBackContext.Provider>
  );
}

export function usePtiloNestedBackConsume(): (() => void) | null {
  return PtiloNestedBackContext()?.onConsume ?? null;
}

export const PtiloCoveredSurfaceBackContext = context<Accessor<boolean>>(() => false);

export interface PtiloCoveredSurfaceBackScopeProps {
  readonly covered: boolean | Accessor<boolean>;
  readonly children?: JSX.Element;
}

export function PtiloCoveredSurfaceBackScope(props: PtiloCoveredSurfaceBackScopeProps) {
  const getter: Accessor<boolean> = () =>
    typeof props.covered === "function" ? props.covered() : props.covered;
  return (
    <PtiloCoveredSurfaceBackContext.Provider value={getter}>
      {props.children}
    </PtiloCoveredSurfaceBackContext.Provider>
  );
}

export function usePtiloCoveredSurfaceBack(): boolean {
  return PtiloCoveredSurfaceBackContext()();
}

export interface TreeNestedBackProps {
  readonly onConsume?: () => void;
  readonly children?: JSX.Element;
}

export function Tree_PtiloNestedBackScope_consume(props: TreeNestedBackProps = {}) {
  const inherited = usePtiloNestedBackConsume();
  const onConsume = props.onConsume ?? inherited;
  if (!onConsume) return <>{props.children}</>;
  return <PtiloNestedBackScope onConsume={onConsume}>{props.children}</PtiloNestedBackScope>;
}

export interface TreeCoveredSurfaceBackProps {
  readonly covered?: boolean | Accessor<boolean>;
  readonly children?: JSX.Element;
}

export function Tree_PtiloCoveredSurfaceBackScope_coveredOf(props: TreeCoveredSurfaceBackProps = {}) {
  const covered = props.covered ?? usePtiloCoveredSurfaceBack();
  return (
    <PtiloCoveredSurfaceBackScope covered={covered}>
      {props.children}
    </PtiloCoveredSurfaceBackScope>
  );
}
