/**
 * Bridge helpers connecting `RossiNativeReader` runtime signals & session actions
 * to `RossiReaderSettingsSheet` (keeps `RossiNativeReader.tsx` concise and <= 1000 lines).
 */

import type { VenireExpressiveColors } from "../../../../venire-ui/src/components/expressive/expressive_theme";
import type {
  ReaderTranslateState,
  ReaderUpscaleState,
  RossiReaderPreferences,
  RossiSourceDescriptor,
  TranslateDisplayMode,
} from "../rossi_native_session";
import type {
  ReaderBackgroundMode,
  ReaderPreferencePatch,
} from "../rossi_reader_preferences";
import { clampRossiHoverTriggerHeight } from "../rossi_hover_reveal";
import type { RossiReaderLayoutMode } from "../rossi_reader_contract";
import {
  resolveRossiReaderSettings,
  type RossiReaderSettingsActions,
  type RossiReaderSettingsCapabilities,
  type RossiResolvedReaderSettings,
} from "./rossi_reader_settings_types";

export interface RossiReaderSettingsBridgeInput {
  readonly source: RossiSourceDescriptor;
  readonly title?: string;
  readonly workKey?: string;
  readonly hasChapters: boolean;
  readonly isTouchDevice: boolean;
  readonly hasPerWorkOverride?: boolean;
  readonly preferences: RossiReaderPreferences;
  readonly livePrefs: Partial<RossiResolvedReaderSettings>;
  readonly save: (patch: ReaderPreferencePatch) => boolean;
  readonly applyLivePatch: (patch: ReaderPreferencePatch) => void;
  readonly selectLayout: (mode: RossiReaderLayoutMode | "double") => void;
  readonly toggleDirection: () => void;
  readonly setSlideshowMs: (ms: number) => void;
  readonly toggleForceHideChrome: () => void;
  readonly toggleLoupe: () => void;
  readonly openNineGrid: () => void;
  readonly openRadialMenu: () => void;
  readonly resetHover: () => void;
  readonly onClearPerWorkOverride?: () => void;
  readonly onToggleUpscale: () => void;
  readonly onToggleForceUpscale: () => void;
  readonly onToggleDenoise: () => void;
  readonly onToggleOriginalPreview: () => void;
  readonly onSetUpscaleAuto: (enabled: boolean) => void;
  readonly onSetUpscaleThreshold: (threshold: "720P" | "1080P" | "1440P" | "不限") => void;
  readonly onSetUpscaleConditional: (enabled: boolean) => void;
  readonly onTogglePageTranslation: () => void;
  readonly onSetTranslationDisplayMode: (mode: TranslateDisplayMode) => void;
  readonly onToggleBilingualPanel: () => void;
  readonly onSetTranslatePreprocessStage: (stage: "ocr" | "inpaint" | "translate") => void;
  readonly onSetTranslateAutoPage: (enabled: boolean) => void;
  readonly onSetTranslateSkipInpaint: (enabled: boolean) => void;
  readonly onStartChapterPreTranslate: () => void;
  readonly onPauseChapterPreTranslate: () => void;
  readonly onStopChapterPreTranslate: () => void;
}

export function buildRossiReaderSettingsCapabilities(
  input: Pick<
    RossiReaderSettingsBridgeInput,
    "source" | "title" | "workKey" | "hasChapters" | "isTouchDevice" | "hasPerWorkOverride"
  >,
): RossiReaderSettingsCapabilities {
  const sourceKind =
    input.source.kind === "ptilo"
      ? "ptilo"
      : input.source.kind === "local"
        ? "local"
        : "breezeComic";
  const defaultWorkKey =
    input.workKey ??
    (input.source.kind === "ptilo"
      ? `ptilo:${input.source.sourceId}:${input.source.artworkId}`
      : input.source.kind === "local"
        ? `local:${input.source.path}`
        : `breeze:${input.source.sourceKey}:${input.source.comicId}`);
  return {
    sourceKind,
    workKey: defaultWorkKey,
    workTitle: input.title,
    hasChapters: input.source.kind === "ptilo" ? false : input.hasChapters,
    isTouchDevice: input.isTouchDevice,
    supportsTranslate: true,
    hasPerWorkOverride: Boolean(input.hasPerWorkOverride),
  };
}

