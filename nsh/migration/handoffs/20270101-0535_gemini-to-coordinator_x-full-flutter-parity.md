# Handoff: X Full Flutter Parity Pass (NSH)

- **From**: `gemini-app`
- **To**: `coordinator`
- **Date**: `2027-01-01`
- **Scope**: NSH X components aligned directly with `vendor/ptilo/flutter/lib/features/x/{ptilo_x_page.dart, ui/x_user_profile_view.dart}` (no `flutter/` or `vendor/` edits, no hotspot edits, no git commit).

## Files Modified

1. `nsh/packages/venire-ui/src/components/x/ui/x_user_profile_view.tsx` (544 lines)
   - Reuses `PtiloArtistHeroBanner` with `verified` badge, metrics pills (`正在关注` / `关注者` highlighted / `帖子`), and hero `actions`:
     - **转交媒体查看** (`x_profile_handoff_media`, `book` glyph) — shown when `onHandoffMedia` is explicitly passed or when `activeTab() === "media"` with `onHandoffPosts` and media posts present.
     - **发送私信** (`x_profile_dm_btn`, `CHAT_BUBBLE`).
     - **关注/已关注** pill via `onToggleFollow`.
   - Top bar (`x_user_profile_top_bar_host`) hidden by default when `embedded` is true (zero top inset), with back button, refresh button, and `Menu` overflow (`屏蔽该用户` / `拉黑该用户`, matching `PtiloHeaderItemPlacement.overflow`).
   - Connected `ButtonGroup` 7 tabs with matching `nsh-m3/icons/rounded` glyphs (`帖子` / `回复` / `媒体` / `喜欢` / `精选` / `长文` / `转发`).
   - Full 4-state handling: loading card, error card/inline banner with retry (theme-safe `surfaceContainer` + `colors().error`), empty state (`该栏目暂无帖子`), and pagination (`加载更多` / `加载中...`).
   - Interactive post cards via `Tree__PtiloXFeedViews__buildFlarePostCard` (accepts `XFeedPostItem` with `media` / `mediaUrls` or legacy `{ id, text }`).
2. `nsh/packages/venire-ui/src/components/x/ptilo_x_page.tsx` (555 lines)
   - Added `embedded?: boolean` (zero top padding when embedded), `bubbleStageSlot?: JSX.Element` / `bubbleFocused?: boolean` (matching `_wrapWithBubbleStage`), and default top bar actions `onSync`, `onOpenLayoutPopover`, `onOpenSettings`.
   - Upgraded mobile section switch from loose `Chip`s to `ButtonGroup variant="connected"`.
   - Replaced all 3 `containerColor="errorContainer"` usages with theme-safe tokens.
3. `nsh/packages/venire-ui/src/components/x/ptilo_x_flare_home.tsx` (854 lines)
   - Extended `XUserProfileOpenProps` and forwarded `userId`, `bannerUrl`, `verified`, `embedded`, `loading`, `hasMore`, `loadingMore`, `posts`, `onLoadMore`, `onOpenPost`, and `onHandoffPosts` into `Tree__XUserProfileViewState_build`.
4. `nsh/packages/venire-ui/src/components/x/ptilo_x_feed.tsx` (772 lines)
   - Replaced remaining `containerColor="errorContainer"` at line 668 with `surfaceContainer` + `scheme().error` border/text.

## Verification Status

- **Static hygiene (`wc -l` + `grep`, exit code `0`)**:
  - `ptilo_x_page.tsx`: 555 lines
  - `ptilo_x_feed.tsx`: 772 lines
  - `ptilo_x_flare_home.tsx`: 854 lines
  - `x_user_profile_view.tsx`: 544 lines
  - Zero `numberOfLines`, zero `<svg>`, zero `errorContainer`, zero hardcoded hex colors.
- **Pending local checks** (sandbox lacks `task`/`nsh`/`bun`/`node` and blocks `/Users/glow/.local/bin/nsh`):
  - `task check:nsh`
  - `task test:nsh`
  - Zeron 4-panel parity capture (`>= 95%`) against Flutter X baselines.
