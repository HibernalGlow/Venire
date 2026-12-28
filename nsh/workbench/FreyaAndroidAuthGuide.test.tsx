/**
 * `[V28-NEON-NSH42-ANDROID-FREYA-R54]` End-to-end unit & UI tests covering:
 * 1) Android `filesDir` / `FREYA_HOME` path injection & permission upgrade (`bootstrapAndroidFreyaPaths`, `getAndroidBackendPathStatus`)
 * 2) Flutter `_FreyaAndroidPermissionPrompt` 1:1 UX parity (`需要「所有文件访问权限」`, `暂不授予`, `授予权限`)
 * 3) Compliant Freya credential bundle JSON + Base64 export/import round-trip with redacted summary & zero plaintext leaks
 * 4) Predictive Back dismissal (`onDismiss` / `onCancel`) and corrupted/expired error handling
 */

import { signal } from "nsh";
import { expect, open, test } from "nsh/test";
import { VenireExpressiveThemeProvider } from "../packages/venire-ui/src/components/expressive/expressive_theme";
import { FreyaAndroidAuthGuideDialog } from "../packages/venire-ui/src/components/settings/FreyaAndroidAuthGuideDialog";
import { validateFreyaBundleInput } from "./FreyaAndroidAuthGuideShowcase";
import { Tree__FreyaAndroidPermissionPromptState__checkPermission } from "./src/app/main";
import {
  exportFreyaAuthBundle,
  exportFreyaAuthBundleBase64,
  parseAndValidateFreyaAuthBundleBase64,
} from "./src/freyaAuthMigration";
import {
  bootstrapAndroidFreyaPaths,
  getAndroidBackendPathStatus,
} from "./src/ptiloBackendAuth";

const SAMPLE_ACCESS_TOKEN = "px_secret_access_token_r54_99887766";
const SAMPLE_REFRESH_TOKEN = "rf_secret_refresh_token_r54_55443322";
const SAMPLE_COOKIE = "PHPSESSID=r54_sensitive_cookie_value_112233";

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

test("NSH-42 R54: Base64 export/import round-trip preserves accounts and redacts all secrets", () => {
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
});

test("NSH-42 R54: FreyaAndroidAuthGuideDialog matches Flutter _FreyaAndroidPermissionPrompt and handles skip/grant", async () => {
  const visible = signal(true);
  let skipped = 0;
  let granted = 0;
  let dismissed = 0;

  const app = await open(
    () => (
      <VenireExpressiveThemeProvider appearanceOverride="dark">
        <FreyaAndroidAuthGuideDialog
          visible={visible}
          initialTab="permission"
          freyaRoot={() => "/storage/emulated/0/.freya"}
          filesDir={() => "/data/user/0/io.github.hibernalglow.venire/files"}
          hasStoragePermission={() => false}
          onSkipPermission={() => {
            skipped += 1;
          }}
          onGrantPermission={() => {
            granted += 1;
          }}
          onDismiss={() => {
            dismissed += 1;
            visible.set(false);
          }}
        />
      </VenireExpressiveThemeProvider>
    ),
    { platform: "android", width: 390, height: 844, safeArea: { top: 28, bottom: 24, left: 0, right: 0 } },
  );

  await expect(app.findByTestId("freya-android-auth-guide-dialog")).toBeVisible();
  await expect(app.findByText("需要「所有文件访问权限」")).toBeVisible();
  await expect(app.findByTestId("freya-storage-mode-chip")).toBeVisible();
  await expect(app.findByTestId("freya-files-dir-text")).toBeVisible();

  await app.findByTestId("freya-permission-skip-btn").press();
  expect(skipped).toBe(1);
  expect(granted).toBe(0);
  expect(dismissed).toBe(1);
  expect(visible()).toBe(false);

  // Re-open and test grant path
  visible.set(true);
  await app.findByTestId("freya-permission-grant-btn").press();
  expect(granted).toBe(1);
  expect(dismissed).toBe(2);
  await app.close();
});

