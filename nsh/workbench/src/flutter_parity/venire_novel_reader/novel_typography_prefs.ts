/**
 * 1:1 TypeScript parity port of `flutter/packages/venire_novel_reader/lib/src/`:
 * - `novel_typography.dart`
 * - `novel_reader_advanced_settings.dart`
 */
import type { NovelColorScheme, NovelTextStyle } from './models_and_typography.ts';

export enum NovelReadingMode { scroll = 'scroll', paginated = 'paginated', dualPage = 'dualPage' }
export const NOVEL_READING_MODE_LABELS: Record<NovelReadingMode, string> = {
  [NovelReadingMode.scroll]: '连续滚动',
  [NovelReadingMode.paginated]: '左右分页',
  [NovelReadingMode.dualPage]: '宽屏双页',
};

export enum NovelPaperPreset {
  followTheme = 'followTheme', sepia = 'sepia', kraft = 'kraft', warmPaper = 'warmPaper',
  pureWhite = 'pureWhite', eyeGreen = 'eyeGreen', softNight = 'softNight', inkBlack = 'inkBlack',
}
export const NOVEL_PAPER_PRESET_META: Record<NovelPaperPreset, { label: string; paperColor: number | null; inkColor: number | null }> = {
  [NovelPaperPreset.followTheme]: { label: '跟随主题', paperColor: null, inkColor: null },
  [NovelPaperPreset.sepia]: { label: '羊皮纸', paperColor: 0xfff5e8cf, inkColor: 0xff5a4a38 },
  [NovelPaperPreset.kraft]: { label: '牛皮纸', paperColor: 0xffd9c49b, inkColor: 0xff3f3322 },
  [NovelPaperPreset.warmPaper]: { label: '牛油纸', paperColor: 0xfffdf6e3, inkColor: 0xff5c5343 },
  [NovelPaperPreset.pureWhite]: { label: '纯白', paperColor: 0xffffffff, inkColor: 0xff333333 },
  [NovelPaperPreset.eyeGreen]: { label: '护眼绿', paperColor: 0xffc7edcc, inkColor: 0xff2e3a2f },
  [NovelPaperPreset.softNight]: { label: '柔暗夜', paperColor: 0xff1b1b1b, inkColor: 0xffbdbdbd },
  [NovelPaperPreset.inkBlack]: { label: '炭黑', paperColor: 0xff000000, inkColor: 0xff9e9e9e },
};

function computeLuminance(argb: number): number {
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * lin(((argb >>> 16) & 0xff) / 255)
    + 0.7152 * lin(((argb >>> 8) & 0xff) / 255)
    + 0.0722 * lin((argb & 0xff) / 255);
}

export const estimateBrightnessForColor = (argb: number): 'light' | 'dark' => {
  const lum = computeLuminance(argb);
  return (lum + 0.05) * (lum + 0.05) > 0.15 ? 'light' : 'dark';
};

export function resolvePaperPresetColor(preset: NovelPaperPreset, scheme: NovelColorScheme): number {
  const c = NOVEL_PAPER_PRESET_META[preset].paperColor;
  if (c !== null) return c;
  if (scheme.brightness === 'dark') {
    return computeLuminance(scheme.surface) < 0.01 ? 0xff1b1d24 : scheme.surface;
  }
  return scheme.surface;
}

export function resolvePaperPresetInk(preset: NovelPaperPreset, scheme: NovelColorScheme): number {
  return NOVEL_PAPER_PRESET_META[preset].inkColor ?? scheme.onSurface;
}

export const isPaperPresetDarkFor = (preset: NovelPaperPreset, scheme: NovelColorScheme): boolean =>
  estimateBrightnessForColor(resolvePaperPresetColor(preset, scheme)) === 'dark';

export enum AppFont { system = 'system', serif = 'serif', sans = 'sans', mono = 'mono' }
export enum ReaderPageTurnSpeed { instant = 'instant', fast = 'fast', normal = 'normal', slow = 'slow' }
export class ReaderTapAction {
  static readonly none = 0;
  static readonly menu = 1;
  static readonly next = 2;
  static readonly prev = 3;
  static readonly defaultGrid = (): number[] => [3, 3, 2, 3, 1, 2, 3, 2, 2];
  static fromCode = (code: number): { code: number } => ({ code: code >= 0 && code <= 3 ? code : 0 });
}

