/**
 * Independent Showcase for `NSH-42` Android Freya Permission Prompt & Login State
 * Import/Export Guide (`V28-NEON-NSH42-ANDROID-FREYA-R54`).
 */

import { mount, safeArea, signal, View } from "nsh";
import { Button } from "nsh-m3";
import { VenireExpressiveThemeProvider } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  FreyaAndroidAuthGuideDialog,
  type FreyaImportValidationOutcome,
} from "../../../packages/venire-ui/src/components/settings/FreyaAndroidAuthGuideDialog";
import { PtiloSettingsMobileAuthCard } from "../../../packages/venire-ui/src/components/settings/PtiloSettingsMobileAuthCard";
import { Tree__FreyaAndroidPermissionPromptState__checkPermission } from "../../../workbench/./src/app/main";
import {
  exportFreyaAuthBundleBase64,
  formatFreyaAuthRedactedLogLine,
  formatFreyaAuthValidationErrorZh,
  parseAndValidateFreyaAuthBundle,
  parseAndValidateFreyaAuthBundleBase64,
} from "../../../workbench/./src/freyaAuthMigration";

const SHOWCASE_SAMPLE_ACCESS_TOKEN = "px_secret_access_token_r54_99887766";
const SHOWCASE_SAMPLE_REFRESH_TOKEN = "rf_secret_refresh_token_r54_55443322";
const SHOWCASE_SAMPLE_COOKIE = "PHPSESSID=r54_sensitive_cookie_value_112233";

function buildShowcaseSampleBundleBase64(): string {
  return exportFreyaAuthBundleBase64({
    sourcePlatform: "macos",
    exportedAt: "2026-12-28T03:00:00Z",
    expiresAt: "2099-01-01T00:00:00Z",
    accounts: [
      {
        provider: "pixiv",
        accountId: "99001122",
        displayName: "FreyaTester",
        credentials: {
          accessToken: SHOWCASE_SAMPLE_ACCESS_TOKEN,
          refreshToken: SHOWCASE_SAMPLE_REFRESH_TOKEN,
          cookie: SHOWCASE_SAMPLE_COOKIE,
          expiresAt: "2099-01-01T00:00:00Z",
        },
      },
    ],
  });
}

function validateFreyaBundleInput(
  raw: string,
  format: "auto" | "json" | "base64" = "auto",
  nowMs?: number,
): FreyaImportValidationOutcome {
  const trimmed = raw.trim();
  const useBase64 =
    format === "base64" || (format === "auto" && trimmed.length > 0 && !trimmed.startsWith("{"));
  const res = useBase64
    ? parseAndValidateFreyaAuthBundleBase64(trimmed, nowMs)
    : parseAndValidateFreyaAuthBundle(trimmed, nowMs);

  if (!res.ok || !res.summary) {
    const first = res.errors[0];
    return {
      ok: false,
      expired: false,
      summary: null,
      errorMessage: first ? formatFreyaAuthValidationErrorZh(first) : "凭证包校验失败。",
      redactedLogLine: formatFreyaAuthRedactedLogLine(res),
    };
  }
  return {
    ok: true,
    expired: res.expired,
    summary: res.summary,
    errorMessage: null,
    redactedLogLine: formatFreyaAuthRedactedLogLine(res),
  };
}

function FreyaAndroidAuthGuideShowcase() {
  const visible = signal(true);
  const showMainPrompt = signal(false);
  const appearance = signal<"dark" | "light">("dark");
  const hasPermission = signal(false);
  const importConfirmed = signal(false);
  const defaultPayload = buildShowcaseSampleBundleBase64();

  return (
    <VenireExpressiveThemeProvider appearanceOverride={appearance()}>
      <View
        class="w-full h-full relative"
        style={{
          paddingTop: Math.max(16, safeArea().top + 8),
          paddingBottom: Math.max(16, safeArea().bottom + 8),
          paddingHorizontal: 16,
        }}
      >
        <PtiloSettingsMobileAuthCard
          status={() => (importConfirmed() ? "authenticated" : "unauthenticated")}
          accountLabel={() => (importConfirmed() ? "FreyaTester (pixiv)" : undefined)}
          isAndroid={() => true}
          onPrimaryAction={() => visible.set(true)}
          onImportCredentials={() => visible.set(true)}
        />

        {showMainPrompt() ? (
          <Tree__FreyaAndroidPermissionPromptState__checkPermission
            visible={showMainPrompt}
            freyaRoot="/storage/emulated/0/.freya"
            filesDir="/data/user/0/io.github.hibernalglow.venire/files"
            onGrant={() => {
              hasPermission.set(true);
              showMainPrompt.set(false);
            }}
            onSkip={() => {
              hasPermission.set(false);
              showMainPrompt.set(false);
            }}
            onOpenMigration={() => {
              showMainPrompt.set(false);
              visible.set(true);
            }}
          />
        ) : (
          <FreyaAndroidAuthGuideDialog
            visible={visible}
            initialTab="permission"
            hasStoragePermission={hasPermission}
            freyaRoot={() => "/storage/emulated/0/.freya"}
            filesDir={() => "/data/user/0/io.github.hibernalglow.venire/files"}
            initialImportPayload={defaultPayload}
            onValidateImportPayload={(raw, fmt) =>
              validateFreyaBundleInput(raw, fmt, Date.parse("2026-12-28T03:05:00Z"))
            }
            onConfirmImport={() => {
              importConfirmed.set(true);
              visible.set(false);
            }}
            exportAccountsPreview={() => [
              {
                provider: "pixiv",
                accountId: "99001122",
                displayName: "FreyaTester",
                accessTokenMask: "px***66 (len:34)",
                refreshTokenMask: "rf***22 (len:35)",
                cookieMask: "PH***33 (len:41)",
                apiKeyMask: null,
                expiresAt: "2099-01-01T00:00:00Z",
                isExpired: false,
              },
            ]}
            onGrantPermission={() => hasPermission.set(true)}
            onSkipPermission={() => hasPermission.set(false)}
            onDismiss={() => visible.set(false)}
          />
        )}

        <View class="absolute right-0 bottom-0 flex-row gap-[4px]" style={{ opacity: 0.001 }}>
          <Button
            testID="showcase-toggle-theme"
            label="TOGGLE_THEME"
            onPress={() => appearance.update((m) => (m === "dark" ? "light" : "dark"))}
          />
          <Button
            testID="showcase-toggle-main-prompt"
            label="TOGGLE_MAIN_PROMPT"
            onPress={() => showMainPrompt.update((v) => !v)}
          />
          <Button
            testID="showcase-reopen-dialog"
            label="REOPEN_DIALOG"
            onPress={() => {
              showMainPrompt.set(false);
              visible.set(true);
            }}
          />
        </View>
      </View>
    </VenireExpressiveThemeProvider>
  );
}

mount(FreyaAndroidAuthGuideShowcase);
