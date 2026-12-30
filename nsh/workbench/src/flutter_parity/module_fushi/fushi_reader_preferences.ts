/**
 * 1:1 Flutter -> NSH parity port for `module_fushi` preferences & data models:
 * - `flutter/modules/module_fushi/lib/src/fushi_novel_reader_preferences.dart`
 * - `FushiNovelOutlineEntry`, `FushiNovelBookmarkEntry` from `fushi_novel_reader_panels.dart`
 */

import { signal } from "nsh";

export function alphaHex(color: string, alpha: number): string {
  const c = color.trim();
  const a = Math.round(Math.min(1, Math.max(0, alpha)) * 255).toString(16).padStart(2, "0");
  return /^#[0-9a-fA-F]{6}$/.test(c) ? `${c}${a}` : c;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function copyToClipboard(text: string): boolean {
  const nav = (globalThis as { navigator?: { clipboard?: { writeText?: (v: string) => Promise<void> } } }).navigator;
  if (!nav?.clipboard?.writeText) return false;
  void nav.clipboard.writeText(text);
  return true;
}

export type FushiNovelThemePresetName = "system" | "sepia" | "sage" | "amoled";

export interface FushiNovelThemePresetSpec {
  readonly name: FushiNovelThemePresetName;
  readonly label: string;
  backgroundColor(): string | null;
  foregroundColor(): string | null;
  resolvePaper(surfaceFallback: string): string;
  resolveInk(onSurfaceFallback: string): string;
}

function makePreset(
  name: FushiNovelThemePresetName,
  label: string,
  bg: string | null,
  fg: string | null,
): FushiNovelThemePresetSpec {
  return {
    name,
    label,
    backgroundColor: () => bg,
    foregroundColor: () => fg,
    resolvePaper: (surfaceFallback: string) => bg ?? surfaceFallback,
    resolveInk: (onSurfaceFallback: string) => fg ?? onSurfaceFallback,
  };
}

export const FushiNovelThemePreset = {
  system: makePreset("system", "跟随系统", null, null),
  sepia: makePreset("sepia", "暖纸护眼", "#F6EFE2", "#33291E"),
  sage: makePreset("sage", "豆沙柔绿", "#E7F0E5", "#1F3021"),
  amoled: makePreset("amoled", "暗夜纯黑", "#0A0A0A", "#E6E6E6"),
  values: [] as FushiNovelThemePresetSpec[],
};
FushiNovelThemePreset.values = [
  FushiNovelThemePreset.system,
  FushiNovelThemePreset.sepia,
  FushiNovelThemePreset.sage,
  FushiNovelThemePreset.amoled,
];

export type FushiNovelPaperTheme = FushiNovelThemePresetSpec;
export const FushiNovelPaperTheme = FushiNovelThemePreset;

/** Fushi 小说阅读器排版、护眼配色、TTS 语速、段距、翻译开关与断点进度单源状态。 */
export class FushiNovelReaderPreferences {
  private readonly _fontSize = signal<number>(17.0);
  private readonly _lineHeight = signal<number>(1.85);
  private readonly _paragraphSpacing = signal<number>(12.0);
  private readonly _horizontalPadding = signal<number>(28.0);
  private readonly _ttsSpeed = signal<number>(1.0);
  private readonly _autoRestoreProgress = signal<boolean>(true);
  private readonly _tapToTranslateEnabled = signal<boolean>(false);
  private readonly _themePreset = signal<FushiNovelThemePresetSpec>(FushiNovelThemePreset.system);
  private readonly _savedPageByUri = new Map<string, number>();

  get fontSize(): number { return this._fontSize(); }
  get lineHeight(): number { return this._lineHeight(); }
  get paragraphSpacing(): number { return this._paragraphSpacing(); }
  get horizontalPadding(): number { return this._horizontalPadding(); }
  get ttsSpeed(): number { return this._ttsSpeed(); }
  get autoRestoreProgress(): boolean { return this._autoRestoreProgress(); }
  get tapToTranslateEnabled(): boolean { return this._tapToTranslateEnabled(); }
  get themePreset(): FushiNovelThemePresetSpec { return this._themePreset(); }
  get paperTheme(): FushiNovelPaperTheme { return this._themePreset(); }

  savedPageFor(uri: string): number | undefined { return this._savedPageByUri.get(uri); }

  savePageFor(uri: string, page: number): void {
    if (uri.trim().length === 0 || page < 0) return;
    this._savedPageByUri.set(uri, page);
  }

  setFontSize(value: number): void {
    const next = clamp(value, 13.0, 28.0);
    if (Math.abs(next - this._fontSize()) >= 0.01) this._fontSize.set(next);
  }

  setLineHeight(value: number): void {
    const next = clamp(value, 1.4, 2.4);
    if (Math.abs(next - this._lineHeight()) >= 0.01) this._lineHeight.set(next);
  }

  setParagraphSpacing(value: number): void {
    const next = clamp(value, 6.0, 28.0);
    if (Math.abs(next - this._paragraphSpacing()) >= 0.5) this._paragraphSpacing.set(next);
  }

  setHorizontalPadding(value: number): void {
    const next = clamp(value, 12.0, 56.0);
    if (Math.abs(next - this._horizontalPadding()) >= 0.5) this._horizontalPadding.set(next);
  }

  setTtsSpeed(value: number): void {
    const next = clamp(value, 0.75, 2.0);
    if (Math.abs(next - this._ttsSpeed()) >= 0.01) this._ttsSpeed.set(next);
  }

  setThemePreset(preset: FushiNovelThemePresetSpec): void {
    if (preset.name !== this._themePreset().name) this._themePreset.set(preset);
  }

  setPaperTheme(preset: FushiNovelPaperTheme): void { this.setThemePreset(preset); }

  setAutoRestoreProgress(value: boolean): void {
    if (value !== this._autoRestoreProgress()) this._autoRestoreProgress.set(value);
  }

  setTapToTranslateEnabled(value: boolean): void {
    if (value !== this._tapToTranslateEnabled()) this._tapToTranslateEnabled.set(value);
  }
}

/** 从正文解析出的目录节点（支持 Pixiv `[chapter:...]`、`[newpage]` 与常见中英文章节标题）。 */
export class FushiNovelOutlineEntry {
  readonly title: string;
  readonly paragraphIndex: number;

  constructor(params: { readonly title: string; readonly paragraphIndex: number }) {
    this.title = params.title;
    this.paragraphIndex = params.paragraphIndex;
  }
}

/** 本地阅读书签条目。 */
export class FushiNovelBookmarkEntry {
  readonly id: string;
  readonly label: string;
  readonly progress: number;
  readonly excerpt: string;

  constructor(params: {
    readonly id: string;
    readonly label: string;
    readonly progress: number;
    readonly excerpt: string;
  }) {
    this.id = params.id;
    this.label = params.label;
    this.progress = params.progress;
    this.excerpt = params.excerpt;
  }
}
