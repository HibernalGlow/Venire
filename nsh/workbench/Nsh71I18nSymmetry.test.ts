import { expect, test } from "nsh/test";
import { BUBBLES_EN, BUBBLES_ZH } from "../packages/venire-ui/src/i18n/dict_bubbles";
import { DICT_CORE_EN, DICT_CORE_ZH_CN } from "../packages/venire-ui/src/i18n/dict_core";
import { DICT_DETAIL_EN, DICT_DETAIL_ZH_CN } from "../packages/venire-ui/src/i18n/dict_detail";
import { DICT_DETAIL_TRANSLATION_EN, DICT_DETAIL_TRANSLATION_ZH_CN } from "../packages/venire-ui/src/i18n/dict_detail_translation";
import { DICT_DISCOVER_EN, DICT_DISCOVER_ZH_CN } from "../packages/venire-ui/src/i18n/dict_discover";
import { DICT_INGEST_EN, DICT_INGEST_ZH_CN } from "../packages/venire-ui/src/i18n/dict_ingest";
import { DICT_MEDIA_EN, DICT_MEDIA_ZH_CN } from "../packages/venire-ui/src/i18n/dict_media";
import { DICT_ROSSI_EN, DICT_ROSSI_ZH_CN } from "../packages/venire-ui/src/i18n/dict_rossi";
import { DICT_RECOMMEND_EN, DICT_RECOMMEND_ZH_CN } from "../packages/venire-ui/src/i18n/dict_recommend";
import { DICT_SETTINGS_EN, DICT_SETTINGS_ZH_CN } from "../packages/venire-ui/src/i18n/dict_settings";
import {
  VENIRE_I18N_DICTIONARY,
  currentVenireLocale,
  setVenireLocale,
  tr,
} from "../packages/venire-ui/src/i18n/nsh_i18n";
import { DEFAULT_EN_TRANSLATIONS } from "../packages/venire-ui/src/i18n/strings.g";
import { ZH_CN_TRANSLATIONS } from "../packages/venire-ui/src/i18n/strings_zh_CN.g";

/** Keys intentionally defined only in English to exercise fallback behavior. */
const INTENTIONAL_EN_ONLY_KEYS = new Set<string>(["common.en_only_fallback"]);

/** Flat dotted `snake_case` key pattern used across `nsh-i18n`. */
const KEY_FORMAT_RE = /^[a-z][a-z0-9_]*\.[a-z][a-z0-9_]*$/;

/** `rust-i18n` / `nsh-i18n` interpolation placeholder token (`%{name}`). */
const PLACEHOLDER_RE = /%\{([a-zA-Z0-9_]+)\}/g;

/** Detects malformed placeholder markers such as `%{}` or unclosed `%{foo`. */
const MALFORMED_PLACEHOLDER_RE = /%\{(?![a-zA-Z0-9_]+\})/;

interface DictModuleSpec {
  readonly name: string;
  readonly en: Readonly<Record<string, string>>;
  readonly zhCN: Readonly<Record<string, string>>;
}

const DICT_MODULES: readonly DictModuleSpec[] = [
  { name: "dict_core", en: DICT_CORE_EN, zhCN: DICT_CORE_ZH_CN },
  { name: "dict_bubbles", en: BUBBLES_EN, zhCN: BUBBLES_ZH },
  { name: "dict_detail", en: DICT_DETAIL_EN, zhCN: DICT_DETAIL_ZH_CN },
  { name: "dict_detail_translation", en: DICT_DETAIL_TRANSLATION_EN, zhCN: DICT_DETAIL_TRANSLATION_ZH_CN },
  { name: "dict_rossi", en: DICT_ROSSI_EN, zhCN: DICT_ROSSI_ZH_CN },
  { name: "dict_discover", en: DICT_DISCOVER_EN, zhCN: DICT_DISCOVER_ZH_CN },
  { name: "dict_recommend", en: DICT_RECOMMEND_EN, zhCN: DICT_RECOMMEND_ZH_CN },
  { name: "dict_settings", en: DICT_SETTINGS_EN, zhCN: DICT_SETTINGS_ZH_CN },
  { name: "dict_ingest", en: DICT_INGEST_EN, zhCN: DICT_INGEST_ZH_CN },
  { name: "dict_media", en: DICT_MEDIA_EN, zhCN: DICT_MEDIA_ZH_CN },
];

function extractPlaceholders(value: string): string[] {
  const names = new Set<string>();
  let match: RegExpExecArray | null;
  PLACEHOLDER_RE.lastIndex = 0;
  while ((match = PLACEHOLDER_RE.exec(value)) !== null) {
    names.add(match[1]);
  }
  return [...names].sort();
}

test("each i18n dictionary module has en/zh-CN key symmetry and valid format", () => {
  for (const mod of DICT_MODULES) {
    const enKeys = Object.keys(mod.en).sort();
    const zhKeys = Object.keys(mod.zhCN).sort();
    const enSet = new Set(enKeys);
    const zhSet = new Set(zhKeys);

    const missingInZh = enKeys.filter(
      (k) => !zhSet.has(k) && !INTENTIONAL_EN_ONLY_KEYS.has(k),
    );
    const missingInEn = zhKeys.filter((k) => !enSet.has(k));

    expect({ module: mod.name, missingInZh }).toEqual({
      module: mod.name,
      missingInZh: [],
    });
    expect({ module: mod.name, missingInEn }).toEqual({
      module: mod.name,
      missingInEn: [],
    });

    const invalidKeys = [...new Set([...enKeys, ...zhKeys])]
      .sort()
      .filter((k) => !KEY_FORMAT_RE.test(k));
    expect({ module: mod.name, invalidKeys }).toEqual({
      module: mod.name,
      invalidKeys: [],
    });
  }
});

