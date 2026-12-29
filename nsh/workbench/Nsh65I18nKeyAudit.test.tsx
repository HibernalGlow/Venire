import { expect, test } from "nsh/test";
import {
  VENIRE_I18N_DICTIONARY,
  currentVenireLocale,
  setVenireLocale,
  tr,
} from "../packages/venire-ui/src/i18n/nsh_i18n";
import {
  formatVenireSyncDirectionLabel,
  formatVenireSyncTimestamp,
  resolveVenireSyncPolicyOption,
  resolveVenireSyncStatusMeta,
} from "../packages/venire-ui/src/components/settings/VenireSyncStatusCard";

/** Keys intentionally defined only in English to exercise fallback behavior. */
const INTENTIONAL_EN_ONLY_KEYS = new Set<string>(["common.en_only_fallback"]);

/** Flat dotted `snake_case` format enforced across `nsh-i18n`. */
const KEY_FORMAT_RE = /^[a-z][a-z0-9_]*\.[a-z][a-z0-9_]*$/;

/** `rust-i18n` / `nsh-i18n` interpolation placeholder token (`%{name}`). */
const PLACEHOLDER_RE = /%\{([a-zA-Z0-9_]+)\}/g;

function extractPlaceholders(value: string): string[] {
  const names = new Set<string>();
  let match: RegExpExecArray | null;
  PLACEHOLDER_RE.lastIndex = 0;
  while ((match = PLACEHOLDER_RE.exec(value)) !== null) {
    names.add(match[1]);
  }
  return [...names].sort();
}

test("VENIRE_I18N_DICTIONARY preserves en / zh-CN key symmetry and flat snake_case format", () => {
  const enKeys = Object.keys(VENIRE_I18N_DICTIONARY.en).sort();
  const zhKeys = Object.keys(VENIRE_I18N_DICTIONARY["zh-CN"]).sort();
  const enSet = new Set(enKeys);
  const zhSet = new Set(zhKeys);

  const missingInZh = enKeys.filter(
    (k) => !zhSet.has(k) && !INTENTIONAL_EN_ONLY_KEYS.has(k),
  );
  const missingInEn = zhKeys.filter((k) => !enSet.has(k));

  expect(missingInZh).toEqual([]);
  expect(missingInEn).toEqual([]);

  const allKeys = [...new Set([...enKeys, ...zhKeys])].sort();
  const invalidKeys = allKeys.filter((k) => !KEY_FORMAT_RE.test(k));
  expect(invalidKeys).toEqual([]);

  const emptyEn = enKeys.filter((k) => !VENIRE_I18N_DICTIONARY.en[k].trim());
  const emptyZh = zhKeys.filter((k) => !VENIRE_I18N_DICTIONARY["zh-CN"][k].trim());
  expect(emptyEn).toEqual([]);
  expect(emptyZh).toEqual([]);
});

test("VENIRE_I18N_DICTIONARY interpolation placeholders match across en and zh-CN", () => {
  const sharedKeys = Object.keys(VENIRE_I18N_DICTIONARY["zh-CN"]).filter(
    (k) => k in VENIRE_I18N_DICTIONARY.en,
  );
  const mismatches: Array<{ key: string; en: string[]; zh: string[] }> = [];

  for (const key of sharedKeys) {
    const enPlaceholders = extractPlaceholders(VENIRE_I18N_DICTIONARY.en[key]);
    const zhPlaceholders = extractPlaceholders(VENIRE_I18N_DICTIONARY["zh-CN"][key]);
    if (enPlaceholders.join(",") !== zhPlaceholders.join(",")) {
      mismatches.push({ key, en: enPlaceholders, zh: zhPlaceholders });
    }
  }

  expect(mismatches).toEqual([]);
});

test("reusable keys referenced by detail/sidebar/settings/ingest audit exist in both locales", () => {
  const requiredReusableKeys = [
    "common.ok",
    "common.cancel",
    "common.retry",
    "common.refresh",
    "common.search",
    "common.settings",
    "common.back",
    "common.close",
    "common.loading",
    "common.empty",
    "common.confirm",
    "common.apply",
    "common.reset",
    "common.save",
    "common.follow_system",
    "ptilo.tab_library",
    "ptilo.tab_downloads",
    "ptilo.tab_settings",
    "ptilo.tab_search",
    "ptilo.dark",
    "ptilo.light",
    "ptilo.sync_backup",
    "telegram.account",
    "telegram.title",
    "telegram.chats",
    "telegram.messages",
  ];

  const missingInEn = requiredReusableKeys.filter(
    (k) => !(k in VENIRE_I18N_DICTIONARY.en),
  );
  const missingInZh = requiredReusableKeys.filter(
    (k) => !(k in VENIRE_I18N_DICTIONARY["zh-CN"]),
  );

  expect(missingInEn).toEqual([]);
  expect(missingInZh).toEqual([]);
});

