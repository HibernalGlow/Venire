# Tasks

- [x] 1.1 Carry resolved Telegram video URLs through the Reader request in both standalone and workspace handoff paths.
- [x] 1.2 Disable autoplay for Telegram detail video surfaces while leaving other surfaces unchanged.
- [x] 1.3 Add regression assertions for mixed album video classification and paused detail playback.
- [x] 1.4 Fall back to a known network video source if local path lookup is empty, with shared-player regression coverage.
- [x] 1.5 Run focused validation and strict OpenSpec checks. Record runtime evidence gaps.

Validation note: strict validation for this change passes. `ptilo_external_video_test.dart` passes, including mixed pages where the video URL is already in the page list and a single-video-only page. The Telegram detail-video autoplay test and shared-player network-source fallback test pass. Focused analyzer reports no errors and two existing `material.dart` deprecation infos. The mixed-album widget test stalls during video-backed rendering in the local Flutter test environment, so Telegram end-to-end playback remains unverified. Repository-wide strict spec validation still reports the unrelated short-purpose warning in `ptilo-reader-auto-save`.