export function buildRossiReaderSettingsSnapshot(
  preferences: RossiReaderPreferences,
  livePrefs: Partial<RossiResolvedReaderSettings>,
): RossiResolvedReaderSettings {
  return resolveRossiReaderSettings(preferences, livePrefs);
}

export function buildRossiReaderSettingsActions(
  input: RossiReaderSettingsBridgeInput,
): RossiReaderSettingsActions {
  return {
    onPatch: (patch) => {
      const normalized: ReaderPreferencePatch = {
        ...patch,
        hoverTriggerAreaTop:
          patch.hoverTriggerAreaTop !== undefined
            ? clampRossiHoverTriggerHeight(patch.hoverTriggerAreaTop)
            : undefined,
        hoverTriggerAreaBottom:
          patch.hoverTriggerAreaBottom !== undefined
            ? clampRossiHoverTriggerHeight(patch.hoverTriggerAreaBottom)
            : undefined,
        hoverHideDelayMs:
          patch.hoverHideDelayMs !== undefined
            ? Math.round(patch.hoverHideDelayMs)
            : undefined,
      };
      input.applyLivePatch(normalized);
      input.save(normalized);
      if (normalized.readMode !== undefined) {
        if (normalized.readMode === 3) {
          input.selectLayout("vertical");
        } else if (normalized.doublePageMode) {
          input.selectLayout("double");
        } else {
          input.selectLayout("paged");
        }
      } else if (normalized.doublePageMode !== undefined) {
        input.selectLayout(normalized.doublePageMode ? "double" : "paged");
      }
      if (normalized.autoScroll !== undefined) {
        const ms = normalized.autoScroll
          ? (normalized.autoScrollPageIntervalMs ?? input.livePrefs.autoScrollPageIntervalMs ?? 3000)
          : 0;
        input.setSlideshowMs(ms);
      } else if (normalized.autoScrollPageIntervalMs !== undefined && input.livePrefs.autoScroll) {
        input.setSlideshowMs(normalized.autoScrollPageIntervalMs);
      }
      if (normalized.hoverRevealEnabled === false) {
        input.resetHover();
      }
    },
    onClearPerWorkOverride: input.onClearPerWorkOverride,
    onToggleForceHideChrome: input.toggleForceHideChrome,
    onOpenNineGrid: input.openNineGrid,
    onOpenRadialMenu: input.openRadialMenu,
    onToggleLoupe: input.toggleLoupe,
    onToggleUpscale: input.onToggleUpscale,
    onToggleForceUpscale: input.onToggleForceUpscale,
    onToggleDenoise: input.onToggleDenoise,
    onToggleOriginalPreview: input.onToggleOriginalPreview,
    onSetUpscaleAuto: input.onSetUpscaleAuto,
    onSetUpscaleThreshold: input.onSetUpscaleThreshold,
    onSetUpscaleConditional: input.onSetUpscaleConditional,
    onTogglePageTranslation: input.onTogglePageTranslation,
    onSetTranslationDisplayMode: input.onSetTranslationDisplayMode,
    onToggleBilingualPanel: input.onToggleBilingualPanel,
    onSetTranslatePreprocessStage: input.onSetTranslatePreprocessStage,
    onSetTranslateAutoPage: input.onSetTranslateAutoPage,
    onSetTranslateSkipInpaint: input.onSetTranslateSkipInpaint,
    onStartChapterPreTranslate: input.onStartChapterPreTranslate,
    onPauseChapterPreTranslate: input.onPauseChapterPreTranslate,
    onStopChapterPreTranslate: input.onStopChapterPreTranslate,
  };
}

/**
 * Resolves the reader canvas background color purely from reactive theme tokens
 * (zero hardcoded hex/rgb literals).
 */