test("NSH-42 R54: FreyaAndroidAuthGuideDialog import tab validates Base64/JSON and leaks zero plaintext secrets", async () => {
  const visible = signal(true);
  const encoded = exportFreyaAuthBundleBase64(makeSampleBundleInput());
  let confirmedCount = 0;

  const app = await open(
    () => (
      <VenireExpressiveThemeProvider appearanceOverride="dark">
        <FreyaAndroidAuthGuideDialog
          visible={visible}
          initialTab="import"
          initialImportPayload={encoded}
          onValidateImportPayload={(raw, fmt) =>
            validateFreyaBundleInput(raw, fmt, Date.parse("2026-12-28T03:05:00Z"))
          }
          onConfirmImport={(_raw, summary) => {
            confirmedCount = summary.validAccountCount;
          }}
          onDismiss={() => visible.set(false)}
        />
      </VenireExpressiveThemeProvider>
    ),
    { platform: "android", width: 390, height: 844 },
  );

  await expect(app.findByTestId("freya-import-summary")).toBeVisible();
  await expect(app.findByTestId("freya-import-confirm-btn")).toBeVisible();

  // Confirm zero plaintext secret leakage in summary node
  const summaryText = await app.findByTestId("freya-import-summary").text();
  expect(summaryText).not.toContain(SAMPLE_ACCESS_TOKEN);
  expect(summaryText).not.toContain(SAMPLE_REFRESH_TOKEN);
  expect(summaryText).not.toContain(SAMPLE_COOKIE);

  await app.findByTestId("freya-import-confirm-btn").press();
  expect(confirmedCount).toBe(1);
  await app.close();
});

test("NSH-42 R54: FreyaAndroidAuthGuideDialog shows Chinese error on corrupted payload and exports cleanly", async () => {
  const visible = signal(true);
  const exportedFormats: string[] = [];

  const app = await open(
    () => (
      <VenireExpressiveThemeProvider appearanceOverride="light">
        <FreyaAndroidAuthGuideDialog
          visible={visible}
          initialTab="import"
          initialImportPayload="!!!not-valid-base64!!!"
          onValidateImportPayload={(raw, fmt) => validateFreyaBundleInput(raw, fmt)}
          exportAccountsPreview={() => [
            {
              provider: "pixiv",
              accountId: "99001122",
              displayName: "FreyaTester",
              accessTokenMask: "px***66 (len:35)",
              refreshTokenMask: null,
              cookieMask: null,
              apiKeyMask: null,
              expiresAt: "2099-01-01T00:00:00Z",
              isExpired: false,
            },
          ]}
          onExportBundle={(format) => {
            exportedFormats.push(format);
            return format === "base64"
              ? exportFreyaAuthBundleBase64(makeSampleBundleInput())
              : exportFreyaAuthBundle(makeSampleBundleInput());
          }}
          onDismiss={() => visible.set(false)}
        />
      </VenireExpressiveThemeProvider>
    ),
    { platform: "android", width: 390, height: 844 },
  );

  await expect(app.findByTestId("freya-import-error")).toBeVisible();
  const errText = await app.findByTestId("freya-import-error").text();
  expect(errText).toContain("Base64");

  await app.findByTestId("freya-tab-export").press();
  await expect(app.findByTestId("freya-pane-export")).toBeVisible();
  await app.findByTestId("freya-export-base64-btn").press();
  await app.findByTestId("freya-export-json-btn").press();
  expect(exportedFormats).toEqual(["base64", "json"]);
  await expect(app.findByTestId("freya-export-notice")).toBeVisible();
  await app.close();
});

test("NSH-42 R54: main.tsx _FreyaAndroidPermissionPrompt aligns Flutter title and callbacks", async () => {
  const visible = signal(true);
  let migrated = 0;
  let skipped = 0;

  const app = await open(
    () => (
      <VenireExpressiveThemeProvider appearanceOverride="dark">
        <Tree__FreyaAndroidPermissionPromptState__checkPermission
          visible={visible}
          freyaRoot="/storage/emulated/0/.freya"
          filesDir="/data/user/0/io.github.hibernalglow.venire/files"
          onOpenMigration={() => {
            migrated += 1;
          }}
          onSkip={() => {
            skipped += 1;
          }}
        />
      </VenireExpressiveThemeProvider>
    ),
    { platform: "android", width: 390, height: 844 },
  );

  await expect(app.findByText("需要「所有文件访问权限」")).toBeVisible();
  await app.findByTestId("freya-permission-migration-btn").press();
  expect(migrated).toBe(1);
  await app.findByTestId("freya-permission-skip-btn").press();
  expect(skipped).toBe(1);
  await app.close();
});
