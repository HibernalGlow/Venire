/**
 * Compliant Android Freya Permission Prompt & Login State Import/Export Guide (`NSH-42`).
 *
 * Mirrors Flutter `_FreyaAndroidPermissionPrompt` (`vendor/ptilo/flutter/lib/main.dart`)
 * and adds safe, sandbox-compliant Freya credential bundle import/export UX:
 * - Never bypasses Android sandbox permissions or reads other apps' private directories.
 * - Defaults to app-private `filesDir` / `FREYA_HOME` when shared storage is not granted.
 * - Displays only redacted credential masks (`redactSecret`); never renders plaintext tokens/cookies.
 * - Strictly reuses `nsh-m3@0.3.3` (`Card`, `Button`, `Chip`, `Divider`, `Icon`) and
 *   `useVenireExpressiveTheme()` dynamic semantic tokens (0 hardcoded hex, 0 inline `<svg>`).
 * - Supports Android Predictive Back via `onDismiss` / `onCancel` / `onBackPress`.
 */

import { Scroll, signal, Text, View, type Accessor } from "nsh";
import { Button, Card, Chip, Divider, Icon, TextField } from "nsh-m3";
import { FOLDER_OPEN, WARNING } from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { VenireGlyph } from "../icons/VenireGlyph";
import { withAlpha } from "./settings_tokens";

export type FreyaAndroidGuideTab = "permission" | "import" | "export";

export interface FreyaRedactedAccountPreview {
  readonly provider: string;
  readonly accountId: string;
  readonly displayName: string;
  readonly accessTokenMask: string | null;
  readonly refreshTokenMask: string | null;
  readonly cookieMask: string | null;
  readonly apiKeyMask: string | null;
  readonly expiresAt: string | null;
  readonly isExpired: boolean;
}

export interface FreyaBundlePreviewSummary {
  readonly sourcePlatform: string;
  readonly exportedAt: string;
  readonly bundleExpired: boolean;
  readonly totalAccounts: number;
  readonly validAccountCount: number;
  readonly expiredAccountCount: number;
  readonly accounts: readonly FreyaRedactedAccountPreview[];
}

export interface FreyaImportValidationOutcome {
  readonly ok: boolean;
  readonly expired: boolean;
  readonly summary: FreyaBundlePreviewSummary | null;
  readonly errorMessage: string | null;
  readonly redactedLogLine?: string;
}

export interface FreyaAndroidAuthGuideDialogProps {
  /** Whether the dialog/sheet is currently visible. */
  readonly visible: Accessor<boolean>;
  /** Initial active tab: `"permission"` (Flutter parity), `"import"`, or `"export"`. */
  readonly initialTab?: FreyaAndroidGuideTab;
  /** Shared Freya root path (Flutter default: `/storage/emulated/0/.freya`). */
  readonly freyaRoot?: () => string;
  /** App-private Android `filesDir` / `FREYA_HOME` path. */
  readonly filesDir?: () => string;
  /** Whether user has granted shared storage permission. */
  readonly hasStoragePermission?: () => boolean;
  /** Optional initial raw bundle text (JSON or Base64) for import validation. */
  readonly initialImportPayload?: string;
  /** Validator callback (delegated to `freyaAuthMigration.ts` so UI stays pure). */
  readonly onValidateImportPayload?: (
    raw: string,
    format: "auto" | "json" | "base64",
  ) => FreyaImportValidationOutcome;
  /** Redacted preview of locally signed-in accounts available for export. */
  readonly exportAccountsPreview?: () => readonly FreyaRedactedAccountPreview[];
  /** Invoked when user chooses `"授予权限"` (triggers OS permission flow). */
  readonly onGrantPermission?: () => void;
  /** Invoked when user chooses `"暂不授予"` (stays in private `filesDir` sandbox). */
  readonly onSkipPermission?: () => void;
  /** Invoked when user confirms importing a validated credential bundle. */
  readonly onConfirmImport?: (rawPayload: string, summary: FreyaBundlePreviewSummary) => void;
  /** Invoked when user triggers exporting a JSON or Base64 credential bundle. */
  readonly onExportBundle?: (format: "json" | "base64") => string | void;
  /** Predictive Back / dismissal callback. */
  readonly onDismiss?: () => void;
  /** Predictive Back / cancel callback. */
  readonly onCancel?: () => void;
  /** Optional testID override. */
  readonly testID?: string;
}

