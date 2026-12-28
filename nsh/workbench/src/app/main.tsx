// vendor/ptilo/flutter/lib/main.dart
// Rewritten from AST stub into a real typed NSH component ([V28-GEN-REWRITE-READER-APP-R44]).

import { Scroll, signal, Text, View, type Accessor } from "nsh";
import { Button, Card, Divider, Icon } from "nsh-m3";
import { FOLDER_OPEN, WARNING } from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  Tree_PtiloLocaleHost_build,
  type PtiloLocaleCode,
} from "./ptilo_locale_host";

export interface PtiloBootFailureProps {
  /** Human-readable startup error message. */
  error?: string;
  /** Optional diagnostic stack trace shown in scrollable detail block. */
  stackTrace?: string;
  /** Optional retry callback invoked by the user. */
  onRetry?: () => void;
}

export interface FreyaAndroidPermissionPromptProps {
  /** Whether permission modal is currently visible. */
  visible?: Accessor<boolean>;
  /** Shared Freya root directory displayed in prompt copy (matches Flutter `$freyaRoot`). */
  freyaRoot?: string;
  /** App-private Android `filesDir` fallback shown for sandbox transparency. */
  filesDir?: string;
  /** Title text; defaults to Flutter `_FreyaAndroidPermissionPrompt` title. */
  title?: string;
  /** Explanation copy shown inside the dialog body. */
  description?: string;
  /** Callback invoked when the user chooses to grant permission. */
  onGrant?: () => void;
  /** Callback invoked when the user skips granting permission for now. */
  onSkip?: () => void;
  /** Optional callback to open compliant Freya credential bundle import/export flow. */
  onOpenMigration?: () => void;
  /** Predictive Back / dismissal callback. */
  onDismiss?: () => void;
  /** Predictive Back / cancel callback. */
  onCancel?: () => void;
  /** Children rendered behind the permission dialog. */
  children?: unknown;
}

export interface PtiloStandaloneAppProps {
  /** Initial locale for `PtiloLocaleHost`. */
  initialLocale?: PtiloLocaleCode;
  /** Optional boot error; when provided renders boot failure recovery UI. */
  bootError?: string;
  /** Optional diagnostic stack trace for boot failure view. */
  bootStackTrace?: string;
  /** Callback invoked when retrying startup after boot failure. */
  onRetryBoot?: () => void;
  /** Optional permission prompt configuration on Android. */
  permissionPrompt?: FreyaAndroidPermissionPromptProps;
  /** Main application content rendered inside locale & theme hosts. */
  children?: unknown;
}

/**
 * Boot failure fallback screen (`_PtiloBootFailureApp`).
 */
export function Tree__PtiloBootFailureApp_build(props: PtiloBootFailureProps = {}) {
  const theme = useVenireExpressiveTheme();
  const errorText = () => props.error?.trim() || "Ptilo 启动失败，请检查本地后台服务状态后重试。";

  return (
    <View
      testID="ptilo-boot-failure-app"
      accessibilityLabel="Ptilo 启动失败恢复页面"
      class="w-full h-full items-center justify-center p-[24px]"
      style={{ backgroundColor: theme().colors.surface }}
    >
      <Card
        variant="outlined"
        radius={20}
        containerColor="surfaceContainerHigh"
        style={{ width: "100%", maxWidth: 560 }}
      >
        <View class="p-[20px] gap-[12px]">
          <View class="flex-row items-center gap-[10px]">
            <Icon source={WARNING} size={22} color="error" />
            <Text
              class="text-[16px] font-bold"
              style={{ color: theme().colors.error }}
            >
              启动异常
            </Text>
          </View>
          <Text
            class="text-[13px]"
            style={{ color: theme().colors.error }}
          >
            {errorText()}
          </Text>
          {props.stackTrace ? (
            <>
              <Divider />
              <Scroll style={{ maxHeight: 220 }}>
                <Text
                  class="text-[11px]"
                  style={{ color: theme().colors.error }}
                >
                  {props.stackTrace}
                </Text>
              </Scroll>
            </>
          ) : null}
          {props.onRetry ? (
            <View class="flex-row justify-end pt-[4px]">
              <Button
                testID="ptilo-boot-retry-btn"
                variant="filled"
                size="small"
                label="重新启动"
                onPress={props.onRetry}
              />
            </View>
          ) : null}
        </View>
      </Card>
    </View>
  );
}

