# Design

## Context

See `proposal.md` for the motivation and the two spec deltas for observable behavior. The current Ptilo page has generic query modes and generic action state, while its existing Rust X service is constructed with `TwikitTransport`. `PtiloWorkspaceSites` already mounts a `VenireSidebar` with the workspace switcher. `venire.DESIGN` is the only visual contract and its locked token paths remain unchanged.

## Goals / Non-Goals

**Goals:**

- Reuse the existing Rust SocialProvider, Twikit adapter, Ptilo X RPC and FRB dispatch path.
- Make Home and Following separate, paginated feed sources with server-provided interaction state.
- Present Venire site navigation, X navigation and the active X content in that order on desktop, with search in the main content area.
- Restore Home automatically after account verification and allow explicit refresh, Following selection and pagination.

**Non-Goals:**

- Replace the X transport, alter credential storage, or add a second account/login route.
- Recreate the right-side X search/recommendation rail, or add unsupported X destinations as working features.
- Change `venire.DESIGN`, its locked paths, or any unrelated Ptilo workspace surfaces.

## Decisions

1. **Represent feed kind at the Rust boundary.** Add explicit Home and Following operations to the existing request contract. Map them to Twikit's Home and Home Latest calls, then run both results through the explicit timeline-slot parser. Keep the opaque cursor scoped to its selected feed. An alternative was to reuse user timeline with a sentinel ID, which would obscure request meaning and could return the wrong feed.
2. **Return presentation state with each post.** Extend the shared post/user DTOs with media metadata and initial liked/following values from the response. Keep action writes explicit and update the Flutter state only after success. An alternative was to initialize every action as inactive, which makes the controls lie for posts already liked or authors already followed.
3. **Keep the existing Ptilo X page and transport route.** Add a feed state to `PtiloXClient`, pass the new operation through generic `x.*` RPC and the generated FRB dispatch already used by the page. This avoids a parallel Dart transport or separate direct HTTP implementation.
4. **Use two left navigation surfaces and one main surface.** Keep the workspace `VenireSidebar` as the outer site navigation. Add an X-specific `VenireSidebar` for Home, Following, search and account/session management, then render the selected destination in the main column. Search results replace the main content and no right-side search rail is mounted. On narrow widths, keep the workspace pill and render X destinations in the existing compact responsive control.
5. **Keep feed state isolated.** Track each feed's items and next cursor independently. A feed switch starts or restores only that feed, refresh resets its cursor, and pagination appends without duplicating post IDs. This avoids carrying a Home cursor into Following.
6. **Use existing media and design components.** Render image previews with `PtiloAsyncImage` and videos with the shared `venire_media_player` surface when the response includes a playable variant. Use existing semantic theme colors, compact spacing metrics and superellipse shapes. User-facing strings remain in the Ptilo X bilingual string table.

## Risks / Trade-offs

- [Risk] X may change undocumented timeline response shapes → Keep parsing restricted to known timeline instruction paths and explicit post slots; malformed responses surface as request errors rather than empty feeds.
- [Risk] A timed-out like/follow may have reached X → Preserve `X_RESULT_UNKNOWN`, do not optimistically update, and do not automatically retry.
- [Risk] Feed and media responses may include unavailable or protected content → Render partial text/metadata where possible and provide per-media loading/error states.
- [Risk] Two expanded sidebars reduce the main column on smaller desktop windows → Use the existing compact Venire sidebar behavior and switch the X navigation to a narrow layout below the established phone breakpoint.

## Migration Plan

No account or database migration is required. Existing sessions continue through the current secure store. After account verification, the page requests Home. On rollback, the existing query/search page and x.* session operations remain compatible; clients that do not expose the new feed operations can continue using their existing capability state.

## Open Questions

None. The feed distinction and requested desktop layout are specified by the user.

## Out of Scope

No right-side search panel, X notifications, direct messages, posting, replies, bookmarks, automation, or real-account write tests are included.
