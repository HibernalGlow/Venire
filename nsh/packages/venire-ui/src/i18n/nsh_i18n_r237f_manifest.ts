/**
 * Standalone NSH-65 i18n manifest and `~/.freya/` language-key bridge spec (R237F).
 *
 * Scope:
 * - Zero edits to shared hotspots (`nsh/theme.json`, `nsh/packages/venire-ui/src/index.ts`,
 *   `nsh/migration/ledger/`, `App.tsx`).
 * - Zero edits or deletions to read-only Flutter slang sources under
 *   `vendor/ptilo/flutter/lib/i18n/{en_US,zh_CN}.i18n.json`.
 * - Provides an auditable mapping between `nsh_i18n.ts` canonical keys and real
 *   observed `~/.freya/` config keys plus a live-switch verification checklist.
 */

export interface FreyaLanguageKeyMapping {
  readonly key: string;
  readonly source: "nsh-canonical" | "nsh-alias" | "flutter-observed" | "rossi-observed" | "novel-observed";
  readonly samplePath: string;
  readonly observedValue: string;
  readonly meaning: string;
  readonly wiredInNshI18n: boolean;
}

/**
 * Audited on `glow-air` (2026-12-31) against `nsh_i18n.ts` and real `~/.freya/` JSON files.
 * Note: `ui.language` is the NSH/Flutter canonical key used by `ptilo_settings_l10n.dart`
 * and `nsh_i18n.ts`, while legacy `~/.freya/` backup snapshots also carry `settings.appLanguage`.
 */
export const FREYA_LANGUAGE_KEY_MAPPINGS: readonly FreyaLanguageKeyMapping[] = [
  {
    key: "ui.language",
    source: "nsh-canonical",
    samplePath: "nsh/packages/venire-ui/src/i18n/nsh_i18n.ts",
    observedValue: "zh | en | ja | system",
    meaning: "Primary NSH-i18n language preference key",
    wiredInNshI18n: true,
  },
  {
    key: "appearance.language",
    source: "nsh-alias",
    samplePath: "nsh/packages/venire-ui/src/i18n/nsh_i18n.ts",
    observedValue: "zh-CN | en-US | ja-JP | system",
    meaning: "Secondary NSH settings-page BCP 47 alias",
    wiredInNshI18n: true,
  },
  {
    key: "appearance.locale",
    source: "nsh-alias",
    samplePath: "nsh/packages/venire-ui/src/i18n/nsh_i18n.ts",
    observedValue: "zh-CN | en | ja | system",
    meaning: "Secondary NSH locale alias",
    wiredInNshI18n: true,
  },
  {
    key: "settings.appLanguage",
    source: "flutter-observed",
    samplePath: "~/.freya/projects/ptilo/backups/webdav-before-SXwpSz/local.json",
    observedValue: "",
    meaning: "Legacy Ptilo app language (empty string = follow system)",
    wiredInNshI18n: false,
  },
  {
    key: "settings.appearance.legacyShaftAppLanguage",
    source: "flutter-observed",
    samplePath: "~/.freya/projects/ptilo/backups/webdav-before-SXwpSz/local.json",
    observedValue: "",
    meaning: "Migrated Shaft legacy app language field",
    wiredInNshI18n: false,
  },
  {
    key: "settings.ptiloExtensions.languageCode",
    source: "flutter-observed",
    samplePath: "~/.freya/projects/ptilo/backups/webdav-before-SXwpSz/local.json",
    observedValue: "zh",
    meaning: "Ptilo extensions UI language code",
    wiredInNshI18n: false,
  },
  {
    key: "settings.ptiloExtensions.translateTargetLang",
    source: "flutter-observed",
    samplePath: "~/.freya/projects/ptilo/backups/webdav-before-SXwpSz/local.json",
    observedValue: "zh-CN",
    meaning: "Extension translation target language (distinct from UI locale)",
    wiredInNshI18n: false,
  },
  {
    key: "flutter.ocr_target_lang",
    source: "rossi-observed",
    samplePath: "~/.freya/projects/rossi/config/prefs.json",
    observedValue: "zh-Hans",
    meaning: "Rossi OCR target language (distinct from UI locale)",
    wiredInNshI18n: false,
  },
  {
    key: "speechLocale",
    source: "novel-observed",
    samplePath: "~/.freya/projects/ptilo/config/novel-reader-v1/preferences.json",
    observedValue: "",
    meaning: "Novel reader TTS locale (empty = follow system)",
    wiredInNshI18n: false,
  },
] as const;

