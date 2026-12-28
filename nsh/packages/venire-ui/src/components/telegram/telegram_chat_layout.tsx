// Rewritten NSH TSX implementation of vendor/ptilo/flutter/lib/features/telegram/telegram_chat_layout.dart
import { Scroll, Text, View, type JSX } from "nsh";
import { Badge, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface TelegramChatSummaryItem {
  readonly id: string;
  readonly title: string;
  readonly preview?: string;
  readonly timestamp?: string;
  readonly unreadCount?: number;
}

export interface TelegramChatLayoutProps {
  readonly chats?: readonly TelegramChatSummaryItem[];
  readonly activeChatId?: string | null;
  readonly isCompact?: boolean;
  readonly onSelectChat?: (chatId: string) => void;
  readonly detailSlot?: JSX.Element;
}

export function Tree__TelegramChatLayout__buildChats(props: TelegramChatLayoutProps = {}) {
  const themeState = useVenireExpressiveTheme();
  const chats = () => props.chats ?? [];

  const chatList = (
    <Scroll style={{ flex: 1 }}>
      <View
        testID="telegram-chat-list"
        class="flex-col"
        style={{ padding: 10, gap: 6 }}
      >
        {chats().length === 0 ? (
          <Card variant="filled" shape="large" containerColor="surfaceContainerLow">
            <View style={{ padding: 20, alignItems: "center" }}>
              <Text style={{ fontSize: 12.5, color: themeState().colors.onSurfaceVariant }}>
                暂无会话
              </Text>
            </View>
          </Card>
        ) : (
          chats().map((chat) => {
            const selected = chat.id === props.activeChatId;
            return (
              <Card
                testID={`telegram-chat-item-${chat.id}`}
                variant={selected ? "filled" : "outlined"}
                shape="large"
                containerColor={selected ? "secondaryContainer" : "surfaceContainerLow"}
              >
                <View
                  role="button"
                  accessibilityLabel={`打开会话：${chat.title}`}
                  onPress={() => props.onSelectChat?.(chat.id)}
                  class="flex-row items-center justify-between"
                  style={{ paddingHorizontal: 12, paddingVertical: 10, gap: 8, cursor: "pointer" }}
                >
                  <View class="flex-col" style={{ flex: 1, minWidth: 0, gap: 2 }}>
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: selected ? "800" : "700",
                        color: selected
                          ? themeState().colors.onSecondaryContainer
                          : themeState().colors.onSurface,
                        textOverflow: "ellipsis",
                      }}
                    >
                      {chat.title}
                    </Text>
                    {chat.preview ? (
                      <Text
                        style={{
                          fontSize: 11.5,
                          color: themeState().colors.onSurfaceVariant,
                          textOverflow: "ellipsis",
                        }}
                      >
                        {chat.preview}
                      </Text>
                    ) : null}
                  </View>
                  <View class="flex-col items-end" style={{ gap: 4, flexShrink: 0 }}>
                    {chat.timestamp ? (
                      <Text style={{ fontSize: 10, color: themeState().colors.onSurfaceVariant }}>
                        {chat.timestamp}
                      </Text>
                    ) : null}
                    {chat.unreadCount && chat.unreadCount > 0 ? (
                      <Badge
                        inline={true}
                        label={chat.unreadCount > 99 ? "99+" : String(chat.unreadCount)}
                        containerColor="primary"
                        contentColor="onPrimary"
                      />
                    ) : null}
                  </View>
                </View>
              </Card>
            );
          })
        )}
      </View>
    </Scroll>
  );

  if (props.isCompact) {
    return (
      <View
        testID="telegram-chat-layout"
        style={{ flex: 1, backgroundColor: themeState().colors.surface }}
      >
        {props.detailSlot ?? chatList}
      </View>
    );
  }

  return (
    <View
      testID="telegram-chat-layout"
      class="flex-row"
      style={{ flex: 1, backgroundColor: themeState().colors.surface }}
    >
      <View style={{ width: 296, backgroundColor: themeState().colors.surfaceContainerLow }}>
        {chatList}
      </View>
      <View style={{ width: 1, backgroundColor: themeState().colors.outlineVariant }} />
      <View style={{ flex: 1, minWidth: 0 }}>
        {props.detailSlot ?? (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
            <Text style={{ fontSize: 13, color: themeState().colors.onSurfaceVariant }}>
              选择一个会话以查看消息
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}
