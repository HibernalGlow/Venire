// Rewritten from vendor/ptilo/flutter/lib/features/me/ptilo_me_dialogs.dart
import { signal, Text, View } from "nsh";
import { Button, ButtonGroup, ButtonGroupItem, Divider, Icon, IconButton } from "nsh-m3";
import { CLOSE, SETTINGS } from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloAuthCredentialItem {
  readonly siteId: string;
  readonly siteName: string;
  readonly accountLabel?: string;
  readonly configured: boolean;
}

export interface PtiloAuthManageDialogProps {
  readonly open?: () => boolean;
  readonly items?: () => readonly PtiloAuthCredentialItem[];
  readonly loginTab?: number;
  readonly onChangeLoginTab?: (tab: number) => void;
  readonly onConfigure?: (siteId: string) => void;
  readonly onClear?: (siteId: string) => void;
  readonly onClose?: () => void;
  readonly testID?: string;
}

export function Tree_showPtiloAuthManageDialog(props: PtiloAuthManageDialogProps) {
  if (props.open && !props.open()) return null;
  return Tree__PtiloAuthManageDialogState_build(props);
}

export function Tree__PtiloAuthManageDialogState_build(props: PtiloAuthManageDialogProps) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;
  const selectedSiteId = signal<string | null>(null);
  const localLoginTab = signal<number>(props.loginTab ?? 0);
  const loginTab = () => props.loginTab ?? localLoginTab();
  const selectLoginTab = (next: number) => {
    localLoginTab.set(next);
    props.onChangeLoginTab?.(next);
  };
  const items = () => (props.items ? props.items() : []);

  return (
    <View
      testID={props.testID ?? "ptilo-auth-manage-dialog"}
      accessibilityLabel="站点凭据管理"
      class="w-full max-w-[480px] rounded-[24px] p-[20px]"
      style={{
        backgroundColor: colors().surfaceContainerHigh,
        borderWidth: 1,
        borderColor: colors().outlineVariant,
      }}
    >
      <View class="flex-row items-center justify-between gap-[8px]">
        <View
          class="flex-row items-center gap-[8px] flex-1 min-w-0"
          style={{ flexShrink: 1, minWidth: 0 }}
        >
          <Icon source={SETTINGS} size={20} color={colors().primary} />
          <Text
            class="text-[18px] font-bold truncate"
            style={{ color: colors().onSurface, flexShrink: 1 }}
          >
            站点凭据管理
          </Text>
        </View>
        <IconButton
          accessibilityLabel="关闭站点凭据管理弹窗"
          variant="standard"
          size={36}
          onPress={props.onClose}
        >
          <Icon source={CLOSE} size={18} color={colors().onSurfaceVariant} />
        </IconButton>
      </View>

      <Text
        class="text-[12px] mt-[4px]"
        style={{ color: colors().onSurfaceVariant, flexShrink: 1 }}
      >
        凭据仅保存在本地安全存储中，不会上传到第三方服务。
      </Text>

      <View class="my-[12px]">
        <Divider orientation="horizontal" thickness={1} />
      </View>

      <View class="mb-[12px]">
        <ButtonGroup
          testID="ptilo_auth_login_tab_group"
          variant="connected"
          spacing={2}
        >
          <ButtonGroupItem
            testID="ptilo_auth_login_tab_pkce"
            selected={loginTab() === 0}
            label="PKCE 授权登录"
            onPress={() => selectLoginTab(0)}
          />
          <ButtonGroupItem
            testID="ptilo_auth_login_tab_token"
            selected={loginTab() === 1}
            label="Token 登录"
            onPress={() => selectLoginTab(1)}
          />
        </ButtonGroup>
      </View>

      {items().length === 0 ? (
        <View
          class="rounded-[16px] p-[16px] items-center"
          style={{ backgroundColor: colors().surfaceContainer }}
        >
          <Text
            class="text-[14px] font-semibold text-center"
            style={{ color: colors().onSurface, flexShrink: 1 }}
          >
            暂无可配置的站点凭据
          </Text>
          <Text
            class="text-[12px] mt-[4px] text-center"
            style={{ color: colors().onSurfaceVariant, flexShrink: 1 }}
          >
            可前往设置或站点登录页添加凭据后在此统一管理。
          </Text>
        </View>
      ) : (
        <View class="flex-col gap-[8px]">
          {items().map((item) => {
            const isSelected = () => selectedSiteId() === item.siteId;
            return (
              <View
                role="button"
                accessibilityLabel={`${item.siteName}，${item.configured ? (item.accountLabel ?? "已配置凭据") : "未配置"}`}
                accessibilityState={{ selected: isSelected() }}
                onPress={() => selectedSiteId.set(item.siteId)}
                class="rounded-[16px] px-[14px] py-[10px] flex-row flex-wrap items-center justify-between gap-[8px]"
                style={{
                  backgroundColor: isSelected()
                    ? colors().secondaryContainer
                    : colors().surfaceContainer,
                  borderWidth: 1,
                  borderColor: isSelected()
                    ? colors().primary
                    : colors().outlineVariant,
                }}
              >
                <View class="flex-1 min-w-0" style={{ flexShrink: 1, minWidth: 0 }}>
                  <Text
                    class="text-[14px] font-semibold truncate"
                    style={{
                      color: isSelected()
                        ? colors().onSecondaryContainer
                        : colors().onSurface,
                    }}
                  >
                    {item.siteName}
                  </Text>
                  <Text
                    class="text-[12px] truncate"
                    style={{
                      color: isSelected()
                        ? colors().onSecondaryContainer
                        : item.configured
                          ? colors().primary
                          : colors().onSurfaceVariant,
                    }}
                  >
                    {item.configured
                      ? item.accountLabel ?? "已配置凭据"
                      : "未配置"}
                  </Text>
                </View>
                <View class="flex-row items-center gap-[6px] shrink-0">
                  <Button
                    variant="tonal"
                    size="sm"
                    label={item.configured ? "更新" : "配置"}
                    onPress={() => props.onConfigure?.(item.siteId)}
                  />
                  {item.configured ? (
                    <Button
                      variant="text"
                      size="sm"
                      label="清除"
                      onPress={() => props.onClear?.(item.siteId)}
                    />
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>
      )}

      <View class="flex-row justify-end mt-[16px]">
        <Button variant="outlined" size="sm" label="完成" onPress={props.onClose} />
      </View>
    </View>
  );
}