/**
 * Pure read-only resolver covering both NSH canonical keys and observed legacy
 * `~/.freya/` keys in priority order. Returns `""` when unset (follow OS).
 */
export function resolveObservedFreyaLanguageKey(
  values: Readonly<Record<string, string | undefined>>,
): string {
  const priority = [
    "ui.language",
    "appearance.language",
    "appearance.locale",
    "settings.appLanguage",
    "settings.appearance.legacyShaftAppLanguage",
    "settings.ptiloExtensions.languageCode",
  ] as const;
  for (const key of priority) {
    const raw = (values[key] ?? "").trim();
    if (raw) return raw;
  }
  return "";
}

export interface DictModuleAuditEntry {
  readonly module: string;
  readonly enKeys: number;
  readonly zhKeys: number;
  readonly enOnly: readonly string[];
}

/**
 * Verified static dictionary inventory on `glow-air` (2026-12-31).
 * Compare with read-only Flutter slang source: EN=1694, ZH-CN=1694
 * (`ptilo`: 1646, `novelDownloadStudio`: 27, `searchDatePreview`: 21).
 */
export const NSH_I18N_DICT_AUDIT_R237F: readonly DictModuleAuditEntry[] = [
  { module: "dict_core.ts", enKeys: 545, zhKeys: 544, enOnly: ["common.en_only_fallback"] },
  { module: "dict_detail.ts", enKeys: 239, zhKeys: 239, enOnly: [] },
  { module: "dict_discover.ts", enKeys: 122, zhKeys: 122, enOnly: [] },
  { module: "dict_ingest.ts", enKeys: 182, zhKeys: 182, enOnly: [] },
  { module: "dict_recommend.ts", enKeys: 76, zhKeys: 76, enOnly: [] },
  { module: "dict_settings.ts", enKeys: 180, zhKeys: 180, enOnly: [] },
] as const;

export interface LiveSwitchChecklistItem {
  readonly id: string;
  readonly scope: string;
  readonly trigger: string;
  readonly expectedEn: string;
  readonly expectedZh: string;
  readonly status: "wired" | "pending-page-cleanup" | "blocked-runtime";
  readonly notes: string;
}

/**
 * Live-switch verification checklist for NSH-65 (`zh-CN` <-> `en` <-> `system`).
 */
