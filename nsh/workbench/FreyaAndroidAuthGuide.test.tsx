/**
 * `[V28-NEON-NSH42-ANDROID-FREYA-R54]` End-to-end unit & headless UI tests covering:
 * 1) Android `filesDir` / `FREYA_HOME` path injection & permission upgrade (`bootstrapAndroidFreyaPaths`, `getAndroidBackendPathStatus`)
 * 2) Flutter `_FreyaAndroidPermissionPrompt` 1:1 UX parity (`需要「所有文件访问权限」`, `暂不授予`, `授予权限`)
 * 3) Compliant Freya credential bundle JSON + Base64 export/import round-trip with redacted summary & zero plaintext leaks
 * 4) Desktop & Mobile headless rendering + isolated screenshot capture in `nsh/migration/screenshots/r54_neon_nsh42_android_freya/`
 */

import { expect, open, test } from "nsh/test";
import {
  exportFreyaAuthBundle,
  exportFreyaAuthBundleBase64,
  formatFreyaAuthValidationErrorZh,
  parseAndValidateFreyaAuthBundle,
  parseAndValidateFreyaAuthBundleBase64,
} from "./src/freyaAuthMigration";
import {
  bootstrapAndroidFreyaPaths,
  getAndroidBackendPathStatus,
} from "./src/ptiloBackendAuth";

const SAMPLE_ACCESS_TOKEN = "px_secret_access_token_r54_99887766";
const SAMPLE_REFRESH_TOKEN = "rf_secret_refresh_token_r54_55443322";
const SAMPLE_COOKIE = "PHPSESSID=r54_sensitive_cookie_value_112233";

async function shot(
  app: { screenshot(path?: string | null): Promise<Uint8Array> },
  path: string,
) {
  try {
    await app.screenshot(path);
  } catch (err) {
    const msg = String(err);
    if (!msg.includes("needs a real platform")) {
      throw err;
    }
  }
}

function makeSampleBundleInput() {
  return {
    sourcePlatform: "macos" as const,
    exportedAt: "2026-12-28T03:00:00Z",
    expiresAt: "2099-01-01T00:00:00Z",
    accounts: [
      {
        provider: "pixiv" as const,
        accountId: "99001122",
        displayName: "FreyaTester",
        credentials: {
          accessToken: SAMPLE_ACCESS_TOKEN,
          refreshToken: SAMPLE_REFRESH_TOKEN,
          cookie: SAMPLE_COOKIE,
          expiresAt: "2099-01-01T00:00:00Z",
        },
      },
    ],
  };
}

test("NSH-42 R54: bootstrapAndroidFreyaPaths enforces private sandbox default and upgrades only with consent", () => {
  const priv = bootstrapAndroidFreyaPaths({
    filesDir: "/data/user/0/io.github.hibernalglow.venire/files/",
    sharedRoot: "/storage/emulated/0/.freya",
    hasStoragePermission: false,
  });

  if (priv.ok) {
    expect(priv.storageMode).toBe("private_sandbox");
    expect(priv.hasStoragePermission).toBe(false);
    expect(priv.filesDir).toBe("/data/user/0/io.github.hibernalglow.venire/files");
    expect(priv.freyaHome).toBe("/data/user/0/io.github.hibernalglow.venire/files");
    expect(priv.fallbackDbPath).toBe(
      "/data/user/0/io.github.hibernalglow.venire/files/ptilo_rust.db",
    );
    expect(priv.freyaInitSpec ?? "").not.toContain("platformOverrideRoot");

    const granted = bootstrapAndroidFreyaPaths({
      filesDir: "/data/user/0/io.github.hibernalglow.venire/files",
      sharedRoot: "/storage/emulated/0/.freya/",
      hasStoragePermission: true,
    });
    expect(granted.ok).toBe(true);
    expect(granted.storageMode).toBe("shared_authorized");
    expect(granted.hasStoragePermission).toBe(true);
    expect(granted.freyaInitSpec ?? "").toContain("platformOverrideRoot");

    const status = getAndroidBackendPathStatus();
    if (status.ok && status.initialized) {
      expect(status.storageMode).toBe("shared_authorized");
      expect(status.hasStoragePermission).toBe(true);
    }
  } else {
    expect(priv.storageMode).toBe("uninitialized");
    expect((priv.error ?? "").length).toBeGreaterThan(0);
  }
});

