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

test("all translation components enforce zero plaintext logging, storage, and hardcoded secrets", () => {
  const forbiddenApiPatterns = [
    /\bconsole\s*\./,
    /\blocalStorage\b/,
    /\bsessionStorage\b/,
    /\bindexedDB\b/,
    /\bwriteFile(?:Sync)?\b/,
    /\bappendFile(?:Sync)?\b/,
    /\bfs\s*\./,
    /\bJSON\.stringify\b/,
    /\bfetch\s*\(/,
    /\bXMLHttpRequest\b/,
  ];
  const hardcodedSecretPatterns = [
    /\bsk-[A-Za-z0-9]{16,}\b/,
    /\bBearer\s+[A-Za-z0-9._-]{16,}/,
    /\bAIza[0-9A-Za-z_-]{20,}\b/,
    /\bghp_[0-9A-Za-z]{20,}\b/,
    /\bAKIA[0-9A-Z]{16}\b/,
  ];

  for (const [name, fn] of Object.entries(ALL_EXPORTS)) {
    const src = String(fn);
    for (const pattern of forbiddenApiPatterns) {
      expect({ name, pattern: pattern.source, matched: pattern.test(src) }).toEqual({
        name,
        pattern: pattern.source,
        matched: false,
      });
    }
    for (const pattern of hardcodedSecretPatterns) {
      expect({ name, pattern: pattern.source, matched: pattern.test(src) }).toEqual({
        name,
        pattern: pattern.source,
        matched: false,
      });
    }
  }
});

test("PtiloCloudCredentialsDialog enforces masked input, zero initial secret prop, and ephemeral cleanup", () => {
  const src = PtiloCloudCredentialsDialog.toString();
  expect(src).toContain("secureTextEntry");
  expect(src).not.toContain("initialSecret");
  expect(src).not.toContain("initialKey");
  expect(src).not.toContain("defaultSecret");
  expect(src).toContain("clearEphemeralState");
  expect(src).toMatch(/clearEphemeralState\(\)[\s\S]*onCancel/);
  expect(src).toMatch(/clearEphemeralState\(\)[\s\S]*onSubmit/);
  expect(src).toMatch(/account\.set\(""\)/);
  expect(src).toMatch(/secret\.set\(""\)/);
});

test("PtiloLocalModelDialog blocks embedded credentials or tokens in endpoint URLs", () => {
  const src = PtiloLocalModelDialog.toString();
  expect(src).toContain("hasEmbeddedCredential");
  expect(src).toContain("api[_-]?key");
  expect(src).toContain("access[_-]?token");
  expect(src).toContain("password");
});
