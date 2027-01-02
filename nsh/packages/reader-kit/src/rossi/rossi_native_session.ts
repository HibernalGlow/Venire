import type { WheelPaging } from "./rossi_wheel";
import type { RossiReaderFitMode, RossiReaderLayoutMode } from "./rossi_reader_contract";
import { preferredDirection, preferredMode, type ReaderPreferencePatch } from "./rossi_reader_preferences";

export interface RossiReaderPreferences extends ReaderPreferencePatch {
  readonly bindingsJson?: string;
  readonly radialJson?: string;
  readonly bindingsRuntime?: boolean;
  readonly thumbnailStripOriginalAspectRatio?: boolean;
  readonly noAnimation?: boolean;
  readonly invertWheelDirection?: boolean;
  readonly wheelPaging?: WheelPaging;
}

export type RossiSourceDescriptor = {
  readonly page?: number;
  readonly mixedMedia?: boolean;
  readonly sourceId?: string;
} & (
  | { readonly kind: "local"; readonly path: string; readonly initialPageName?: string }
  | {
      readonly kind: "ptilo";
      readonly artworkId: string;
      readonly pages: readonly { readonly src: string; readonly headers?: Readonly<Record<string,string>>; readonly thumbnailUrl?: string }[];
    }
  | {
      readonly kind: "breezeComic";
      readonly pluginId: string;
      readonly comicId: string;
      readonly chapterId: string;
      readonly pages: readonly { readonly src: string; readonly headers?: Readonly<Record<string,string>>; readonly thumbnailUrl?: string }[];
    }
);

export interface RossiReaderFacade {
  open(descriptor: RossiSourceDescriptor): number;
  close(): void;
  next(): void;
  prev(): void;
  goTo(page: number): void;
  setMode(mode: RossiReaderLayoutMode | "double"): void;
  setDirection(direction: "ltr" | "rtl"): void;
  setFit(fit: RossiReaderFitMode): void;
  rotate(degrees: number): void;
  zoomTo(zoom: number): void;
}

export interface RossiControlsFacade extends RossiReaderFacade {
  setSort(order: ReaderSort): void;
  setSlideshow(intervalMs: number): void;
  pauseSlideshow(paused: boolean): void;
}

export type UpscalePhase =
  | "disabled"
  | "idle"
  | "queued"
  | "processing"
  | "applied"
  | "skipped"
  | "original_preview"
  | "failed";

export interface ReaderColorizeOptions {
  readonly enabled: boolean;
  readonly monochromeOnly: boolean;
  readonly chroma: number;
  readonly light: number;
}

export interface ReaderColorizeState {
  readonly options: ReaderColorizeOptions;
  readonly phase: UpscalePhase;
  readonly progressPercent: number;
  readonly modelId: string;
  readonly skipReason?: string;
  readonly error?: string;
}

export const DEFAULT_READER_COLORIZE_STATE: ReaderColorizeState = {
  options: {
    enabled: false,
    monochromeOnly: true,
    chroma: 100,
    light: 0,
  },
  phase: "disabled",
  progressPercent: 0,
  modelId: "manga_light_colorizer_v6",
};

export interface ReaderUpscaleState {
  readonly bookEnabled: boolean;
  readonly forceUpscale: boolean;
  readonly denoiseEnabled: boolean;
  readonly originalPreview: boolean;
  readonly autoEnabled?: boolean;
  readonly resolutionThreshold?: "720P" | "1080P" | "1440P" | "不限";
  readonly conditionalEnabled?: boolean;
  readonly phase: UpscalePhase;
  readonly modelId: string;
  readonly scale: number;
  readonly sourceWidth: number;
  readonly sourceHeight: number;
  readonly enhancedWidth: number;
  readonly enhancedHeight: number;
  readonly progressPercent?: number;
  readonly queuePending?: number;
  readonly queueTotal?: number;
  readonly colorizeEnabled?: boolean;
  readonly colorizeMonochromeOnly?: boolean;
  readonly colorizeChroma?: number;
  readonly colorizeLight?: number;
  readonly colorizePhase?: UpscalePhase;
  readonly colorizeProgressPercent?: number;
  readonly colorizeError?: string;
  readonly colorizeSkipReason?: string;
  readonly skipReason?: string;
  readonly error?: string;
}

export type TranslatePhase =
  | "idle"
  | "building"
  | "showing"
  | "blocked_by_original_preview"
  | "failed";

export type TranslateDisplayMode = "overlay" | "baked";
export type ChapterPreTranslatePhase = "idle" | "running" | "paused" | "completed" | "failed";

export interface ReaderTranslatedBlock {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly sourceText: string;
  readonly translatedText: string;
  readonly vertical: boolean;
}

export interface ReaderTranslateState {
  readonly pageEnabled: boolean;
  readonly phase: TranslatePhase;
  readonly displayMode: TranslateDisplayMode;
  readonly bilingualOpen: boolean;
  readonly targetLang: string;
  readonly preprocessStage?: "ocr" | "inpaint" | "translate";
  readonly autoTranslatePage?: boolean;
  readonly skipInpaint?: boolean;
  readonly chapterPhase: ChapterPreTranslatePhase;
  readonly chapterDone: number;
  readonly chapterTotal: number;
  readonly blocks?: readonly ReaderTranslatedBlock[];
  readonly notice?: string;
  readonly error?: string;
}