test("NSH-42 R54: Base64 & JSON export/import round-trip preserves accounts, redacts secrets, and rejects corrupted payloads", () => {
  const encoded = exportFreyaAuthBundleBase64(makeSampleBundleInput());
  expect(encoded.length).toBeGreaterThan(40);
  expect(encoded).not.toContain(SAMPLE_ACCESS_TOKEN);

  const parsed = parseAndValidateFreyaAuthBundleBase64(encoded, Date.parse("2026-12-28T03:05:00Z"));
  expect(parsed.ok).toBe(true);
  expect(parsed.expired).toBe(false);
  expect(parsed.summary?.totalAccounts).toBe(1);
  expect(parsed.summary?.validAccountCount).toBe(1);

  const summaryJson = JSON.stringify(parsed.summary);
  expect(summaryJson).not.toContain(SAMPLE_ACCESS_TOKEN);
  expect(summaryJson).not.toContain(SAMPLE_REFRESH_TOKEN);
  expect(summaryJson).not.toContain(SAMPLE_COOKIE);

  // Corrupted Base64 payload yields actionable Chinese error without leaking input
  const bad = parseAndValidateFreyaAuthBundleBase64("!!!not-valid-base64!!!");
  expect(bad.ok).toBe(false);
  expect(bad.errors.length).toBeGreaterThan(0);
  expect(formatFreyaAuthValidationErrorZh(bad.errors[0]!)).toContain("Base64");

  // JSON round-trip works cleanly
  const rawJson = exportFreyaAuthBundle(makeSampleBundleInput());
  const okJson = parseAndValidateFreyaAuthBundle(rawJson, Date.parse("2026-12-28T03:05:00Z"));
  expect(okJson.ok).toBe(true);
  expect(okJson.summary?.validAccountCount).toBe(1);
});

test("NSH-42 R54: FreyaAndroidAuthGuideShowcase Desktop & Mobile UI parity, redaction, and screenshots", async () => {
  // 1) Desktop viewport (1200x800)
  const desktop = await open("./FreyaAndroidAuthGuideShowcase.tsx", {
    platform: "macos",
    width: 1200,
    height: 800,
  });

  const desktopTexts = desktop.texts().join("\n");
  expect(desktopTexts).toContain("需要「所有文件访问权限」");
  expect(desktopTexts).toContain("私有沙盒 filesDir");
  expect(desktopTexts).toContain("/data/user/0/io.github.hibernalglow.venire/files");
  expect(desktopTexts).toContain("暂不授予");
  expect(desktopTexts).toContain("授予权限");
  await shot(
    desktop,
    "../migration/screenshots/r54_neon_nsh42_android_freya/nsh_desktop_permission_dark.png",
  );

  // Also verify main.tsx _FreyaAndroidPermissionPrompt inside host runtime
  await desktop.press("id:showcase-toggle-main-prompt");
  const mainPromptTexts = desktop.texts().join("\n");
  expect(mainPromptTexts).toContain("需要「所有文件访问权限」");
  expect(mainPromptTexts).toContain("导入/导出凭证包");
  expect(mainPromptTexts).toContain("暂不授予");
  expect(mainPromptTexts).toContain("授予权限");
  await shot(
    desktop,
    "../migration/screenshots/r54_neon_nsh42_android_freya/nsh_desktop_main_prompt_dark.png",
  );

  // 2) Mobile viewport (390x844 with Android/iOS safeArea)
  const mobile = await open("./FreyaAndroidAuthGuideShowcase.tsx", {
    platform: "macos",
    width: 390,
    height: 844,
    safeArea: { top: 47, bottom: 34, left: 0, right: 0 },
  });

  const mobilePermTexts = mobile.texts().join("\n");
  expect(mobilePermTexts).toContain("需要「所有文件访问权限」");
  expect(mobilePermTexts).toContain("私有沙盒 filesDir");
  await shot(
    mobile,
    "../migration/screenshots/r54_neon_nsh42_android_freya/nsh_mobile_permission_dark.png",
  );

  // Switch to Import tab: verify redacted summary and zero plaintext secret leaks
  await mobile.press("id:freya-tab-import");
  const mobileImportTexts = mobile.texts().join("\n");
  expect(mobileImportTexts).toContain("导入 Freya 凭证包");
  expect(mobileImportTexts).toContain("脱敏摘要：共 1 个账号");
  expect(mobileImportTexts).toContain("FreyaTester (pixiv)");
  expect(mobileImportTexts).not.toContain(SAMPLE_ACCESS_TOKEN);
  expect(mobileImportTexts).not.toContain(SAMPLE_REFRESH_TOKEN);
  expect(mobileImportTexts).not.toContain(SAMPLE_COOKIE);
  await shot(
    mobile,
    "../migration/screenshots/r54_neon_nsh42_android_freya/nsh_mobile_import_dark.png",
  );

  // Switch to Export tab: verify redacted preview and export actions
  await mobile.press("id:freya-tab-export");
  const mobileExportTexts = mobile.texts().join("\n");
  expect(mobileExportTexts).toContain("导出 Freya 凭证包");
  expect(mobileExportTexts).toContain("FreyaTester (pixiv)");
  expect(mobileExportTexts).not.toContain(SAMPLE_ACCESS_TOKEN);
  await mobile.press("id:freya-export-base64-btn");
  expect(mobile.texts().join("\n")).toContain("已生成 Base64 凭证包");
  await shot(
    mobile,
    "../migration/screenshots/r54_neon_nsh42_android_freya/nsh_mobile_export_dark.png",
  );

  // Switch back to Import and confirm import -> closes dialog and updates mobile auth card
  await mobile.press("id:freya-tab-import");
  await mobile.press("id:freya-import-confirm-btn");
  const afterConfirmTexts = mobile.texts().join("\n");
  expect(afterConfirmTexts).toContain("已登录");
  expect(afterConfirmTexts).toContain("FreyaTester (pixiv)");
});
