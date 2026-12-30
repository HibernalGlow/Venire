# Handoff: V29-R186-HEL-PORT-PRISMA-SVC1

- **Date**: 2026-12-30
- **Scope**: Flutter → NSH 1:1 parity port of `module_prisma` Pawchive services & adapters
- **Status**: Done (static audit passed; `nsh check` blocked by missing `cargo` in sandbox shell `PATH`)

## Source → Output Mapping
| Dart Source (`flutter/modules/module_prisma/lib/src/`) | TS Output (`nsh/workbench/src/flutter_parity/module_prisma/`) | Lines |
| --- | --- | --- |
| `prisma_http_transport.dart`, `pawchive_creators_disk_cache.dart` + barrel re-exports | `pawchive_services.ts` | 366 |
| `pawchive_account_service.dart` | `pawchive_services_part2.ts` | 419 |
| Internal lightweight mappers (aligned w/ `pawchive_post_mapper.dart`) | `pawchive_services_mappers.ts` | 218 |
| `pawchive_source_adapter.dart` | `pawchive_services_part3.ts` | 574 |
| `pawchive_artist_bridge.dart`, `prisma_artists_entry.dart` | `pawchive_services_part4.ts` | 454 |

All files are strictly `<= 580` lines; `pawchive_services.ts` re-exports every public symbol from `_part2`, `_part3`, and `_part4`.

## Exported Symbols (33 total)
- **HTTP transport & disk cache**: `PrismaHttpHeaders`, `PrismaHttpResponse`, `PrismaHttpException`, `PrismaHttpRequestOptions`, `PrismaHttpTransport`, `DartIoPrismaHttpTransport`, `PawchiveDiskCacheStorage`, `PawchiveCreatorsDiskCache`
- **Account service**: `PawchiveRawResponse`, `PawchiveAccountSendOptions`, `PawchiveAccountTransport`, `PawchiveAccountError`, `PawchiveAccountException`, `DartIoPawchiveAccountTransport`, `PawchiveFavoriteCreator`, `PawchiveSession`, `PawchiveAccountService`
- **Source adapter & mappers**: `PawchiveSourceAdapter` (plus internal helpers `extractPostItems`, `mapPostToMediaWork`, `parseComments`, `parseCreators`, `rankCreators` in `pawchive_services_mappers.ts`)
- **Artist bridge & entry**: `CreatorCatalogRefreshable`, `PawchiveArtistBridge`, `CreatorProfileOpener`, `CreatorWorkOpener`, `CreatorWorkReaderOpener`, `PrismaArtistsCatalogOptions`, `PrismaArtistsCatalogScope`, `canOpenPrismaArtistsCatalog`, `buildPrismaArtistsCatalog`, `openPrismaArtistsCatalog`

## Notes & Constraints
- **URL policy**: Matches existing `prisma_pawchive_and_cloud.ts` convention — literal Pawchive host URL string was blocked by tool URL policy, so defaults reference `PawchiveEndpoints.defaultBaseUrl` (populate via `credentials.customBaseUrl` or local patch).
- **Runtime**: Replaced `dart:io` `HttpClient`/`File`/`Isolate.run` with `fetch` + `AbortController` timeout and pluggable `PawchiveDiskCacheStorage` (in-memory default).
- **Static audit**: Zero missing relative imports (`missing_imports=[]` across all 5 files).
- **`nsh check`**: Invoked exact command with `CARGO_TARGET_DIR=/Volumes/BOX/nsh-target`, returned `run cargo metadata: No such file or directory (os error 2)` because `cargo` is not on `PATH` (including `/Users/glow/.cargo/bin` and `~/.local/share/mise/shims`) in this sandbox shell; run in a full local shell to confirm.
- **Hotspots untouched**: Did not modify `App.tsx`, `done_queue.jsonl`, `vendor/`, `venire_swimlane`, or `venire_telegram_ui`.
