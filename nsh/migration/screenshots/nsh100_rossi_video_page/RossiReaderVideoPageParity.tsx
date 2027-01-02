import { signal, View } from "nsh";
import { VenireExpressiveThemeProvider } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { RossiReaderVideoPage } from "../../../packages/reader-kit/src/rossi/RossiReaderVideoPage";
import {
  applyRossiVideoControlAction,
  createRossiVideoSession,
  syncRossiVideoProgress,
  type RossiVideoPageDescriptor,
} from "../../../packages/reader-kit/src/rossi/rossi_video_page_contract";

const PAGES: readonly RossiVideoPageDescriptor[] = [
  { index: 0, kind: "image", uri: "file:///chapter/001.jpg", title: "Cover" },
  {
    index: 1,
    kind: "video",
    uri: "file:///chapter/002.mkv",
    title: "Chapter 1 · Clip 02",
    mimeType: "video/x-matroska",
    durationMs: 120_000,
  },
  {
    index: 2,
    kind: "video",
    uri: "file:///chapter/003.mp4",
    title: "Chapter 1 · Clip 03",
    mimeType: "video/mp4",
    durationMs: 60_000,
  },
];

export default function RossiReaderVideoPageParity() {
  const mode = signal<"normal" | "fallback" | "compact">("normal");
  const pinned = signal(false);
  const audioOnly = signal(false);

  const session = () => {
    const libmpvAvailable = mode() !== "fallback";
    let s = createRossiVideoSession({
      pages: PAGES,
      initialPageIndex: 1,
      libmpvAvailable,
      nowMs: 1000,
    });
    if (mode() !== "fallback") {
      s = syncRossiVideoProgress(s, {
        positionMs: 42_500,
        durationMs: 120_000,
        nowMs: 2000,
        force: true,
      });
    }
    return s;
  };

  return (
    <VenireExpressiveThemeProvider appearanceOverride="dark">
      <View class="w-full h-full flex-col">
        <RossiReaderVideoPage
          session={session()}
          page={PAGES[1]}
          compact={mode() === "compact"}
          pinned={pinned()}
          audioOnly={audioOnly()}
          activeBackendId={mode() === "fallback" ? "webview.fallback" : "rossi.mpv"}
          gestureHint={mode() === "normal" ? "2.0× · 00:42" : null}
          onSwitchBackend={() => mode.set(mode() === "fallback" ? "normal" : "fallback")}
          onTogglePin={() => pinned.update((v) => !v)}
          onStepFrame={() => {}}
          onToggleAudioOnly={() => audioOnly.update((v) => !v)}
          onFullscreen={() => mode.set(mode() === "compact" ? "normal" : "compact")}
          onTogglePlayPause={() => {
            applyRossiVideoControlAction(session(), { type: "togglePlayPause" });
          }}
          onSeekRelative={() => {}}
          onScrubChange={() => {}}
          onScrubCommit={() => {}}
          onSetRate={() => {}}
          onToggleMute={() => {}}
          onCycleLoopMode={() => {}}
          onPrevPage={() => mode.set("normal")}
          onNextPage={() => mode.set("fallback")}
          onCloseSession={() => mode.set("compact")}
        />
      </View>
    </VenireExpressiveThemeProvider>
  );
}
