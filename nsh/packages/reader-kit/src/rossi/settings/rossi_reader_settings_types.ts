/**
 * Shared types, defaults, and Ptilo/Breeze/Local capability matrix for `RossiReaderSettingsSheet`.
 */

import type { VenireExpandableSheetTab } from "../../../../venire-ui/src/components/expressive/VenireExpandableSheet";
import type {
  ReaderTranslateState,
  ReaderUpscaleState,
  RossiReaderPreferences,
  TranslateDisplayMode,
} from "../rossi_native_session";
import type {
  ReaderBackgroundMode,
  ReaderImageDecodeMode,
  ReaderInfoHorizontalPosition,
  ReaderInfoVerticalPosition,
  ReaderPreferencePatch,
  ReaderTapPageTurnMode,
} from "../rossi_reader_preferences";

export type RossiSettingsTabId =
  | "read"
  | "gesture"
  | "screen"
  | "picture"
  | "translate"
  | "perComic";

export type RossiReaderSourceKind = "breezeComic" | "ptilo" | "local";

export interface RossiReaderSettingsCapabilities {
  readonly sourceKind: RossiReaderSourceKind;
  readonly workKey: string;
  readonly workTitle?: string;
  readonly hasChapters: boolean;
  readonly isTouchDevice: boolean;
  readonly supportsTranslate: boolean;
  readonly hasPerWorkOverride: boolean;
}

export interface RossiResolvedReaderSettings {
  readonly readMode: number;
  readonly doublePageMode: boolean;
  readonly doublePageSeamless: boolean;
  readonly doublePageLeadingBlank: boolean;
  readonly readingDirectionToggle: boolean;
  readonly swipePreviewEnabled: boolean;
  readonly localReadCopyEnabled: boolean;
  readonly readWhileDownloading: boolean;
  readonly pageTurnBoundarySwitchChapter: boolean;
  readonly confirmChapterJump: boolean;
  readonly readerBackgroundMode: ReaderBackgroundMode;
  readonly readerAmbientDimPercent: number;
  readonly autoScroll: boolean;
  readonly autoScrollHidePauseButton: boolean;
  readonly autoScrollSmooth: boolean;
  readonly autoScrollColumnDistancePercent: number;
  readonly autoScrollColumnIntervalMs: number;
  readonly autoScrollPageIntervalMs: number;
  readonly preloadImageCount: number;
  readonly preloadChapterCount: number;
  readonly imageDecodeMode: ReaderImageDecodeMode;
  readonly noAnimation: boolean;
  readonly autoTrimPageMargins: boolean;
  readonly readFilterEnabled: boolean;
  readonly readFilterOpacityPercent: number;
  readonly einkOptimization: boolean;
  readonly einkDelayMs: number;
  readonly sidePaddingEnabled: boolean;
  readonly sidePaddingPercent: number;
  readonly tapPageTurnMode: ReaderTapPageTurnMode;
  readonly reverseHorizontalPageTurn: boolean;
  readonly tapPageTurnInWebtoon: boolean;
  readonly doubleTapZoom: boolean;
  readonly doubleTapOpenMenu: boolean;
  readonly centerTapToggleBars: boolean;
  readonly zoomedContinuousScroll: boolean;
  readonly hoverRevealEnabled: boolean;
  readonly hoverRevealTop: boolean;
  readonly hoverRevealBottom: boolean;
  readonly hoverTriggerAreaTop: number;
  readonly hoverTriggerAreaBottom: number;
  readonly hoverHideDelayMs: number;
  readonly hoverShowVisualIndicator: boolean;
  readonly topBarPinned: boolean;
  readonly bottomBarPinned: boolean;
  readonly forceHideChrome: boolean;
  readonly showThumbnailStrip: boolean;
  readonly thumbnailStripOriginalAspectRatio: boolean;
  readonly transparentTopBar: boolean;
  readonly topBarScrimOpacityPercent: number;
  readonly showBottomProgressBar: boolean;
  readonly bottomProgressBarGlow: boolean;
  readonly pageInfoShowPage: boolean;
  readonly pageInfoShowNetwork: boolean;
  readonly pageInfoShowBattery: boolean;
  readonly pageInfoShowTime: boolean;
  readonly pageInfoVerticalPosition: ReaderInfoVerticalPosition;
  readonly pageInfoHorizontalPosition: ReaderInfoHorizontalPosition;
  readonly pageInfoEdgePadding: number;
  readonly pageInfoTopInStatusBar: boolean;
  readonly pageInfoOpacityPercent: number;
  readonly pageInfoFontSize: number;
  readonly magnifierEnabled: boolean;
}

