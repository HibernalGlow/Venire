import type { ReaderSettings, ReaderSort, RossiReaderPreferences } from "./rossi_native_session";

export interface ReaderPreferencePatch {
  readonly readMode?: number;
  readonly doublePageMode?: boolean;
  readonly readerFitMode?: ReaderSettings["fit"];
  readonly readerPageOrderMode?: ReaderSort;
  readonly topBarPinned?: boolean;
  readonly bottomBarPinned?: boolean;
  readonly showThumbnailStrip?: boolean;
  readonly showBottomProgressBar?: boolean;
  readonly pageInfoShowPage?: boolean;
  readonly hoverRevealEnabled?: boolean;
  readonly magnifierEnabled?: boolean;
  readonly slideshowIntervalMs?: number;
  readonly upscaleAutoEnabled?: boolean;
  readonly upscaleResolutionThreshold?: "720P" | "1080P" | "1440P" | "不限";
  readonly upscaleConditionalEnabled?: boolean;
  readonly translatePreprocessStage?: "ocr" | "inpaint" | "translate";
  readonly translateAutoPage?: boolean;
  readonly translateSkipInpaint?: boolean;
}

export function preferredMode(prefs: RossiReaderPreferences): ReaderSettings["mode"] {
  return prefs.readMode === 0 ? "vertical" : prefs.doublePageMode ? "double" : "paged";
}

export function preferredDirection(prefs: RossiReaderPreferences): ReaderSettings["direction"] {
  return prefs.readMode === 2 ? "rtl" : "ltr";
}

export function layoutPreference(mode: ReaderSettings["mode"], direction: ReaderSettings["direction"]): ReaderPreferencePatch {
  if (mode === "vertical") return {readMode: 0};
  return {readMode: direction === "rtl" ? 2 : 1, doublePageMode: mode === "double"};
}

// Only an explicit fit selection leaves vertical mode permanently. Temporary
// zoom commands, including a zoom step that happens to land at 1, never write.
export function fitPreference(fit: ReaderSettings["fit"], mode: ReaderSettings["mode"],
  direction: ReaderSettings["direction"], saved?: RossiReaderPreferences): ReaderPreferencePatch {
  if (mode === "vertical" || saved?.readMode === 0) {
    return {...layoutPreference(mode === "vertical" ? "paged" : mode, direction), readerFitMode: fit};
  }
  return {readerFitMode: fit};
}

export function readerPreferenceWriter(
  initial: RossiReaderPreferences | undefined,
  write: (patch: ReaderPreferencePatch) => boolean,
  failed: (failed: boolean) => void,
) {
  // Retry and asynchronous archive preparation need the last committed values.
  const preferences = {...initial};
  function save(patch: ReaderPreferencePatch) {
    let committed = false;
    try { committed = write(patch); } catch { /* Keep the last committed preferences. */ }
    if (committed) Object.assign(preferences, patch);
    failed(!committed);
    return committed;
  }
  type SwitchKey = { [K in keyof ReaderPreferencePatch]-?: ReaderPreferencePatch[K] extends boolean | undefined ? K : never }[keyof ReaderPreferencePatch];
  function toggle(key: SwitchKey, state: {():boolean; set(value:boolean): void}) {
    const value = !state();
    if (save({[key]: value})) state.set(value);
  }
  return {preferences, save, toggle};
}
