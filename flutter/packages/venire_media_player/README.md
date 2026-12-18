# venire_media_player

Shared Material 3 Expressive media player package for Venire hosts (`vendor/rossi`, `unified`, and external hosts).

## Architecture & Boundaries

- **Contracts & Backends**:
  - `VideoTransport`, `MediaPlayerBackend`, `MediaPlayerBackendKind` (`rossi` default, `fushi`), `resolveMediaPlayerBackend`, `FushiMediaHostRegistry`, `FushiMpvProfile`, `MediaPlaylistItem`, `MediaPlaybackHistoryStore`, `VideoProgressStore`, `VideoWaveformDecoder`, and `ScreenshotDirectoryResolver`.
  - `MediaPlayerBackendKind.rossi` (`rossi.mpv`): `MpvMediaPlayerBackend` with `FushiMpvProfile.rossiDefaults()` — preserves Rossi's original `libmpv` playback behavior (file playlist, archive materialization + Rust waveform, action bindings, shortcuts, history, frame previews, subtitles/tracks/delay/style, audio tracks, A-B loop, rate, filters, screenshot, PiP, chapters).
  - `MediaPlayerBackendKind.fushi` (`fushi.video_player` or `fushi.host_port`):
    - If a full Fushi host registers `FushiMediaHostRegistry.instance.liveHostAdapter` (wrapping its app-level `VideoPlayerController` via `bridgeFushiVideoPlayerController`), resolves `FushiHostMediaAdapter` (`fushi.host_port`).
    - Standalone inside Rossi (`liveHostAdapter == null`), resolves `FushiExtractedMediaBackend` (`fushi.video_player`), which instantiates `FushiStandaloneVideoController` from `package:fushi_video_player/fushi_video_player.dart` (from the `HibernalGlow/Otoban` git dependency) and drives it through `FushiHostVideoTransport(controller.asPort())`.
- **Fushi Integration & Ownership** (audited against the extracted leaf packages):
  - **Why the full Fushi app is not directly imported as a pub dependency (verified)**:
    - The full Fushi app workspace pulls 20 packages and native Rust FFIs (`fushi_compute`, `fushi_srs`, `fushi_p2p`, etc.) and fails resolution against pub.dev (`fushi_asr_subtitles` unavailable); the `vendor/Fushi` submodule has been removed.
  - **Minimal standalone Fushi leaf package (`Otoban/packages/fushi_video_player`)**:
    - Hosted in `HibernalGlow/Otoban` and depended on by `venire_media_player` via `git` + `path` at a pinned commit.
    - Exports `FushiStandaloneVideoController`, `FushiVideoControllerPort`, `FushiPlaybackReadView`, `SeekTracker`, `VideoAudioOutputRecovery`, `playableEndMicrosFromTrackList`, `effectivePlayableDuration`, and `EpisodeStartIntent` / `resolveEpisodeStart`.
    - A full Fushi host adapts its own `VideoPlayerController` onto `FushiVideoControllerPort` inside the app.
  - **Fushi app runtime** owns platform WebView video, Blu-ray/DVD sessions, Anime4K and Lua configuration, ASR/OCR/Anki, P2P interconnect and the Drift watch database. `fushi.host_port` adapts playback controls and does not provision these services.
- **UI library rule (ADR-0016)**: Uses `venire_design_system` (`VenireExpressiveThemeBridge`, `VenireFloatingNavigation`, `M3EIconButton`, `M3EButton`, `M3EButtonGroup`, `M3EList`, `M3EListItem`) and `material_3_expressive` (`M3ESlider` / `M3ESlider.wavy`, `M3EMenu`, `M3ELoadingIndicator`). Theme colors come strictly from host `Theme.of(context)`.

## Open in Fushi Desktop

The external-window action on `VideoPageSurface` is shared by Rossi Reader and Ptilo, including the Pawchive and Booru detail players that use this surface. It uses the public `fushi_cli` package to discover or launch the installed desktop Fushi app, import the current video through Fushi's library API, then open its native player at the current position. Fushi owns the resulting library entry and window. The reader pauses after the open is accepted. The desktop action and the embedded backend switch are separate controls.

The action accepts local video files with a direct path and HTTP(S) URLs, including web video results recognized by Fushi. The desktop import contract carries `Referer` and `User-Agent`. Sources requiring other headers can still use the embedded backends. Optical disc sources use the installed Fushi app's own disc import and session flow. The action is offered on desktop and requires an installed Fushi build with the local control channel enabled. The portable installation path can be provided through `FUSHI_APP`.

## Dependency & Workspace Integration Notes

Tested empirically on Flutter `3.50.0` / Dart `3.14.0`:

1. **Standalone resolution** (inside `flutter/packages/venire_media_player`):
   - The package can be resolved in a standalone checkout that retains the relative paths to `venire_design_system`, `fushi_video_player`, and `fushi_cli`. Remove `resolution: workspace` in the standalone checkout and supply the workspace dependency overrides needed by the design system.
   - Run `flutter pub get && dart analyze && flutter test` in the package directory.
2. **Inside Venire workspace** (e.g. `vendor/rossi`):
   - `vendor/rossi` uses `venire_media_player: { path: ../../flutter/packages/venire_media_player }`. Venire's root `pubspec.yaml` already provides `dynamic_color: ^2.1.0` and `meta: ^1.19.0` overrides,.
3. **External `rossi` CI / standalone fallback (`git` + `path`)**:
   - Declare `venire_media_player` with `git: { url: https://github.com/HibernalGlow/Venire.git, ref: ..., path: flutter/packages/venire_media_player }`.
   - `pubspec.yaml` resolves sibling `../venire_design_system` via a relative path, while `fushi_video_player` comes from `HibernalGlow/Otoban` and `fushi_cli` comes from `HibernalGlow/playback-kit` via `git` + `path` dependencies pinned in `pubspec.yaml`; remote `git+path` checkouts no longer need any Fushi package paths or local `pubspec_overrides.yaml`.
   - Because Dart ignores `dependency_overrides` inside transitive dependencies, external consumers must include `dynamic_color: ^2.1.0` and `meta: ^1.19.0` in their own root `dependency_overrides` (and align `material_ui` if constrained by the host app).
4. **Outer Freya Pub Workspace co-development**:
   - See `pubspec.workspace.template.yaml`. Requires `resolution: workspace` on participating sub-roots (`Venire/pubspec.yaml`, `rossi/pubspec.yaml`).
   - Caveat: running `flutter pub get` at an outer workspace root deletes stray nested `pubspec.lock` and `.dart_tool/package_config.json` files inside member workspaces; re-run `flutter pub get` inside individual repos when switching back out of outer workspace mode.

## Emergency WebView playback

For direct HTTP(S) video, `VideoPageSurface` can select `MediaPlayerBackendKind.webview`
without creating a Fushi or Rossi transport. `flutter_inappwebview` loads a local
HTML document with an HTML5 `<video>` element. The loopback-only session streams one
selected file or URL, preserves site request headers and byte ranges, and closes when
the surface is dismissed. A downloaded file takes precedence over the network URL.
Android hosts need a network security exception for `127.0.0.1`; sandboxed macOS hosts
need the incoming-network entitlement for the loopback listener. This fallback does
not include an HLS/DASH player, or promise fullscreen/PiP parity across platforms.