export interface BlockTextStyle {
  readonly fontSize: number;
  readonly lineHeight: number;
  readonly letterSpacing: number;
  readonly bold: boolean;
}
export const K_READER_TEXT_LOCALE = 'zh-CN';
export const PUNCTUATION_FONT_FAMILY = 'NightReaderPunctuation';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const clampInt = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.trunc(v)));

export class NovelTypography {
  static readonly features: readonly string[] = ['fwid'];
  readonly fontSize: number;
  readonly lineHeight: number;
  readonly letterSpacing: number;

  constructor(p: { fontSize: number; lineHeight: number; letterSpacing?: number }) {
    this.fontSize = Number.isFinite(p.fontSize) && p.fontSize > 0 ? p.fontSize : 18.0;
    this.lineHeight = NovelReaderTypographyPreferences.normalizeLineHeight(p.lineHeight);
    this.letterSpacing = p.letterSpacing ?? 0;
  }

  get styleKey(): number {
    let h = 17;
    h = (h * 31 + Math.round(this.fontSize * 1000)) | 0;
    h = (h * 31 + Math.round(this.lineHeight * 1000)) | 0;
    return (h * 31 + Math.round(this.letterSpacing * 1000)) | 0;
  }

  toKernelBlockStyle(bold = false): BlockTextStyle {
    return { fontSize: this.fontSize, lineHeight: this.lineHeight, letterSpacing: this.letterSpacing, bold };
  }

  paragraphStyle() {
    return {
      textDirection: 'ltr' as const,
      fontSize: this.fontSize,
      height: this.lineHeight,
      fontFamily: PUNCTUATION_FONT_FAMILY,
      strutStyle: this.strutStyle(),
    };
  }

  uiTextStyle(): NovelTextStyle {
    return {
      fontSize: this.fontSize,
      height: this.lineHeight,
      letterSpacing: this.letterSpacing,
      fontFamily: PUNCTUATION_FONT_FAMILY,
      fontFamilyFallback: [],
      locale: K_READER_TEXT_LOCALE,
      fontFeatures: NovelTypography.features,
    };
  }

  textStyle(color: number): NovelTextStyle {
    return { color, ...this.uiTextStyle() };
  }

  strutStyle() {
    return { fontSize: this.fontSize, height: this.lineHeight, forceStrutHeight: true };
  }
}

export interface TypographyStorageAdapter {
  getItem(key: string): Promise<string | null> | string | null;
  setItem(key: string, value: string): Promise<void> | void;
}

export class NovelReaderTypographyPreferences {
  static readonly minLineHeight = 1.2;
  static readonly maxLineHeight = 3.0;
  static readonly minTitleSpacing = 0.0;
  static readonly maxTitleSpacing = 3.0;
  static readonly minChapterSpacing = 0.0;
  static readonly maxChapterSpacing = 5.0;
  static readonly minLineChars = 10;
  static readonly maxLineChars = 60;
  static readonly storageKey = 'venire.novel_reader.typography.v1';

  private _readingMode = NovelReadingMode.dualPage;
  private _themePreset = NovelPaperPreset.followTheme;
  private _fontSize = 18.0;
  private _titleFontSize = 22.0;
  private _titleSpacing = 0.5;
  private _lineHeight = 1.65;
  private _paragraphSpacing = 0.6;
  private _chapterSpacing = 1.0;
  private _letterSpacing = 0.2;
  private _horizontalPadding = 24.0;
  private _indentChars = 2;
  private _lineChars = NovelReaderTypographyPreferences.maxLineChars;
  private _justifyText = true;
  private _bodyBold = false;
  private _titleBold = true;
  private _titleCenter = false;
  private _readerFont = AppFont.system;
  private _pageTurnOverlap = 1;
  private _pageTurnSpeed = ReaderPageTurnSpeed.normal;
  private _chineseConvert = 0;
  private _showIllustrations = false;
  private _volumeKeyPage = true;
  private _volumeKeyReversed = false;
  private _clickActions: number[] = ReaderTapAction.defaultGrid();
  private _maxContentWidth = 760.0;
  private _dimLevel = 0.0;
  private _ttsSpeed = 1.0;
  private _autoScrollSpeed = 48.0;
  private _tapToTranslateEnabled = false;
  private _eyeCareMinutes = 0;
  private _paper: number | null = null;
  private _ink: number | null = null;
  private _restoring = false;
  private _savePending = false;
  private readonly _listeners = new Set<() => void>();
  private readonly _storage?: TypographyStorageAdapter;