test("tr() falls back cleanly for en-only keys and returns <locale>.<key> for missing keys", () => {
  const previousLocale = currentVenireLocale();
  try {
    setVenireLocale("zh-CN");

    // Every zh-CN key resolves without returning raw `<locale>.<key>`.
    for (const [key, expected] of Object.entries(VENIRE_I18N_DICTIONARY["zh-CN"])) {
      if (extractPlaceholders(expected).length > 0) continue;
      expect(tr(key)).toBe(expected);
    }

    // Intentional English-only key falls back to English under zh-CN.
    for (const key of INTENTIONAL_EN_ONLY_KEYS) {
      expect(tr(key)).toBe(VENIRE_I18N_DICTIONARY.en[key]);
    }

    // Wired R63 & R65 detail, sidebar, settings, and ingest keys resolve cleanly in both locales.
    const wiredAuditKeys = [
      "detail.follow",
      "detail.following",
      "detail.artwork_info",
      "detail.more_by_artist",
      "detail.related_works",
      "detail.live_settings_title",
      "detail.tag_wiki_title",
      "sidebar.rail_expanded_a11y",
      "sidebar.rail_collapsed_a11y",
      "sidebar.dock_customize",
      "sidebar.manage_workspaces",
      "settings.quick_review",
      "settings.bookmarks_mutes",
      "settings.sync_now",
      "settings.auto_sync",
      "settings.options",
      "settings.permission_center",
      "settings.titlebar_native",
      "settings.titlebar_transparent",
      "ingest.image",
      "ingest.load_more",
      "ingest.list",
      "ingest.direct_messages",
      "ingest.done",
      "ingest.delete",
      "ingest.refreshing",
      "ingest.unknown_author",
      "ingest.x_article",
      "ingest.browser_ready_title",
      "ingest.dl_clear_history_title",
      "telegram.syncing_messages",
    ];
    for (const key of wiredAuditKeys) {
      expect(tr(key)).toBe(VENIRE_I18N_DICTIONARY["zh-CN"][key]);
    }

    // Unregistered keys must surface deterministically as `<locale>.<key>`.
    const missingProbeKeys = ["unregistered.r65_missing_probe"];
    for (const key of missingProbeKeys) {
      expect(tr(key)).toBe(`zh-CN.${key}`);
    }

    setVenireLocale("en");
    for (const [key, expected] of Object.entries(VENIRE_I18N_DICTIONARY.en)) {
      if (extractPlaceholders(expected).length > 0) continue;
      expect(tr(key)).toBe(expected);
    }
    for (const key of wiredAuditKeys) {
      expect(tr(key)).toBe(VENIRE_I18N_DICTIONARY.en[key]);
    }
    for (const key of missingProbeKeys) {
      expect(tr(key)).toBe(`en.${key}`);
    }

    // Interpolated strings must not leak raw `%{...}` tokens.
    expect(tr("common.greeting", { name: "Venire" })).toBe("Hello, Venire!");
    expect(tr("ptilo.selected_count", { count: 7 })).toBe("7 selected");
    expect(tr("ingest.page_indicator", { current: 2, total: 9 })).toBe("Page 2 / 9");
    expect(tr("common.greeting", { locale: "zh-CN", name: "Venire" })).toBe(
      "你好，Venire！",
    );
    expect(tr("ptilo.selected_count", { locale: "zh-CN", count: 7 })).toBe(
      "7 项已选",
    );
    expect(tr("ingest.page_indicator", { locale: "zh-CN", current: 2, total: 9 })).toBe(
      "第 2 / 9 页",
    );
  } finally {
    setVenireLocale(previousLocale);
  }
});

test("wired R65 VenireSyncStatusCard helpers switch cleanly between zh-CN and en", () => {
  const previousLocale = currentVenireLocale();
  try {
    setVenireLocale("zh-CN");
    expect(
      resolveVenireSyncStatusMeta({ runState: "unconfigured", provider: "NONE" }),
    ).toEqual({
      state: "unconfigured",
      chipLabel: "未配置",
      title: "尚未配置 WebDAV 同步",
      actionLabel: "立即同步",
      isAccent: false,
      isError: false,
    });
    expect(resolveVenireSyncPolicyOption("MERGE_THREE_WAY").label).toBe("三路合并");
    expect(formatVenireSyncDirectionLabel("MERGE")).toBe("双向合并");
    expect(formatVenireSyncTimestamp(0)).toBe("尚未同步");

    setVenireLocale("en");
    expect(
      resolveVenireSyncStatusMeta({ runState: "unconfigured", provider: "NONE" }),
    ).toEqual({
      state: "unconfigured",
      chipLabel: "Not configured",
      title: "WebDAV sync not configured",
      actionLabel: "Sync now",
      isAccent: false,
      isError: false,
    });
    expect(resolveVenireSyncPolicyOption("MERGE_THREE_WAY").label).toBe(
      "Three-way merge",
    );
    expect(formatVenireSyncDirectionLabel("MERGE")).toBe("Two-way merge");
    expect(formatVenireSyncTimestamp(0)).toBe("Not synced yet");
  } finally {
    setVenireLocale(previousLocale);
  }
});
