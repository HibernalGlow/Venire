import { expect, test } from "bun:test";
import {
  DICT_BROWSER_EN,
  DICT_BROWSER_ZH_CN,
} from "../packages/venire-ui/src/i18n/dict_browser";

const KEY_FORMAT_RE = /^[a-z][a-z0-9_]*\.[a-z][a-z0-9_]*$/;
const PLACEHOLDER_RE = /%\{([a-zA-Z0-9_]+)\}/g;

function extractPlaceholders(value: string): string[] {
  const hits: string[] = [];
  for (const m of value.matchAll(PLACEHOLDER_RE)) {
    hits.push(m[1]);
  }
  return [...new Set(hits)].sort();
}

test("dict_browser has 100% symmetric EN and ZH-CN keys", () => {
  const enKeys = Object.keys(DICT_BROWSER_EN).sort();
  const zhKeys = Object.keys(DICT_BROWSER_ZH_CN).sort();
  expect(enKeys.length).toBeGreaterThan(50);
  expect(zhKeys).toEqual(enKeys);
});

test("dict_browser keys follow flat_snake_case and contain no empty values", () => {
  for (const [key, enVal] of Object.entries(DICT_BROWSER_EN)) {
    expect(KEY_FORMAT_RE.test(key)).toBe(true);
    expect(enVal.trim().length).toBeGreaterThan(0);
    expect(DICT_BROWSER_ZH_CN[key].trim().length).toBeGreaterThan(0);
  }
});

test("dict_browser interpolation placeholders match between EN and ZH-CN", () => {
  for (const key of Object.keys(DICT_BROWSER_EN)) {
    const enPh = extractPlaceholders(DICT_BROWSER_EN[key]);
    const zhPh = extractPlaceholders(DICT_BROWSER_ZH_CN[key]);
    expect(zhPh).toEqual(enPh);
  }
  expect(DICT_BROWSER_EN["locale.context_label"]).toBe("Locale context %{locale}");
  expect(DICT_BROWSER_ZH_CN["locale.context_label"]).toBe("语言上下文 %{locale}");
});
