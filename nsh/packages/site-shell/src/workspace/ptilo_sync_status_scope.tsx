// vendor/ptilo/flutter/lib/workspace/ptilo_sync_status_scope.dart
import { context, type Accessor, type JSX } from "nsh";

export type PtiloSyncPhase = "idle" | "syncing" | "success" | "failure";

export interface PtiloSyncStatus {
  readonly phase: PtiloSyncPhase;
  readonly pendingCount: number;
  readonly configured: boolean;
}

export const DEFAULT_PTILO_SYNC_STATUS: PtiloSyncStatus = {
  phase: "idle",
  pendingCount: 0,
  configured: false,
};

export const PtiloSyncStatusContext = context<Accessor<PtiloSyncStatus>>(
  () => DEFAULT_PTILO_SYNC_STATUS,
);

export interface PtiloSyncStatusScopeProps {
  readonly status: PtiloSyncStatus | Accessor<PtiloSyncStatus>;
  readonly children?: JSX.Element;
}

/** Provides shared cloud-sync indicator status to descendant top-bar widgets. */
export function PtiloSyncStatusScope(props: PtiloSyncStatusScopeProps) {
  const accessor: Accessor<PtiloSyncStatus> = () =>
    typeof props.status === "function" ? props.status() : props.status;
  return (
    <PtiloSyncStatusContext.Provider value={accessor}>
      {props.children}
    </PtiloSyncStatusContext.Provider>
  );
}

/** Reads the enclosing `PtiloSyncStatus` accessor with idle default fallback. */
export function usePtiloSyncStatus(): Accessor<PtiloSyncStatus> {
  return PtiloSyncStatusContext();
}

export interface Tree_PtiloSyncStatusScope_ofProps {
  readonly status?: PtiloSyncStatus | Accessor<PtiloSyncStatus>;
  readonly children?: JSX.Element;
}

export function Tree_PtiloSyncStatusScope_of(
  props: Tree_PtiloSyncStatusScope_ofProps,
) {
  if (props.status !== undefined) {
    return (
      <PtiloSyncStatusScope status={props.status}>
        {props.children}
      </PtiloSyncStatusScope>
    );
  }
  return props.children ?? null;
}
