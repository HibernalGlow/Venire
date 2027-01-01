/**
 * Atomic 1:1 port of `_MeCompactAccountHeader`
 * (`vendor/ptilo/flutter/lib/features/me/ptilo_me_account_header.dart`, commit `f1cabe30b`).
 *
 * Mobile adaptation (`NSH-42` / `nsh-mobile-adaptation`):
 * - Distinguishes `authenticated`, `unauthenticated`, `expired`, and `backendUninitialized`
 *   explicitly without hiding failures behind empty lists or fake data.
 * - On mobile (`isPhone()`), avoids assuming `~/.freya/` is directly readable across sandboxes;
 *   surfaces compliant SAF / JSON credential import guidance via optional `onImportCredentials`.
 * - Reuses `nsh-m3@0.3.3` `Card`, `Button`, and `Chip` with dynamic semantic theme tokens
 *   and supports `ptilo_sage` / `energy` palettes.
 */

import { Canvas, platform, Text, View } from "nsh";
import { Button, Card, Icon } from "nsh-m3";
import { OPEN_IN_NEW, PERSON } from "nsh-m3/icons/rounded";
import {
  useVenireExpressiveTheme,
  type VenireExpressiveThemeState,
} from "../expressive/expressive_theme";
import { VenireGlyph } from "../icons/VenireGlyph";
import {
  drawMeOrganicBlob,
  getMeScheme,
  meHexAlpha,
  type MeColorScheme,
  type MeThemePalette,
} from "./me_tokens";

export type PtiloMeAuthState =
  | "authenticated"
  | "unauthenticated"
  | "expired"
  | "backendUninitialized";

export interface PtiloMeAccountProfile {
  readonly displayName: string;
  readonly handle?: string;
  readonly userId?: string;
  readonly authenticated: boolean;
  /** Optional explicit auth/backend state; defaults from `authenticated`. */
  readonly authState?: PtiloMeAuthState;
  readonly isExternal?: boolean;
  readonly externalSubtitle?: string;
  readonly credentialSummary?: string;
  readonly accentHex?: string;
  readonly avatarInitial?: string;
}

export type PtiloMeFreyaStorageMode =
  | "shared_authorized"
  | "private_sandbox"
  | "uninitialized";

export interface PtiloMeAccountHeaderProps {
  readonly profile: PtiloMeAccountProfile;
  readonly isPhone?: () => boolean;
  /** Explicit Android OS override (defaults to `platform.os === "android"`). */
  readonly isAndroid?: () => boolean;
  readonly isDark: () => boolean;
  readonly palette?: () => MeThemePalette;
  /** Android Freya storage mode; when `"shared_authorized"`, mobile shares `/storage/emulated/0/.freya`. */
  readonly freyaStorageMode?: () => PtiloMeFreyaStorageMode;
  readonly onOpenAuth?: () => void;
  readonly onOpenProfile?: () => void;
  readonly onOpenSettings?: () => void;
  /** Optional compliant Freya credential import / shared directory authorization entry (Android-only). */
  readonly onImportCredentials?: () => void;
}

export function resolveMeAuthState(profile: PtiloMeAccountProfile): PtiloMeAuthState {
  if (profile.authState) return profile.authState;
  return profile.authenticated ? "authenticated" : "unauthenticated";
}

/**
 * Returns true only on Android when the shared `/storage/emulated/0/.freya`
 * permission / credential import banner is actually relevant.
 * Never renders on macOS / Windows / Linux / iOS, nor when already authenticated.
 */
export function shouldShowMeFreyaImportGuide(options: {
  readonly isAndroid: boolean;
  readonly authState: PtiloMeAuthState;
  readonly freyaStorageMode: PtiloMeFreyaStorageMode;
}): boolean {
  if (!options.isAndroid) return false;
  if (options.authState === "backendUninitialized") return true;
  return (
    options.authState !== "authenticated" &&
    options.freyaStorageMode !== "shared_authorized"
  );
}

/**
 * Prevents rendering duplicate "未登录" labels when the account title itself
 * already states the unauthenticated status (e.g. "未登录" / "未登录账号").
 */
export function shouldShowMeAuthStatusChip(
  profile: PtiloMeAccountProfile,
  statusLabel: string,
): boolean {
  const title = profile.displayName.trim();
  const label = statusLabel.trim();
  if (!label) return false;
  if (title === label) return false;
  if (
    resolveMeAuthState(profile) === "unauthenticated" &&
    label === "未登录" &&
    (title === "未登录" || title === "未登录账号")
  ) {
    return false;
  }
  return true;
}

