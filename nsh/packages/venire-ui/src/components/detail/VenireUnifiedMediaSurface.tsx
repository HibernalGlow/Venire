import { detailSchemeFromExpressiveColors } from "./detail_tokens";
import { NativePlaybackSurface, nativePlaybackAvailable } from "./NativePlaybackSurface";
/**
 * Unified all-site Video & Pixiv Ugoira playback surface shared by
 * Detail (`surfaceRole="detail"`) and Reader (`surfaceRole="reader"`).
 *
 * Enforces single-owner exclusive playback via `MediaPlaybackCoordinator`:
 * - Only the active owner mounts `<Video>` or ticks the Ugoira frame timer.
 * - Detail -> Reader handoff transfers exact `currentTimeSec` / `frameIndex` /
 *   `playing` / `rate` / `muted` / `volume` and immediately parks Detail on
 *   its poster placeholder (zero duplicate players, zero double audio).
 * - Reader -> Detail close returns ownership with the latest playback state.
 * - Pure NSH TSX (no `GpuView`), making it 100% compatible with GPUI hosts.
 */

import {
  cleanup,
  effect,
  Image,
  signal,
  Text,
  Video,
  View,
  type VideoRef,
} from "nsh";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";
import { detailHexAlpha, type VenireDetailScheme } from "./detail_tokens";
import {
  sharedMediaPlaybackCoordinator,
  type MediaPlaybackCoordinator,
  type MediaPlaybackOwner,
  type VenireMediaDescriptor,
} from "./media_playback_session";
import {
  cycleUgoiraSpeed,
  PtiloDetailUgoiraPlayerLayout,
  type UgoiraResolvedGif,
} from "./ptilo_detail_ugoira_player";

export interface VenireUnifiedMediaSurfaceProps {
  readonly media: VenireMediaDescriptor;
  readonly surfaceRole: Exclude<MediaPlaybackOwner, "none">;
  readonly coordinator?: MediaPlaybackCoordinator;
  readonly scheme?: VenireDetailScheme;
  readonly resolveUgoira?: (illustId: number) => Promise<UgoiraResolvedGif | null>;
  readonly onOpenReader?: () => void;
  /** When `surfaceRole === "reader"`, return ownership to `"detail"` on unmount. */
  readonly returnToDetailOnUnmount?: boolean;
  readonly height?: number;
  readonly fillContainer?: boolean;
  readonly compact?: boolean;
}

export function formatPlaybackClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0:00";
  const whole = Math.floor(seconds);
  const mins = Math.floor(whole / 60);
  const secs = whole % 60;
  return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

