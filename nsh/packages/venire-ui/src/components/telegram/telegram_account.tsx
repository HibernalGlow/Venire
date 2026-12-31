// Rewritten NSH TSX implementation of vendor/ptilo/flutter/lib/features/telegram/telegram_account.dart
import { Scroll, signal, Text, View, type JSX } from "nsh";
import { Badge, Button, ButtonGroup, ButtonGroupItem, Card, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface TelegramAccountProfile {
  readonly id: string;
  readonly displayName: string;
  readonly username?: string;
  readonly phoneMasked?: string;
  readonly bio?: string;
  readonly authenticated: boolean;
}

export type TelegramProfileTab = "media" | "messages";

export interface TelegramAccountPaneProps {
  readonly profile?: TelegramAccountProfile | null;
  readonly onLogout?: () => void;
  readonly onRefresh?: () => void;
  readonly onOpenProfile?: () => void;
}

export function Tree__SectionHeader_build(props: {
  readonly title?: string;
  readonly subtitle?: string;
} = {}) {
  const themeState = useVenireExpressiveTheme();
  return (
    <View class="flex-col" style={{ gap: 2 }}>
      <Text style={{ fontSize: 13.5, fontWeight: "800", color: themeState().colors.onSurface }}>
        {props.title ?? ""}
      </Text>
      {props.subtitle ? (
        <Text style={{ fontSize: 11, color: themeState().colors.onSurfaceVariant }}>
          {props.subtitle}
        </Text>
      ) : null}
    </View>
  );
}

export function Tree__TelegramAccountPane_build(props: TelegramAccountPaneProps = {}) {
  const themeState = useVenireExpressiveTheme();
  const profile = props.profile;

  return (
    <Scroll style={{ flex: 1, backgroundColor: themeState().colors.surface }}>
      <View testID="telegram-account-pane" class="flex-col" style={{ padding: 16, gap: 14 }}>
        <Tree__SectionHeader_build title="Telegram 账号" subtitle="当前连接会话与账户信息" />
        <Card variant="outlined" shape="extraLarge" containerColor="surfaceContainerLow">
          <View class="flex-col" style={{ padding: 16, gap: 10 }}>
            <View class="flex-row items-center justify-between">
              <Text style={{ fontSize: 15, fontWeight: "800", color: themeState().colors.onSurface }}>
                {profile?.displayName ?? "未登录"}
              </Text>
              <Badge
                inline={true}
                label={profile?.authenticated ? "已连接" : "离线"}
                containerColor={profile?.authenticated ? "primaryContainer" : "surfaceContainerHighest"}
                contentColor={profile?.authenticated ? "onPrimaryContainer" : "onSurfaceVariant"}
              />
            </View>
            {profile?.username ? (
              <Text style={{ fontSize: 12, color: themeState().colors.onSurfaceVariant }}>
                {`@${profile.username}`}
              </Text>
            ) : null}
            {profile?.phoneMasked ? (
              <Text style={{ fontSize: 12, color: themeState().colors.onSurfaceVariant }}>
                {profile.phoneMasked}
              </Text>
            ) : null}
            {profile?.bio ? (
              <>
                <Divider />
                <Text style={{ fontSize: 12.5, color: themeState().colors.onSurface }}>
                  {profile.bio}
                </Text>
              </>
            ) : null}
            <View class="flex-row items-center justify-end" style={{ gap: 8, paddingTop: 4 }}>
              {props.onRefresh || props.onOpenProfile || (profile?.authenticated && props.onLogout) ? (
                <ButtonGroup variant="connected" size="small" spacing={2}>
                  {props.onRefresh ? (
                    <ButtonGroupItem accessibilityLabel="刷新账号状态" onPress={props.onRefresh}>
                      刷新
                    </ButtonGroupItem>
                  ) : null}
                  {props.onOpenProfile ? (
                    <ButtonGroupItem accessibilityLabel="查看资料页" onPress={props.onOpenProfile}>
                      查看资料
                    </ButtonGroupItem>
                  ) : null}
                  {profile?.authenticated && props.onLogout ? (
                    <ButtonGroupItem accessibilityLabel="退出登录" onPress={props.onLogout}>
                      退出登录
                    </ButtonGroupItem>
                  ) : null}
                </ButtonGroup>
              ) : null}
            </View>
          </View>
        </Card>
      </View>
    </Scroll>
  );
}

export interface PtiloTelegramProfilePageProps {
  readonly profile?: TelegramAccountProfile | null;
  readonly activeTab?: TelegramProfileTab;
  readonly onTabChange?: (tab: TelegramProfileTab) => void;
  readonly mediaSlot?: JSX.Element;
  readonly messagesSlot?: JSX.Element;
}

export function Tree__PtiloTelegramProfilePageState_build(
  props: PtiloTelegramProfilePageProps = {},
) {
  const themeState = useVenireExpressiveTheme();
  const localTab = signal<TelegramProfileTab>(props.activeTab ?? "media");
  const tab = () => props.activeTab ?? localTab();

  return (
    <View
      testID="telegram-profile-page"
      class="flex-col"
      style={{ flex: 1, padding: 14, gap: 12, backgroundColor: themeState().colors.surface }}
    >
      <Tree__SectionHeader_build
        title={props.profile?.displayName ?? "个人资料"}
        subtitle={props.profile?.username ? `@${props.profile.username}` : undefined}
      />
      <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
        {(
          [
            { id: "media", label: "媒体" },
            { id: "messages", label: "消息" },
          ] as const
        ).map((item) => (
          <ButtonGroupItem
            selected={tab() === item.id}
            accessibilityLabel={`查看${item.label}`}
            onPress={() => {
              localTab.set(item.id);
              props.onTabChange?.(item.id);
            }}
          >
            {item.label}
          </ButtonGroupItem>
        ))}
      </ButtonGroup>
      <View style={{ flex: 1, minHeight: 0 }}>
        {tab() === "media" ? props.mediaSlot : props.messagesSlot}
      </View>
    </View>
  );
}
