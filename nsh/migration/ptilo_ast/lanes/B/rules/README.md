# Lane B Standalone AST Rules

These rules are intentionally **not** registered in `nsh/migration/ptilo_ast/emit.dart`
because Lane B runs in a shared worktree and does not edit generators, shared exports, or `.gen.tsx`.

## Files

- `lane_b_rules.dart`: Standalone strict validator/emitter functions modeled on `nsh/migration/ptilo_ast/grouping.dart`.
- `samples.json`: Verbatim AST node records pulled read-only from `nsh/migration/ptilo_ast/out/bulk-coverage.jsonl` with expected TSX output snippets.

## Suggested Lead Registration Targets

Register in `nsh/migration/ptilo_ast/emit.dart` only after reviewing the image-detail exclusion boundaries:

1. `vendor/ptilo/flutter/lib/features/detail/ptilo_novel_external_open.dart` -> `PtiloNovelExternalOpenButton`
   - Adapter: `nsh/packages/venire-ui/src/components/detail/PtiloNovelExternalOpenAdapter.tsx`
2. `vendor/ptilo/flutter/lib/features/detail/ptilo_artist_novel_series_section.dart` -> `buildPtiloArtistNovelSeriesSlivers`, `PtiloArtistExpressiveNovelTile`
   - Adapter: `nsh/packages/venire-ui/src/components/detail/PtiloArtistNovelSeriesSectionAdapter.tsx`
3. `vendor/ptilo/flutter/lib/features/detail/ptilo_artist_manga_series_section.dart` -> `buildPtiloArtistMangaSeriesSlivers`
   - Adapter: `nsh/packages/venire-ui/src/components/detail/PtiloArtistMangaSeriesSectionAdapter.tsx`
4. `vendor/ptilo/flutter/lib/features/detail/ptilo_manga_series_workspace_host.dart` -> `PtiloMangaSeriesWorkspaceHost`
   - Adapter: `nsh/packages/venire-ui/src/components/detail/PtiloMangaSeriesWorkspaceAdapter.tsx`
5. `vendor/ptilo/flutter/lib/features/detail/ptilo_artist_workspace_profile.dart` -> `_PtiloArtistWorkspaceProfile`
   - Adapter: `nsh/packages/venire-ui/src/components/detail/PtiloArtistWorkspaceProfileAdapter.tsx`

## Shared Primitives Ready for Promotion

`nsh/packages/venire-ui/src/components/detail/DetailLaneBPrimitives.tsx` holds Lane B private versions of:
- `LaneBGlyph` (Canvas vector icons; no Unicode/emoji icons)
- `LaneBMiniPill` (`DetailMiniPill`)
- `LaneBSectionHeader` (`DetailBentoSectionHeader`)
- `LaneBShapedBox` (`VenireShapedBox` superellipse fallback)
- `LaneBBentoSurface` (`DetailBentoSurface` standard variant)

## Lead Verification Commands (After Registration)

```sh
cd nsh/migration/ptilo_ast
./generate.sh --cached
dart --packages=../../../.dart_tool/package_config.json check.dart
python3 bulk_emit.py --check
python3 check_targets.py
```
