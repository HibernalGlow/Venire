// Rewritten NSH TSX implementation of vendor/ptilo/flutter/lib/features/telegram/telegram_account.dart
// Reuses shared PtiloArtistHeroBanner + connected ButtonGroup tabs + embedded zero top inset.

import { Scroll, signal, Text, View, type JSX } from "nsh";
import { Badge, ButtonGroup, ButtonGroupItem, Card, Divider, Icon, IconButton } from "nsh-m3";
import { CONTENT_COPY } from "nsh-m3/icons/rounded";
import {
  PtiloArtistHeroBanner,
  type ArtistHeroMetric,
} from "../detail/ptilo_artist_hero_banner";
import { DetailGlyph } from "../detail/DetailGlyph";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface TelegramAccountProfile {
  readonly id: string;
  readonly displayName: string;
  readonly username?: string;
  readonly phoneMasked?: string;
  readonly bio?: string;
  readonly avatarUrl?: string;
  readonly bannerUrl?: string;
  readonly verified?: boolean;
  readonly authenticated: boolean;
  readonly mediaCount?: number;
  readonly messagesCount?: number;
}

export type TelegramProfileTab = "media" | "messages";

export interface TelegramAccountPaneProps {
  readonly profile?: TelegramAccountProfile | null;
  readonly embedded?: boolean;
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
  const embedded = Boolean(props.embedded);

  return (
    <Scroll style={{ flex: 1, backgroundColor: themeState().colors.surface }}>
      <View
        testID="telegram-account-pane"
        class="flex-col"
        style={{
          paddingHorizontal: embedded ? 12 : 16,
          paddingTop: embedded ? 0 : 16,
          paddingBottom: 16,
          gap: 14,
        }}
      >
        {embedded ? null : (
          <Tree__SectionHeader_build title="Telegram 账号" subtitle="当前连接会话与账户信息" />
        )}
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
  readonly wide?: boolean;
  readonly embedded?: boolean;
  readonly showTopBar?: boolean;
  readonly onBack?: () => void;
  readonly onRefresh?: () => void;
  readonly onCopyUsername?: () => void;
  readonly onHandoffMedia?: () => void;
  readonly onTabChange?: (tab: TelegramProfileTab) => void;
  readonly mediaSlot?: JSX.Element;
  readonly messagesSlot?: JSX.Element;
}

export function Tree__PtiloTelegramProfilePageState_build(
  props: PtiloTelegramProfilePageProps = {},
) {
  const themeState = useVenireExpressiveTheme();
  const colors = () => themeState().colors;
  const localTab = signal<TelegramProfileTab>(props.activeTab ?? "media");
  const tab = () => props.activeTab ?? localTab();
  const embedded = () => Boolean(props.embedded);
  const wide = () => props.wide ?? true;
  const showTopBar = () => props.showTopBar ?? !embedded();
  const profile = () => props.profile;
  const displayName = () => profile()?.displayName?.trim() || "个人资料";
  const subtitle = () =>
    profile()?.username ? `@${profile()!.username!.replace(/^@+/, "")}` : undefined;

  const metrics = (): readonly ArtistHeroMetric[] => {
    const p = profile();
    const list: ArtistHeroMetric[] = [];
    if (p?.mediaCount !== undefined) {
      list.push({ label: "媒体", count: p.mediaCount, highlighted: p.mediaCount > 0 });
    }
    if (p?.messagesCount !== undefined) {
      list.push({ label: "消息", count: p.messagesCount });
    }
    return list;
  };

  const heroActions = (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      {props.onHandoffMedia ? (
        <IconButton
          testID="telegram_profile_handoff_media_btn"
          accessibilityLabel="转交媒体查看"
          variant="tonal"
          size="small"
          onPress={props.onHandoffMedia}
        >
          <DetailGlyph name="book" size={16} color={() => colors().onSecondaryContainer} />
        </IconButton>
      ) : null}
      {props.onCopyUsername && subtitle() ? (
        <IconButton
          testID="telegram_profile_copy_username_btn"
          accessibilityLabel={`复制 ${subtitle()}`}
          variant="tonal"
          size="small"
          onPress={props.onCopyUsername}
        >
          <Icon source={CONTENT_COPY} size={16} color="onSecondaryContainer" />
        </IconButton>
      ) : null}
    </View>
  );

  const badge = profile()?.verified ? (
    <View
      style={{
        width: 18,
        height: 18,
        borderRadius: 999,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colors().primaryContainer,
      }}
    >
      <DetailGlyph name="check" size={11} color={() => colors().onPrimaryContainer} />
    </View>
  ) : (
    <Badge
      inline={true}
      label={profile()?.authenticated ? "已连接" : "离线"}
      containerColor={profile()?.authenticated ? "primaryContainer" : "surfaceContainerHighest"}
      contentColor={profile()?.authenticated ? "onPrimaryContainer" : "onSurfaceVariant"}
    />
  );

  return (
    <View
      testID="telegram-profile-page"
      class="flex-col"
      style={{
        flex: 1,
        paddingTop: embedded() ? 0 : 8,
        gap: 8,
        backgroundColor: colors().surface,
      }}
    >
      {showTopBar() ? (
        <View
          testID="telegram_profile_top_bar"
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingHorizontal: 12,
            paddingVertical: 4,
            gap: 8,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
              flex: 1,
              minWidth: 0,
            }}
          >
            {props.onBack ? (
              <IconButton
                testID="telegram_profile_back_btn"
                accessibilityLabel="返回"
                variant="tonal"
                size="small"
                onPress={props.onBack}
              >
                <DetailGlyph name="back" size={18} color={() => colors().onSurface} />
              </IconButton>
            ) : null}
            <Tree__SectionHeader_build title={displayName()} subtitle={subtitle()} />
          </View>
          {props.onRefresh ? (
            <IconButton
              testID="telegram_profile_refresh_btn"
              accessibilityLabel="刷新资料"
              variant="tonal"
              size="small"
              onPress={props.onRefresh}
            >
              <DetailGlyph name="refresh" size={16} color={() => colors().onSecondaryContainer} />
            </IconButton>
          ) : null}
        </View>
      ) : null}

      <PtiloArtistHeroBanner
        artistName={displayName()}
        artistSubtitle={subtitle()}
        bio={profile()?.bio}
        avatar={profile()?.avatarUrl}
        backgroundImage={profile()?.bannerUrl}
        metrics={metrics()}
        wide={wide()}
        embedded={embedded()}
        badge={badge}
        actions={heroActions}
      />

      <View style={{ paddingHorizontal: 12 }}>
        <ButtonGroup
          testID="telegram_profile_tabs"
          variant="connected"
          size={wide() ? "small" : "extraSmall"}
          spacing={2}
        >
          {(
            [
              { id: "media", label: "媒体" },
              { id: "messages", label: "消息" },
            ] as const
          ).map((item) => (
            <ButtonGroupItem
              testID={`telegram_profile_tab_${item.id}`}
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
      </View>

      <View style={{ flex: 1, minHeight: 0, paddingHorizontal: 12 }}>
        {tab() === "media" ? props.mediaSlot : props.messagesSlot}
      </View>
    </View>
  );
}