  constructor(storage?: TypographyStorageAdapter) {
    this._storage = storage;
  }

  get readingMode() { return this._readingMode; }
  get themePreset() { return this._themePreset; }
  get fontSize() { return this._fontSize; }
  get titleFontSize() { return this._titleFontSize; }
  get titleSpacing() { return this._titleSpacing; }
  get lineHeight() { return this._lineHeight; }
  get paragraphSpacing() { return this._paragraphSpacing; }
  get chapterSpacing() { return this._chapterSpacing; }
  get letterSpacing() { return this._letterSpacing; }
  get horizontalPadding() { return this._horizontalPadding; }
  get indentChars() { return this._indentChars; }
  get lineChars() { return this._lineChars; }
  get justifyText() { return this._justifyText; }
  get bodyBold() { return this._bodyBold; }
  get titleBold() { return this._titleBold; }
  get titleCenter() { return this._titleCenter; }
  get readerFont() { return this._readerFont; }
  get pageTurnOverlap() { return this._pageTurnOverlap; }
  get pageTurnSpeed() { return this._pageTurnSpeed; }
  get chineseConvert() { return this._chineseConvert; }
  get showIllustrations() { return this._showIllustrations; }
  get volumeKeyPage() { return this._volumeKeyPage; }
  get volumeKeyReversed() { return this._volumeKeyReversed; }
  get clickActions(): readonly number[] { return Object.freeze([...this._clickActions]); }
  get isClickActionsDefault(): boolean {
    const d = ReaderTapAction.defaultGrid();
    return d.every((v, i) => this._clickActions[i] === v);
  }
  get maxContentWidth() { return this._maxContentWidth; }
  get dimLevel() { return this._dimLevel; }
  get ttsSpeed() { return this._ttsSpeed; }
  get autoScrollSpeed() { return this._autoScrollSpeed; }
  get tapToTranslateEnabled() { return this._tapToTranslateEnabled; }
  get eyeCareMinutes() { return this._eyeCareMinutes; }
  get paper() { return this._paper; }
  get ink() { return this._ink; }
  get typography() {
    return new NovelTypography({
      fontSize: this._fontSize,
      lineHeight: this._lineHeight,
      letterSpacing: this._letterSpacing,
    });
  }

  resolvePaper = (scheme: NovelColorScheme): number =>
    this._paper ?? resolvePaperPresetColor(this._themePreset, scheme);
  resolveInk = (scheme: NovelColorScheme): number =>
    this._ink ?? resolvePaperPresetInk(this._themePreset, scheme);
  isDarkFor = (scheme: NovelColorScheme): boolean =>
    estimateBrightnessForColor(this.resolvePaper(scheme)) === 'dark';

  static normalizeLineHeight = (v: number): number =>
    Number.isFinite(v)
      ? clamp(v, NovelReaderTypographyPreferences.minLineHeight, NovelReaderTypographyPreferences.maxLineHeight)
      : 1.5;

  addListener(l: () => void): void { this._listeners.add(l); }
  removeListener(l: () => void): void { this._listeners.delete(l); }

  private _set(apply: () => void): void {
    apply();
    for (const l of this._listeners) l();
    if (!this._restoring && !this._savePending) {
      this._savePending = true;
      queueMicrotask(() => {
        this._savePending = false;
        void this._saveNow();
      });
    }
  }

  private async _saveNow(): Promise<void> {
    if (!this._storage) return;
    try {
      await this._storage.setItem(NovelReaderTypographyPreferences.storageKey, JSON.stringify(this.toJson()));
    } catch { /* ignore */ }
  }

