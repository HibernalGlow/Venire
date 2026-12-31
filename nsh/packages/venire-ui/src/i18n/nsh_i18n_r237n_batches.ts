/**
 * Standalone NSH-65 incremental adapter & migration batch spec (V29-R237N-HEL-NSH-65).
 *
 * Scope & safety boundaries:
 * - Zero edits to shared hotspots (`nsh/theme.json`, `nsh/packages/venire-ui/src/index.ts`,
 *   `nsh/migration/ledger/`, `App.tsx`, `backlog/`).
 * - Zero edits or deletions to read-only Flutter slang sources under
 *   `vendor/ptilo/flutter/lib/i18n/{en_US,zh_CN}.i18n.json`.
 * - Supplements `nsh_i18n_r237f_manifest.ts` with:
 *   1) A thin read-only adapter bridging legacy `~/.freya/` language preference keys
 *      without mutating `nsh_i18n.ts`;
 *   2) The 41 non-`flat_snake_case` keys discovered in `dict_settings.ts` that will fail
 *      `Nsh65I18nKeyAudit.test.tsx`'s `KEY_FORMAT_RE`;
 *   3) Phased migration batches (Batch A..D) and exact verification commands.
 */

export const NSH_I18N_KEY_FORMAT_RE = /^[a-z][a-z0-9_]*\.[a-z][a-z0-9_]*$/;

/**
 * Legacy `~/.freya/` read-only fallback keys ordered after `nsh_i18n.ts` canonical keys.
 * Distinct feature-specific language fields (`translateTargetLang`, `ocr_target_lang`,
 * `speechLocale`) are intentionally excluded from UI locale resolution.
 */
export const LEGACY_FREYA_LANGUAGE_FALLBACK_KEYS = [
  "settings.appLanguage",
  "settings.appearance.legacyShaftAppLanguage",
  "settings.ptiloExtensions.languageCode",
] as const;

export const NSH_I18N_PRIORITY_LANGUAGE_KEYS = [
  "ui.language",
  "appearance.language",
  "appearance.locale",
  ...LEGACY_FREYA_LANGUAGE_FALLBACK_KEYS,
] as const;

/**
 * Pure read-only fallback resolver across NSH canonical keys and legacy `~/.freya/` keys.
 * Returns `""` when unset so callers fall back to OS locale.
 */
export function readLegacyFreyaLanguageFallback(
  getString: (key: string) => string | undefined,
): string {
  for (const key of NSH_I18N_PRIORITY_LANGUAGE_KEYS) {
    const raw = (getString(key) ?? "").trim();
    if (raw) return raw;
  }
  return "";
}

/**
 * Verified live audit on `glow-air` (2026-12-31):
 * `dict_settings.ts` contains 180 EN and 180 ZH keys total, of which 139 match
 * `Nsh65I18nKeyAudit.test.tsx`'s `KEY_FORMAT_RE` (`^[a-z][a-z0-9_]*\.[a-z][a-z0-9_]*$`)
 * and 41 do NOT (camelCase / UPPER_CASE / 3-segment `board.permission.*`).
 * Running `Nsh65I18nKeyAudit.test.tsx` against an unlocked `cargo` toolchain will
 * fail until these 41 keys are either normalized or the regex contract is updated.
 */
export const DICT_SETTINGS_NON_SNAKE_CASE_KEYS_R237N: readonly string[] = [
  "board.OFF",
  "board.FAVORITES_ONLY",
  "board.ALL",
  "board.maxTags",
  "board.tagHint",
  "board.autoBookmark",
  "board.useTwitterEmojiFont",
  "board.showSlotLabels",
  "board.secondRingEnabled",
  "board.stopPreview",
  "board.playPreview",
  "board.mediaHint",
  "board.translateExample",
  "board.sampleHint",
  "board.checkedFile",
  "board.savedFile",
  "board.checkFile",
  "board.saveFile",
  "board.fileHint",
  "board.noRankings",
  "board.sampleTitle",
  "board.sampleArtist",
  "board.sampleTag",
  "board.pageTop",
  "board.compactCount",
  "board.followCheck",
  "board.followTint",
  "board.focusLayers",
  "board.readFailed",
  "board.checkAccess",
  "board.profileHint",
  "board.notificationsHint",
  "board.permission.default",
  "board.permission.granted",
  "board.permission.denied",
  "board.permission.unavailable",
  "board.permission.shared_authorized",
  "board.permission.private_sandbox",
  "board.permission.uninitialized",
  "board.zoomIn",
  "board.zoomOut",
] as const;

export interface NshI18nMigrationBatch {
  readonly id: "Batch A" | "Batch B" | "Batch C1" | "Batch C2" | "Batch C3" | "Batch D";
  readonly title: string;
  readonly owner: "runner" | "coordinator" | "i18n-group" | "settings-group" | "rossi-group";
  readonly targets: readonly string[];
  readonly acceptanceCommand: string;
  readonly gate: string;
}

/**
 * Executable incremental migration batches to close NSH-65 without touching
 * Flutter slang sources or colliding on shared hotspot files.
 */
