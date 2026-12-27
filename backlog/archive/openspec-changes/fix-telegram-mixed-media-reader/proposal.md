# Fix Telegram mixed-media Reader playback

## Why

Telegram albums can contain both photos and videos. The Reader page-ordering logic can drop video URLs that are already present in the resolved page list, which leaves mixed albums with missing pages and single-video works with no pages. When a Reader video already has a network URL but local-path lookup returns empty, the shared player can also attempt archive byte materialization. Telegram detail videos also start playing automatically, which can overlap playback after opening Reader.

## What changes

- Preserve video page classification when preparing and handing Telegram media sessions to Reader.
- Keep known network video URLs playable when local-path lookup returns empty.
- Keep Telegram detail videos paused when they first open.
- Cover mixed image/video handoff and the detail autoplay setting with regression tests.

## Out of scope

- Changing Telegram album ordering, media retrieval, or discussion-thread collection.
- Changing autoplay defaults for other video surfaces.