/**
 * Android storage permission prompt overlay (`_FreyaAndroidPermissionPrompt`).
 * Mirrors Flutter `vendor/ptilo/flutter/lib/main.dart` without bypassing Android sandbox permissions.
 */
export function Tree__FreyaAndroidPermissionPromptState__checkPermission(
  props: FreyaAndroidPermissionPromptProps = {},
) {
  const theme = useVenireExpressiveTheme();
  const dismissed = signal(false);
  const isVisible = () =>
    !dismissed() && (props.visible ? props.visible() : false);
  const freyaRoot = () => props.freyaRoot?.trim() || "/storage/emulated/0/.freya";

  const handleSkip = () => {
    dismissed.set(true);
    props.onSkip?.();
    props.onDismiss?.();
    props.onCancel?.();
  };

  const handleGrant = () => {
    dismissed.set(true);
    props.onGrant?.();
    props.onDismiss?.();
  };

  return (
    <View class="w-full h-full">
      {props.children as any}
      {isVisible() ? (
        <View
          testID="freya-android-permission-prompt"
          accessibilityLabel="Android 存储权限提示弹窗"
          class="absolute inset-0 items-center justify-center p-[24px]"
          style={{ backgroundColor: theme().colors.surfaceContainerHighest }}
        >
          <Card
            variant="elevated"
            radius={28}
            containerColor="surfaceContainerHigh"
            style={{ width: "100%", maxWidth: 420 }}
          >
            <View class="p-[24px] gap-[14px]">
              <View class="items-center gap-[10px]">
                <Icon source={FOLDER_OPEN} size={26} color="primary" />
                <Text
                  class="text-[18px] font-bold"
                  style={{ color: theme().colors.onSurface }}
                >
                  {props.title ?? "需要「所有文件访问权限」"}
                </Text>
              </View>
              <Text
                class="text-[13px]"
                style={{ color: theme().colors.onSurfaceVariant }}
              >
                {props.description ??
                  `Ptilo 需要所有文件访问权限以读写 ${freyaRoot()} 共享目录，从而与 Rossi / Venire 互通书架、配置与数据库。`}
              </Text>
              {props.filesDir ? (
                <Text
                  class="text-[11.5px]"
                  style={{ color: theme().colors.onSurfaceVariant }}
                >
                  {`未授予时默认使用应用私有目录：${props.filesDir}`}
                </Text>
              ) : null}
              <View class="flex-row flex-wrap items-center justify-end gap-[8px] pt-[6px]">
                {props.onOpenMigration ? (
                  <Button
                    testID="freya-permission-migration-btn"
                    variant="tonal"
                    size="small"
                    label="导入/导出凭证包"
                    onPress={props.onOpenMigration}
                  />
                ) : null}
                <Button
                  testID="freya-permission-skip-btn"
                  variant="text"
                  size="small"
                  label="暂不授予"
                  onPress={handleSkip}
                />
                <Button
                  testID="freya-permission-grant-btn"
                  variant="filled"
                  size="small"
                  label="授予权限"
                  onPress={handleGrant}
                />
              </View>
            </View>
          </Card>
        </View>
      ) : null}
    </View>
  );
}

/**
 * Standalone Ptilo application shell (`buildStandalonePtiloApp`).
 */
export function Tree_buildStandalonePtiloApp(props: PtiloStandaloneAppProps = {}) {
  return (
    <Tree_PtiloLocaleHost_build initialLocale={props.initialLocale ?? "zh-CN"}>
      <Tree__FreyaAndroidPermissionPromptState__checkPermission
        {...(props.permissionPrompt ?? {})}
      >
        {props.children}
      </Tree__FreyaAndroidPermissionPromptState__checkPermission>
    </Tree_PtiloLocaleHost_build>
  );
}

/**
 * Root entry switcher (`main`) toggling between standalone app and boot failure recovery.
 */
export function Tree_main(props: PtiloStandaloneAppProps = {}) {
  if (props.bootError && props.bootError.trim().length > 0) {
    return (
      <Tree__PtiloBootFailureApp_build
        error={props.bootError}
        stackTrace={props.bootStackTrace}
        onRetry={props.onRetryBoot}
      />
    );
  }
  return <Tree_buildStandalonePtiloApp {...props} />;
}