test("no duplicate or shadowed keys exist across i18n dictionary modules", () => {
  const seenEn = new Map<string, string>();
  const seenZh = new Map<string, string>();
  const dupEn: string[] = [];
  const dupZh: string[] = [];

  for (const mod of DICT_MODULES) {
    for (const key of Object.keys(mod.en)) {
      const prev = seenEn.get(key);
      if (prev) dupEn.push(`${key} (${prev} & ${mod.name})`);
      else seenEn.set(key, mod.name);
    }
    for (const key of Object.keys(mod.zhCN)) {
      const prev = seenZh.get(key);
      if (prev) dupZh.push(`${key} (${prev} & ${mod.name})`);
      else seenZh.set(key, mod.name);
    }
  }

  expect(dupEn).toEqual([]);
  expect(dupZh).toEqual([]);
  expect(Object.keys(VENIRE_I18N_DICTIONARY.en).length).toBe(seenEn.size);
  expect(Object.keys(VENIRE_I18N_DICTIONARY["zh-CN"]).length).toBe(seenZh.size);
});

test("zero empty values and zero malformed or mismatched placeholders", () => {
  const emptyValues: string[] = [];
  const malformedPlaceholders: string[] = [];
  const placeholderMismatches: Array<{ key: string; en: string[]; zh: string[] }> = [];

  for (const [key, value] of Object.entries(VENIRE_I18N_DICTIONARY.en)) {
    if (!value.trim()) emptyValues.push(`en:${key}`);
    if (MALFORMED_PLACEHOLDER_RE.test(value)) malformedPlaceholders.push(`en:${key}`);
  }
  for (const [key, value] of Object.entries(VENIRE_I18N_DICTIONARY["zh-CN"])) {
    if (!value.trim()) emptyValues.push(`zh-CN:${key}`);
    if (MALFORMED_PLACEHOLDER_RE.test(value)) malformedPlaceholders.push(`zh-CN:${key}`);
    if (key in VENIRE_I18N_DICTIONARY.en) {
      const enPh = extractPlaceholders(VENIRE_I18N_DICTIONARY.en[key]);
      const zhPh = extractPlaceholders(value);
      if (enPh.join(",") !== zhPh.join(",")) {
        placeholderMismatches.push({ key, en: enPh, zh: zhPh });
      }
    }
  }

  expect(emptyValues).toEqual([]);
  expect(malformedPlaceholders).toEqual([]);
  expect(placeholderMismatches).toEqual([]);
});

test("legacy translation facades stay symmetric and free of raw key leaks", () => {
  const enCommonKeys = Object.keys(DEFAULT_EN_TRANSLATIONS.common).sort();
  const zhCommonKeys = Object.keys(ZH_CN_TRANSLATIONS.common).sort();
  const enTgKeys = Object.keys(DEFAULT_EN_TRANSLATIONS.telegram).sort();
  const zhTgKeys = Object.keys(ZH_CN_TRANSLATIONS.telegram).sort();

  expect(enCommonKeys).toEqual(zhCommonKeys);
  expect(enTgKeys).toEqual(zhTgKeys);

  for (const k of enCommonKeys) {
    const key = k as keyof typeof DEFAULT_EN_TRANSLATIONS.common;
    expect(DEFAULT_EN_TRANSLATIONS.common[key].trim().length).toBeGreaterThan(0);
    expect(ZH_CN_TRANSLATIONS.common[key].trim().length).toBeGreaterThan(0);
    expect(DEFAULT_EN_TRANSLATIONS.common[key]).not.toMatch(/^en\./);
    expect(ZH_CN_TRANSLATIONS.common[key]).not.toMatch(/^zh-CN\./);
  }
  for (const k of enTgKeys) {
    const key = k as keyof typeof DEFAULT_EN_TRANSLATIONS.telegram;
    expect(DEFAULT_EN_TRANSLATIONS.telegram[key].trim().length).toBeGreaterThan(0);
    expect(ZH_CN_TRANSLATIONS.telegram[key].trim().length).toBeGreaterThan(0);
    expect(DEFAULT_EN_TRANSLATIONS.telegram[key]).not.toMatch(/^en\./);
    expect(ZH_CN_TRANSLATIONS.telegram[key]).not.toMatch(/^zh-CN\./);
  }
});

test("intentional en-only fallback keys resolve cleanly without leaking raw zh-CN keys", () => {
  const previousLocale = currentVenireLocale();
  try {
    setVenireLocale("zh-CN");
    for (const key of INTENTIONAL_EN_ONLY_KEYS) {
      expect(key in VENIRE_I18N_DICTIONARY.en).toBe(true);
      expect(key in VENIRE_I18N_DICTIONARY["zh-CN"]).toBe(false);
      expect(tr(key)).toBe(VENIRE_I18N_DICTIONARY.en[key]);
    }
  } finally {
    setVenireLocale(previousLocale);
  }
});
