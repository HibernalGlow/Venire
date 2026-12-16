# Fix Telegram mixed-media Reader playback

## Why

Telegram albums can contain both photos and videos. The Reader currently receives the resolved page URLs without the video URL classification, so video pages can be sent through image decoding. Telegram detail videos also start playing automatically, which can overlap playback after opening Reader.

## What changes

- Preserve video page classification when preparing and handing Telegram media sessions to Reader.
- Keep Telegram detail videos paused when they first open.
- Cover mixed image/video handoff and the detail autoplay setting with regression tests.

## Out of scope

- Changing Telegram album ordering, media retrieval, or discussion-thread collection.
- Changing autoplay defaults for other video surfaces.
