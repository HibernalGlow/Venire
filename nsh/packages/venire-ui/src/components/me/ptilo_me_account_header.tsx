// Rewritten from vendor/ptilo/flutter/lib/features/me/ptilo_me_account_header.dart
import { Text, View } from "nsh";
import { Button, Icon } from "nsh-m3";
import { OPEN_IN_NEW, PERSON, SETTINGS } from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface MeCompactAccountHeaderProps {
  readonly displayName?: () => string;
  readonly siteName?: () => string;
  readonly authenticated?: () => boolean;
  readonly subtitle?: () => string;
  readonly onOpenProfile?: () => void;
  readonly onOpenOriginSite?: () => void;
  readonly onManageAuth?: () => void;
  readonly testID?: string;
}

export function Tree__MeCompactAccountHeader_build(props: MeCompactAccountHeaderProps) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;
  const authed = () => (props.authenticated ? props.authenticated() : false);
  const name = () => (props.displayName ? props.displayName() : authed() ? "已登录用户" : "匿名浏览");
  const statusLabel = () => (authed() ? "已配置凭据" : "未配置凭据");
  const siteText = () => (props.siteName ? props.siteName() : "");

  return (
    <View
      testID={props.testID ?? "me-compact-account-header"}
      accessibilityLabel={`${name()}，${statusLabel()}`}
      class="w-full rounded-[20px] px-[16px] py-[14px]"
      style={{
        backgroundColor: colors().surfaceContainerHigh,
        borderWidth: 1,
        borderColor: colors().outlineVariant,
      }}
    >
      <View class="flex-row items-center gap-[12px] min-w-0">
        <View
          role="button"
          accessibilityLabel={`${name()}，打开个人主页`}
          accessibilityState={{ disabled: !props.onOpenProfile }}
          onPress={props.onOpenProfile}
          class="w-[46px] h-[46px] rounded-full items-center justify-center shrink-0"
          style={{
            backgroundColor: authed() ? colors().primaryContainer : colors().surfaceContainerHighest,
            flexShrink: 0,
          }}
        >
          <Icon
            source={PERSON}
            size={24}
            color={authed() ? colors().onPrimaryContainer : colors().onSurfaceVariant}
          />
        </View>
        <View class="flex-1 min-w-0" style={{ flexShrink: 1 }}>
          <View class="flex-row items-center gap-[6px] min-w-0">
            <Text
              class="flex-1 min-w-0 text-[16px] font-bold truncate"
              style={{ color: colors().onSurface, flexShrink: 1 }}
            >
              {name()}
            </Text>
            <View
              class="px-[8px] py-[2px] rounded-full shrink-0"
              style={{
                backgroundColor: authed() ? colors().primaryContainer : colors().surfaceContainerHighest,
                flexShrink: 0,
              }}
            >
              <Text
                class="text-[11px] font-semibold"
                style={{
                  color: authed() ? colors().onPrimaryContainer : colors().onSurfaceVariant,
                }}
              >
                {statusLabel()}
              </Text>
            </View>
          </View>
          {props.subtitle || siteText() ? (
            <Text
              class="text-[12px] mt-[2px] truncate"
              style={{ color: colors().onSurfaceVariant }}
            >
              {props.subtitle ? props.subtitle() : siteText()}
            </Text>
          ) : null}
        </View>
      </View>

      <View
        accessibilityLabel="账户操作"
        class="flex-row items-center flex-wrap gap-[8px] mt-[12px]"
        style={{ flexWrap: "wrap" }}
      >
        <Button
          variant="tonal"
          size="sm"
          label="个人主页"
          accessibilityLabel="打开个人主页"
          onPress={props.onOpenProfile}
        />
        <Button
          variant="outlined"
          size="sm"
          label={authed() ? "站点凭据" : "配置凭据"}
          accessibilityLabel={authed() ? "管理站点凭据" : "配置站点凭据"}
          leadingIcon={<Icon source={SETTINGS} size={14} color={colors().primary} />}
          onPress={props.onManageAuth}
        />
        {props.onOpenOriginSite ? (
          <Button
            variant="text"
            size="sm"
            label="原站主页"
            accessibilityLabel="打开原站主页"
            leadingIcon={<Icon source={OPEN_IN_NEW} size={14} color={colors().onSurfaceVariant} />}
            onPress={props.onOpenOriginSite}
          />
        ) : null}
      </View>
    </View>
  );
}
