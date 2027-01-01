// Rewritten NSH TSX implementation of vendor/ptilo/flutter/lib/features/telegram/ptilo_telegram_page.dart
// Uses connected ButtonGroup section tabs and supports embedded zero-top-inset mode.

import { signal, Text, View, type JSX } from "nsh";
import { Button, ButtonGroup, ButtonGroupItem, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export type PtiloTelegramSection = "chats" | "messages" | "account" | "settings";

export interface PtiloTelegramPageProps {
  readonly activeSection?: PtiloTelegramSection;
  readonly authenticated?: boolean;
  readonly embedded?: boolean;
  readonly showHeader?: boolean;
  readonly statusMessage?: string | null;
  readonly errorMessage?: string | null;
  readonly onSelectSection?: (section: PtiloTelegramSection) => void;
  readonly onLogout?: () => void;
  readonly onRetry?: () => void;
  readonly children?: JSX.Element;
}

const SECTION_OPTIONS: readonly { readonly id: PtiloTelegramSection; readonly label: string }[] = [
  { id: "chats", label: "会话" },
  { id: "messages", label: "消息" },
  { id: "account", label: "账号" },
  { id: "settings", label: "设置" },
];

export function Tree__siteFrame(props: {
  readonly title?: string;
  readonly embedded?: boolean;
  readonly showHeader?: boolean;
  readonly activeSection?: PtiloTelegramSection;
  readonly onSelectSection?: (section: PtiloTelegramSection) => void;
  readonly children?: JSX.Element;
} = {}) {
  const themeState = useVenireExpressiveTheme();
  const embedded = Boolean(props.embedded);
  const showHeader = props.showHeader ?? true;

  return (
    <View
      testID="telegram-site-frame"
      style={{ flex: 1, backgroundColor: themeState().colors.surface }}
    >
      {showHeader ? (
        <View
          testID="telegram-site-frame-header"
          class="flex-row items-center justify-between"
          style={{
            paddingHorizontal: embedded ? 10 : 14,
            paddingTop: embedded ? 4 : 10,
            paddingBottom: embedded ? 6 : 10,
            gap: 8,
            borderBottomWidth: 1,
            borderBottomColor: themeState().colors.outlineVariant,
          }}
        >
          {embedded ? null : (
            <Text style={{ fontSize: 15, fontWeight: "800", color: themeState().colors.onSurface }}>
              {props.title ?? "Telegram"}
            </Text>
          )}
          <ButtonGroup
            testID="telegram-section-tabs"
            variant="connected"
            size={embedded ? "extraSmall" : "small"}
            spacing={2}
          >
            {SECTION_OPTIONS.map((sec) => (
              <ButtonGroupItem
                testID={`telegram-section-tab-${sec.id}`}
                selected={props.activeSection === sec.id}
                accessibilityLabel={`切换 Telegram 分区：${sec.label}`}
                onPress={() => props.onSelectSection?.(sec.id)}
              >
                {sec.label}
              </ButtonGroupItem>
            ))}
          </ButtonGroup>
        </View>
      ) : null}
      <View style={{ flex: 1, minHeight: 0 }}>{props.children}</View>
    </View>
  );
}

export function Tree__PtiloTelegramPageState__logout(props: {
  readonly onLogout?: () => void;
  readonly busy?: boolean;
} = {}) {
  return (
    <Button
      testID="telegram-logout-btn"
      variant="outlined"
      size="small"
      loading={props.busy}
      accessibilityLabel="退出 Telegram 登录"
      label="退出登录"
      onPress={props.onLogout}
    />
  );
}

export function Tree__PtiloTelegramPageState_build(props: PtiloTelegramPageProps = {}) {
  const themeState = useVenireExpressiveTheme();
  const localSection = signal<PtiloTelegramSection>(props.activeSection ?? "chats");
  const section = () => props.activeSection ?? localSection();
  const embedded = () => Boolean(props.embedded);

  return (
    <Tree__siteFrame
      title="Telegram"
      embedded={embedded()}
      showHeader={props.showHeader}
      activeSection={section()}
      onSelectSection={(next) => {
        localSection.set(next);
        props.onSelectSection?.(next);
      }}
    >
      <View
        class="flex-col"
        style={{
          flex: 1,
          paddingHorizontal: embedded() ? 8 : 12,
          paddingTop: embedded() ? 4 : 12,
          paddingBottom: embedded() ? 8 : 12,
          gap: 10,
        }}
      >
        {props.errorMessage ? (
          <Card variant="outlined" shape="large" containerColor="surfaceContainer">
            <View
              class="flex-row items-center justify-between"
              style={{ paddingHorizontal: 14, paddingVertical: 10, gap: 8 }}
            >
              <Text style={{ fontSize: 12.5, color: themeState().colors.error, flex: 1 }}>
                {props.errorMessage}
              </Text>
              {props.onRetry ? (
                <Button
                  variant="tonal"
                  size="extraSmall"
                  accessibilityLabel="重试连接 Telegram"
                  label="重试"
                  onPress={props.onRetry}
                />
              ) : null}
            </View>
          </Card>
        ) : null}

        {props.children ?? (
          <Card variant="filled" shape="large" containerColor="surfaceContainerLow">
            <View class="flex-col items-center justify-center" style={{ padding: 28, gap: 10 }}>
              <Text style={{ fontSize: 14, fontWeight: "700", color: themeState().colors.onSurface }}>
                {props.authenticated ? `当前分区：${section()}` : "请先登录 Telegram 账号"}
              </Text>
              {props.statusMessage ? (
                <Text style={{ fontSize: 12, color: themeState().colors.onSurfaceVariant }}>
                  {props.statusMessage}
                </Text>
              ) : null}
              {props.authenticated && props.onLogout ? (
                <Tree__PtiloTelegramPageState__logout onLogout={props.onLogout} />
              ) : null}
            </View>
          </Card>
        )}
      </View>
    </Tree__siteFrame>
  );
}
