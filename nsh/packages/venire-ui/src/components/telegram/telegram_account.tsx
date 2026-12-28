// Rewritten NSH TSX implementation of vendor/ptilo/flutter/lib/features/telegram/telegram_account.dart
import { Scroll, signal, Text, View, type JSX } from "nsh";
import { Badge, Button, Card, Chip, Divider } from "nsh-m3";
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
              {props.onRefresh ? (
                <Button
                  variant="tonal"
                  size="small"
                  accessibilityLabel="刷新账号状态"
                  label="刷新"
                  onPress={props.onRefresh}
                />
              ) : null}
              {props.onOpenProfile ? (
                <Button
                  variant="outlined"
                  size="small"
                  accessibilityLabel="查看资料页"
                  label="查看资料"
                  onPress={props.onOpenProfile}
                />
              ) : null}
              {profile?.authenticated && props.onLogout ? (
                <Button
                  variant="text"
                  size="small"
                  accessibilityLabel="退出登录"
                  label="退出登录"
                  onPress={props.onLogout}
                />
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
      <View class="flex-row items-center" style={{ gap: 6 }}>
        {(
          [
            { id: "media", label: "媒体" },
            { id: "messages", label: "消息" },
          ] as const
        ).map((item) => (
          <Chip
            variant="filter"
            selected={tab() === item.id}
            label={item.label}
            accessibilityLabel={`查看${item.label}`}
            onPress={() => {
              localTab.set(item.id);
              props.onTabChange?.(item.id);
            }}
          />
        ))}
      </View>
      <View style={{ flex: 1, minHeight: 0 }}>
        {tab() === "media" ? props.mediaSlot : props.messagesSlot}
      </View>
    </View>
  );
}
