# 20261230-r183_hel-port-media-ctrl

- Task: `V29-R183-HEL-PORT-MEDIA-CTRL`（Flutter→NSH 1:1 `venire_media_player` 控制器与传输）
- Status: COMPLETED (pure TypeScript parity implementation; no shared hotspot edits)
- Sources read (`view_file`):
  - `flutter/packages/venire_media_player/lib/src/controller/mpv_video_transport.dart`
  - `flutter/packages/venire_media_player/lib/src/controller/reader_video_controller.dart`
  - `flutter/packages/venire_media_player/lib/src/controller/video_action_dispatch.dart`
  - `flutter/packages/venire_media_player/lib/src/controller/webview_video_transport.dart`
- Outputs created (all `<=580` lines):
  - `nsh/packages/venire-ui/src/components/media/media_player_controllers_parity.ts` (59 lines, barrel re-exporting all exact-name symbols)
  - `nsh/packages/venire-ui/src/components/media/media_player_mpv_transport_parity.ts` (526 lines: `MpvKeys`, `classifyMpvNetworkFailure`, `isFatalMpvHttpStatus`, `isMpvNetworkUri`, `MpvMediaPlayerBackend`, `MpvVideoTransport`, shared contracts + `EventChannel`)
  - `nsh/packages/venire-ui/src/components/media/media_player_reader_controller_parity.ts` (545 lines: `ReaderVideoLoopMode`, `ReaderVideoSnapshot`, `normalizePlaybackRateRuntime`, `ReaderVideoHost`, `VideoPlaybackProgress`, `ReaderVideoController`, `formatVideoTime`, `BindingVideoAction`, `kVideoActionIds`, `ActiveVideoScope`, `unawaitedSeek`, `remapPageTurnToSeekWhenSeekMode`, `resetVideoSubtitleActionState`, `dispatchVideoAction`)
  - `nsh/packages/venire-ui/src/components/media/media_player_webview_transport_parity.ts` (274 lines: `WebViewMediaPlayerBackend`, `WebViewVideoTransport`)
- Hotspots untouched: `theme.json`, `venire-ui/src/index.ts`, `vendor/`, `ledger/`, `done_queue.jsonl`.
- Verification commands & exit codes:
  - `/Users/glow/.local/zeron-cli/zeron status` -> exit 0 (`Engine: running (pid 695)`, `Mode: synced`, IPC not listening)
  - `wc -l` / `grep` forbidden-pattern check / `git status -s` -> exit 0 (`CLEAN`; no `numberOfLines`/`accessibilityRole`/`errorContainer`/`outline` or arrow-fn `style`/`accessibilityLabel`/`accessibilityState`)
  - `tsc --noEmit --strict` -> `NO_TSC_FOUND` (exit 0; no `tsc`/`bun`/`deno`/`node` in sandbox PATH)
- Notes: Pure TS modules have zero DOM/Node/Flutter runtime deps. `MpvVideoTransport` accepts optional `MpvNativeBridge`; `WebViewVideoTransport` accepts optional `WebViewSessionFactory` and `WebViewJsExecutor`.