/**
 * Resolves dynamic expressive colors when inside a matching `VenireExpressiveThemeProvider`,
 * falling back cleanly to `getMeScheme(isDark, palette)` when rendered standalone.
 */
export function resolveMeAccountHeaderScheme(
  isDark: boolean,
  palette: MeThemePalette,
  expressiveTheme?: VenireExpressiveThemeState | null,
): MeColorScheme {
  if (
    expressiveTheme &&
    expressiveTheme.isDark === isDark &&
    expressiveTheme.isEnergy === (palette === "energy")
  ) {
    const c = expressiveTheme.colors;
    return {
      surface: c.surface,
      surfaceContainerLow: c.surfaceContainerLow,
      surfaceContainer: c.surfaceContainer,
      surfaceContainerHigh: c.surfaceContainerHigh,
      surfaceContainerHighest: c.surfaceContainerHighest,
      outlineVariant: c.outlineVariant,
      primary: c.primary,
      onPrimary: c.onPrimary,
      primaryContainer: c.primaryContainer,
      onPrimaryContainer: c.onPrimaryContainer,
      secondary: c.secondary,
      onSecondary: c.onSecondary,
      secondaryContainer: c.secondaryContainer,
      onSecondaryContainer: c.onSecondaryContainer,
      tertiary: c.tertiary,
      onTertiary: c.onTertiary,
      tertiaryContainer: c.tertiaryContainer,
      onTertiaryContainer: c.onTertiaryContainer,
      onSurface: c.onSurface,
      onSurfaceVariant: c.onSurfaceVariant,
      error: c.error,
      errorContainer: isDark ? c.surfaceContainerHighest : c.secondaryContainer,
      onErrorContainer: c.error,
    };
  }
  return getMeScheme(isDark, palette);
}

