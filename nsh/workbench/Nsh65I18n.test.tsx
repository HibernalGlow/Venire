import { expect, open, test } from "nsh/test";
import { t } from "nsh/i18n";
import {
  FREYA_LANGUAGE_PRIMARY_KEY,
  applyFreyaLanguagePreference,
  currentVenireLocale,
  getVenireAvailableLocales,
  isFreyaLanguageKey,
  normalizeLocaleTag,
  readFreyaLanguagePreference,
  setVenireLocale,
  toFreyaLanguageValue,
  toSettingsLanguageTag,
  tr,
  writeFreyaLanguagePreference,
  type FreyaLanguageStoreLike,
} from "../packages/venire-ui/src/i18n/nsh_i18n";
import {
  DEFAULT_EN_TRANSLATIONS,
  usePtiloTranslations,
} from "../packages/venire-ui/src/i18n/strings.g";
import { ZH_CN_TRANSLATIONS } from "../packages/venire-ui/src/i18n/strings_zh_CN.g";
import {
  createFreyaSharedStore,
  type FreyaBackendAdapter,
} from "./src/freyaSharedStore";

function makeStore(values: Record<string, string>): FreyaLanguageStoreLike {
  return {
    stringValue: (key, fallback) => values[key] ?? fallback,
  };
}

async function shot(app: { screenshot(path: string): Promise<unknown> }, path: string): Promise<void> {
  try {
    await app.screenshot(path);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (!msg.includes("needs a real platform")) {
      throw err;
    }
  }
}

function makeMockFreyaAdapter(initialSnapshot: Record<string, unknown> = {}) {
  const writes: Array<{ key: string; value: unknown }> = [];
  const adapter: FreyaBackendAdapter = {
    exportSettingsSnapshot: async () => initialSnapshot,
    fetchSetting: async () => null,
    saveSetting: async (key, value) => {
      writes.push({ key, value });
    },
    fetchWorkspaces: async () => ({
      workspaces: [],
      orderedWorkspaces: [],
      activeWorkspaceId: "ptilo",
      categoryOrder: [],
      hiddenSiteKeys: [],
    }),
    switchWorkspace: async () => ({
      workspaces: [],
      orderedWorkspaces: [],
      activeWorkspaceId: "ptilo",
      categoryOrder: [],
      hiddenSiteKeys: [],
    }),
    fetchWorkspaceSession: async () => ({}),
    saveWorkspaceSession: async () => {},
  };
  return { adapter, writes };
}

test("normalizeLocaleTag and Flutter value mappers handle all preference forms", () => {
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

  // Flutter canonical ui.language values (`ptilo_settings_l10n.dart`)
  expect(toFreyaLanguageValue("zh-CN")).toBe("zh");
  expect(toFreyaLanguageValue("en-US")).toBe("en");
  expect(toFreyaLanguageValue("ja-JP")).toBe("ja");
  expect(toFreyaLanguageValue("system")).toBe("system");
  expect(toFreyaLanguageValue(null)).toBe("system");

  expect(toSettingsLanguageTag("zh")).toBe("zh-CN");
  expect(toSettingsLanguageTag("en")).toBe("en-US");
  expect(toSettingsLanguageTag("ja")).toBe("ja-JP");
  expect(toSettingsLanguageTag("system")).toBe("system");

  expect(isFreyaLanguageKey(FREYA_LANGUAGE_PRIMARY_KEY)).toBe(true);
  expect(isFreyaLanguageKey("appearance.language")).toBe(true);
  expect(isFreyaLanguageKey("appearance.locale")).toBe(true);
  expect(isFreyaLanguageKey("appearance.themeMode")).toBe(false);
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
  expect(currentVenireLocale()).toBe("zh-CN");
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
  expect(currentVenireLocale()).toBe("en");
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
  expect(currentVenireLocale()).toBeNull();
  expect(applyFreyaLanguagePreference(makeStore({}))).toBeNull();
});