export function resolveRossiReaderSettings(
  prefs: RossiReaderPreferences | undefined,
  liveOverrides?: Partial<RossiResolvedReaderSettings>,
): RossiResolvedReaderSettings {
  const p = prefs ?? {};
  return {
    readMode: liveOverrides?.readMode ?? p.readMode ?? 1,
    doublePageMode: liveOverrides?.doublePageMode ?? p.doublePageMode ?? false,
    doublePageSeamless: liveOverrides?.doublePageSeamless ?? p.doublePageSeamless ?? false,
    doublePageLeadingBlank: liveOverrides?.doublePageLeadingBlank ?? p.doublePageLeadingBlank ?? false,
    readingDirectionToggle: liveOverrides?.readingDirectionToggle ?? p.readingDirectionToggle ?? true,
    swipePreviewEnabled: liveOverrides?.swipePreviewEnabled ?? p.swipePreviewEnabled ?? true,
    localReadCopyEnabled: liveOverrides?.localReadCopyEnabled ?? p.localReadCopyEnabled ?? true,
    readWhileDownloading: liveOverrides?.readWhileDownloading ?? p.readWhileDownloading ?? false,
    pageTurnBoundarySwitchChapter:
      liveOverrides?.pageTurnBoundarySwitchChapter ?? p.pageTurnBoundarySwitchChapter ?? true,
    confirmChapterJump: liveOverrides?.confirmChapterJump ?? p.confirmChapterJump ?? false,
    readerBackgroundMode: liveOverrides?.readerBackgroundMode ?? p.readerBackgroundMode ?? "adaptive",
    readerAmbientDimPercent: liveOverrides?.readerAmbientDimPercent ?? p.readerAmbientDimPercent ?? 0,
    autoScroll: liveOverrides?.autoScroll ?? p.autoScroll ?? false,
    autoScrollHidePauseButton:
      liveOverrides?.autoScrollHidePauseButton ?? p.autoScrollHidePauseButton ?? false,
    autoScrollSmooth: liveOverrides?.autoScrollSmooth ?? p.autoScrollSmooth ?? true,
    autoScrollColumnDistancePercent:
      liveOverrides?.autoScrollColumnDistancePercent ?? p.autoScrollColumnDistancePercent ?? 40,
    autoScrollColumnIntervalMs:
      liveOverrides?.autoScrollColumnIntervalMs ?? p.autoScrollColumnIntervalMs ?? 1500,
    autoScrollPageIntervalMs:
      liveOverrides?.autoScrollPageIntervalMs ?? p.autoScrollPageIntervalMs ?? 3000,
    preloadImageCount: liveOverrides?.preloadImageCount ?? p.preloadImageCount ?? 10,
    preloadChapterCount: liveOverrides?.preloadChapterCount ?? p.preloadChapterCount ?? 3,
    imageDecodeMode: liveOverrides?.imageDecodeMode ?? p.imageDecodeMode ?? "smart",
    noAnimation: liveOverrides?.noAnimation ?? p.noAnimation ?? false,
    autoTrimPageMargins: liveOverrides?.autoTrimPageMargins ?? p.autoTrimPageMargins ?? false,
    readFilterEnabled: liveOverrides?.readFilterEnabled ?? p.readFilterEnabled ?? false,
    readFilterOpacityPercent: liveOverrides?.readFilterOpacityPercent ?? p.readFilterOpacityPercent ?? 25,
    einkOptimization: liveOverrides?.einkOptimization ?? p.einkOptimization ?? false,
    einkDelayMs: liveOverrides?.einkDelayMs ?? p.einkDelayMs ?? 180,
    sidePaddingEnabled: liveOverrides?.sidePaddingEnabled ?? p.sidePaddingEnabled ?? false,
    sidePaddingPercent: liveOverrides?.sidePaddingPercent ?? p.sidePaddingPercent ?? 10,
    tapPageTurnMode: liveOverrides?.tapPageTurnMode ?? p.tapPageTurnMode ?? "fullScreen",
    reverseHorizontalPageTurn:
      liveOverrides?.reverseHorizontalPageTurn ?? p.reverseHorizontalPageTurn ?? false,
    tapPageTurnInWebtoon: liveOverrides?.tapPageTurnInWebtoon ?? p.tapPageTurnInWebtoon ?? true,
    doubleTapZoom: liveOverrides?.doubleTapZoom ?? p.doubleTapZoom ?? true,
    doubleTapOpenMenu: liveOverrides?.doubleTapOpenMenu ?? p.doubleTapOpenMenu ?? false,
    centerTapToggleBars: liveOverrides?.centerTapToggleBars ?? p.centerTapToggleBars ?? true,
    zoomedContinuousScroll:
      liveOverrides?.zoomedContinuousScroll ?? p.zoomedContinuousScroll ?? false,
    hoverRevealEnabled: liveOverrides?.hoverRevealEnabled ?? p.hoverRevealEnabled ?? true,
    hoverRevealTop: liveOverrides?.hoverRevealTop ?? p.hoverRevealTop ?? true,
    hoverRevealBottom: liveOverrides?.hoverRevealBottom ?? p.hoverRevealBottom ?? true,
    hoverTriggerAreaTop: liveOverrides?.hoverTriggerAreaTop ?? p.hoverTriggerAreaTop ?? 36,
    hoverTriggerAreaBottom: liveOverrides?.hoverTriggerAreaBottom ?? p.hoverTriggerAreaBottom ?? 36,
    hoverHideDelayMs: liveOverrides?.hoverHideDelayMs ?? p.hoverHideDelayMs ?? 500,
    hoverShowVisualIndicator:
      liveOverrides?.hoverShowVisualIndicator ?? p.hoverShowVisualIndicator ?? true,
    topBarPinned: liveOverrides?.topBarPinned ?? p.topBarPinned ?? false,
    bottomBarPinned: liveOverrides?.bottomBarPinned ?? p.bottomBarPinned ?? false,
    forceHideChrome: liveOverrides?.forceHideChrome ?? false,
    showThumbnailStrip: liveOverrides?.showThumbnailStrip ?? p.showThumbnailStrip ?? true,
    thumbnailStripOriginalAspectRatio:
      liveOverrides?.thumbnailStripOriginalAspectRatio ?? p.thumbnailStripOriginalAspectRatio ?? false,
    transparentTopBar: liveOverrides?.transparentTopBar ?? p.transparentTopBar ?? false,
    topBarScrimOpacityPercent:
      liveOverrides?.topBarScrimOpacityPercent ?? p.topBarScrimOpacityPercent ?? 65,
    showBottomProgressBar: liveOverrides?.showBottomProgressBar ?? p.showBottomProgressBar ?? true,
    bottomProgressBarGlow: liveOverrides?.bottomProgressBarGlow ?? p.bottomProgressBarGlow ?? true,
    pageInfoShowPage: liveOverrides?.pageInfoShowPage ?? p.pageInfoShowPage ?? true,
    pageInfoShowNetwork: liveOverrides?.pageInfoShowNetwork ?? p.pageInfoShowNetwork ?? false,
    pageInfoShowBattery: liveOverrides?.pageInfoShowBattery ?? p.pageInfoShowBattery ?? false,
    pageInfoShowTime: liveOverrides?.pageInfoShowTime ?? p.pageInfoShowTime ?? false,
    pageInfoVerticalPosition:
      liveOverrides?.pageInfoVerticalPosition ?? p.pageInfoVerticalPosition ?? "bottom",
    pageInfoHorizontalPosition:
      liveOverrides?.pageInfoHorizontalPosition ?? p.pageInfoHorizontalPosition ?? "right",
    pageInfoEdgePadding: liveOverrides?.pageInfoEdgePadding ?? p.pageInfoEdgePadding ?? 12,
    pageInfoTopInStatusBar: liveOverrides?.pageInfoTopInStatusBar ?? p.pageInfoTopInStatusBar ?? false,
    pageInfoOpacityPercent: liveOverrides?.pageInfoOpacityPercent ?? p.pageInfoOpacityPercent ?? 62,
    pageInfoFontSize: liveOverrides?.pageInfoFontSize ?? p.pageInfoFontSize ?? 12,
    magnifierEnabled: liveOverrides?.magnifierEnabled ?? p.magnifierEnabled ?? false,
  };
}