export const DEFAULT_READER_UPSCALE_STATE: ReaderUpscaleState = {
  bookEnabled: false,
  forceUpscale: false,
  denoiseEnabled: false,
  originalPreview: false,
  autoEnabled: false,
  resolutionThreshold: "720P",
  conditionalEnabled: false,
  phase: "disabled",
  // No model is selected until the native session supplies its platform default.
  modelId: "",
  scale: 1,
  sourceWidth: 0,
  sourceHeight: 0,
  enhancedWidth: 0,
  enhancedHeight: 0,
};

export const DEFAULT_READER_TRANSLATE_STATE: ReaderTranslateState = {
  pageEnabled: false,
  phase: "idle",
  displayMode: "overlay",
  bilingualOpen: false,
  targetLang: "zh-CN",
  preprocessStage: "translate",
  autoTranslatePage: false,
  skipInpaint: false,
  chapterPhase: "idle",
  chapterDone: 0,
  chapterTotal: 0,
};

export type ReaderSort = "original" | "name" | "name_desc" | "reverse";
export type ReaderSettings = {
  session: number;
  sort: ReaderSort;
  intervalMs: number;
  paused: boolean;
  mode: RossiReaderLayoutMode | "double";
  direction: "ltr" | "rtl";
  fit: RossiReaderFitMode;
  zoom: number;
  rotation: number;
};
export type ReaderPageEvent = { session: number; page: number; pageCount: number; sourcePage: number };
export type ReaderEvents = {
  upscaleChanged: { session: number; sourcePage: number; upscale: ReaderUpscaleState };
  pageChanged: ReaderPageEvent;
  loadState: ReaderPageEvent & { state: string };
  zoomChanged: { session: number; zoom: number };
  error: { session: number; message: string };
  settingsChanged: ReaderSettings;
  orderChanged: { session: number; order: number[] };
};

export type ReaderThumb = { sourcePage: number; thumbnailUrl?: string; src?: string };

// A ListSource projects only mounted rows. Rust owns the permutation.
export function readerThumbs(
  count: number,
  order: readonly number[],
  pages: readonly { src?: string; thumbnailUrl?: string }[],
  native: boolean,
) {
  return {
    length: count,
    at(index: number): ReaderThumb {
      const sourcePage = order[index] ?? index;
      const page = pages[sourcePage];
      return {
        sourcePage,
        thumbnailUrl: page?.thumbnailUrl ?? (native ? undefined : page?.src),
      };
    },
  };
}

// The native commands target a singleton. Never let an outgoing route close
// its replacement, even if its cleanup runs after the next route's open.
let active: number | undefined;

// Rust receives a physical-pixel fit plus a relative zoom. Never pass the
// desktop backing scale as a zoom factor, even when a window changes screens.
export function applyReaderScale(
  reader: RossiReaderFacade,
  fit: RossiReaderFitMode = "original",
  zoom = 1,
) {
  reader.setFit(fit);
  reader.zoomTo(zoom);
}

export function openReaderSession<T extends RossiReaderFacade>(facade: T, source: RossiSourceDescriptor, afterCommand?: () => void, prefs?: RossiReaderPreferences) {
  const session = facade.open(source);
  if (!Number.isSafeInteger(session) || session <= 0) return null;
  active = session;
  try {
    if (prefs?.readMode != null || prefs?.doublePageMode) {
      facade.setDirection(preferredDirection(prefs));
      facade.setMode(preferredMode(prefs));
    }
    applyReaderScale(facade, prefs?.readerFitMode ?? "original");
  } catch (error) {
    active = undefined;
    facade.close();
    throw error;
  }
  let disposed = false;
  let lastPage: number | undefined;
  const owns = (id: number) => !disposed && id === session && active === session;
  return {
    session,
    owns,
    receive(event: ReaderPageEvent, update: (page: number, count: number, changed: boolean, sourcePage: number) => void) {
      const { page, pageCount, sourcePage } = event;
      if (!owns(event.session) || !Number.isSafeInteger(page) || !Number.isSafeInteger(pageCount)
          || !Number.isSafeInteger(sourcePage) || sourcePage < 0 || sourcePage >= pageCount
          || page < 0 || page >= pageCount) return;
      const changed = sourcePage !== lastPage;
      lastPage = sourcePage;
      update(page, pageCount, changed, sourcePage);
    },
    run(command: (reader: T) => void) {
      if (owns(session)) { command(facade); afterCommand?.(); }
    },
    dispose() {
      if (!owns(session)) return;
      disposed = true;
      active = undefined;
      facade.close();
    },
  };
}

export type ReaderViewportProps = {
  session: number;
  panX: number;
  panY: number;
  pinchScale: number;
  scrollY: number;
  loupeX: number;
  loupeY: number;
  loupeSize: number;
  transitionMs: number;
};