export function resolveReaderViewportBackgroundColor(
  mode: ReaderBackgroundMode,
  colors: VenireExpressiveColors,
): string {
  switch (mode) {
    case "white":
      return colors.inverseSurface;
    case "grey":
      return colors.surfaceContainerHigh;
    case "black":
      return colors.surfaceContainerLowest;
    case "adaptive":
    case "edgeGradient":
    case "auto":
    default:
      return colors.surfaceContainerLowest;
  }
}

export function syncRossiLiveSignalsFromPatch(
  patch: ReaderPreferencePatch,
  targets: {
    readonly liveSettingsPatch: { update: (fn: (cur: Partial<RossiResolvedReaderSettings>) => Partial<RossiResolvedReaderSettings>) => void };
    readonly topPinned: { set: (v: boolean) => void };
    readonly bottomPinned: { set: (v: boolean) => void };
    readonly thumbnails: { set: (v: boolean) => void };
    readonly showEdgeProgress: { set: (v: boolean) => void };
    readonly edgeProgressGlow: { set: (v: boolean) => void };
    readonly showPageBadge: { set: (v: boolean) => void };
    readonly hoverRevealEnabled: { set: (v: boolean) => void };
    readonly hoverTopH: { set: (v: number) => void };
    readonly hoverBottomH: { set: (v: number) => void };
    readonly hoverDelayMs: { set: (v: number) => void };
    readonly loupe: { set: (v: boolean) => void };
  },
): void {
  targets.liveSettingsPatch.update((cur) => ({ ...cur, ...patch }));
  if (patch.topBarPinned !== undefined) targets.topPinned.set(patch.topBarPinned);
  if (patch.bottomBarPinned !== undefined) targets.bottomPinned.set(patch.bottomBarPinned);
  if (patch.showThumbnailStrip !== undefined) targets.thumbnails.set(patch.showThumbnailStrip);
  if (patch.showBottomProgressBar !== undefined) targets.showEdgeProgress.set(patch.showBottomProgressBar);
  if (patch.bottomProgressBarGlow !== undefined) targets.edgeProgressGlow.set(patch.bottomProgressBarGlow);
  if (patch.pageInfoShowPage !== undefined) targets.showPageBadge.set(patch.pageInfoShowPage);
  if (patch.hoverRevealEnabled !== undefined) targets.hoverRevealEnabled.set(patch.hoverRevealEnabled);
  if (patch.hoverTriggerAreaTop !== undefined) targets.hoverTopH.set(patch.hoverTriggerAreaTop);
  if (patch.hoverTriggerAreaBottom !== undefined) targets.hoverBottomH.set(patch.hoverTriggerAreaBottom);
  if (patch.hoverHideDelayMs !== undefined) targets.hoverDelayMs.set(patch.hoverHideDelayMs);
  if (patch.magnifierEnabled !== undefined) targets.loupe.set(patch.magnifierEnabled);
}

