// Rewritten NSH TSX implementation of vendor/ptilo/flutter/lib/shell/ptilo_bottom_dock_suppression.dart
import { context, signal, type Accessor, type JSX } from "nsh";

export interface PtiloBottomDockSuppressionController {
  readonly isSuppressed: Accessor<boolean>;
  readonly count: Accessor<number>;
  readonly acquire: (token: string | symbol) => void;
  readonly release: (token: string | symbol) => void;
  readonly clear: () => void;
}

export function createPtiloBottomDockSuppressionController(): PtiloBottomDockSuppressionController {
  const tokens = signal<ReadonlySet<string | symbol>>(new Set());

  const acquire = (token: string | symbol) => {
    const current = tokens();
    if (current.has(token)) return;
    const next = new Set(current);
    next.add(token);
    tokens.set(next);
  };

  const release = (token: string | symbol) => {
    const current = tokens();
    if (!current.has(token)) return;
    const next = new Set(current);
    next.delete(token);
    tokens.set(next);
  };

  const clear = () => {
    if (tokens().size === 0) return;
    tokens.set(new Set());
  };

  return {
    isSuppressed: () => tokens().size > 0,
    count: () => tokens().size,
    acquire,
    release,
    clear,
  };
}

export const PtiloBottomDockSuppressionContext =
  context<PtiloBottomDockSuppressionController | null>(null);

export interface PtiloBottomDockSuppressionScopeProps {
  readonly controller: PtiloBottomDockSuppressionController;
  readonly children?: JSX.Element;
}

export function PtiloBottomDockSuppressionScope(props: PtiloBottomDockSuppressionScopeProps) {
  return (
    <PtiloBottomDockSuppressionContext.Provider value={props.controller}>
      {props.children}
    </PtiloBottomDockSuppressionContext.Provider>
  );
}

export function usePtiloBottomDockSuppression(): PtiloBottomDockSuppressionController | null {
  return PtiloBottomDockSuppressionContext();
}

export interface TreeBottomDockSuppressionProps {
  readonly controller?: PtiloBottomDockSuppressionController | null;
  readonly children?: JSX.Element;
}

export function Tree_PtiloBottomDockSuppressionScope_maybeOf(props: TreeBottomDockSuppressionProps = {}) {
  const resolved = props.controller !== undefined ? props.controller : usePtiloBottomDockSuppression();
  if (!resolved) return null;
  return (
    <PtiloBottomDockSuppressionScope controller={resolved}>
      {props.children}
    </PtiloBottomDockSuppressionScope>
  );
}
