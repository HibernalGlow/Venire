# Tasks: unify-inline-bento-detail

- [ ] 1. Capture baseline BEFORE screenshots for Rossi inline details and File Manager inline details
- [ ] 2. Implement unified Bento detail primitives in `flutter/packages/venire_bento_detail` (`VenireBentoDetailSurface`, `VenireBentoDetailModule`, `VenireDetailCollapsePill`, `VenireDetailTagChip`)
- [ ] 3. Add unit & widget tests in `flutter/packages/venire_bento_detail/test/`
- [ ] 4. Wire `venire_bento_detail` into `vendor/rossi/pubspec.yaml` and refactor `ComicInlineDetailsSurface`, `ComicInlinePreviewGallery`, `ComicInlineChapterBoard`, and `AllChipItem(expressive: true)`
- [ ] 5. Adapt `FileManagerInlineDetails` onto `VenireBentoDetailSurface` with Bento hero + directory explorer modules
- [ ] 6. Adopt `VenireDetailCollapsePill` in `vendor/ptilo/flutter/lib/features/detail/ptilo_detail_illust_layout.dart`
- [ ] 7. Capture AFTER screenshots and Ptilo reference screenshot for side-by-side visual comparison
- [ ] 8. Run tests, `dart analyze`, and `openspec validate --specs --strict`
