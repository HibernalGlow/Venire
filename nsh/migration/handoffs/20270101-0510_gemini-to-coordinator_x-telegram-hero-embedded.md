# Handoff: X & Telegram Profile Hero + Embedded Top-Inset Optimization (NSH)

- **From**: `gemini-app`
- **To**: `coordinator`
- **Date**: `2027-01-01`
- **Scope**: NSH `venire-ui` shared hero banner + X user profile + Telegram account/page + `QuillTelegramTabView` theme hygiene (no `flutter/` or `vendor/` changes, no hotspot files modified, no git commit).

## Files Modified

1. `nsh/packages/venire-ui/src/components/detail/ptilo_artist_hero_banner.tsx` (601 lines)
   - Added optional backwards-compatible props: `embedded?: boolean`, `badge?: JSX.Element`, `actions?: JSX.Element`.
   - `embedded: true` removes top/horizontal outer inset (`paddingTop: 0`, `paddingLeft/Right: 0`, `paddingBottom: 4`).
   - Renders `props.badge` inline next to name/PRO badge and `props.actions` in the trailing hero action row before `onOpenExternal` / `onToggleFollow`.
2. `nsh/packages/venire-ui/src/components/x/ui/x_user_profile_view.tsx` (315 lines)
   - Reused `PtiloArtistHeroBanner` with verified `badge`, metrics pills (`正在关注` / `关注者` / `帖子`), and hero `actions` slot containing **handoff media** (`book` glyph) + **DM** (`CHAT_BUBBLE`) buttons inside the hero banner (per `B2EAE614-C905-4B01-8390-0AEC0DAA2FD1.png`).
   - Added `embedded?: boolean` (zero top padding and hidden standalone top bar by default when embedded) and `activeTab` connected `ButtonGroup` (`posts` / `replies` / `media` / `likes` / `highlights` / `articles` / `reposts`).
   - Replaced disallowed `containerColor="errorContainer"` with `surfaceContainer` + `theme().colors.error` border/text.
   - Preserved `Tree__XUserProfileViewState__buildErrorBanner` and `Tree__XUserProfileViewState_build`.
3. `nsh/packages/venire-ui/src/components/telegram/telegram_account.tsx` (332 lines)
   - Upgraded `Tree__PtiloTelegramProfilePageState_build` to reuse `PtiloArtistHeroBanner` with verified/connection `badge`, metrics pills (`媒体` / `消息`), and hero `actions` slot (`onHandoffMedia` `book` glyph + `onCopyUsername` `CONTENT_COPY`).
   - Added `embedded?: boolean` (zero top inset) to both `Tree__TelegramAccountPane_build` and `Tree__PtiloTelegramProfilePageState_build`, keeping all `Tree__*` exports intact.
4. `nsh/packages/venire-ui/src/components/telegram/ptilo_telegram_page.tsx` (175 lines)
   - Added `embedded?: boolean` and `showHeader?: boolean` to `Tree__siteFrame` and `Tree__PtiloTelegramPageState_build` with compact embedded padding.
   - Switched section selector from loose `Chip`s to `ButtonGroup variant="connected"`.
5. `nsh/workbench/src/QuillTelegramTabView.tsx` (441 lines)
   - Replaced hardcoded `#FF6B6B` / `#D9304E` error text color with `c().error` (kept intentional AMOLED `#000000` toggle).

## Verification Status

- **Static hygiene check (`wc -l` + `grep`, exit code `0`)**:
  - All 5 files `<= 1000` lines.
  - Zero `numberOfLines`, zero `<svg>`, zero `errorContainer`.
  - Zero hardcoded hex colors in `venire-ui` files (only intentional AMOLED `#000000` in `QuillTelegramTabView.tsx`).
- **Pending host verification (blocked in sandbox)**:
  - `task`, `nsh`, `bun`, `node`, `npm` are unavailable in sandbox `PATH`, and `/Users/glow/.local/bin/nsh` + `/Users/glow/.nsh/bin/nsh` returned `Operation not permitted`.
  - Run locally:
    - `task check:nsh`
    - `task test:nsh`
    - Zeron 4-panel parity capture (`>= 95%`) for X Profile (standalone & embedded) and Telegram Profile/Page (standalone & embedded).
