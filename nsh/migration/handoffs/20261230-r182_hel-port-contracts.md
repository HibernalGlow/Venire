# R182-HEL-PORT-CONTRACTS Handoff

- **Task**: Flutter → NSH 1:1 `venire_contracts`
- **Target**: `nsh/workbench/src/flutter_parity/venire_contracts.ts` (494 lines <= 600)
- **Sources read**:
  - `flutter/packages/venire_contracts/lib/src/app_module.dart`
  - `flutter/packages/venire_contracts/lib/src/capability_request.dart`
  - `flutter/packages/venire_contracts/lib/src/native_source_contract.dart`
  - `flutter/packages/venire_contracts/lib/venire_contracts.dart`
  - `nsh/workbench/.nsh/tsconfig.json` (`strict: true`, `isolatedModules: true`, `ES2023`)

## Exported 1:1 Symbols (24)

### `app_module.dart` (5)
- `ModuleCapability` (enum: 8 values)
- `ModuleStatus` (enum: 4 values)
- `ModuleDescriptor` (class, defensive `Set` copy, defaults `supportsSwimlane/supportsBubble = true`)
- `CapabilityDispatcher` (interface)
- `VenireModule` (interface)

### `capability_request.dart` (16)
- `CapabilityRequest` (abstract class)
- `ExternalImageFileResolver` (typedef)
- `ExternalMediaHeadersResolver` (typedef)
- `ReaderPlaybackSurface` (interface)
- `ReaderPlaybackHandoff` (class: single-use `claim`, idempotent `release` invoking `onRelease`)
- `ReaderMarksSync` (class)
- `ReaderSessionDelegate` (class, defaults `persistInHostHistory/initial* = false`)
- `MediaReaderChapter` (class)
- `MediaReaderChapterBatch` (typedef)
- `MediaReaderCollection` (class, defensive array copy)
- `WebMediaSession` (class: idempotent `close`, immediate fire if `onClose` called after close)
- `OpenMediaRequest` (class, `requiredCapability = ModuleCapability.mangaReader`)
- `DownloadMediaRequest` (class, positional `(media)`, `requiredCapability = ModuleCapability.mangaReader`)
- `OpenNovelRequest` (class, `requiredCapability = ModuleCapability.novelReader`)
- `SearchQueryRequest` (class, `requiredCapability = ModuleCapability.illustDiscovery`)
- `CapabilityResult` (class: private ctor + `ok` / `unhandled` / `failed` static factories)

### `native_source_contract.dart` (3)
- `VenireVirtualBookKind` (enum: 6 values)
- `VenireNativeSourceDescriptor` (class, defaults `bypassesQuickJs/supportsDirectDownload = true`)
- `VenireVirtualBookRef` (class, defaults `ephemeral = true`, `persistInHostHistory = false`)

## Constraints Checked
- Pure TS, zero stub/no-op, zero `vendor/` / `theme.json` / `index.ts` / `ledger/` / `done_queue.jsonl` edits.
- Build/test/commit deferred to host AGY.