export function createRossiEnhancementActions(input: {
  readonly upscale: () => ReaderUpscaleState;
  readonly updateUpscale: (fn: (u: ReaderUpscaleState) => ReaderUpscaleState) => void;
  readonly translate: () => ReaderTranslateState;
  readonly updateTranslate: (fn: (tr: ReaderTranslateState) => ReaderTranslateState) => void;
  readonly count: () => number;
  readonly dispatchEnhancement: (event: Record<string, unknown>, fallback?: () => void) => void;
  readonly save: (patch: ReaderPreferencePatch) => boolean;
  readonly setUpscaleAuto: (v: boolean) => void;
  readonly setUpscaleThreshold: (v: "720P" | "1080P" | "1440P" | "不限") => void;
  readonly setUpscaleConditional: (v: boolean) => void;
  readonly setTranslateStage: (v: "ocr" | "inpaint" | "translate") => void;
  readonly setTranslateAuto: (v: boolean) => void;
  readonly setTranslateSkipInpaint: (v: boolean) => void;
}) {
  return {
    onToggleUpscale: () => input.dispatchEnhancement({ type: "set_upscale", enabled: !input.upscale().bookEnabled }),
    onToggleForceUpscale: () => input.dispatchEnhancement({ type: "set_force_upscale", enabled: !input.upscale().forceUpscale }),
    onToggleDenoise: () => input.dispatchEnhancement({ type: "set_denoise", enabled: !input.upscale().denoiseEnabled }),
    onToggleOriginalPreview: () => input.dispatchEnhancement({ type: "set_original_preview", enabled: !input.upscale().originalPreview }),
    onSetUpscaleAuto: (v: boolean) => { input.dispatchEnhancement({ type: "set_upscale_auto", enabled: v }, () => input.updateUpscale(u => ({ ...u, autoEnabled: v }))); if (input.save({ upscaleAutoEnabled: v })) input.setUpscaleAuto(v); },
    onSetUpscaleThreshold: (v: "720P" | "1080P" | "1440P" | "不限") => { input.dispatchEnhancement({ type: "set_upscale_resolution_threshold", threshold: v }, () => input.updateUpscale(u => ({ ...u, resolutionThreshold: v }))); if (input.save({ upscaleResolutionThreshold: v })) input.setUpscaleThreshold(v); },
    onSetUpscaleConditional: (v: boolean) => { input.dispatchEnhancement({ type: "set_upscale_conditional", enabled: v }, () => input.updateUpscale(u => ({ ...u, conditionalEnabled: v }))); if (input.save({ upscaleConditionalEnabled: v })) input.setUpscaleConditional(v); },
    onTogglePageTranslation: () => input.dispatchEnhancement({ type: "toggle_page_translation" }, () => input.updateTranslate(tr => ({ ...tr, pageEnabled: !tr.pageEnabled, phase: !tr.pageEnabled ? (input.upscale().originalPreview ? "blocked_by_original_preview" : "showing") : "idle" }))),
    onSetTranslationDisplayMode: (mode: TranslateDisplayMode) => input.dispatchEnhancement({ type: "set_translation_display_mode", mode }, () => input.updateTranslate(tr => ({ ...tr, displayMode: mode }))),
    onToggleBilingualPanel: () => input.dispatchEnhancement({ type: "set_bilingual_panel", open: !input.translate().bilingualOpen }, () => input.updateTranslate(tr => ({ ...tr, bilingualOpen: !tr.bilingualOpen }))),
    onSetTranslatePreprocessStage: (v: "ocr" | "inpaint" | "translate") => { input.dispatchEnhancement({ type: "set_translate_preprocess_stage", stage: v }, () => input.updateTranslate(tr => ({ ...tr, preprocessStage: v }))); if (input.save({ translatePreprocessStage: v })) input.setTranslateStage(v); },
    onSetTranslateAutoPage: (v: boolean) => { input.dispatchEnhancement({ type: "set_translate_auto_page", enabled: v }, () => input.updateTranslate(tr => ({ ...tr, autoTranslatePage: v }))); if (input.save({ translateAutoPage: v })) input.setTranslateAuto(v); },
    onSetTranslateSkipInpaint: (v: boolean) => { input.dispatchEnhancement({ type: "set_translate_skip_inpaint", enabled: v }, () => input.updateTranslate(tr => ({ ...tr, skipInpaint: v }))); if (input.save({ translateSkipInpaint: v })) input.setTranslateSkipInpaint(v); },
    onStartChapterPreTranslate: () => input.dispatchEnhancement({ type: "start_chapter_pre_translate" }, () => input.updateTranslate(tr => ({ ...tr, chapterPhase: "running", chapterTotal: Math.max(1, input.count()) }))),
    onPauseChapterPreTranslate: () => input.dispatchEnhancement({ type: "pause_chapter_pre_translate" }, () => input.updateTranslate(tr => ({ ...tr, chapterPhase: "paused" }))),
    onStopChapterPreTranslate: () => input.dispatchEnhancement({ type: "stop_chapter_pre_translate" }, () => input.updateTranslate(tr => ({ ...tr, chapterPhase: "idle", chapterDone: 0 }))),
  };
}

export type { ReaderTranslateState, ReaderUpscaleState };