export function resolveFreyaStorageChipMeta(hasPermission: boolean): {
  readonly label: string;
  readonly detail: string;
} {
  if (hasPermission) {
    return {
      label: "已授权共享目录",
      detail: "已获用户授权，可读写共享 Freya 目录与私有沙盒回退库",
    };
  }
  return {
    label: "私有沙盒 filesDir",
    detail: "未授予共享存储权限，数据安全落入应用私有 filesDir，绝不绕过 Android 沙盒",
  };
}

export function FreyaAndroidAuthGuideDialog(props: FreyaAndroidAuthGuideDialogProps) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;

  const activeTab = signal<FreyaAndroidGuideTab>(props.initialTab ?? "permission");
  const importText = signal<string>(props.initialImportPayload ?? "");
  const importFormat = signal<"auto" | "json" | "base64">("auto");
  const validationOutcome = signal<FreyaImportValidationOutcome | null>(
    props.initialImportPayload && props.onValidateImportPayload
      ? props.onValidateImportPayload(props.initialImportPayload, "auto")
      : null,
  );
  const exportNotice = signal<string | null>(null);

  const freyaRoot = () => props.freyaRoot?.().trim() || "/storage/emulated/0/.freya";
  const filesDir = () =>
    props.filesDir?.().trim() || "/data/user/0/io.github.hibernalglow.venire/files";
  const hasPermission = () => props.hasStoragePermission?.() ?? false;
  const storageMeta = () => resolveFreyaStorageChipMeta(hasPermission());
  const exportAccounts = () => props.exportAccountsPreview?.() ?? [];

  const handleValidate = () => {
    if (!props.onValidateImportPayload) return;
    const outcome = props.onValidateImportPayload(importText(), importFormat());
    validationOutcome.set(outcome);
  };

  const handleConfirmImport = () => {
    const outcome = validationOutcome();
    if (!outcome || !outcome.ok || !outcome.summary) return;
    props.onConfirmImport?.(importText(), outcome.summary);
  };

  const handleExport = (format: "json" | "base64") => {
    props.onExportBundle?.(format);
    exportNotice.set(
      format === "base64"
        ? "已生成 Base64 凭证包（请妥善保管，勿公开分享）"
        : "已生成 JSON 凭证包（请妥善保管，勿公开分享）",
    );
  };

  const handleSkip = () => {
    props.onSkipPermission?.();
    props.onCancel?.();
    props.onDismiss?.();
  };

  const handleGrant = () => {
    props.onGrantPermission?.();
    props.onDismiss?.();
  };

  const handleClose = () => {
    props.onCancel?.();
    props.onDismiss?.();
  };

  const formatAccountMasks = (acc: FreyaRedactedAccountPreview): string => {
    const parts: string[] = [];
    if (acc.accessTokenMask) parts.push(`Token ${acc.accessTokenMask}`);
    if (acc.refreshTokenMask) parts.push(`Refresh ${acc.refreshTokenMask}`);
    if (acc.cookieMask) parts.push(`Cookie ${acc.cookieMask}`);
    if (acc.apiKeyMask) parts.push(`Key ${acc.apiKeyMask}`);
    return parts.join(" · ") || "无凭证掩码";
  };

  return (
    <>
      {props.visible() ? (
        <View
          testID={props.testID ?? "freya-android-auth-guide-dialog"}
          accessibilityLabel="Android Freya 权限与登录态迁移引导弹窗"
          class="absolute inset-0 items-center justify-center p-[20px]"
          style={{ backgroundColor: withAlpha(c().surface, 0.72) }}
        >
          <Card
            variant="elevated"
            radius={28}
            containerColor="surfaceContainerHigh"
            style={{ width: "100%", maxWidth: 460 }}
          >
            <View class="p-[22px] gap-[14px]">
              {/* Header: matches Flutter VenireDialogShell icon + title */}
              <View class="flex-row flex-wrap items-center justify-between gap-[10px]">
                <View
                  class="flex-row items-center gap-[10px] flex-1"
                  style={{ minWidth: 0, flexShrink: 1 }}
                >
                  <View
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 18,
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: withAlpha(c().primary, 0.14),
                    }}
                  >
                    <Icon source={FOLDER_OPEN} size={20} color="primary" />
                  </View>
                  <View class="flex-1 gap-[2px]" style={{ minWidth: 0, flexShrink: 1 }}>
                    <Text
                      testID="freya-guide-title"
                      style={{
                        fontSize: 16.5,
                        fontWeight: "800",
                        color: c().onSurface,
                        flexShrink: 1,
                      }}
                    >
                      {activeTab() === "permission"
                        ? "需要「所有文件访问权限」"
                        : activeTab() === "import"
                          ? "导入 Freya 凭证包"
                          : "导出 Freya 凭证包"}
                    </Text>
                    <Text
                      style={{
                        fontSize: 11.5,
                        color: c().onSurfaceVariant,
                        flexShrink: 1,
                      }}
                    >
                      {storageMeta().detail}
                    </Text>
                  </View>
                </View>
                <Chip
                  testID="freya-storage-mode-chip"
                  variant="assist"
                  label={storageMeta().label}
                  accessibilityLabel={`存储模式：${storageMeta().label}`}
                  accessibilityState={{ selected: hasPermission() }}
                  selected={hasPermission()}
                />
              </View>

              {/* Mode switcher */}
              <View class="flex-row flex-wrap items-center gap-[6px]">
                <Chip
                  testID="freya-tab-permission"
                  variant="filter"
                  label="目录授权"
                  accessibilityLabel="切换到目录授权"
                  accessibilityState={{ selected: activeTab() === "permission" }}
                  selected={activeTab() === "permission"}
                  onPress={() => activeTab.set("permission")}
                />
                <Chip
                  testID="freya-tab-import"
                  variant="filter"
                  label="导入凭证包"
                  accessibilityLabel="切换到导入凭证包"
                  accessibilityState={{ selected: activeTab() === "import" }}
                  selected={activeTab() === "import"}
                  onPress={() => activeTab.set("import")}
                />
                <Chip
                  testID="freya-tab-export"
                  variant="filter"
                  label="导出凭证包"
                  accessibilityLabel="切换到导出凭证包"
                  accessibilityState={{ selected: activeTab() === "export" }}
                  selected={activeTab() === "export"}
                  onPress={() => activeTab.set("export")}
                />
              </View>

              <Divider />

              {/* Tab 1: Flutter _FreyaAndroidPermissionPrompt 1:1 parity */}
              {activeTab() === "permission" ? (
                <View testID="freya-pane-permission" class="gap-[12px]">
                  <Text
                    style={{
                      fontSize: 13,
                      lineHeight: 19,
                      color: c().onSurfaceVariant,
                      flexShrink: 1,
                    }}
                  >
                    {`Ptilo 需要所有文件访问权限以读写 ${freyaRoot()} 共享目录，从而与 Rossi / Venire 互通书架、配置与数据库。`}
                  </Text>
                  <View
                    style={{
                      padding: 12,
                      borderRadius: 16,
                      rowGap: 6,
                      backgroundColor: withAlpha(c().surfaceContainerHighest, 0.68),
                      borderWidth: 1,
                      borderColor: withAlpha(c().outlineVariant, 0.32),
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 11.5,
                        fontWeight: "700",
                        color: c().onSurface,
                        flexShrink: 1,
                      }}
                    >
                      当前应用私有数据目录（FREYA_HOME / filesDir）
                    </Text>
                    <Text
                      testID="freya-files-dir-text"
                      style={{
                        fontSize: 11.5,
                        color: c().onSurfaceVariant,
                        flexShrink: 1,
                      }}
                    >
                      {filesDir()}
                    </Text>
                    <Text
                      style={{
                        fontSize: 11,
                        color: c().onSurfaceVariant,
                        flexShrink: 1,
                      }}
                    >
                      {`共享目录目标：${freyaRoot()}（仅在用户授权后启用）`}
                    </Text>
                  </View>
                  <View class="flex-row flex-wrap items-center justify-end gap-[8px] pt-[4px]">
                    <Button
                      testID="freya-open-import-btn"
                      variant="tonal"
                      size="small"
                      label="改用凭证包迁移"
                      accessibilityLabel="改用凭证包迁移"
                      onPress={() => activeTab.set("import")}
                    />
                    <Button
                      testID="freya-permission-skip-btn"
                      variant="text"
                      size="small"
                      label="暂不授予"
                      accessibilityLabel="暂不授予共享存储权限"
                      onPress={handleSkip}
                    />
                    <Button
                      testID="freya-permission-grant-btn"
                      variant="filled"
                      size="small"
                      label="授予权限"
                      accessibilityLabel="授予所有文件访问权限"
                      onPress={handleGrant}
                    />
                  </View>
                </View>
              ) : null}

              {/* Tab 2: Compliant JSON / Base64 Credential Bundle Import */}
              {activeTab() === "import" ? (
                <View testID="freya-pane-import" class="gap-[10px]">
                  <Text
                    style={{
                      fontSize: 12,
                      lineHeight: 17,
                      color: c().onSurfaceVariant,
                      flexShrink: 1,
                    }}
                  >
                    粘贴来自桌面端或 SAF 导出的 freya.auth.bundle（JSON 或 Base64），校验通过后仅展示脱敏摘要并写入本应用私有目录。
                  </Text>
                  <View class="flex-row flex-wrap items-center gap-[6px]">
                    <Chip
                      testID="freya-format-auto"
                      variant="filter"
                      label="自动识别"
                      accessibilityLabel="自动识别凭证包格式"
                      accessibilityState={{ selected: importFormat() === "auto" }}
                      selected={importFormat() === "auto"}
                      onPress={() => importFormat.set("auto")}
                    />
                    <Chip
                      testID="freya-format-json"
                      variant="filter"
                      label="JSON"
                      accessibilityLabel="使用 JSON 格式"
                      accessibilityState={{ selected: importFormat() === "json" }}
                      selected={importFormat() === "json"}
                      onPress={() => importFormat.set("json")}
                    />
                    <Chip
                      testID="freya-format-base64"
                      variant="filter"
                      label="Base64"
                      accessibilityLabel="使用 Base64 格式"
                      accessibilityState={{ selected: importFormat() === "base64" }}
                      selected={importFormat() === "base64"}
                      onPress={() => importFormat.set("base64")}
                    />
                  </View>
                  <TextField
                    testID="freya-import-input"
                    variant="outlined"
                    value={importText()}
                    placeholder="粘贴 JSON 或 Base64 凭证包内容…"
                    accessibilityLabel="粘贴 JSON 或 Base64 凭证包内容"
                    onChange={(e) => importText.set(e.value)}
                  />

                  {/* Error feedback */}
                  {validationOutcome() && !validationOutcome()!.ok ? (
                    <View
                      testID="freya-import-error"
                      class="flex-row items-center gap-[8px]"
                      style={{
                        padding: 10,
                        borderRadius: 14,
                        backgroundColor: withAlpha(c().error, 0.14),
                      }}
                    >
                      <Icon source={WARNING} size={16} color="error" />
                      <Text
                        style={{
                          fontSize: 12,
                          color: c().error,
                          flex: 1,
                          flexShrink: 1,
                        }}
                      >
                        {validationOutcome()!.errorMessage ?? "凭证包校验失败"}
                      </Text>
                    </View>
                  ) : null}

                  {/* Redacted summary preview (zero plaintext tokens/cookies) */}
                  {validationOutcome()?.ok && validationOutcome()?.summary ? (
                    <View
                      testID="freya-import-summary"
                      style={{
                        padding: 12,
                        borderRadius: 16,
                        rowGap: 6,
                        backgroundColor: withAlpha(c().surfaceContainerHighest, 0.65),
                        borderWidth: 1,
                        borderColor: withAlpha(
                          validationOutcome()!.expired ? c().error : c().primary,
                          0.36,
                        ),
                      }}
                    >
                      <View class="flex-row flex-wrap items-center justify-between gap-[8px]">
                        <Text
                          style={{
                            fontSize: 12.5,
                            fontWeight: "700",
                            color: c().onSurface,
                            flexShrink: 1,
                          }}
                        >
                          {`脱敏摘要：共 ${validationOutcome()!.summary!.totalAccounts} 个账号（有效 ${validationOutcome()!.summary!.validAccountCount} / 过期 ${validationOutcome()!.summary!.expiredAccountCount}）`}
                        </Text>
                        <Chip
                          testID="freya-import-expiry-chip"
                          variant="assist"
                          label={validationOutcome()!.expired ? "已过期" : "可导入"}
                          accessibilityLabel={
                            validationOutcome()!.expired ? "凭证包已过期" : "凭证包可导入"
                          }
                          accessibilityState={{ selected: !validationOutcome()!.expired }}
                          selected={!validationOutcome()!.expired}
                        />
                      </View>
                      <Scroll style={{ maxHeight: 112 }}>
                        <View class="gap-[6px]">
                          {validationOutcome()!.summary!.accounts.map((acc) => (
                            <View class="flex-row flex-wrap items-center justify-between gap-[8px]">
                              <Text
                                style={{
                                  fontSize: 11.5,
                                  color: c().onSurface,
                                  flexShrink: 1,
                                }}
                              >
                                {`${acc.displayName} (${acc.provider})`}
                              </Text>
                              <Text
                                style={{
                                  fontSize: 11,
                                  color: c().onSurfaceVariant,
                                  flexShrink: 1,
                                }}
                              >
                                {formatAccountMasks(acc)}
                              </Text>
                            </View>
                          ))}
                        </View>
                      </Scroll>
                    </View>
                  ) : null}

                  <View class="flex-row flex-wrap items-center justify-end gap-[8px] pt-[4px]">
                    <Button
                      testID="freya-import-cancel-btn"
                      variant="text"
                      size="small"
                      label="关闭"
                      accessibilityLabel="关闭导入弹窗"
                      onPress={handleClose}
                    />
                    <Button
                      testID="freya-import-validate-btn"
                      variant="tonal"
                      size="small"
                      label="校验凭证包"
                      accessibilityLabel="校验凭证包"
                      onPress={handleValidate}
                    />
                    {validationOutcome()?.ok && !validationOutcome()?.expired ? (
                      <Button
                        testID="freya-import-confirm-btn"
                        variant="filled"
                        size="small"
                        label="确认导入到私有沙盒"
                        accessibilityLabel="确认导入到私有沙盒"
                        onPress={handleConfirmImport}
                      />
                    ) : null}
                  </View>
                </View>
              ) : null}

              {/* Tab 3: Compliant Redacted Export Preview */}
              {activeTab() === "export" ? (
                <View testID="freya-pane-export" class="gap-[10px]">
                  <Text
                    style={{
                      fontSize: 12,
                      lineHeight: 17,
                      color: c().onSurfaceVariant,
                      flexShrink: 1,
                    }}
                  >
                    将当前登录账号打包为标准 freya.auth.bundle v1，便于通过系统 SAF 或离线渠道安全迁移至另一台设备。页面仅显示脱敏掩码。
                  </Text>
                  <View
                    style={{
                      padding: 12,
                      borderRadius: 16,
                      rowGap: 6,
                      backgroundColor: withAlpha(c().surfaceContainerHighest, 0.65),
                    }}
                  >
                    {exportAccounts().length === 0 ? (
                      <View class="flex-row items-center gap-[8px]">
                        <VenireGlyph
                          name="sliders"
                          size={15}
                          color={() => c().onSurfaceVariant}
                        />
                        <Text
                          style={{
                            fontSize: 12,
                            color: c().onSurfaceVariant,
                            flexShrink: 1,
                          }}
                        >
                          当前暂无可导出的已登录账号，请先完成登录或导入凭证包。
                        </Text>
                      </View>
                    ) : (
                      exportAccounts().map((acc) => (
                        <View class="flex-row flex-wrap items-center justify-between gap-[8px]">
                          <Text
                            style={{
                              fontSize: 12,
                              fontWeight: "600",
                              color: c().onSurface,
                              flexShrink: 1,
                            }}
                          >
                            {`${acc.displayName} (${acc.provider})`}
                          </Text>
                          <Text
                            style={{
                              fontSize: 11,
                              color: c().onSurfaceVariant,
                              flexShrink: 1,
                            }}
                          >
                            {formatAccountMasks(acc)}
                          </Text>
                        </View>
                      ))
                    )}
                  </View>
                  {exportNotice() ? (
                    <Text
                      testID="freya-export-notice"
                      style={{ fontSize: 11.5, color: c().primary, flexShrink: 1 }}
                    >
                      {exportNotice()}
                    </Text>
                  ) : null}
                  <View class="flex-row flex-wrap items-center justify-end gap-[8px] pt-[4px]">
                    <Button
                      testID="freya-export-close-btn"
                      variant="text"
                      size="small"
                      label="关闭"
                      accessibilityLabel="关闭导出弹窗"
                      onPress={handleClose}
                    />
                    <Button
                      testID="freya-export-json-btn"
                      variant="tonal"
                      size="small"
                      label="导出 JSON"
                      accessibilityLabel="导出 JSON 凭证包"
                      onPress={() => handleExport("json")}
                    />
                    <Button
                      testID="freya-export-base64-btn"
                      variant="filled"
                      size="small"
                      label="导出 Base64"
                      accessibilityLabel="导出 Base64 凭证包"
                      onPress={() => handleExport("base64")}
                    />
                  </View>
                </View>
              ) : null}
            </View>
          </Card>
        </View>
      ) : null}
    </>
  );
}
