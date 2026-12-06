# venire_media_player

Shared Material 3 Expressive media player package for Venire hosts (`rossi_standalone`, `unified`, and external `rossi`).

## Architecture & Boundaries

- **Contracts & Backends**:
  - `VideoTransport`, `MediaPlayerBackend`, `MediaPlayerBackendKind` (`rossi` default, `fushi`), `resolveMediaPlayerBackend`, `FushiMediaHostRegistry`, `FushiMpvProfile`, `MediaPlaylistItem`, `MediaPlaybackHistoryStore`, `VideoProgressStore`, `VideoWaveformDecoder`, and `ScreenshotDirectoryResolver`.
  - `MediaPlayerBackendKind.rossi` (`rossi.mpv`): `MpvMediaPlayerBackend` with `FushiMpvProfile.rossiDefaults()` — preserves Rossi's original `libmpv` playback behavior (file playlist, archive materialization + Rust waveform, action bindings, shortcuts, history, frame previews, subtitles/tracks/delay/style, audio tracks, A-B loop, rate, filters, screenshot, PiP, chapters).
  - `MediaPlayerBackendKind.fushi` (`fushi.video_player` or `fushi.host_port`):
    - If a full Fushi host registers `FushiMediaHostRegistry.instance.registerHostAdapter(...)` (wrapping `vendor/Fushi/fushi/lib/src/media/video/video_player_controller.dart` via `bridgeFushiVideoPlayerController`), resolves `FushiHostMediaAdapter` (`fushi.host_port`).
    - Standalone inside Rossi (`liveHostAdapter == null`), resolves `FushiExtractedMediaBackend` (`fushi.video_player`), which instantiates `FushiStandaloneVideoController` from `package:fushi_video_player/fushi_video_player.dart` (`vendor/Fushi/packages/fushi_video_player`) and drives it through `FushiHostVideoTransport(controller.asPort())`.
- **Fushi Integration & Ownership** (audited against `vendor/Fushi`, `develop` branch):
  - **Why `vendor/Fushi/fushi` is not directly imported as a pub dependency (verified)**:
    - `flutter pub get` against `vendor/Fushi/fushi` fails (`Because every version of fushi from path depends on fushi_asr_subtitles any which doesn't exist at https://pub.dev`, plus 20 workspace packages including native Rust FFIs `fushi_compute`, `fushi_srs`, `fushi_p2p`, etc.).
  - **Minimal standalone Fushi leaf package (`vendor/Fushi/packages/fushi_video_player`)**:
    - Owned inside `vendor/Fushi` and depended on by `venire_media_player` via `path: ../../../vendor/Fushi/packages/fushi_video_player`.
    - Exports `FushiStandaloneVideoController`, `FushiVideoControllerPort`, `FushiPlaybackReadView`, `SeekTracker`, `VideoAudioOutputRecovery`, `playableEndMicrosFromTrackList`, `effectivePlayableDuration`, and `EpisodeStartIntent` / `resolveEpisodeStart`.
    - `vendor/Fushi/fushi/lib/src/media/video/fushi_video_player_port_bridge.dart` adapts full-app `VideoPlayerController` onto `FushiVideoControllerPort`.
  - **Fushi app-only capabilities (available via `fushi.host_port`, not in standalone Rossi `fushi.video_player`)**:
    - Platform web-video view (`WebVideoPlatformPlayer`), optical disc/BD/DVD menu/title navigation (`AACS` / Bluray / DVD), GLSL Anime4K shader chains & Lua stream mirror, ASR/OCR/Anki subtitle mining, P2P interconnect watch sync, and Drift `VideoWatchTracker` DB telemetry.
- **UI library rule (ADR-0016)**: Uses `venire_design_system` (`VenireExpressiveThemeBridge`, `VenireFloatingNavigation`, `M3EIconButton`, `M3EButton`, `M3EButtonGroup`, `M3EList`, `M3EListItem`) and `material_3_expressive` (`M3ESlider` / `M3ESlider.wavy`, `M3EMenu`, `M3ELoadingIndicator`). Theme colors come strictly from host `Theme.of(context)`.

## Dependency & Workspace Integration Notes

Tested empirically on Flutter `3.50.0` / Dart `3.14.0`:

1. **Standalone resolution** (inside `flutter/packages/venire_media_player`):
   - Intentionally omits `resolution: workspace` and depends only on sibling `../venire_design_system` (unused `venire_contracts` removed) plus local `dependency_overrides` (`dynamic_color: ^2.1.0`, `meta: ^1.19.0`) to resolve `m3e_collection` (`m3e_design` -> `dynamic_color ^1.8.1`) against `venire_design_system` (`^2.1.0`).
   - Run standalone: `flutter pub get && dart analyze && flutter test`.
2. **Inside Venire workspace** (`flutter/apps/rossi_standalone` or modules):
   - Add `venire_media_player: { path: ../../packages/venire_media_player }`. Venire's root `pubspec.yaml` already provides `dynamic_color: ^2.1.0` and `meta: ^1.19.0` overrides, and keeps `venire_media_player`'s standalone `.dart_tool/` and `pubspec.lock` intact because `venire_media_player` is not a workspace member.
3. **External `rossi` CI / standalone fallback (`git` + `path`)**:
   - Declare `venire_media_player` with `git: { url: https://github.com/HibernalGlow/Venire.git, ref: ..., path: flutter/packages/venire_media_player }`.
   - `pubspec.yaml` resolves sibling `../venire_design_system` and `../../../vendor/Fushi/packages/fushi_video_player` via relative paths; in remote `git+path` checkouts, `vendor/Fushi/packages/fushi_video_player` must be tracked in the git checkout (or overridden to a `git` dependency).
   - Because Dart ignores `dependency_overrides` inside transitive dependencies, external consumers must include `dynamic_color: ^2.1.0` and `meta: ^1.19.0` in their own root `dependency_overrides` (and align `material_ui` if constrained by the host app).
4. **Outer Freya Pub Workspace co-development**:
   - See `pubspec.workspace.template.yaml`. Requires `resolution: workspace` on participating sub-roots (`Venire/pubspec.yaml`, `rossi/pubspec.yaml`).
   - Caveat: running `flutter pub get` at an outer workspace root deletes stray nested `pubspec.lock` and `.dart_tool/package_config.json` files inside member workspaces; re-run `flutter pub get` inside individual repos when switching back out of outer workspace mode.
