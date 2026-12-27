# Proposal: Optimize External Sites Search, Auth, Sidebar Navigation & Documentation

## Why
Users browsing external sites in Ptilo — specifically **Danbooru**, **Gelbooru**, **AIBooru**, **Pawchive**, and **Kemono** — face inconsistent search syntax support, broken or hidden account login entry points, unclear separation between Home and Search in the sidebar, and no in-app or plugin-level documentation explaining each site's syntax differences (e.g., Danbooru/AIBooru `order:` & `rating:g,s` vs. Gelbooru `sort:field:dir` & `{ a ~ b }` vs. Pawchive/Kemono `tag:` & `service:` archive search).

## What Changes
1. **QuickJS Site Plugins (`danbooru`, `gelbooru`, `aibooru`, `pawchive`, `kemono` / `archive-core`)**:
   - **Danbooru & AIBooru**: Support multi-rating UI filters via `rating:g,s` comma syntax and guard against duplicating `-rating:` exclusions already typed by the user.
   - **Gelbooru**: Add `random` (`sort:random`) sort support and prevent UI rating filters from appending conflicting `rating:` metatags when the user already typed `rating:` or `-rating:`.
   - **Pawchive & Kemono (`archive-core`)**: Parse native-friendly `tag:<name>` (repeatable) and `service:<name>` tokens out of the search query while preserving plain text in `q`, and support `a.tag` directly in `search()`.
   - Rebuild Dart QuickJS bundles and expand `site.test.cjs` unit tests for all affected sites (including `coomer` bundle sync).
2. **QuickJS Plugin Documentation (`README.md`)**:
   - Add a structured `README.md` in each of the 5 plugin directories (`danbooru`, `gelbooru`, `aibooru`, `pawchive`, `kemono`) documenting base URL, search syntax & metatags, syntax differences, pagination/limits, authentication, capabilities, and ready-to-use examples.
3. **Account Login & Verification**:
   - Fix `ptiloSiteAuthStyle('aibooru')` to `loginApiKey` (Danbooru2 fork).
   - Add official login URLs for `aibooru`, `pawchive`, and `kemono`.
   - Route external search controls' Account action to `showPtiloSiteLoginDialog` (handling Pawchive's dedicated account dialog as well as Danbooru/AIBooru/Gelbooru/Kemono) and expose the Account menu item for all 5 sites.
   - Add per-site auth guidance and QuickJS-based verification (e.g. Kemono `getFavorites` cookie check and Booru QJS/Rust verification).
4. **Sidebar Search Tab & Quick Site Templates**:
   - Add `aibooru` to `kPtiloQuickSiteTemplates`.
   - Ensure Booru and Creator Archive spaces expose a clearly labeled standalone `搜索` (`PtiloTab.search`) tab in the sidebar alongside `首页` (`PtiloTab.recommend`), and set Danbooru's default preset home tab to `RECOMMEND` so Home and Search are distinct tabs.
5. **In-App Search Syntax Guide & Clickable Examples**:
   - Add `ptilo_search_syntax_guide.dart` providing per-site syntax hints, key syntax differences, auth tips, and one-tap example queries directly inside the external search surface, plus a modal cheatsheet sheet/dialog accessible from the search controls bar.
   - Enable `sensitive` rating filter for `aibooru` alongside `danbooru` and `gelbooru`.

## Impact
- `vendor/ptilo/flutter/sites/{danbooru,gelbooru,aibooru,pawchive,kemono,coomer,packages/archive-core}/`
- `vendor/ptilo/flutter/lib/workspace/qjs/ptilo_qjs_*.dart`
- `vendor/ptilo/flutter/lib/features/settings/ptilo_site_login_dialog.dart`
- `vendor/ptilo/flutter/lib/features/search/ptilo_search_*.dart`
- `vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart` & `ptilo_workspace_switcher_state.dart`