export function PtiloMeAccountHeader(props: PtiloMeAccountHeaderProps) {
  const isPhone = () => (props.isPhone ? props.isPhone() : false);
  const isAndroid = () => (props.isAndroid ? props.isAndroid() : platform.os === "android");
  const pal = () => (props.palette ? props.palette() : "ptilo_sage");
  const freyaStorageMode = (): PtiloMeFreyaStorageMode =>
    props.freyaStorageMode ? props.freyaStorageMode() : "uninitialized";
  let expressiveThemeAccessor: (() => VenireExpressiveThemeState) | null = null;
  try {
    expressiveThemeAccessor = useVenireExpressiveTheme();
  } catch {
    expressiveThemeAccessor = null;
  }
  const scheme = () => {
    let expressiveState: VenireExpressiveThemeState | null = null;
    try {
      expressiveState = expressiveThemeAccessor ? expressiveThemeAccessor() : null;
    } catch {
      expressiveState = null;
    }
    return resolveMeAccountHeaderScheme(props.isDark(), pal(), expressiveState);
  };
  const p = props.profile;
  const isExternal = !!p.isExternal;
  const authState = () => resolveMeAuthState(p);
  const isAuthed = () => authState() === "authenticated";
  const accent = () => p.accentHex ?? scheme().primary;
  const flowerSize = () => (isPhone() ? 116 : 148);
  const avatarSize = () => (isPhone() ? 54 : 60);

  const statusLabel = () => {
    const state = authState();
    if (state === "backendUninitialized") return "未初始化后端";
    if (state === "expired") return "登录态已失效";
    if (isExternal) return state === "authenticated" ? "已配置凭据" : "匿名浏览";
    return state === "authenticated" ? "已登录" : "未登录";
  };

  const subtitleText = () => {
    const state = authState();
    if (state === "backendUninitialized") {
      return isPhone()
        ? "原生后端未就绪，请检查应用数据目录或重试初始化"
        : "后端未初始化，暂无法读取账号与同步状态";
    }
    if (state === "expired") {
      return "登录会话已过期，请重新登录或导入最新凭证包";
    }
    if (isExternal) {
      return `${p.externalSubtitle ?? "外部图源"} · ${p.credentialSummary ?? "匿名"}`;
    }
    if (state === "authenticated") {
      return p.handle
        ? `@${p.handle}${p.userId ? ` · UID ${p.userId}` : ""}`
        : p.userId
          ? `UID ${p.userId}`
          : "Pixiv 用户";
    }
    if (isAndroid()) {
      return freyaStorageMode() === "shared_authorized"
        ? "登录后可同步云端收藏、历史与下载队列 · 已连接 /storage/emulated/0/.freya"
        : "登录后可同步云端收藏、历史与下载队列 · 授权存储权限可互通 /storage/emulated/0/.freya";
    }
    return "登录后可同步云端收藏、历史与下载队列 · 与桌面端 CLI 共享多账号登录态";
  };

  const initials =
    p.avatarInitial ??
    Array.from(p.displayName.trim()).slice(0, isExternal ? 2 : 1).join("").toUpperCase() ??
    "U";

  const primaryBtnLabel = () => {
    const state = authState();
    if (state === "backendUninitialized") return "重试初始化";
    if (state === "expired") return "重新登录";
    if (isExternal) return state === "authenticated" ? "站点凭据" : "配置凭据";
    return state === "authenticated" ? "切换账号" : "立即登录";
  };

  const showImportGuide = () =>
    shouldShowMeFreyaImportGuide({
      isAndroid: isAndroid(),
      authState: authState(),
      freyaStorageMode: freyaStorageMode(),
    });

  return (
    <Card
      testID="me-account-header-card"
      variant="filled"
      radius={28}
      containerColor="surfaceContainerLow"
      accessibilityLabel={
        shouldShowMeAuthStatusChip(p, statusLabel())
          ? `账号信息 ${p.displayName}，${statusLabel()}`
          : `账号信息 ${p.displayName}`
      }
      class="w-full relative overflow-hidden"
    >
      {/* Decorative M3E flower shape (top-right bleed) */}
      <View
        class="absolute"
        style={{
          right: -22,
          top: -28,
          width: flowerSize(),
          height: flowerSize(),
        }}
      >
        <Canvas
          class="w-full h-full"
          draw={(cx, sz) => {
            const c = sz.width / 2;
            const r = Math.min(sz.width, sz.height) * 0.48;
            cx.save();
            cx.globalAlpha = 0.24;
            drawMeOrganicBlob(cx, c, c, r, 8, 0.14, 0.18);
            cx.fillStyle = scheme().primaryContainer;
            cx.fill();
            cx.restore();
          }}
        />
      </View>

      {/* Main Content */}
      <View
        class="flex-col"
        style={{
          paddingLeft: isPhone() ? 16 : 18,
          paddingRight: isPhone() ? 16 : 18,
          paddingTop: isPhone() ? 16 : 16,
          paddingBottom: isPhone() ? 16 : 16,
          gap: 10,
        }}
      >
        <View class="flex-row items-center" style={{ minWidth: 0 }}>
          {/* Cookie9Sided Avatar */}
          <View
            role="button"
            accessibilityLabel={isAuthed() ? "查看个人资料" : primaryBtnLabel()}
            accessibilityState={{
              disabled: !(isAuthed() ? props.onOpenProfile : props.onOpenAuth),
            }}
            onPress={isAuthed() ? props.onOpenProfile : props.onOpenAuth}
            class="relative items-center justify-center"
            style={{ width: avatarSize(), height: avatarSize(), flexShrink: 0 }}
          >
            <Canvas
              class="absolute inset-0"
              draw={(cx, sz) => {
                const c = sz.width / 2;
                const r = Math.min(sz.width, sz.height) * 0.49;
                drawMeOrganicBlob(cx, c, c, r, 9, 0.08, 0);
                cx.fillStyle = isExternal
                  ? meHexAlpha(accent(), 0.18)
                  : scheme().primaryContainer;
                cx.fill();
              }}
            />
            <Text
              class="font-black"
              style={{
                fontSize: isPhone() ? 17 : 19,
                color: isExternal ? accent() : scheme().onPrimaryContainer,
              }}
            >
              {initials}
            </Text>
          </View>

          <View style={{ width: isPhone() ? 12 : 14, flexShrink: 0 }} />

          {/* Name + Status Chip + Subtitle */}
          <View
            class="flex-1 flex-col gap-[4px] overflow-hidden"
            style={{ minWidth: isPhone() ? 0 : 112 }}
          >
            <View class="flex-row flex-wrap items-center" style={{ gap: 6, minWidth: 0 }}>
              <Text
                class="font-extrabold truncate"
                style={{
                  fontSize: isPhone() ? 16 : 18,
                  lineHeight: isPhone() ? 21 : 24,
                  color: scheme().onSurface,
                  minWidth: 0,
                  flexShrink: 1,
                }}
              >
                {p.displayName}
              </Text>
              {shouldShowMeAuthStatusChip(p, statusLabel()) ? (
                <View
                  testID="me-account-auth-status-chip"
                  accessibilityLabel={`登录状态：${statusLabel()}`}
                  class="px-[8px] py-[2px] rounded-full"
                  style={{
                    flexShrink: 0,
                    backgroundColor: isAuthed()
                      ? scheme().primaryContainer
                      : scheme().surfaceContainerHighest,
                  }}
                >
                  <Text
                    class="text-[11px] leading-[14px] font-bold"
                    style={{
                      color: isAuthed()
                        ? scheme().onPrimaryContainer
                        : scheme().onSurfaceVariant,
                    }}
                  >
                    {statusLabel()}
                  </Text>
                </View>
              ) : null}
            </View>

            <Text
              class="text-[12px] leading-[16px] truncate"
              style={{ color: scheme().onSurfaceVariant, minWidth: 0 }}
            >
              {subtitleText()}
            </Text>
          </View>

          {/* Desktop Action Buttons (right-aligned, wraps cleanly in narrow panes) */}
          {!isPhone() ? (
            <View
              class="flex-row flex-wrap items-center justify-end"
              style={{ gap: 6, marginLeft: 10, flexShrink: 1, minWidth: 0 }}
            >
              {props.onOpenSettings ? (
                <Button
                  testID="me-header-settings"
                  variant="tonal"
                  size="extraSmall"
                  label="设置"
                  accessibilityLabel="打开设置"
                  onPress={props.onOpenSettings}
                />
              ) : null}

              <Button
                testID="me-header-profile"
                variant="tonal"
                size="extraSmall"
                label={isExternal ? "原站主页" : "主页"}
                accessibilityLabel={isExternal ? "打开原站主页" : "打开个人主页"}
                onPress={props.onOpenProfile}
              />

              <Button
                testID="me-header-auth"
                variant="filled"
                size="extraSmall"
                label={primaryBtnLabel()}
                accessibilityLabel={primaryBtnLabel()}
                onPress={props.onOpenAuth}
              />
            </View>
          ) : null}
        </View>

        {/* Mobile Freya credential import / sandbox guidance banner */}
        {showImportGuide() ? (
          <View
            testID="me-header-freya-import-guide"
            class="w-full flex-row flex-wrap items-center justify-between px-[12px] py-[8px]"
            style={{
              borderRadius: 14,
              backgroundColor: scheme().surfaceContainerHigh,
              borderWidth: 1,
              borderColor: meHexAlpha(scheme().outlineVariant, 0.28),
              gap: 8,
            }}
          >
            <View class="flex-row items-center flex-1" style={{ gap: 6, minWidth: 0 }}>
              <View style={{ flexShrink: 0 }}>
                <VenireGlyph
                  name="sliders"
                  size={14}
                  color={() => scheme().onSurfaceVariant}
                />
              </View>
              <Text
                class="text-[11px] leading-[15px] flex-1"
                style={{ color: scheme().onSurfaceVariant, minWidth: 0 }}
              >
                {authState() === "backendUninitialized"
                  ? "未检测到可用后端：请确认应用数据目录已初始化后重试"
                  : "授予「所有文件访问权限」可读写 /storage/emulated/0/.freya 共享目录，与 Rossi / Ptilo 互通登录态与配置"}
              </Text>
            </View>
            {props.onImportCredentials ? (
              <View style={{ flexShrink: 0 }}>
                <Button
                  testID="me-header-import-credentials"
                  variant="outlined"
                  size="extraSmall"
                  label="前往设置"
                  accessibilityLabel="前往设置配置 Freya 共享目录或登录凭证"
                  onPress={props.onImportCredentials}
                />
              </View>
            ) : null}
          </View>
        ) : null}

        {/* Phone 2-column Bottom Action Row */}
        {isPhone() ? (
          <View class="flex-row items-center gap-[10px] mt-[4px]">
            <View class="flex-1" style={{ minWidth: 0 }}>
              <Button
                testID="me-header-profile-mobile"
                variant="tonal"
                size="small"
                radius={999}
                label={isExternal ? "原站主页" : "个人主页"}
                accessibilityLabel={isExternal ? "打开原站主页" : "打开个人主页"}
                leadingIcon={
                  <Icon
                    source={isExternal ? OPEN_IN_NEW : PERSON}
                    size={16}
                    color="onSecondaryContainer"
                  />
                }
                onPress={props.onOpenProfile}
              />
            </View>
            <View class="flex-1" style={{ minWidth: 0 }}>
              <Button
                testID="me-header-auth-mobile"
                variant="filled"
                size="small"
                radius={999}
                label={primaryBtnLabel()}
                accessibilityLabel={primaryBtnLabel()}
                onPress={props.onOpenAuth}
              />
            </View>
          </View>
        ) : null}
      </View>
    </Card>
  );
}