  async load(): Promise<void> {
    if (!this._storage) return;
    try {
      const raw = await this._storage.getItem(NovelReaderTypographyPreferences.storageKey);
      if (!raw) return;
      const m: unknown = JSON.parse(raw);
      if (m && typeof m === 'object' && !Array.isArray(m)) {
        this.applyJson(m as Record<string, unknown>);
      }
    } catch { /* ignore */ }
  }

  toJson(): Record<string, unknown> {
    return {
      readingMode: this._readingMode, themePreset: this._themePreset, fontSize: this._fontSize,
      titleFontSize: this._titleFontSize, titleSpacing: this._titleSpacing, lineHeight: this._lineHeight,
      paragraphSpacing: this._paragraphSpacing, chapterSpacing: this._chapterSpacing,
      letterSpacing: this._letterSpacing, horizontalPadding: this._horizontalPadding,
      indentChars: this._indentChars, lineChars: this._lineChars, justifyText: this._justifyText,
      bodyBold: this._bodyBold, titleBold: this._titleBold, titleCenter: this._titleCenter,
      readerFont: this._readerFont, pageTurnOverlap: this._pageTurnOverlap, pageTurnSpeed: this._pageTurnSpeed,
      chineseConvert: this._chineseConvert, showIllustrations: this._showIllustrations,
      volumeKeyPage: this._volumeKeyPage, volumeKeyReversed: this._volumeKeyReversed,
      clickActions: [...this._clickActions], maxContentWidth: this._maxContentWidth, dimLevel: this._dimLevel,
      ttsSpeed: this._ttsSpeed, autoScrollSpeed: this._autoScrollSpeed,
      tapToTranslateEnabled: this._tapToTranslateEnabled, eyeCareMinutes: this._eyeCareMinutes,
      paper: this._paper, ink: this._ink,
    };
  }

  applyJson(m: Record<string, unknown>): void {
    const en = <T extends string>(vals: readonly T[], v: unknown): T | undefined => vals.find((e) => e === v);
    const num = (k: string, cur: number) => (typeof m[k] === 'number' && Number.isFinite(m[k] as number) ? (m[k] as number) : cur);
    const bool = (k: string, cur: boolean) => (typeof m[k] === 'boolean' ? (m[k] as boolean) : cur);
    this._restoring = true;
    try {
      this._set(() => {
        this._readingMode = en(Object.values(NovelReadingMode), m.readingMode) ?? this._readingMode;
        this._themePreset = en(Object.values(NovelPaperPreset), m.themePreset) ?? this._themePreset;
        this._fontSize = num('fontSize', this._fontSize);
        this._titleFontSize = num('titleFontSize', this._titleFontSize);
        this._titleSpacing = num('titleSpacing', this._titleSpacing);
        this._lineHeight = NovelReaderTypographyPreferences.normalizeLineHeight(num('lineHeight', this._lineHeight));
        this._paragraphSpacing = num('paragraphSpacing', this._paragraphSpacing);
        this._chapterSpacing = num('chapterSpacing', this._chapterSpacing);
        this._letterSpacing = num('letterSpacing', this._letterSpacing);
        this._horizontalPadding = num('horizontalPadding', this._horizontalPadding);
        this._indentChars = Math.trunc(num('indentChars', this._indentChars));
        this._lineChars = clampInt(num('lineChars', this._lineChars), NovelReaderTypographyPreferences.minLineChars, NovelReaderTypographyPreferences.maxLineChars);
        this._justifyText = bool('justifyText', this._justifyText);
        this._bodyBold = bool('bodyBold', this._bodyBold);
        this._titleBold = bool('titleBold', this._titleBold);
        this._titleCenter = bool('titleCenter', this._titleCenter);
        this._readerFont = en(Object.values(AppFont), m.readerFont) ?? this._readerFont;
        this._pageTurnOverlap = Math.trunc(num('pageTurnOverlap', this._pageTurnOverlap));
        this._pageTurnSpeed = en(Object.values(ReaderPageTurnSpeed), m.pageTurnSpeed) ?? this._pageTurnSpeed;
        this._chineseConvert = Math.trunc(num('chineseConvert', this._chineseConvert));
        this._showIllustrations = bool('showIllustrations', this._showIllustrations);
        this._volumeKeyPage = bool('volumeKeyPage', this._volumeKeyPage);
        this._volumeKeyReversed = bool('volumeKeyReversed', this._volumeKeyReversed);
        if (Array.isArray(m.clickActions) && m.clickActions.length === this._clickActions.length) {
          this._clickActions = m.clickActions.map((v) => ReaderTapAction.fromCode(typeof v === 'number' ? Math.trunc(v) : 0).code);
        }
        this._maxContentWidth = num('maxContentWidth', this._maxContentWidth);
        this._dimLevel = num('dimLevel', this._dimLevel);
        this._ttsSpeed = num('ttsSpeed', this._ttsSpeed);
        this._autoScrollSpeed = num('autoScrollSpeed', this._autoScrollSpeed);
        this._tapToTranslateEnabled = bool('tapToTranslateEnabled', this._tapToTranslateEnabled);
        this._eyeCareMinutes = Math.trunc(num('eyeCareMinutes', this._eyeCareMinutes));
        this._paper = typeof m.paper === 'number' && Number.isInteger(m.paper) ? m.paper : null;
        this._ink = typeof m.ink === 'number' && Number.isInteger(m.ink) ? m.ink : null;
      });
    } finally {
      this._restoring = false;
    }
  }

