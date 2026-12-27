/**
 * Atomic 1:1 port of `_MeCompactAccountHeader`
 * (`vendor/ptilo/flutter/lib/features/me/ptilo_me_account_header.dart`, commit `f1cabe30b`).
 *
 * Geometry:
 * - Outer card: `28px` radius, `surfaceContainerLow`, hairline `outlineVariant (0.28)`
 * - Background decorative `M3EShapeKind.flower` at `right: -22, top: -28`
 *   (`116x116` phone / `148x148` desktop) in `primaryContainer` at `0.24` alpha
 * - Avatar: `M3EShapeKind.cookie9Sided` (`54x54` phone / `60x60` desktop)
 * - Responsive actions: inline right Wrap on desktop, 2-col bottom row on phone
 */

import { Canvas, Text, View } from "nsh";
import { VenireGlyph } from "../icons/VenireGlyph";
import { drawMeOrganicBlob, getMeScheme, meHexAlpha } from "./me_tokens";

export interface PtiloMeAccountProfile {
  readonly displayName: string;
  readonly handle?: string;
  readonly userId?: string;
  readonly authenticated: boolean;
  readonly isExternal?: boolean;
  readonly externalSubtitle?: string;
  readonly credentialSummary?: string;
  readonly accentHex?: string;
  readonly avatarInitial?: string;
}

export interface PtiloMeAccountHeaderProps {
  readonly profile: PtiloMeAccountProfile;
  readonly isPhone?: () => boolean;
  readonly isDark: () => boolean;
  readonly onOpenAuth?: () => void;
  readonly onOpenProfile?: () => void;
  readonly onOpenSettings?: () => void;
}

