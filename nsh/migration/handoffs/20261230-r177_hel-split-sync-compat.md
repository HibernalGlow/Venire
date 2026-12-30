# V29-R177-HEL-SPLIT-SYNC-COMPAT Handoff

- **Task**: Split `nsh/workbench/src/syncCompat.ts` into two cohesive modules (zero `node:*`, zero behavior change, full re-export compatibility).
- **Files**:
  - `nsh/workbench/src/syncCompatHelpers.ts` (new, pure types, canonical constants, normalization/serialization/predicate helpers, `deepEqual`, `cloneJson`, `readTimestamp`, `isEffectivelyEmpty`)
  - `nsh/workbench/src/syncCompat.ts` (slimmed to `mergeUnknownValueThreeWay`, `mergeSyncSnapshotsCompat`, `validateSingleFreyaDataRoot` + full re-exports of all 18 moved exports)
- **Export parity**: All 20 original exports preserved (`SyncProvider`, `SyncConflictPolicy`, `SyncIncludeKey`, `CanonicalSyncConfig`, `SyncMergeResult`, `SYNC_INCLUDE_KEYS`, `DEFAULT_CANONICAL_SYNC_CONFIG`, `CANONICAL_SYNC_DOMAINS`, `CANONICAL_SYNC_META_KEYS`, `FREYA_CANONICAL_ROOT_NAME`, `FREYA_SHARED_PATHS`, `isPlainObject`, `isSensitiveSyncKey`, `isInternalSyncKey`, `clampSyncIntervalMinutes`, `syncIncludeKvKey`, `normalizeSyncConfig`, `stripSyncCredentials`, `mergeSyncSnapshotsCompat`, `validateSingleFreyaDataRoot`).
- **Constraints honored**:
  - Zero `run_command` / `grep_search` / `list_dir` calls.
  - Zero `node:*` imports, zero behavior changes.
  - Did not touch `vendor/`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, `NSH-88`, or `done_queue.jsonl`.
  - Build/test/commit deferred to host AGY.