  setReadingMode(m: NovelReadingMode) { if (m !== this._readingMode) this._set(() => { this._readingMode = m; }); }
  setThemePreset(p: NovelPaperPreset) { if (p !== this._themePreset || this._paper !== null || this._ink !== null) this._set(() => { this._themePreset = p; this._paper = null; this._ink = null; }); }
  toggleDayNight(b: 'light' | 'dark') { this.setThemePreset(b === 'dark' ? NovelPaperPreset.warmPaper : NovelPaperPreset.softNight); }
  setFontSize(v: number) { const n = clamp(v, 12, 40); if (Math.abs(n - this._fontSize) >= 0.01) this._set(() => { this._fontSize = n; }); }
  setTitleFontSize(v: number) { const n = clamp(v, 14, 48); if (Math.abs(n - this._titleFontSize) >= 0.01) this._set(() => { this._titleFontSize = n; }); }
  setTitleSpacing(v: number) { const n = clamp(v, 0, 3); if (Math.abs(n - this._titleSpacing) >= 0.05) this._set(() => { this._titleSpacing = n; }); }
  setLineHeight(v: number) { const n = NovelReaderTypographyPreferences.normalizeLineHeight(v); if (Math.abs(n - this._lineHeight) >= 0.01) this._set(() => { this._lineHeight = n; }); }
  setParagraphSpacing(v: number) { const n = clamp(v, 0, 2); if (Math.abs(n - this._paragraphSpacing) >= 0.01) this._set(() => { this._paragraphSpacing = n; }); }
  setChapterSpacing(v: number) { const n = clamp(v, 0, 5); if (Math.abs(n - this._chapterSpacing) >= 0.05) this._set(() => { this._chapterSpacing = n; }); }
  setLetterSpacing(v: number) { const n = clamp(v, -1, 4); if (Math.abs(n - this._letterSpacing) >= 0.01) this._set(() => { this._letterSpacing = n; }); }
  setHorizontalPadding(v: number) { const n = clamp(v, 0, 96); if (Math.abs(n - this._horizontalPadding) >= 0.5) this._set(() => { this._horizontalPadding = n; }); }
  setIndentChars(c: number) { const n = clampInt(c, 0, 4); if (n !== this._indentChars) this._set(() => { this._indentChars = n; }); }
  setLineChars(c: number) { const n = clampInt(c, 10, 60); if (n !== this._lineChars) this._set(() => { this._lineChars = n; }); }
  setJustifyText(e: boolean) { if (e !== this._justifyText) this._set(() => { this._justifyText = e; }); }
  setBodyBold(e: boolean) { if (e !== this._bodyBold) this._set(() => { this._bodyBold = e; }); }
  setTitleBold(e: boolean) { if (e !== this._titleBold) this._set(() => { this._titleBold = e; }); }
  setTitleCenter(e: boolean) { if (e !== this._titleCenter) this._set(() => { this._titleCenter = e; }); }
  setReaderFont(f: AppFont) { if (f !== this._readerFont) this._set(() => { this._readerFont = f; }); }
  setPageTurnOverlap(l: number) { const n = clampInt(l, 0, 3); if (n !== this._pageTurnOverlap) this._set(() => { this._pageTurnOverlap = n; }); }
  setPageTurnSpeed(s: ReaderPageTurnSpeed) { if (s !== this._pageTurnSpeed) this._set(() => { this._pageTurnSpeed = s; }); }
  setChineseConvert(m: number) { const n = clampInt(m, 0, 2); if (n !== this._chineseConvert) this._set(() => { this._chineseConvert = n; }); }
  setShowIllustrations(e: boolean) { if (e !== this._showIllustrations) this._set(() => { this._showIllustrations = e; }); }
  setVolumeKeyPage(e: boolean) { if (e !== this._volumeKeyPage) this._set(() => { this._volumeKeyPage = e; }); }
  setVolumeKeyReversed(e: boolean) { if (e !== this._volumeKeyReversed) this._set(() => { this._volumeKeyReversed = e; }); }
  setClickAction(zone: number, actionCode: number) {
    if (zone < 0 || zone >= this._clickActions.length) return;
    const norm = ReaderTapAction.fromCode(actionCode).code;
    if (this._clickActions[zone] === norm) return;
    this._set(() => { const next = [...this._clickActions]; next[zone] = norm; this._clickActions = next; });
  }
  resetClickActions() { if (!this.isClickActionsDefault) this._set(() => { this._clickActions = ReaderTapAction.defaultGrid(); }); }
  setMaxContentWidth(v: number) { const n = clamp(v, 420, 1200); if (Math.abs(n - this._maxContentWidth) >= 1) this._set(() => { this._maxContentWidth = n; }); }
  setDimLevel(v: number) { const n = clamp(v, 0, 0.65); if (Math.abs(n - this._dimLevel) >= 0.01) this._set(() => { this._dimLevel = n; }); }
  setTtsSpeed(v: number) { const n = clamp(v, 0.5, 2.5); if (Math.abs(n - this._ttsSpeed) >= 0.01) this._set(() => { this._ttsSpeed = n; }); }
  setAutoScrollSpeed(v: number) { const n = clamp(v, 16, 180); if (Math.abs(n - this._autoScrollSpeed) >= 0.5) this._set(() => { this._autoScrollSpeed = n; }); }
  setTapToTranslateEnabled(e: boolean) { if (e !== this._tapToTranslateEnabled) this._set(() => { this._tapToTranslateEnabled = e; }); }
  setEyeCareMinutes(m: number) { const n = clampInt(m, 0, 120); if (n !== this._eyeCareMinutes) this._set(() => { this._eyeCareMinutes = n; }); }
  setColors(p: { paper?: number | null; ink?: number | null }) { this._set(() => { this._paper = p.paper ?? null; this._ink = p.ink ?? null; }); }
  resetDefaults() {
    this._set(() => {
      this._readingMode = NovelReadingMode.dualPage; this._themePreset = NovelPaperPreset.followTheme;
      this._fontSize = 18.0; this._titleFontSize = 22.0; this._titleSpacing = 0.5;
      this._lineHeight = 1.65; this._paragraphSpacing = 0.6; this._chapterSpacing = 1.0;
      this._letterSpacing = 0.2; this._horizontalPadding = 24.0; this._indentChars = 2;
      this._lineChars = NovelReaderTypographyPreferences.maxLineChars;
      this._justifyText = true; this._bodyBold = false; this._titleBold = true; this._titleCenter = false;
      this._readerFont = AppFont.system; this._pageTurnOverlap = 1; this._pageTurnSpeed = ReaderPageTurnSpeed.normal;
      this._chineseConvert = 0; this._showIllustrations = false; this._volumeKeyPage = true;
      this._volumeKeyReversed = false; this._clickActions = ReaderTapAction.defaultGrid();
      this._maxContentWidth = 760.0; this._dimLevel = 0.0; this._ttsSpeed = 1.0;
      this._autoScrollSpeed = 48.0; this._tapToTranslateEnabled = false; this._eyeCareMinutes = 0;
      this._paper = null; this._ink = null;
    });
  }
}

