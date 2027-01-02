/**
 * Pure persistence-before-ack coordinator for `RossiOperationBindingSettingsPanel` (`NSH-94`).
 *
 * Ensures Rust Crux `mark_saved` is NEVER dispatched before SQLite persistence
 * succeeds, preventing split-brain `dirty = false` state when disk writes fail.
 */

import {
  dispatchEditorEvent,
  readEditorViewModel,
  type BindingConflict,
  type OperationBindingBridge,
  type OperationBindingEntry,
} from "./rossi_operation_binding";

export interface CommitOperationBindingsSaveInput {
  readonly bridge: OperationBindingBridge | null;
  readonly hasCrux: boolean;
  readonly bindings: readonly OperationBindingEntry[];
  readonly conflicts: readonly BindingConflict[];
  readonly persist: () => boolean;
  readonly onPublished: () => void;
  readonly onSyncCruxView: () => void;
}

export interface CommitOperationBindingsSaveResult {
  readonly ok: boolean;
  readonly reason?: "conflict" | "persist_failed" | "mark_saved_failed";
}

export function commitOperationBindingsSave(
  input: CommitOperationBindingsSaveInput,
): CommitOperationBindingsSaveResult {
  if (input.conflicts.length > 0) {
    input.onSyncCruxView();
    return { ok: false, reason: "conflict" };
  }

  if (input.bridge && input.hasCrux) {
    const view = readEditorViewModel(input.bridge);
    if (view && (view.data.conflictCount > 0 || view.data.canSave === false)) {
      input.onSyncCruxView();
      return { ok: false, reason: "conflict" };
    }
  }

  if (!input.persist()) {
    return { ok: false, reason: "persist_failed" };
  }

  if (input.bridge && input.hasCrux) {
    const ack = dispatchEditorEvent(input.bridge, { op: "mark_saved" });
    if (!ack.ok) {
      input.onSyncCruxView();
      return { ok: false, reason: "mark_saved_failed" };
    }
  }

  input.onPublished();
  return { ok: true };
}