export const NSH_I18N_MIGRATION_BATCHES_R237N: readonly NshI18nMigrationBatch[] = [
  {
    id: "Batch A",
    title: "Unlock Zeron IPC / cargo & execute all 3 NSH-65 unit tests",
    owner: "runner",
    targets: [
      "nsh/workbench/Nsh65I18n.test.tsx",
      "nsh/workbench/Nsh71I18nSymmetry.test.ts",
      "nsh/workbench/Nsh65I18nKeyAudit.test.tsx",
    ],
    acceptanceCommand:
      "CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh65I18n.test.tsx Nsh71I18nSymmetry.test.ts Nsh65I18nKeyAudit.test.tsx",
    gate: "Exit code 0 across all 3 test files (resolve Batch B first if KeyAudit fails on the 41 keys).",
  },
  {
    id: "Batch B",
    title: "Normalize 41 dict_settings.ts keys & decide ~/.freya/ legacy read fallback",
    owner: "coordinator",
    targets: [
      "nsh/packages/venire-ui/src/i18n/dict_settings.ts",
      "nsh/packages/venire-ui/src/i18n/nsh_i18n.ts",
    ],
    acceptanceCommand:
      "CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh65I18nKeyAudit.test.tsx",
    gate: "0 KEY_FORMAT_RE violations (either normalize the 41 keys or allow camelCase/3-segment keys explicitly) and confirm whether settings.appLanguage is added as read-only fallback.",
  },
  {
    id: "Batch C1",
    title: "Ptilo settings page CJK cleanup (221 non-comment lines)",
    owner: "settings-group",
    targets: [
      "nsh/workbench/pages/ptilo_settings_page_visuals_parts.tsx (109)",
      "nsh/workbench/pages/ptilo_settings_page_visuals.tsx (66)",
      "nsh/workbench/pages/PtiloSettingsPage.tsx (26)",
      "nsh/workbench/pages/ptilo_settings_page_shared.tsx (20)",
    ],
    acceptanceCommand: "nsh test --target macos --offline Nsh65I18n.test.tsx",
    gate: "0 hardcoded non-comment UI CJK lines across these 4 files; live zh-CN <-> en toggle verified.",
  },
  {
    id: "Batch C2",
    title: "Ptilo library/following/me/quick-review CJK cleanup (97 non-comment lines)",
    owner: "i18n-group",
    targets: [
      "nsh/workbench/pages/ptilo_library_page_fixtures.tsx (51)",
      "nsh/workbench/pages/ptilo_following_page_sections_parts.tsx (25)",
      "nsh/workbench/pages/PtiloMePage.tsx (15)",
      "nsh/workbench/pages/PtiloQuickReviewShellPage.tsx (4)",
      "nsh/workbench/pages/ptilo_following_page_cards.tsx (1)",
      "nsh/workbench/pages/ptilo_following_page_shared.tsx (1)",
    ],
    acceptanceCommand: "nsh test --target macos --offline Nsh65I18n.test.tsx",
    gate: "0 hardcoded non-comment UI CJK lines across these 6 files; zero regression in library/me tests.",
  },
  {
    id: "Batch C3",
    title: "Rossi pages CJK cleanup (67 non-comment lines)",
    owner: "rossi-group",
    targets: [
      "nsh/workbench/pages/rossi/RossiDiscoverPage.tsx (16)",
      "nsh/workbench/pages/rossi/RossiPluginsPage.tsx (15)",
      "nsh/workbench/pages/rossi/RossiSearchPage.tsx (14)",
      "nsh/workbench/pages/rossi/RossiUpdatesPage.tsx (11)",
      "nsh/workbench/pages/rossi/RossiBookshelfPage.tsx (10)",
      "nsh/workbench/pages/rossi/RossiSettingsPanels.tsx (1)",
    ],
    acceptanceCommand: "nsh test --target macos --offline Nsh65I18n.test.tsx",
    gate: "0 hardcoded non-comment UI CJK lines across these 6 files.",
  },
  {
    id: "Batch D",
    title: "Retire strings.g.tsx / strings_zh_CN.g.tsx facades & pass >=95% parity gate",
    owner: "coordinator",
    targets: [
      "nsh/packages/venire-ui/src/i18n/strings.g.tsx",
      "nsh/packages/venire-ui/src/i18n/strings_zh_CN.g.tsx",
      "nsh/migration/screenshots/r54_nsh65_i18n/",
    ],
    acceptanceCommand:
      "uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter_png> <nsh_png> <out_png> <title>",
    gate: "0 imports of strings.g / strings_zh_CN.g; real-app Desktop & Mobile 4-panel composites Match(<=12) >= 95% before marking VERIFIED.",
  },
] as const;

export const NSH_I18N_AUDIT_SUMMARY_R237N = {
  marker: "V29-R237N-HEL-NSH-65",
  auditedDate: "2026-12-31",
  dictTotalEn: 1344,
  dictTotalZh: 1343,
  dictStrictSnakeCaseEn: 1303,
  dictStrictSnakeCaseZh: 1302,
  dictNonSnakeCaseCount: 41,
  flutterSlangTranslatableEn: 1694,
  flutterSlangTranslatableZh: 1694,
  remainingPageCjkFiles: 16,
  remainingPageCjkLines: 385,
  stringsDotGenFiles: 0,
  desktopParity: { mae: 23.38, matchPct: 48.3 },
  mobileParity: { mae: 32.34, matchPct: 38.9 },
  verified: false,
} as const;