export function VenireUnifiedMediaSurface(props: VenireUnifiedMediaSurfaceProps) {
  if (nativePlaybackAvailable()) return <NativePlaybackSurface {...props} />;
  const theme = useVenireExpressiveTheme();
  const scheme = () => props.scheme ?? detailSchemeFromExpressiveColors(theme().colors, theme().isDark, theme().amoledBlack);
  const coordinator = props.coordinator ?? sharedMediaPlaybackCoordinator;
  const role = props.surfaceRole;
  const media = props.media;

  coordinator.ensureSession(media);
  const initialClaim = coordinator.claimOwnership(media.mediaKey, role);
  let myGeneration = initialClaim?.generation ?? 1;
  let videoRef: VideoRef | null = null;
  let didInitialSeek = false;
  const isBuffering = signal(false);

  const session = () => coordinator.snapshot(media.mediaKey);
  const isOwner = () => session()?.owner === role;

  // Keep myGeneration synced if ownership returns to this surface (e.g. Reader closes -> Detail resumes).
  effect(() => {
    const snap = session();
    if (snap && snap.owner === role) {
      if (snap.generation !== myGeneration) {
        myGeneration = snap.generation;
        didInitialSeek = false;
      }
    }
  });

  cleanup(() => {
    const snap = coordinator.snapshot(media.mediaKey);
    const returnTo: MediaPlaybackOwner =
      role === "reader" && props.returnToDetailOnUnmount ? "detail" : "none";
    coordinator.releaseOwnership(
      media.mediaKey,
      role,
      snap
        ? {
            currentTimeSec: snap.currentTimeSec,
            durationSec: snap.durationSec,
            frameIndex: snap.frameIndex,
            playing: snap.playing,
            rate: snap.rate,
            muted: snap.muted,
            volume: snap.volume,
          }
        : undefined,
      returnTo,
    );
  });

  const handleHandoffToReader = () => {
    if (role !== "detail") return;
    const snap = session();
    coordinator.transferOwnership(
      media.mediaKey,
      "detail",
      "reader",
      snap
        ? {
            currentTimeSec: snap.currentTimeSec,
            durationSec: snap.durationSec,
            frameIndex: snap.frameIndex,
            playing: snap.playing,
            rate: snap.rate,
            muted: snap.muted,
            volume: snap.volume,
          }
        : undefined,
    );
    props.onOpenReader?.();
  };

  const handleReclaimHere = () => {
    const claimed = coordinator.claimOwnership(media.mediaKey, role);
    if (claimed) {
      myGeneration = claimed.generation;
      didInitialSeek = false;
    }
  };

  const togglePlay = () => {
    const snap = session();
    if (!snap || snap.owner !== role) return;
    coordinator.updateProgress(media.mediaKey, role, myGeneration, {
      playing: !snap.playing,
    });
  };

  const toggleMute = () => {
    const snap = session();
    if (!snap || snap.owner !== role) return;
    coordinator.updateProgress(media.mediaKey, role, myGeneration, {
      muted: !snap.muted,
    });
  };

  const cycleRate = () => {
    const snap = session();
    if (!snap || snap.owner !== role) return;
    const nextRate = cycleUgoiraSpeed(snap.rate);
    coordinator.updateProgress(media.mediaKey, role, myGeneration, {
      rate: nextRate,
    });
  };

  const seekBy = (deltaSec: number) => {
    const snap = session();
    if (!snap || snap.owner !== role) return;
    const target = Math.max(
      0,
      snap.durationSec > 0
        ? Math.min(snap.durationSec, snap.currentTimeSec + deltaSec)
        : snap.currentTimeSec + deltaSec,
    );
    videoRef?.seek(target);
    coordinator.updateProgress(media.mediaKey, role, myGeneration, {
      currentTimeSec: target,
    });
  };

  const containerStyle = () => ({
    width: "100%" as const,
    ...(props.fillContainer
      ? { flex: 1, height: "100%" as const }
      : { height: props.height ?? 320 }),
    borderRadius: role === "detail" ? 20 : 0,
    overflow: "hidden" as const,
    backgroundColor: scheme().surfaceContainerLowest,
    position: "relative" as const,
    flexDirection: "column" as const,
  });

  const renderHandedOffPlaceholder = () => {
    const poster = session()?.posterUrl ?? media.posterUrl;
    const ownerLabel =
      session()?.owner === "reader" ? "已在 Reader 中接管播放" : "播放器已暂停";
    return (
      <View
        testID={`media_handoff_placeholder_${role}`}
        accessibilityLabel={ownerLabel}
        style={{
          flex: 1,
          width: "100%",
          height: "100%",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
        }}
      >
        {poster ? (
          <Image
            src={poster}
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: "100%",
              height: "100%",
              objectFit: "contain",
              opacity: 0.45,
            }}
          />
        ) : null}
        <View
          style={{
            paddingHorizontal: 14,
            paddingVertical: 10,
            borderRadius: 16,
            backgroundColor: scheme().mediaScrim,
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
          }}
        >
          <DetailGlyph name="layers" size={16} color={() => scheme().onMediaScrim} />
          <Text
            style={{
              fontSize: 12,
              fontWeight: "600",
              color: scheme().onMediaScrim,
            }}
          >
            {ownerLabel}
          </Text>
          {role === "detail" && props.onOpenReader ? (
            <View
              testID="media_handoff_open_reader"
              onPress={handleHandoffToReader}
              style={{
                cursor: "pointer",
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
                backgroundColor: scheme().primary,
              }}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "700",
                  color: scheme().onPrimary,
                }}
              >
                切回 Reader
              </Text>
            </View>
          ) : (
            <View
              testID="media_handoff_reclaim"
              onPress={handleReclaimHere}
              style={{
                cursor: "pointer",
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
                backgroundColor: scheme().primary,
              }}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "700",
                  color: scheme().onPrimary,
                }}
              >
                在此播放
              </Text>
            </View>
          )}
        </View>
      </View>
    );
  };

  const renderVideoPlayer = () => {
    const snap = session();
    const src = snap?.src || media.src;
    const poster = snap?.posterUrl || media.posterUrl;
    const playing = snap?.playing ?? true;
    const muted = snap?.muted ?? false;
    const rate = snap?.rate ?? 1;
    const volume = snap?.volume ?? 1;
    const repeat = snap?.repeat ?? true;
    const currentTime = snap?.currentTimeSec ?? 0;
    const duration = snap?.durationSec ?? 0;
    const errorMsg = snap?.error ?? null;

    return (
      <View
        testID={`unified_video_surface_${role}`}
        style={{
          flex: 1,
          width: "100%",
          height: "100%",
          position: "relative",
          flexDirection: "column",
        }}
      >
        <View
          testID={`unified_video_tap_area_${role}`}
          accessibilityLabel={
            role === "detail" ? "点击进入 Reader 播放视频" : "点击播放或暂停视频"
          }
          onPress={role === "detail" && props.onOpenReader ? handleHandoffToReader : togglePlay}
          style={{
            flex: 1,
            width: "100%",
            cursor: "pointer",
            position: "relative",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Video
            ref={(node) => {
              videoRef = node;
            }}
            testID={`unified_video_element_${role}`}
            src={src}
            poster={poster}
            paused={!playing}
            muted={muted}
            volume={volume}
            rate={rate}
            repeat={repeat}
            controls={false}
            progressUpdateInterval={250}
            onLoad={(ev) => {
              isBuffering.set(false);
              const latest = coordinator.snapshot(media.mediaKey);
              const resumeTime = latest?.currentTimeSec ?? 0;
              if (!didInitialSeek && resumeTime > 0.05) {
                didInitialSeek = true;
                videoRef?.seek(resumeTime);
              }
              coordinator.updateProgress(media.mediaKey, role, myGeneration, {
                durationSec: ev.duration,
                error: null,
              });
            }}
            onProgress={(ev) => {
              coordinator.updateProgress(media.mediaKey, role, myGeneration, {
                currentTimeSec: ev.currentTime,
                durationSec: ev.duration,
              });
            }}
            onBuffer={(ev) => {
              isBuffering.set(Boolean(ev.isBuffering));
            }}
            onError={(ev) => {
              isBuffering.set(false);
              coordinator.updateProgress(media.mediaKey, role, myGeneration, {
                error: ev.message || "视频播放失败",
              });
            }}
            style={{
              width: "100%",
              height: "100%",
            }}
          />

          {/* Top-left media badge */}
          <View
            style={{
              position: "absolute",
              left: 10,
              top: 10,
              paddingHorizontal: 9,
              paddingVertical: 4,
              borderRadius: 999,
              backgroundColor: scheme().mediaScrim,
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Text
              style={{
                fontSize: 10,
                fontWeight: "700",
                color: scheme().onMediaScrim,
              }}
            >
              {isBuffering() ? "缓冲中…" : "VIDEO"}
            </Text>
            {media.siteKey ? (
              <Text
                style={{
                  fontSize: 10,
                  color: detailHexAlpha(scheme().onMediaScrim, 0.8),
                }}
              >
                {media.siteKey.toUpperCase()}
              </Text>
            ) : null}
          </View>

          {errorMsg ? (
            <View
              testID={`unified_video_error_${role}`}
              style={{
                position: "absolute",
                left: 12,
                right: 12,
                top: 44,
                paddingHorizontal: 12,
                paddingVertical: 8,
                borderRadius: 12,
                backgroundColor: scheme().errorContainer,
              }}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "600",
                  color: scheme().onErrorContainer,
                }}
              >
                {errorMsg}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Unified M3E playback control bar */}
        <View
          testID={`unified_video_controls_${role}`}
          style={{
            paddingHorizontal: 10,
            paddingVertical: 8,
            backgroundColor: scheme().surfaceContainerHigh,
            borderTopWidth: 1,
            borderColor: scheme().outlineVariant,
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
          }}
        >
          <View
            testID={`unified_video_play_toggle_${role}`}
            accessibilityLabel={playing ? "暂停视频" : "播放视频"}
            onPress={togglePlay}
            style={{
              cursor: "pointer",
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: 999,
              backgroundColor: scheme().primaryContainer,
            }}
          >
            <Text
              style={{
                fontSize: 11,
                fontWeight: "700",
                color: scheme().onPrimaryContainer,
              }}
            >
              {playing ? "暂停" : "播放"}
            </Text>
          </View>

          {!props.compact ? (
            <>
              <View
                testID={`unified_video_seek_back_${role}`}
                onPress={() => seekBy(-5)}
                style={{
                  cursor: "pointer",
                  paddingHorizontal: 7,
                  paddingVertical: 4,
                  borderRadius: 999,
                  backgroundColor: scheme().surfaceContainerHighest,
                }}
              >
                <Text style={{ fontSize: 10, fontWeight: "600", color: scheme().onSurface }}>
                  -5s
                </Text>
              </View>
              <View
                testID={`unified_video_seek_fwd_${role}`}
                onPress={() => seekBy(5)}
                style={{
                  cursor: "pointer",
                  paddingHorizontal: 7,
                  paddingVertical: 4,
                  borderRadius: 999,
                  backgroundColor: scheme().surfaceContainerHighest,
                }}
              >
                <Text style={{ fontSize: 10, fontWeight: "600", color: scheme().onSurface }}>
                  +5s
                </Text>
              </View>
            </>
          ) : null}

          <Text
            testID={`unified_video_clock_${role}`}
            style={{
              flex: 1,
              fontSize: 11,
              fontWeight: "600",
              textAlign: "center",
              color: scheme().onSurfaceVariant,
            }}
          >
            {`${formatPlaybackClock(currentTime)} / ${formatPlaybackClock(duration)}`}
          </Text>

          <View
            testID={`unified_video_rate_${role}`}
            onPress={cycleRate}
            style={{
              cursor: "pointer",
              paddingHorizontal: 8,
              paddingVertical: 4,
              borderRadius: 999,
              backgroundColor: scheme().tertiaryContainer,
            }}
          >
            <Text
              style={{
                fontSize: 10,
                fontWeight: "700",
                color: scheme().onTertiaryContainer,
              }}
            >
              {`${rate}×`}
            </Text>
          </View>

          <View
            testID={`unified_video_mute_${role}`}
            onPress={toggleMute}
            style={{
              cursor: "pointer",
              paddingHorizontal: 8,
              paddingVertical: 4,
              borderRadius: 999,
              backgroundColor: muted
                ? scheme().secondaryContainer
                : scheme().surfaceContainerHighest,
            }}
          >
            <Text
              style={{
                fontSize: 10,
                fontWeight: "700",
                color: muted ? scheme().onSecondaryContainer : scheme().onSurfaceVariant,
              }}
            >
              {muted ? "静音" : "有声"}
            </Text>
          </View>

          {role === "detail" && props.onOpenReader ? (
            <View
              testID="unified_video_enter_reader"
              accessibilityLabel="进入 Reader 播放"
              onPress={handleHandoffToReader}
              style={{
                cursor: "pointer",
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
                backgroundColor: scheme().primary,
              }}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "700",
                  color: scheme().onPrimary,
                }}
              >
                Reader
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    );
  };

  const renderUgoiraPlayer = () => {
    const snap = session();
    return (
      <View
        testID={`unified_ugoira_surface_${role}`}
        style={{
          flex: 1,
          width: "100%",
          padding: role === "reader" ? 16 : 8,
          justifyContent: "center",
          gap: 8,
        }}
      >
        <View
          testID={`unified_ugoira_tap_area_${role}`}
          onPress={role === "detail" && props.onOpenReader ? handleHandoffToReader : undefined}
          style={{
            cursor: role === "detail" && props.onOpenReader ? "pointer" : "default",
            width: "100%",
          }}
        >
          <PtiloDetailUgoiraPlayerLayout
            illustId={media.ugoiraIllustId}
            gifPath={snap?.resolvedGifPath ?? null}
            initialFrame={snap?.frameIndex ?? 0}
            initialPlaying={snap?.playing ?? true}
            initialSpeed={snap?.rate ?? 1}
            visible={isOwner}
            onResolveGif={
              props.resolveUgoira
                ? async (illustId) => {
                    const resolved = await props.resolveUgoira!(illustId);
                    if (resolved?.gifPath) {
                      coordinator.updateProgress(media.mediaKey, role, myGeneration, {
                        resolvedGifPath: resolved.gifPath,
                        frameCount: resolved.frameCount ?? resolved.frames?.length ?? 0,
                      });
                    }
                    return resolved;
                  }
                : undefined
            }
            onPlayingChanged={(nextPlaying) => {
              coordinator.updateProgress(media.mediaKey, role, myGeneration, {
                playing: nextPlaying,
              });
            }}
            onFrameChanged={(nextFrame) => {
              coordinator.updateProgress(media.mediaKey, role, myGeneration, {
                frameIndex: nextFrame,
              });
            }}
            onSpeedChanged={(nextSpeed) => {
              coordinator.updateProgress(media.mediaKey, role, myGeneration, {
                rate: nextSpeed,
              });
            }}
          />
        </View>
        {role === "detail" && props.onOpenReader ? (
          <View style={{ flexDirection: "row", justifyContent: "flex-end" }}>
            <View
              testID="unified_ugoira_enter_reader"
              accessibilityLabel="在 Reader 中播放动图"
              onPress={handleHandoffToReader}
              style={{
                cursor: "pointer",
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 999,
                backgroundColor: scheme().primary,
              }}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "700",
                  color: scheme().onPrimary,
                }}
              >
                在 Reader 中播放动图
              </Text>
            </View>
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <View testID={`venire_unified_media_${role}`} style={containerStyle()}>
      {!isOwner()
        ? renderHandedOffPlaceholder()
        : media.kind === "ugoira"
          ? renderUgoiraPlayer()
          : renderVideoPlayer()}
    </View>
  );
}
