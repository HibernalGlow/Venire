# V29-R197-HEL-REAL-DISCOVER-HARN

## Status
- Verified existing zero-native real screenshot harness at `nsh/migration/screenshots/group_discover_shell_real/` (aligned with `group_settings_shell_real/`).
- No edits required to harness or shared hotspots (`theme.json`, `venire-ui/src/index.ts`, `ledger/`, `done_queue.jsonl`).

## Checked Files
- `nsh/migration/screenshots/group_discover_shell_real/nsh.json` — aliases `venire-ptilo-native`, `venire-state-nshm`, `nsh-m3`, `nsh-m3/icons/rounded` to local mocks/shims.
- `nsh/migration/screenshots/group_discover_shell_real/nsh.lock` — `{ "version": 2, "packages": [] }` (zero native deps).
- `nsh/migration/screenshots/group_discover_shell_real/App.tsx` — re-exports `DiscoverShellRealParity` (1 line).
- `nsh/migration/screenshots/group_discover_shell_real/DiscoverShellRealParity.tsx` — mounts real `PtiloDiscoverPage` with `art_0.jpg`..`art_5.jpg`, Dark/Light toggle (`id:toggle-theme`), bookmark state, sample hot/monthly/latest/tags/articles/shaftArtists.
- `nsh/migration/screenshots/group_discover_shell_real/DiscoverShellRealParity.test.tsx` — opens harness at 1280×800 (`macos`), captures `nsh/discover_shell_dark.png` & `nsh/discover_shell_light.png`.
- `nsh/migration/screenshots/group_discover_shell_real/venire-ptilo-native.mock.ts` & `venire-state-nshm.mock.ts` — offline mocks verified.
- `nsh/migration/screenshots/group_discover_shell_real/assets/art_{0..5}.jpg` — all 6 assets present.

## Static Verification
- Matched all `DiscoverShellRealParity.tsx` props 1:1 against `PtiloDiscoverPageProps` in `nsh/workbench/pages/ptilo_discover_page_shared.tsx`.
- Grep check on `DiscoverShellRealParity.tsx`: 0 matches for `numberOfLines`, `accessibilityRole`, `errorContainer`, `Each`, `If`, `fit=`.
- Zero-recompile rule respected: did not run `cargo`/`nsh test`/`nsh check`/`zeron`.
