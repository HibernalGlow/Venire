/**
 * Mobile-aware Freya Auth & Backend Status Card for Ptilo Settings (`NSH-42` / `NSH-37`).
 *
 * Strictly reuses:
 * - `nsh-m3@0.3.3` `Card`, `Button`, `Chip`
 * - `useVenireExpressiveTheme()` dynamic semantic tokens (no hardcoded hex, multiline wrapping, or inline vector markup)
 *
 * Explicitly distinguishes all 4 real states without fabricating user data or
 * assuming Android sandboxes share `~/.freya/`:
 * - `backendUninitialized`
 * - `unauthenticated`
 * - `expired`
 * - `authenticated`
 */

import { Text, View } from "nsh";
import { Button, Card, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { VenireGlyph } from "../icons/VenireGlyph";
import { withAlpha } from "./settings_tokens";

export type SettingsMobileAuthStatus =
  | "backendUninitialized"
  | "unauthenticated"
  | "expired"
  | "authenticated";

export interface SettingsMobileAuthStateMeta {
  readonly status: SettingsMobileAuthStatus;
  readonly chipLabel: string;
  readonly title: string;
  readonly description: string;
  readonly primaryActionLabel: string;
  readonly showsImportAction: boolean;
  readonly showsAccountIdentity: boolean;
}

export function resolveSettingsMobileAuthMeta(
  status: SettingsMobileAuthStatus,
  options?: {
    readonly isAndroid?: boolean;
    readonly accountLabel?: string;
    readonly accountSubLabel?: string;
  },
): SettingsMobileAuthStateMeta {
  const isAndroid = options?.isAndroid ?? true;
  if (status === "backendUninitialized") {
    return {
      status,
      chipLabel: "未初始化后端",
      title: "原生后端尚未就绪",
      description: isAndroid
        ? "未检测到可用的应用私有 filesDir / Freya 数据目录，请完成初始化后重试。"
        : "后端尚未初始化，暂无法读取 ~/.freya/ 登录态与配置。",
      primaryActionLabel: "重试初始化",
      showsImportAction: false,
      showsAccountIdentity: false,
    };
  }
  if (status === "expired") {
    return {
      status,
      chipLabel: "登录态已失效",
      title: "需要重新验证登录态",
      description: "当前会话已过期，请重新登录或通过授权目录导入最新 Freya 凭证包。",
      primaryActionLabel: "重新登录",
      showsImportAction: true,
      showsAccountIdentity: false,
    };
  }
  if (status === "authenticated") {
    return {
      status,
      chipLabel: "已登录",
      title: options?.accountLabel?.trim() || "已验证账号",
      description:
        options?.accountSubLabel?.trim() ||
        (isAndroid
          ? "已连接移动端 Freya 目录（/storage/emulated/0/.freya 或应用私有沙盒）"
          : "已连接本地 ~/.freya/ 登录态"),
      primaryActionLabel: "管理账号",
      showsImportAction: false,
      showsAccountIdentity: true,
    };
  }
  return {
    status: "unauthenticated",
    chipLabel: "未登录",
    title: "尚未登录账号",
    description: isAndroid
      ? "授权「所有文件访问权限」可读写 /storage/emulated/0/.freya 共享目录（与 Rossi / Ptilo 互通），或直接登录 / 导入凭证包。"
      : "当前未检测到活跃账号，请登录或同步桌面端 ~/.freya/ 凭证。",
    primaryActionLabel: "立即登录",
    showsImportAction: true,
    showsAccountIdentity: false,
  };
}

export interface PtiloSettingsMobileAuthCardProps {
  readonly status: () => SettingsMobileAuthStatus;
  readonly isAndroid?: () => boolean;
  readonly accountLabel?: () => string | undefined;
  readonly accountSubLabel?: () => string | undefined;
  readonly onPrimaryAction?: () => void;
  readonly onImportCredentials?: () => void;
  readonly testID?: string;
}

export function PtiloSettingsMobileAuthCard(props: PtiloSettingsMobileAuthCardProps) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const meta = () =>
    resolveSettingsMobileAuthMeta(props.status(), {
      isAndroid: props.isAndroid ? props.isAndroid() : true,
      accountLabel: props.accountLabel?.(),
      accountSubLabel: props.accountSubLabel?.(),
    });

  return (
    <Card
      testID={props.testID ?? "settings-mobile-auth-card"}
      variant="outlined"
      radius={20}
      containerColor="surfaceContainer"
      class="w-full"
    >
      <View
        style={{
          padding: 14,
          rowGap: 10,
          borderRadius: 20,
          borderWidth: 1,
          borderColor: withAlpha(
            meta().status === "authenticated" ? c().primary : c().outlineVariant,
            meta().status === "authenticated" ? 0.36 : 0.28,
          ),
        }}
      >
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            columnGap: 8,
            rowGap: 6,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              columnGap: 8,
              flex: 1,
              minWidth: 0,
              flexShrink: 1,
            }}
          >
            <VenireGlyph
              name={meta().status === "authenticated" ? "sparkle" : "sliders"}
              size={16}
              color={() =>
                meta().status === "authenticated" ? c().primary : c().onSurfaceVariant
              }
            />
            <Text style={{ fontSize: 13.5, fontWeight: "800", color: c().onSurface, flexShrink: 1 }}>
              {meta().title}
            </Text>
          </View>
          <Chip
            testID="settings-mobile-auth-status-chip"
            variant="assist"
            label={meta().chipLabel}
            accessibilityLabel={`账号状态：${meta().chipLabel}`}
            accessibilityState={{ selected: meta().status === "authenticated" }}
            selected={meta().status === "authenticated"}
          />
        </View>

        <Text style={{ fontSize: 12, lineHeight: 17, color: c().onSurfaceVariant, flexShrink: 1 }}>
          {meta().description}
        </Text>

        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
          {props.onPrimaryAction ? (
            <Button
              testID="settings-mobile-auth-primary-action"
              variant={meta().status === "authenticated" ? "tonal" : "filled"}
              size="small"
              label={meta().primaryActionLabel}
              accessibilityLabel={meta().primaryActionLabel}
              onPress={props.onPrimaryAction}
            />
          ) : null}
          {meta().showsImportAction && props.onImportCredentials ? (
            <Button
              testID="settings-mobile-auth-import-action"
              variant="outlined"
              size="small"
              label="导入 Freya 凭证"
              accessibilityLabel="导入 Freya 凭证"
              onPress={props.onImportCredentials}
            />
          ) : null}
        </View>
      </View>
    </Card>
  );
}