test("FreyaSharedStore hydrates and persists ~/.freya/ ui.language bidirectionally", async () => {
  const { adapter, writes } = makeMockFreyaAdapter({
    ui: { language: "en" },
    appearance: { themeMode: "dark" },
  });
  const store = createFreyaSharedStore(adapter);

  // Hydrate from ~/.freya/ snapshot (`ui.language: "en"`) -> nsh/i18n activates "en".
  await store.hydrate();
  expect(store.languagePreference()).toBe("en");
  expect(store.resolvedLocale()).toBe("en");
  expect(currentVenireLocale()).toBe("en");
  expect(t("common.settings")).toBe("Settings");

  // Switch to zh-CN -> updates nsh/i18n immediately & persists canonical Flutter + NSH keys.
  const appliedZh = await store.setLanguagePreference("zh-CN");
  expect(appliedZh).toBe("zh-CN");
  expect(currentVenireLocale()).toBe("zh-CN");
  expect(t("common.settings")).toBe("设置");
  expect(writes).toContainEqual({ key: "ui.language", value: "zh" });
  expect(writes).toContainEqual({ key: "appearance.language", value: "zh-CN" });
  expect(writes).toContainEqual({ key: "appearance.locale", value: "zh-CN" });

  // Direct writeFreyaLanguagePreference to "system" resets to OS follow-system.
  writes.length = 0;
  const appliedSys = await writeFreyaLanguagePreference(store, "system");
  expect(appliedSys).toBeNull();
  expect(currentVenireLocale()).toBeNull();
  expect(writes).toContainEqual({ key: "ui.language", value: "system" });
  expect(writes).toContainEqual({ key: "appearance.language", value: "system" });
  expect(writes).toContainEqual({ key: "appearance.locale", value: "system" });

  // Direct setSettingValue on ui.language also syncs nsh/i18n.
  await store.setSettingValue("ui.language", "en");
  expect(currentVenireLocale()).toBe("en");
  expect(t("common.ok")).toBe("OK");
});

test("PtiloSettingsPage switches zh-CN <-> en live and syncs ui.language in ~/.freya/", async () => {
  const win = await open("./Nsh65I18nShowcase.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });

  // Initial state from ~/.freya/ snapshot (`ui.language: "zh"`).
  const initialTexts = win.texts();
  expect(initialTexts).toContain("locale:zh-CN");
  expect(initialTexts).toContain("ui.language:zh");
  expect(initialTexts).toContain("tr.settings:设置");
  expect(initialTexts).toContain("界面语言（Language）");
  await shot(win, "../migration/screenshots/r54_nsh65_i18n/nsh_desktop_zh.png");

  // Press English pill -> live UI switches to English & persists `ui.language: "en"`.
  await win.press("id:lang-en");
  const enTexts = win.texts();
  expect(enTexts).toContain("locale:en");
  expect(enTexts).toContain("ui.language:en");
  expect(enTexts).toContain("tr.settings:Settings");
  expect(enTexts).toContain("Interface language (Language)");
  expect(enTexts).toContain("Hello, Venire!");
  await shot(win, "../migration/screenshots/r54_nsh65_i18n/nsh_desktop_en.png");

  // Press Simplified Chinese pill -> live UI switches back to Chinese & persists `ui.language: "zh"`.
  await win.press("id:lang-zh");
  const zhTexts = win.texts();
  expect(zhTexts).toContain("locale:zh-CN");
  expect(zhTexts).toContain("ui.language:zh");
  expect(zhTexts).toContain("tr.settings:设置");
  expect(zhTexts).toContain("界面语言（Language）");
  expect(zhTexts).toContain("你好，Venire！");

  // Mobile viewport live switch verification (matching 585x1209 @2x ≈ 293x604 logical).
  const mobile = await open("./Nsh65I18nShowcase.tsx", {
    platform: "macos",
    width: 293,
    height: 604,
  });
  expect(mobile.texts()).toContain("界面语言（Language）");
  await shot(mobile, "../migration/screenshots/r54_nsh65_i18n/nsh_mobile_zh.png");
  await mobile.press("id:lang-en");
  expect(mobile.texts()).toContain("Interface language (Language)");
  await shot(mobile, "../migration/screenshots/r54_nsh65_i18n/nsh_mobile_en.png");
});
