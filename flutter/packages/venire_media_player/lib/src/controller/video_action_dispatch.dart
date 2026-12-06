/// Action IDs and command dispatcher bridging global/keyboard bindings to the active video controller.
library;

import 'package:venire_media_player/src/contracts/media_player_contracts.dart';
import 'package:venire_media_player/src/service/video_poster_service.dart';
import 'package:venire_media_player/src/view/active_video_scope.dart';

class BindingVideoAction {
  static const String playPause = 'video.play-pause';
  static const String seekBackward = 'video.seek-backward';
  static const String seekForward = 'video.seek-forward';
  static const String seekModeToggle = 'video.seek-mode-toggle';
  static const String frameStep = 'video.frame-step';
  static const String frameStepBack = 'video.frame-step-back';
  static const String speedUp = 'video.speed-up';
  static const String speedDown = 'video.speed-down';
  static const String toggleSpeed = 'video.toggle-speed';
  static const String volumeUp = 'video.volume-up';
  static const String volumeDown = 'video.volume-down';
  static const String toggleMute = 'video.toggle-mute';
  static const String cycleLoop = 'video.cycle-loop';
  static const String abLoopTap = 'video.ab-loop-tap';
  static const String abLoopClear = 'video.ab-loop-clear';
  static const String screenshot = 'video.screenshot';
  static const String toggleControls = 'video.toggle-controls';
  static const String toggleSubtitle = 'video.toggle-subtitle';
  static const String subtitleDelayUp = 'video.subtitle-delay-up';
  static const String subtitleDelayDown = 'video.subtitle-delay-down';
  static const String toggleAudioOnly = 'video.toggle-audio-only';
  static const String toggleFullscreen = 'video.toggle-fullscreen';
  static const String nextChapter = 'video.next-chapter';
  static const String previousChapter = 'video.previous-chapter';
}

const List<String> kVideoActionIds = <String>[
  BindingVideoAction.playPause,
  BindingVideoAction.seekBackward,
  BindingVideoAction.seekForward,
  BindingVideoAction.seekModeToggle,
  BindingVideoAction.frameStep,
  BindingVideoAction.frameStepBack,
  BindingVideoAction.speedUp,
  BindingVideoAction.speedDown,
  BindingVideoAction.toggleSpeed,
  BindingVideoAction.volumeUp,
  BindingVideoAction.volumeDown,
  BindingVideoAction.toggleMute,
  BindingVideoAction.cycleLoop,
  BindingVideoAction.abLoopTap,
  BindingVideoAction.abLoopClear,
  BindingVideoAction.screenshot,
  BindingVideoAction.toggleControls,
  BindingVideoAction.toggleSubtitle,
  BindingVideoAction.subtitleDelayUp,
  BindingVideoAction.subtitleDelayDown,
  BindingVideoAction.toggleAudioOnly,
  BindingVideoAction.toggleFullscreen,
  BindingVideoAction.nextChapter,
  BindingVideoAction.previousChapter,
];

bool remapPageTurnToSeekWhenSeekMode(String pageActionId) {
  final scope = ActiveVideoScope.instance;
  if (!scope.seekModeActive) return false;
  final controller = scope.controller;
  if (controller == null) return false;
  switch (pageActionId) {
    case 'reader.next-page':
    case 'reader.page-right':
      unawaitedSeek(controller.seekForward());
      return true;
    case 'reader.previous-page':
    case 'reader.page-left':
      unawaitedSeek(controller.seekBackward());
      return true;
    default:
      return false;
  }
}

void unawaitedSeek(Future<bool> future) {
  future.ignore();
}

bool dispatchVideoAction(
  String actionId, {
  ScreenshotDirectoryResolver? screenshotDirResolver,
}) {
  final scope = ActiveVideoScope.instance;
  final controller = scope.controller;
  if (!kVideoActionIds.contains(actionId)) return false;
  if (controller == null) return false;
  final transport = controller.transport;

  switch (actionId) {
    case BindingVideoAction.playPause:
      unawaitedSeek(controller.togglePlay());
    case BindingVideoAction.seekBackward:
      unawaitedSeek(controller.seekBackward());
    case BindingVideoAction.seekForward:
      unawaitedSeek(controller.seekForward());
    case BindingVideoAction.seekModeToggle:
      controller.toggleSeekMode();
    case BindingVideoAction.frameStep:
      unawaitedSeek(controller.stepFrame(1));
    case BindingVideoAction.frameStepBack:
      unawaitedSeek(controller.stepFrame(-1));
    case BindingVideoAction.speedUp:
      unawaitedSeek(
        controller.setPlaybackRate(
          controller.snapshot.playbackRate +
              controller.snapshot.playbackRateStep,
        ),
      );
    case BindingVideoAction.speedDown:
      unawaitedSeek(
        controller.setPlaybackRate(
          controller.snapshot.playbackRate -
              controller.snapshot.playbackRateStep,
        ),
      );
    case BindingVideoAction.toggleSpeed:
      unawaitedSeek(controller.toggleSpeed());
    case BindingVideoAction.volumeUp:
      unawaitedSeek(controller.setVolume(controller.snapshot.volume + 0.05));
    case BindingVideoAction.volumeDown:
      unawaitedSeek(controller.setVolume(controller.snapshot.volume - 0.05));
    case BindingVideoAction.toggleMute:
      unawaitedSeek(controller.toggleMute());
    case BindingVideoAction.cycleLoop:
      controller.cycleLoopMode();
    case BindingVideoAction.abLoopTap:
      controller.tapAbLoop();
    case BindingVideoAction.abLoopClear:
      controller.clearAbLoop();
    case BindingVideoAction.screenshot:
      () async {
        final path = await nextVideoScreenshotPath(
          directoryResolver: screenshotDirResolver,
        );
        await controller.screenshot(path);
      }();
    case BindingVideoAction.toggleSubtitle:
      _cycleSubtitleTrack(transport);
    case BindingVideoAction.subtitleDelayUp:
      _shiftSubtitleDelay(transport, 0.25);
    case BindingVideoAction.subtitleDelayDown:
      _shiftSubtitleDelay(transport, -0.25);
    case BindingVideoAction.toggleAudioOnly:
      unawaitedSeek(controller.setAudioOnly(!controller.snapshot.audioOnly));
    case BindingVideoAction.nextChapter:
      controller.nextChapter();
    case BindingVideoAction.previousChapter:
      controller.previousChapter();
    case BindingVideoAction.toggleControls:
    case BindingVideoAction.toggleFullscreen:
      scope.publishUiAction(actionId);
      return true;
    default:
      return true;
  }
  return true;
}

Duration _subtitleDelay = Duration.zero;
int _subtitleIndex = -1;

void resetVideoSubtitleActionState() {
  _subtitleDelay = Duration.zero;
  _subtitleIndex = -1;
}

void _shiftSubtitleDelay(VideoTransport? transport, double seconds) {
  _subtitleDelay += Duration(milliseconds: (seconds * 1000).round());
  transport?.setSubtitleDelay(_subtitleDelay);
}

void _cycleSubtitleTrack(VideoTransport? transport) {
  if (transport == null) return;
  final tracks = transport.subtitleTracks;
  if (tracks.isEmpty) return;
  _subtitleIndex = (_subtitleIndex + 1) % (tracks.length + 1);
  transport.selectSubtitleTrack(
    _subtitleIndex >= tracks.length ? null : tracks[_subtitleIndex].id,
  );
}
