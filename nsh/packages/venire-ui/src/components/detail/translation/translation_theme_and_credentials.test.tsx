import { expect, test } from "nsh/test";
import {
  PtiloTranslatedText,
  Tree_PtiloTranslatedText__render_line,
} from "./ptilo_content_translation";
import {
  PtiloDetailTranslateAction,
  PtiloLocalModelDialog,
} from "./ptilo_detail_translation_action";
import { PtiloCloudCredentialsDialog } from "./ptilo_detail_translation_credentials";
import {
  PtiloDetailTranslationScope,
  PtiloTagOriginBadge,
} from "./ptilo_detail_translation_scope";
import { PtiloTranslationSettingsDialog } from "./ptilo_detail_translation_settings";
import {
  PtiloTranslationPriorityList,
  PtiloTranslationRouteEditor,
} from "./ptilo_translation_route_editor";

const ALL_EXPORTS: Record<string, unknown> = {
  PtiloTranslatedText,
  Tree_PtiloTranslatedText__render_line,
  PtiloDetailTranslateAction,
  PtiloLocalModelDialog,
  PtiloCloudCredentialsDialog,
  PtiloTagOriginBadge,
  PtiloDetailTranslationScope,
  PtiloTranslationSettingsDialog,
  PtiloTranslationPriorityList,
  PtiloTranslationRouteEditor,
};

test("all translation components are exported as functions", () => {
  for (const [name, value] of Object.entries(ALL_EXPORTS)) {
    expect(typeof value).toBe("function");
    expect(name.length).toBeGreaterThan(0);
  }
});

test("translation components use theme().colors and contain zero hardcoded hex or legacy APIs", () => {
  const hexPattern = /#[0-9a-fA-F]{3,8}\b/;
  const colorFnPattern = /\b(?:rgba?|hsla?)\s*\(/;

  for (const [name, fn] of Object.entries(ALL_EXPORTS)) {
    const src = String(fn);
    expect({ name, hasScheme: src.includes(".scheme.") }).toEqual({
      name,
      hasScheme: false,
    });
    expect({ name, hasHex: hexPattern.test(src) }).toEqual({
      name,
      hasHex: false,
    });
    expect({ name, hasColorFn: colorFnPattern.test(src) }).toEqual({
      name,
      hasColorFn: false,
    });
    expect({ name, hasNumberOfLines: src.includes("numberOfLines") }).toEqual({
      name,
      hasNumberOfLines: false,
    });
    expect({ name, hasInlineSvg: src.includes("<svg") }).toEqual({
      name,
      hasInlineSvg: false,
    });
    expect({ name, hasScrollView: src.includes("ScrollView") }).toEqual({
      name,
      hasScrollView: false,
    });
  }
});

test("PtiloCloudCredentialsDialog enforces zero plaintext logging and zero disk/web storage", () => {
  const src = PtiloCloudCredentialsDialog.toString();
  expect(src).not.toContain("console.");
  expect(src).not.toContain("localStorage");
  expect(src).not.toContain("sessionStorage");
  expect(src).not.toContain("writeFile");
  expect(src).not.toContain("appendFile");
  expect(src).not.toContain("fs.");
  expect(src).toContain("secureTextEntry");
});
