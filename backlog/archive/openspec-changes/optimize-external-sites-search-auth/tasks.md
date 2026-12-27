# Tasks: Optimize External Sites Search, Auth & Navigation

- [x] 1. Create OpenSpec change `optimize-external-sites-search-auth`
- [x] 2. Update QuickJS plugins (`danbooru`, `gelbooru`, `aibooru`, `pawchive`, `packages/archive-core`) and rebuild Dart bundles + update `site.test.cjs`
- [x] 3. Write `README.md` documentation for all 5 QuickJS site plugins (`danbooru`, `gelbooru`, `aibooru`, `pawchive`, `kemono`)
- [x] 4. Fix account login dialog, official URLs, auth styles, and verification for all 5 sites (`ptilo_site_login_dialog.dart`, `ptilo_search_external_controls_bar.dart`, `ptilo_search_external_menus.dart`)
- [x] 5. Update sidebar Search tab labeling/defaults and add `aibooru` quick site template (`ptilo_site_archetype.dart`, `ptilo_workspace_switcher_state.dart`)
- [x] 6. Add in-app search syntax guide & clickable examples (`ptilo_search_syntax_guide.dart`, `ptilo_search_bar_and_controls.dart`, `ptilo_search_external_slivers.dart`)
- [x] 7. Add shared visual search builder & per-site dialect adapters (`ptilo_visual_search_builder.dart`, `ptilo_visual_search_builder_sheet.dart`)
- [x] 8. Run QuickJS tests, bundle `--check`, static analysis, and `openspec validate --specs --strict` (note: `flutter test` requires host `~/.pub-cache` & Flutter SDK write access outside sandbox)