export function buildVisibleRossiSettingsTabs(
  caps: RossiReaderSettingsCapabilities,
): readonly VenireExpandableSheetTab[] {
  const tabs: VenireExpandableSheetTab[] = [
    { id: "read", label: "阅读", glyph: "bookshelf" },
    { id: "gesture", label: "操作", glyph: "explore" },
    { id: "screen", label: "界面", glyph: "grid" },
    { id: "picture", label: "画质", glyph: "sparkles" },
  ];
  if (caps.supportsTranslate) {
    tabs.push({ id: "translate", label: "翻译", glyph: "translate" });
  }
  if (caps.workKey.trim().length > 0) {
    tabs.push({
      id: "perComic",
      label: caps.sourceKind === "ptilo" ? "本作" : "本漫",
      glyph: "bookmark",
    });
  }
  return tabs;
}

export interface RossiReaderSettingsActions {
  readonly onPatch: (patch: ReaderPreferencePatch, scope?: "global" | "perWork") => void;
  readonly onClearPerWorkOverride?: () => void;
  readonly onToggleForceHideChrome?: () => void;
  readonly onOpenNineGrid?: () => void;
  readonly onOpenRadialMenu?: () => void;
  readonly onToggleLoupe?: () => void;
  readonly onToggleUpscale?: () => void;
  readonly onToggleForceUpscale?: () => void;
  readonly onToggleDenoise?: () => void;
  readonly onToggleOriginalPreview?: () => void;
  readonly onSetUpscaleAuto?: (enabled: boolean) => void;
  readonly onSetUpscaleThreshold?: (threshold: "720P" | "1080P" | "1440P" | "不限") => void;
  readonly onSetUpscaleConditional?: (enabled: boolean) => void;
  readonly onToggleColorize?: () => void;
  readonly onSetColorizeMonochromeOnly?: (enabled: boolean) => void;
  readonly onSetColorizeChroma?: (chroma: number) => void;
  readonly onSetColorizeLight?: (light: number) => void;
  readonly onTogglePageTranslation?: () => void;
  readonly onSetTranslationDisplayMode?: (mode: TranslateDisplayMode) => void;
  readonly onToggleBilingualPanel?: () => void;
  readonly onSetTranslatePreprocessStage?: (stage: "ocr" | "inpaint" | "translate") => void;
  readonly onSetTranslateAutoPage?: (enabled: boolean) => void;
  readonly onSetTranslateSkipInpaint?: (enabled: boolean) => void;
  readonly onStartChapterPreTranslate?: () => void;
  readonly onPauseChapterPreTranslate?: () => void;
  readonly onStopChapterPreTranslate?: () => void;
}

export interface RossiReaderSettingsSheetProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly viewportWidth: number;
  readonly viewportHeight: number;
  readonly safeAreaTop?: number;
  readonly safeAreaBottom?: number;
  readonly settings: RossiResolvedReaderSettings;
  readonly capabilities: RossiReaderSettingsCapabilities;
  readonly upscale: ReaderUpscaleState;
  readonly translate: ReaderTranslateState;
  readonly actions: RossiReaderSettingsActions;
  /** Optional controlled tab/fraction for parity harnesses & tests. */
  readonly initialTab?: RossiSettingsTabId;
  readonly initialFraction?: number;
  readonly activeTab?: RossiSettingsTabId;
  readonly onTabChange?: (tab: RossiSettingsTabId) => void;
  readonly fraction?: number;
  readonly onFractionChange?: (fraction: number) => void;
  readonly testID?: string;
}