export function PtiloMeAccountHeader(props: PtiloMeAccountHeaderProps) {
  const isPhone = () => (props.isPhone ? props.isPhone() : false);
  const scheme = () => getMeScheme(props.isDark());
  const p = props.profile;
  const isExternal = !!p.isExternal;
  const accent = () => p.accentHex ?? scheme().primary;
  const flowerSize = () => (isPhone() ? 116 : 148);
  const avatarSize = () => (isPhone() ? 54 : 60);

  const statusLabel = isExternal
    ? p.authenticated
      ? "已配置凭据"
      : "匿名浏览"
    : p.authenticated
      ? "已登录"
      : "未登录";

  const subtitleText = isExternal
    ? `${p.externalSubtitle ?? "外部图源"} · ${p.credentialSummary ?? "匿名"}`
    : p.authenticated
      ? p.handle
        ? `@${p.handle}${p.userId ? ` · UID ${p.userId}` : ""}`
        : p.userId
          ? `UID ${p.userId}`
          : "Pixiv 用户"
      : "与桌面端 CLI 共享多账号登录态";

  const initials =
    p.avatarInitial ??
    Array.from(p.displayName.trim()).slice(0, isExternal ? 2 : 1).join("").toUpperCase() ??
    "U";

  const primaryBtnLabel = isExternal
    ? p.authenticated
      ? "站点凭据"
      : "配置凭据"
    : p.authenticated
      ? "切换账号"
      : "立即登录";

  return (
    <View
      class="relative overflow-hidden"
      style={{
        backgroundColor: scheme().surfaceContainerLow,
        borderRadius: 28,
        borderWidth: 1,
        borderColor: scheme().outlineVariant,
      }}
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
            drawMeOrganicBlob(cx, c, c, r, 8, 0.14, 0.18);
            cx.fillStyle = meHexAlpha(scheme().primaryContainer, 0.24);
            cx.fill();
          }}
        />
      </View>

      {/* Main Content */}
      <View
        class="flex-col"
        style={{
          paddingLeft: isPhone() ? 16 : 22,
          paddingRight: isPhone() ? 16 : 22,
          paddingTop: isPhone() ? 16 : 20,
          paddingBottom: isPhone() ? 16 : 20,
        }}
      >
        <View class="flex-row items-center">
          {/* Cookie9Sided Avatar */}
          <View
            role="button"
            onPress={p.authenticated ? props.onOpenProfile : props.onOpenAuth}
            class="relative items-center justify-center"
            style={{ width: avatarSize(), height: avatarSize() }}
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

          <View style={{ width: isPhone() ? 12 : 16 }} />

          {/* Name + Status Pill + Subtitle */}
          <View class="flex-1 flex-col gap-[3px]">
            <View class="flex-row items-center gap-[8px]">
              <Text
                class="font-extrabold truncate"
                style={{
                  fontSize: isPhone() ? 16 : 20,
                  lineHeight: isPhone() ? 21 : 26,
                  color: scheme().onSurface,
                }}
              >
                {p.displayName}
              </Text>
              <View
                class="rounded-full px-[8px] py-[2px]"
                style={{
                  backgroundColor: p.authenticated
                    ? scheme().primaryContainer
                    : scheme().surfaceContainerHighest,
                }}
              >
                <Text
                  class="text-[11px] leading-[14px] font-bold"
                  style={{
                    color: p.authenticated
                      ? scheme().onPrimaryContainer
                      : scheme().onSurfaceVariant,
                  }}
                >
                  {statusLabel}
                </Text>
              </View>
            </View>

            <Text
              class="text-[12px] leading-[16px] truncate"
              style={{ color: scheme().onSurfaceVariant }}
            >
              {subtitleText}
            </Text>
          </View>

          {/* Desktop Action Buttons (right-aligned) */}
          {!isPhone() ? (
            <View class="flex-row items-center gap-[8px] ml-[12px]">
              {props.onOpenSettings ? (
                <View
                  role="button"
                  onPress={props.onOpenSettings}
                  class="flex-row items-center gap-[6px] rounded-full px-[14px] py-[9px]"
                  style={{ backgroundColor: scheme().secondaryContainer }}
                >
                  <VenireGlyph
                    name="sliders"
                    size={15}
                    color={() => scheme().onSecondaryContainer}
                  />
                  <Text
                    class="text-[13px] leading-[16px] font-bold"
                    style={{ color: scheme().onSecondaryContainer }}
                  >
                    设置
                  </Text>
                </View>
              ) : null}

              <View
                role="button"
                onPress={props.onOpenProfile}
                class="flex-row items-center gap-[6px] rounded-full px-[16px] py-[9px]"
                style={{ backgroundColor: scheme().secondaryContainer }}
              >
                <VenireGlyph
                  name="apps"
                  size={15}
                  color={() => scheme().onSecondaryContainer}
                />
                <Text
                  class="text-[13px] leading-[16px] font-bold"
                  style={{ color: scheme().onSecondaryContainer }}
                >
                  {isExternal ? "原站主页" : "个人主页"}
                </Text>
              </View>

              <View
                role="button"
                onPress={props.onOpenAuth}
                class="flex-row items-center rounded-full px-[18px] py-[9px]"
                style={{ backgroundColor: scheme().primary }}
              >
                <Text
                  class="text-[13px] leading-[16px] font-bold"
                  style={{ color: props.isDark() ? "#0A1B3D" : "#FFFFFF" }}
                >
                  {primaryBtnLabel}
                </Text>
              </View>
            </View>
          ) : null}
        </View>

        {/* Phone 2-column Bottom Action Row */}
        {isPhone() ? (
          <View class="flex-row items-center gap-[10px] mt-[14px]">
            <View
              role="button"
              onPress={props.onOpenProfile}
              class="flex-1 flex-row items-center justify-center gap-[6px] rounded-full py-[10px]"
              style={{ backgroundColor: scheme().secondaryContainer }}
            >
              <VenireGlyph
                name="apps"
                size={15}
                color={() => scheme().onSecondaryContainer}
              />
              <Text
                class="text-[13px] leading-[16px] font-bold"
                style={{ color: scheme().onSecondaryContainer }}
              >
                {isExternal ? "原站主页" : "个人主页"}
              </Text>
            </View>

            <View
              role="button"
              onPress={props.onOpenAuth}
              class="flex-1 flex-row items-center justify-center rounded-full py-[10px]"
              style={{ backgroundColor: scheme().primary }}
            >
              <Text
                class="text-[13px] leading-[16px] font-bold"
                style={{ color: props.isDark() ? "#0A1B3D" : "#FFFFFF" }}
              >
                {primaryBtnLabel}
              </Text>
            </View>
          </View>
        ) : null}
      </View>
    </View>
  );
}
