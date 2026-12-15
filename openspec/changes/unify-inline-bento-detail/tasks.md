# Tasks: unify-inline-bento-detail

- [x] 1. Capture baseline BEFORE screenshots for Rossi inline details and File Manager inline details
- [x] 2. Implement unified Bento detail primitives in `flutter/packages/venire_bento_detail` (`VenireBentoDetailSurface`, `VenireBentoDetailModuleCard`, `VenireDetailCollapsePill`, `VenireDetailTagChip`)
- [x] 3. Add unit & widget tests in `flutter/packages/venire_bento_detail/test/venire_bento_detail_surface_test.dart`
- [x] 4. Wire `venire_bento_detail` into `vendor/rossi/pubspec.yaml` and refactor `ComicInlineDetailsSurface`, `ComicInlinePreviewGallery`, `ComicInlineChapterBoard`, and `AllChipItem(expressive: true)`
- [x] 5. Adapt `FileManagerInlineDetails` onto `VenireBentoDetailSurface` with Bento hero + directory explorer modules
- [x] 6. Adopt `VenireDetailCollapsePill` in `vendor/ptilo/flutter/lib/features/detail/ptilo_detail_illust_layout.dart`
- [x] 7. Capture BEFORE vs AFTER side-by-side screenshots in `docs/parity/screenshots/inline_bento_detail/`
- [x] 8. Run tests, `dart analyze`, and `openspec validate --specs --strict`
