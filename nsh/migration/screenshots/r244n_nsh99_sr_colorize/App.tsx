import { signal, View } from "nsh";
import { VenireExpressiveThemeProvider } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { RossiUpscalePopover } from "../../../packages/reader-kit/src/rossi/RossiUpscalePopover";
import type { ReaderUpscaleState } from "../../../packages/reader-kit/src/rossi/rossi_native_session";

function makeHarness(appearance: "dark" | "light", compareInitial = false) {
  return function Nsh99Harness() {
    const state = signal<ReaderUpscaleState>({
      bookEnabled: true,
      forceUpscale: false,
      denoiseEnabled: true,
      originalPreview: compareInitial,
      autoEnabled: true,
      resolutionThreshold: "1080P",
      conditionalEnabled: true,
      phase: compareInitial ? "original_preview" : "processing",
      modelId: "coreml_waifu2x",
      scale: 2,
      sourceWidth: 1080,
      sourceHeight: 1520,
      enhancedWidth: compareInitial ? 0 : 2160,
      enhancedHeight: compareInitial ? 0 : 3040,
      progressPercent: 68,
      queuePending: 2,
      queueTotal: 5,
      colorizeEnabled: true,
      colorizeMonochromeOnly: true,
      colorizeChroma: 90,
      colorizeLight: 10,
      colorizePhase: compareInitial ? "original_preview" : "processing",
      colorizeProgressPercent: 45,
    });

    const patch = (next: Partial<ReaderUpscaleState>) => {
      state.set({ ...state(), ...next });
    };

    return (
      <VenireExpressiveThemeProvider appearanceOverride={appearance}>
        <View
          class="flex-1 items-center justify-center p-[24px]"
          style={{ width: "100%", height: "100%" }}
        >
          <RossiUpscalePopover
            upscale={state()}
            maxHeight={920}
            autoUpscaleEnabled={state().autoEnabled}
            resolutionThreshold={state().resolutionThreshold}
            conditionalUpscaleEnabled={state().conditionalEnabled}
            onClose={() => {}}
            onToggleUpscale={() =>
              patch({
                bookEnabled: !state().bookEnabled,
                phase: !state().bookEnabled ? "queued" : "disabled",
              })
            }
            onToggleForceUpscale={() => patch({ forceUpscale: !state().forceUpscale })}
            onToggleDenoise={() => patch({ denoiseEnabled: !state().denoiseEnabled })}
            onToggleColorize={() => {
              const next = !state().colorizeEnabled;
              patch({
                colorizeEnabled: next,
                colorizePhase: next ? "queued" : "disabled",
                colorizeProgressPercent: 0,
              });
            }}
            onSetColorizeMonochromeOnly={v => patch({ colorizeMonochromeOnly: v })}
            onSetColorizeChroma={v => patch({ colorizeChroma: v })}
            onSetColorizeLight={v => patch({ colorizeLight: v })}
            onToggleOriginalPreview={() => {
              const next = !state().originalPreview;
              patch({
                originalPreview: next,
                phase: next ? "original_preview" : "processing",
                colorizePhase: next ? "original_preview" : "processing",
              });
            }}
            onSetAutoUpscale={v => patch({ autoEnabled: v })}
            onSetResolutionThreshold={v => patch({ resolutionThreshold: v })}
            onSetConditionalUpscale={v => patch({ conditionalEnabled: v })}
          />
        </View>
      </VenireExpressiveThemeProvider>
    );
  };
}

export const DesktopDark = makeHarness("dark", false);
export const DesktopLight = makeHarness("light", true);
export const MobileDark = makeHarness("dark", false);

