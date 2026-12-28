/**
 * Independent Showcase for `NSH-42` Android Freya Permission Prompt & Login State
 * Import/Export Guide (`V28-NEON-NSH42-ANDROID-FREYA-R54`).
 */

import { signal, View } from "nsh";
import { VenireExpressiveThemeProvider } from "../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  FreyaAndroidAuthGuideDialog,
  type FreyaAndroidGuideTab,
  type FreyaImportValidationOutcome,
} from "../packages/venire-ui/src/components/settings/FreyaAndroidAuthGuideDialog";
import { PtiloSettingsMobileAuthCard } from "../packages/venire-ui/src/components/settings/PtiloSettingsMobileAuthCard";
import {
  formatFreyaAuthRedactedLogLine,
  formatFreyaAuthValidationErrorZh,
  parseAndValidateFreyaAuthBundle,
  parseAndValidateFreyaAuthBundleBase64,
} from "./src/freyaAuthMigration";

export interface FreyaAndroidAuthGuideShowcaseProps {
  readonly initialTab?: FreyaAndroidGuideTab;
  readonly appearance?: "dark" | "light";
  readonly hasStoragePermission?: boolean;
  readonly initialImportPayload?: string;
}

export function validateFreyaBundleInput(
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

export default function FreyaAndroidAuthGuideShowcase(
  props: FreyaAndroidAuthGuideShowcaseProps = {},
) {
  const visible = signal(true);
  const hasPermission = signal(props.hasStoragePermission ?? false);

  return (
    <VenireExpressiveThemeProvider appearanceOverride={props.appearance ?? "dark"}>
      <View class="w-full h-full p-[16px]">
        <PtiloSettingsMobileAuthCard
          status={() => "unauthenticated"}
          isAndroid={() => true}
          onPrimaryAction={() => visible.set(true)}
          onImportCredentials={() => visible.set(true)}
        />
        <FreyaAndroidAuthGuideDialog
          visible={visible}
          initialTab={props.initialTab ?? "permission"}
          hasStoragePermission={hasPermission}
          freyaRoot={() => "/storage/emulated/0/.freya"}
          filesDir={() => "/data/user/0/io.github.hibernalglow.venire/files"}
          initialImportPayload={props.initialImportPayload}
          onValidateImportPayload={(raw, fmt) => validateFreyaBundleInput(raw, fmt)}
          exportAccountsPreview={() => [
            {
              provider: "pixiv",
              accountId: "99001122",
              displayName: "FreyaTester",
              accessTokenMask: "px***89 (len:34)",
              refreshTokenMask: "rf***12 (len:32)",
              cookieMask: null,
              apiKeyMask: null,
              expiresAt: "2099-01-01T00:00:00Z",
              isExpired: false,
            },
          ]}
          onGrantPermission={() => hasPermission.set(true)}
          onSkipPermission={() => hasPermission.set(false)}
          onDismiss={() => visible.set(false)}
        />
      </View>
    </VenireExpressiveThemeProvider>
  );
}
