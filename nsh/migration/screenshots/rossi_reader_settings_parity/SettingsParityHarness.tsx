import { signal, Text, View } from "nsh";
import { ThemeProvider } from "nsh-m3";
import {
  VenireExpressiveThemeProvider,
  useVenireExpressiveTheme,
} from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  RossiReaderSettingsSheet,
  resolveRossiReaderSettings,
  type RossiReaderSettingsActions,
  type RossiReaderSettingsCapabilities,
  type RossiReaderSourceKind,
  type RossiResolvedReaderSettings,
  type RossiSettingsTabId,
} from "../../../packages/reader-kit/src/rossi/settings/RossiReaderSettingsSheet";
import {
  DEFAULT_READER_TRANSLATE_STATE,
  DEFAULT_READER_UPSCALE_STATE,
  type ReaderTranslateState,
  type ReaderUpscaleState,
} from "../../../packages/reader-kit/src/rossi/rossi_native_session";

function ReaderBackdrop(props: { readonly title: string; readonly width: number; readonly height: number }) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  return (
    <View
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: props.width,
        height: props.height,
        backgroundColor: c().surfaceContainerLowest,
        paddingTop: 14,
        paddingHorizontal: 14,
      }}
    >
      <View class="flex-row items-center justify-between" style={{ height: 48 }}>
        <View
          style={{
            paddingHorizontal: 18,
            height: 44,
            borderRadius: 999,
            backgroundColor: c().surfaceContainerHigh,
            justifyContent: "center",
          }}
        >
          <Text style={{ fontSize: 15, fontWeight: "700", color: c().onSurface }}>
            {props.title}
          </Text>
        </View>
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: c().primaryContainer,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ fontSize: 12, fontWeight: "700", color: c().onPrimaryContainer }}>设置</Text>
        </View>
      </View>
    </View>
  );
}

export function createSettingsParityHarness(initialWidth: number, initialHeight: number) {
  return function SettingsParityHarness() {
    const vw = signal(initialWidth);
    const vh = signal(initialHeight);
    const activeTab = signal<RossiSettingsTabId>("read");
    const fraction = signal<number>(0.72);
    const sourceKind = signal<RossiReaderSourceKind>("breezeComic");
    const hasPerWorkOverride = signal(false);

    const overrides = signal<Partial<RossiResolvedReaderSettings>>({
      readerBackgroundMode: "adaptive",
      readerAmbientDimPercent: 0,
      preloadImageCount: 10,
      preloadChapterCount: 3,
      imageDecodeMode: "smart",
      showBottomProgressBar: true,
      bottomProgressBarGlow: true,
      pageInfoShowPage: true,
    });

    const upscale = signal<ReaderUpscaleState>({
      ...DEFAULT_READER_UPSCALE_STATE,
      bookEnabled: true,
      autoEnabled: true,
      resolutionThreshold: "1080P",
    });

    const translate = signal<ReaderTranslateState>({
      ...DEFAULT_READER_TRANSLATE_STATE,
      pageEnabled: true,
      phase: "showing",
      displayMode: "overlay",
      chapterPhase: "running",
      chapterDone: 6,
      chapterTotal: 18,
    });

    const capabilities = (): RossiReaderSettingsCapabilities => ({
      sourceKind: sourceKind(),
      workKey: sourceKind() === "ptilo" ? "ptilo:pixiv:123456789" : "breeze:jm:987654",
      workTitle: sourceKind() === "ptilo" ? "空崎ヒナ 插画集" : "よいお年を！",
      hasChapters: sourceKind() !== "ptilo",
      isTouchDevice: vw() < 720,
      supportsTranslate: true,
      hasPerWorkOverride: hasPerWorkOverride(),
    });

    const actions: RossiReaderSettingsActions = {
      onPatch: (patch, scope) => {
        overrides.update((cur) => ({ ...cur, ...patch }));
        if (scope === "perWork") hasPerWorkOverride.set(true);
      },
      onClearPerWorkOverride: () => hasPerWorkOverride.set(false),
      onToggleForceHideChrome: () =>
        overrides.update((cur) => ({ ...cur, forceHideChrome: !cur.forceHideChrome })),
      onToggleUpscale: () => upscale.update((u) => ({ ...u, bookEnabled: !u.bookEnabled })),
      onToggleForceUpscale: () => upscale.update((u) => ({ ...u, forceUpscale: !u.forceUpscale })),
      onToggleDenoise: () => upscale.update((u) => ({ ...u, denoiseEnabled: !u.denoiseEnabled })),
      onToggleOriginalPreview: () =>
        upscale.update((u) => ({ ...u, originalPreview: !u.originalPreview })),
      onSetUpscaleAuto: (enabled) => upscale.update((u) => ({ ...u, autoEnabled: enabled })),
      onSetUpscaleThreshold: (threshold) =>
        upscale.update((u) => ({ ...u, resolutionThreshold: threshold })),
      onSetUpscaleConditional: (enabled) =>
        upscale.update((u) => ({ ...u, conditionalEnabled: enabled })),
      onTogglePageTranslation: () =>
        translate.update((t) => ({ ...t, pageEnabled: !t.pageEnabled })),
      onSetTranslationDisplayMode: (mode) =>
        translate.update((t) => ({ ...t, displayMode: mode })),
      onToggleBilingualPanel: () =>
        translate.update((t) => ({ ...t, bilingualOpen: !t.bilingualOpen })),
      onSetTranslatePreprocessStage: (stage) =>
        translate.update((t) => ({ ...t, preprocessStage: stage })),
      onSetTranslateAutoPage: (enabled) =>
        translate.update((t) => ({ ...t, autoTranslatePage: enabled })),
      onSetTranslateSkipInpaint: (enabled) =>
        translate.update((t) => ({ ...t, skipInpaint: enabled })),
      onStartChapterPreTranslate: () =>
        translate.update((t) => ({ ...t, chapterPhase: "running", chapterTotal: 18 })),
      onPauseChapterPreTranslate: () =>
        translate.update((t) => ({ ...t, chapterPhase: "paused" })),
      onStopChapterPreTranslate: () =>
        translate.update((t) => ({ ...t, chapterPhase: "idle", chapterDone: 0 })),
    };

    return (
      <ThemeProvider appearance="dark">
        <VenireExpressiveThemeProvider mode="dark" seed="ptiloSage">
          <View style={{ width: initialWidth, height: initialHeight, position: "relative" }}>
            <ReaderBackdrop title={capabilities().workTitle ?? "よいお年を！"} width={vw()} height={vh()} />

            <View style={{ position: "absolute", top: 0, left: 0, opacity: 0.001, zIndex: 99, flexDirection: "row" }}>
              <View
                testID="harness-mode-ptilo"
                role="button"
                accessibilityLabel="harness-mode-ptilo"
                onPress={() => {
                  sourceKind.set("ptilo");
                  hasPerWorkOverride.set(true);
                }}
              >
                <Text>ptilo</Text>
              </View>
            </View>

            <RossiReaderSettingsSheet
              open={true}
              onClose={() => {}}
              viewportWidth={vw()}
              viewportHeight={vh()}
              safeAreaTop={24}
              safeAreaBottom={20}
              activeTab={activeTab()}
              onTabChange={(t) => activeTab.set(t)}
              fraction={fraction()}
              onFractionChange={(f) => fraction.set(f)}
              settings={resolveRossiReaderSettings(undefined, overrides())}
              capabilities={capabilities()}
              upscale={upscale()}
              translate={translate()}
              actions={actions}
            />
          </View>
        </VenireExpressiveThemeProvider>
      </ThemeProvider>
    );
  };
}