export const NSH_I18N_LIVE_SWITCH_CHECKLIST: readonly LiveSwitchChecklistItem[] = [
  {
    id: "LS-01",
    scope: "nsh_i18n.ts core adapter",
    trigger: "setVenireLocale('zh-CN' | 'en' | null)",
    expectedEn: "Settings / OK / Hello, Venire!",
    expectedZh: "设置 / 确定 / 你好，Venire！",
    status: "blocked-runtime",
    notes: "Static symmetry verified (EN=1344, ZH=1343); runtime nsh test blocked by missing cargo in PATH.",
  },
  {
    id: "LS-02",
    scope: "Fallback for en-only key",
    trigger: "tr('common.en_only_fallback') under zh-CN",
    expectedEn: "English fallback text",
    expectedZh: "English fallback text",
    status: "blocked-runtime",
    notes: "Only intentional en-only key across all 6 dict modules.",
  },
  {
    id: "LS-03",
    scope: "FreyaSharedStore bidirectional sync",
    trigger: "store.setLanguagePreference('zh-CN' | 'en' | 'system')",
    expectedEn: "ui.language='en', appearance.language='en-US'",
    expectedZh: "ui.language='zh', appearance.language='zh-CN'",
    status: "wired",
    notes: "Consider adding read-only fallback for legacy settings.appLanguage via coordinator.",
  },
  {
    id: "LS-04",
    scope: "PtiloRecommendPage (5 files)",
    trigger: "Toggle language pill",
    expectedEn: "All 138 tr() calls re-render in EN",
    expectedZh: "All 138 tr() calls re-render in ZH-CN",
    status: "wired",
    notes: "Zero non-comment CJK remaining per R225B.",
  },
  {
    id: "LS-05",
    scope: "PtiloSettingsPage & visuals",
    trigger: "Toggle language pill",
    expectedEn: "Interface language (Language)",
    expectedZh: "界面语言（Language）",
    status: "pending-page-cleanup",
    notes: "Remaining CJK: visuals_parts (109), visuals (66), PtiloSettingsPage (26), shared (20).",
  },
  {
    id: "LS-06",
    scope: "PtiloLibraryPage fixtures & Following/Me/QuickReview",
    trigger: "Toggle language pill",
    expectedEn: "EN strings from nsh-i18n",
    expectedZh: "ZH-CN strings from nsh-i18n",
    status: "pending-page-cleanup",
    notes: "Remaining CJK: library_fixtures (51), following_parts (25), Me (15), QuickReview (4), following_cards (1), following_shared (1).",
  },
  {
    id: "LS-07",
    scope: "Rossi pages (Discover/Plugins/Search/Updates/Bookshelf/SettingsPanels)",
    trigger: "Toggle language pill",
    expectedEn: "EN strings from nsh-i18n",
    expectedZh: "ZH-CN strings from nsh-i18n",
    status: "pending-page-cleanup",
    notes: "Remaining CJK: 67 lines across 6 files.",
  },
  {
    id: "LS-08",
    scope: "Legacy strings.g.tsx / strings_zh_CN.g.tsx retirement",
    trigger: "Import audit",
    expectedEn: "Zero page/component imports; 0 strings*.gen.* files",
    expectedZh: "Only Nsh65I18n.test.tsx & Nsh71I18nSymmetry.test.ts import compat facades",
    status: "wired",
    notes: "Safe to remove compat facades once those 2 test files switch solely to nsh_i18n.ts.",
  },
] as const;

/**
 * Remaining non-comment CJK lines inside `nsh/workbench/pages/` audited on 2026-12-31.
 * Total: 16 files / 385 lines.
 */
export const REMAINING_PAGE_CJK_BACKLOG_R237F: ReadonlyArray<readonly [string, number]> = [
  ["nsh/workbench/pages/ptilo_settings_page_visuals_parts.tsx", 109],
  ["nsh/workbench/pages/ptilo_settings_page_visuals.tsx", 66],
  ["nsh/workbench/pages/ptilo_library_page_fixtures.tsx", 51],
  ["nsh/workbench/pages/PtiloSettingsPage.tsx", 26],
  ["nsh/workbench/pages/ptilo_following_page_sections_parts.tsx", 25],
  ["nsh/workbench/pages/ptilo_settings_page_shared.tsx", 20],
  ["nsh/workbench/pages/rossi/RossiDiscoverPage.tsx", 16],
  ["nsh/workbench/pages/PtiloMePage.tsx", 15],
  ["nsh/workbench/pages/rossi/RossiPluginsPage.tsx", 15],
  ["nsh/workbench/pages/rossi/RossiSearchPage.tsx", 14],
  ["nsh/workbench/pages/rossi/RossiUpdatesPage.tsx", 11],
  ["nsh/workbench/pages/rossi/RossiBookshelfPage.tsx", 10],
  ["nsh/workbench/pages/PtiloQuickReviewShellPage.tsx", 4],
  ["nsh/workbench/pages/ptilo_following_page_cards.tsx", 1],
  ["nsh/workbench/pages/ptilo_following_page_shared.tsx", 1],
  ["nsh/workbench/pages/rossi/RossiSettingsPanels.tsx", 1],
] as const;
