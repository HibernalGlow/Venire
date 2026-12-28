import { expect, test } from "nsh/test";
import { t } from "nsh/i18n";
import {
  applyFreyaLanguagePreference,
  getVenireAvailableLocales,
  normalizeLocaleTag,
  readFreyaLanguagePreference,
  setVenireLocale,
  tr,
  type FreyaLanguageStoreLike,
} from "../packages/venire-ui/src/i18n/nsh_i18n";
import {
  DEFAULT_EN_TRANSLATIONS,
  usePtiloTranslations,
} from "../packages/venire-ui/src/i18n/strings.g";
import { ZH_CN_TRANSLATIONS } from "../packages/venire-ui/src/i18n/strings_zh_CN.g";

function makeStore(values: Record<string, string>): FreyaLanguageStoreLike {
  return {
    stringValue: (key, fallback) => values[key] ?? fallback,
  };
}

test("normalizeLocaleTag maps Flutter/NSH preferences and system fallback", () => {
  expect(normalizeLocaleTag("zh")).toBe("zh-CN");
  expect(normalizeLocaleTag("zh_CN")).toBe("zh-CN");
  expect(normalizeLocaleTag("zh-Hans")).toBe("zh-CN");
  expect(normalizeLocaleTag("en")).toBe("en");
  expect(normalizeLocaleTag("en_US")).toBe("en");
  expect(normalizeLocaleTag("ja")).toBe("ja-JP");
  expect(normalizeLocaleTag("system")).toBeNull();
  expect(normalizeLocaleTag("auto")).toBeNull();
  expect(normalizeLocaleTag("")).toBeNull();
  expect(normalizeLocaleTag(undefined)).toBeNull();
});

test("readFreyaLanguagePreference prioritizes ui.language over appearance aliases", () => {
  expect(
    readFreyaLanguagePreference(
      makeStore({
        "ui.language": "en",
        "appearance.language": "zh-CN",
        "appearance.locale": "ja-JP",
      }),
    ),
  ).toBe("en");

  expect(
    readFreyaLanguagePreference(
      makeStore({
        "appearance.language": "zh-CN",
        "appearance.locale": "ja-JP",
      }),
    ),
  ).toBe("zh-CN");

  expect(readFreyaLanguagePreference(makeStore({ "appearance.locale": "en" }))).toBe("en");
  expect(readFreyaLanguagePreference(makeStore({}))).toBe("");
});

test("nsh-i18n switches zh-CN <-> en, interpolates, and falls back for missing keys", () => {
  setVenireLocale("zh-CN");
  const locales = getVenireAvailableLocales();
  expect(locales).toContain("en");
  expect(locales).toContain("zh-CN");

  expect(tr("common.ok")).toBe("确定");
  expect(tr("common.settings")).toBe("设置");
  expect(tr("common.greeting", { name: "Venire" })).toBe("你好，Venire！");
  expect(tr("ptilo.selected_count", { count: 3 })).toBe("3 项已选");
  expect(tr("telegram.spoiler_reveal")).toBe("剧透遮罩，点击查看");
  // Key absent from zh-CN must fall back to English.
  expect(tr("common.en_only_fallback")).toBe("English fallback text");
  // Key absent from all locales returns "<locale>.<key>".
  expect(tr("missing.untranslated.key")).toBe("zh-CN.missing.untranslated.key");

  // Switch via ~/.freya/ preference (`ui.language: "en"`).
  const applied = applyFreyaLanguagePreference(makeStore({ "ui.language": "en" }));
  expect(applied).toBe("en");
  expect(t("common.ok")).toBe("OK");
  expect(t("common.settings")).toBe("Settings");
  expect(t("common.greeting", { name: "Venire" })).toBe("Hello, Venire!");
  expect(t("ptilo.selected_count", { count: 3 })).toBe("3 selected");
  expect(t("telegram.spoiler_reveal")).toBe("Spoiler hidden, tap to reveal");
  expect(t("missing.untranslated.key")).toBe("en.missing.untranslated.key");

  // Explicit per-call locale override without mutating global locale.
  expect(tr("common.ok", { locale: "zh-CN" })).toBe("确定");
  expect(t("common.ok")).toBe("OK");

  // Compatibility facades reflect the live nsh-i18n state.
  expect(usePtiloTranslations().locale).toBe("en");
  expect(DEFAULT_EN_TRANSLATIONS.common.ok).toBe("OK");
  expect(ZH_CN_TRANSLATIONS.common.ok).toBe("确定");

  // "system" and empty preference hand control back to OS (`null`).
  expect(applyFreyaLanguagePreference(makeStore({ "ui.language": "system" }))).toBeNull();
  expect(applyFreyaLanguagePreference(makeStore({}))).toBeNull();
});
