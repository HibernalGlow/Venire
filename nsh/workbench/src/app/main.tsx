// vendor/ptilo/flutter/lib/main.dart
// Rewritten from AST stub into a real typed NSH component ([V28-GEN-REWRITE-READER-APP-R44]).

import { Scroll, signal, Text, View, type Accessor } from "nsh";
import { Button, Card, Divider, Icon } from "nsh-m3";
import { WARNING } from "nsh-m3/icons/rounded";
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
  /** Title text; defaults to Android all-files access prompt. */
  title?: string;
  /** Explanation copy shown inside the dialog body. */
  description?: string;
  /** Callback invoked when the user chooses to grant permission. */
  onGrant?: () => void;
  /** Callback invoked when the user skips granting permission for now. */
  onSkip?: () => void;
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
 */
export function Tree__FreyaAndroidPermissionPromptState__checkPermission(
  props: FreyaAndroidPermissionPromptProps = {},
) {
  const theme = useVenireExpressiveTheme();
  const dismissed = signal(false);
  const isVisible = () =>
    !dismissed() && (props.visible ? props.visible() : false);

  const handleSkip = () => {
    dismissed.set(true);
    props.onSkip?.();
  };

  const handleGrant = () => {
    dismissed.set(true);
    props.onGrant?.();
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
            radius={24}
            containerColor="surfaceContainerHigh"
            style={{ width: "100%", maxWidth: 420 }}
          >
            <View class="p-[20px] gap-[12px]">
              <Text
                class="text-[17px] font-bold"
                style={{ color: theme().colors.onSurface }}
              >
                {props.title ?? "需要存储访问权限"}
              </Text>
              <Text
                class="text-[13px]"
                style={{ color: theme().colors.onSurfaceVariant }}
              >
                {props.description ??
                  "授予所有文件访问权限后，Ptilo 可正常读写本地收藏镜像、下载目录与共享词典。"}
              </Text>
              <View class="flex-row items-center justify-end gap-[8px] pt-[6px]">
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