// --- novel_reader_advanced_settings.dart ---
export enum ReaderInfoItem {
  none = 'none', time = 'time', bookName = 'bookName', chapterTitle = 'chapterTitle',
  chapterIndex = 'chapterIndex', chapterProgress = 'chapterProgress', bookProgress = 'bookProgress',
  battery = 'battery', batteryIcon = 'batteryIcon', batteryWithIcon = 'batteryWithIcon', batteryInside = 'batteryInside',
}
export enum ReaderOrientation { system = 'system', portrait = 'portrait', landscape = 'landscape' }
export enum ReaderHighlightColor { theme = 'theme', amber = 'amber', blue = 'blue', green = 'green', pink = 'pink', gray = 'gray' }
export interface ReaderInfoSlots { readonly left: ReaderInfoItem; readonly right: ReaderInfoItem }

export class NovelAdvancedReaderSettings {
  static infoLabel(item: ReaderInfoItem): string {
    const map: Record<ReaderInfoItem, string> = {
      [ReaderInfoItem.none]: '不显示', [ReaderInfoItem.time]: '时间', [ReaderInfoItem.bookName]: '书名',
      [ReaderInfoItem.chapterTitle]: '章节名', [ReaderInfoItem.chapterIndex]: '章节序号',
      [ReaderInfoItem.chapterProgress]: '本章进度', [ReaderInfoItem.bookProgress]: '全书进度',
      [ReaderInfoItem.battery]: '电量', [ReaderInfoItem.batteryIcon]: '电量图标',
      [ReaderInfoItem.batteryWithIcon]: '电量+图标', [ReaderInfoItem.batteryInside]: '电池内数字',
    };
    return map[item];
  }
  static sample(item: ReaderInfoItem): string {
    if (item === ReaderInfoItem.none) return '';
    if (item === ReaderInfoItem.time) return '12:51';
    if (item === ReaderInfoItem.bookName) return '归处';
    if (item === ReaderInfoItem.chapterTitle) return '第一章';
    if (item === ReaderInfoItem.chapterIndex) return '1/24';
    if (item === ReaderInfoItem.chapterProgress) return '38%';
    if (item === ReaderInfoItem.bookProgress) return '4.2%';
    return '🔋 50';
  }
  static orientationLabel(o: ReaderOrientation): string {
    return o === ReaderOrientation.system ? '跟随系统' : o === ReaderOrientation.portrait ? '竖屏' : '横屏';
  }
  static highlightLabel(c: ReaderHighlightColor): string {
    const map: Record<ReaderHighlightColor, string> = {
      [ReaderHighlightColor.theme]: '跟随主题', [ReaderHighlightColor.amber]: '琥珀', [ReaderHighlightColor.blue]: '蓝',
      [ReaderHighlightColor.green]: '绿', [ReaderHighlightColor.pink]: '粉', [ReaderHighlightColor.gray]: '灰',
    };
    return map[c];
  }
  static highlightColorValue(c: ReaderHighlightColor, themePrimary = 0xff6750a4): number {
    const map: Record<ReaderHighlightColor, number> = {
      [ReaderHighlightColor.theme]: themePrimary, [ReaderHighlightColor.amber]: 0xffffc857,
      [ReaderHighlightColor.blue]: 0xff5aa9ff, [ReaderHighlightColor.green]: 0xff6ccb7a,
      [ReaderHighlightColor.pink]: 0xffff7faf, [ReaderHighlightColor.gray]: 0xff9e9e9e,
    };
    return map[c];
  }
  static screenBarMode(hideStatusBar: boolean, hideNavigationBar: boolean): 0 | 1 | 2 {
    return !hideStatusBar ? 0 : hideNavigationBar ? 2 : 1;
  }
  static applyScreenBarMode(mode: 0 | 1 | 2): { hideStatusBar: boolean; hideNavigationBar: boolean } {
    return { hideStatusBar: mode !== 0, hideNavigationBar: mode === 2 };
  }
}
