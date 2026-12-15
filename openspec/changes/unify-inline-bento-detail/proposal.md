# Proposal: Unify Rossi Inline Details & File Manager Inline Details with Ptilo Bento Detail

## Why

Currently, Venire maintains three separate detail surface implementations for essentially the same visual and structural job:
1. **Ptilo image detail page** (`vendor/ptilo/flutter/lib/features/detail/`) uses `venire_bento_detail` (`DetailBentoSurface` with asymmetric `RoundedSuperellipseBorder` variants, `DetailBentoSectionHeader`, `DetailMiniPill`, `VenireAutoLayout` stagger, and unified Expressive collapse pill).
2. **Rossi exhibition wall inline expansion** (`ComicInlineDetailsSurface` in `vendor/rossi/lib/page/comic_info/widgets/comic_inline_details_surface.dart`) hand-rolls a flat `Material(borderRadius: 28)` container with plain `Text` section titles, plain `ActionChip` tags, and bespoke layout code.
3. **Rossi file manager inline expansion** (`FileManagerInlineDetails` in `vendor/rossi/lib/workspace/widgets/cards/file_manager_inline_details.dart`) hand-rolls another flat `Material(borderRadius: 28)` container with bespoke headers, `VenireDivider`, and directory explorer chrome.

Maintaining multiple divergent detail UIs violates ADR-0016 (Library-First Flutter UI) and `design-integration` (single visual contract), causes visual drift between Rossi and Ptilo, and duplicates layout, tag chip, section chrome, and collapse pill logic.

## What Changes

- **Shared Unified Bento Detail Primitives (`flutter/packages/venire_bento_detail`)**:
  - Add `VenireBentoDetailSurface` supporting `VenireBentoDetailMode.inline` (in-place expansion with outer `RoundedSuperellipseBorder(28)`, optional top header/close, and unified bottom action/collapse bar) and `VenireBentoDetailMode.panel` (embedded detail pane without outer card shell).
  - Add `VenireBentoDetailModule` descriptor and responsive 1-column / 2-column Bento module layout (`VenireBentoDetailLayout`) with `VenireAutoLayout` (`VenireMotionRole.surfaceBento`) stagger.
  - Add `VenireDetailCollapsePill` (unified Expressive `StadiumBorder` collapse pill shared by Ptilo and Rossi).
  - Add `VenireDetailTagChip` (shared Expressive superellipse tag chip with critical-damped spring press/selection morphing and favorite/blocked/normal semantic styling).
- **Rossi Exhibition Wall Inline Details (`vendor/rossi`)**:
  - Depend on `venire_bento_detail` in `vendor/rossi/pubspec.yaml`.
  - Refactor `ComicInlineDetailsSurface`, `ComicInlinePreviewGallery`, and `ComicInlineChapterBoard` to delegate layout, Bento module surfaces, section headers, and collapse pill to `venire_bento_detail` while preserving all Rossi-specific operations, tools, preview gallery (`VenireDetailMediaView`), and chapter list behaviors.
  - Update `AllChipItem(expressive: true)` to render via `VenireDetailTagChip`.
- **Rossi File Manager Inline Details (`vendor/rossi`)**:
  - Adapt `FileManagerInlineDetails` onto `VenireBentoDetailSurface(mode: VenireBentoDetailMode.inline)` with a hero identity/actions Bento module (title, path, stats `DetailMiniPill`, primary file operations) and a directory explorer Bento module (`DetailBentoSectionHeader` with child count + `DetailMiniPill` toggles for thumbnail grid and expand/collapse children), preserving tree snapshot semantics and `childRowWrapper`.
- **Ptilo Detail Reuse (`vendor/ptilo/flutter`)**:
  - Adopt `VenireDetailCollapsePill` in `ptilo_detail_illust_layout.dart` so both Ptilo and Rossi share the same collapse pill widget.
- **Visual Verification**:
  - Capture real rendered before/after screenshots of Rossi exhibition wall inline details, Rossi file manager inline details, and Ptilo Bento detail side-by-side in `docs/parity/screenshots/inline_bento_detail/`.
