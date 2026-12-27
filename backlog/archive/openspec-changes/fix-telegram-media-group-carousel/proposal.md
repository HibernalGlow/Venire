# Render Telegram media groups with separate carousels

## Why

Telegram search and conversation results can represent one album as multiple image and video messages. Rendering one preview or a fixed mosaic hides media and makes mixed albums difficult to browse.

## What changes

- Render all image members and all video members of a grouped Telegram message.
- Use the shared media carousel for each kind, with images and videos in separate sections.
- Preserve single-media rendering and open the grouped work when a carousel page is selected.

## Out of scope

- Changing Telegram album grouping or backend media retrieval.
- Changing the standalone detail-side media viewer.
