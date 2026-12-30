# V29-R186-HEL-PORT-PRISMA-SVC2 Handoff

- Date: 2026-12-30 (local 2026-12-29)
- Target: `nsh/workbench/src/flutter_parity/module_prisma/prisma_domain_and_workspace.tsx` (544 lines, `<= 580`)
- Scope: 1:1 port of 6 Dart files under `flutter/modules/module_prisma/lib/src/`:
  1. `prisma_port/artists/domain/pawchive_accounts_store.dart` -> `PawchiveAccountsStore`, `PawchiveCredentialStore`, `InMemoryPawchiveCredentialStore`, `PawchiveAppSettings`, `PawchiveSettingsService`, `PawchiveSettingsResult`, `PawchiveFavoriteArtistItem`, `createFavoriteArtistItem`
  2. `prisma_port/artists/domain/pawchive_sync_service.dart` -> `PawchiveSyncService`, `PawchiveSyncResult`, `PawchivePushResult`, `PawchiveFetchFn`, `pawchiveSyncServiceProvider`
  3. `prisma_query_dialect.dart` -> `PrismaApiDialect`, `PrismaQueryDialectTranslator`
  4. `prisma_site_adapter.dart` -> `PrismaSiteAdapter`
  5. `prisma_site_catalog.dart` -> `PrismaSourceRegistrar` (13 adapters: pawchive, kemono, coomer, danbooru, gelbooru, e621, rule34, realbooru, safebooru, yandere, mangadex, mangalib, ranobelib)
  6. `prisma_workspace_view.dart` -> `PrismaModule`, `PrismaWorkspaceView`, `PrismaWorkspaceViewProps`

## Compliance & Checks
- NSH API iron rules: `grep_search` for `ScrollView|Pressable|TextInput|onCleanup|resizeMode|\.\./\.\./\.\./packages/` returned 0 matches.
- Imports from `nsh`: `Scroll`, `Text`, `View`, `computed`, `signal`, `type JSX`, `type ViewStyle`.
- Relative `venire-ui` imports use 4 `../` (`../../../../packages/venire-ui/src/...`).
- `IconButton` `accessibilityLabel` passes `() => string`; `View role="button"` not used with invalid union props.
- File size: 544 lines (`<= 580`). Existing files, `vendor/`, `venire_swimlane`, `venire_telegram_ui`, `App.tsx`, and `done_queue.jsonl` untouched.
- `nsh check`: attempted with required env flags, returned `run cargo metadata: No such file or directory (os error 2)` (both default `PATH` and `PATH="/Users/glow/.cargo/bin:$PATH"`), so verification used static `grep_search` + `wc -l` + export check.

## Notes
- `pawchive` adapter in `PrismaSourceRegistrar` uses `PrismaSiteAdapter` with `zeroBasedPagination: true` and full `ARCHIVE_SERVICES` since `pawchive_source_adapter.dart` is outside this task's 6-file scope.
- `PawchiveAccountsStore` defaults to `InMemoryPawchiveCredentialStore` when no keychain bridge is injected.
