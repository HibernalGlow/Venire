// Rewritten NSH TSX implementation of vendor/ptilo/flutter/lib/features/telegram/telegram_chats.dart
import { signal, Text, View, type JSX } from "nsh";
import { Button, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  Tree__TelegramChatLayout__buildChats,
  type TelegramChatSummaryItem,
} from "./telegram_chat_layout.gen";

export interface TelegramChatsProps {
  readonly chats?: readonly TelegramChatSummaryItem[];
  readonly activeChatId?: string | null;
  readonly isCompact?: boolean;
  readonly detailTitle?: string;
  readonly detailBody?: JSX.Element;
  readonly onSelectChat?: (chatId: string) => void;
  readonly onOpenLink?: (url: string) => void;
  readonly onCloseDetail?: () => void;
}

export function Tree__ChatsState__openLink(props: {
  readonly url?: string;
  readonly label?: string;
  readonly onOpenLink?: (url: string) => void;
} = {}) {
  const url = props.url ?? "";
  if (!url) return null;
  return (
    <Button
      variant="text"
      size="extraSmall"
      accessibilityLabel={props.label ? `打开链接：${props.label}` : `打开链接：${url}`}
      label={props.label ?? url}
      onPress={() => props.onOpenLink?.(url)}
    />
  );
}

export function Tree__ChatsState__buildDetailShell(props: TelegramChatsProps = {}) {
  const themeState = useVenireExpressiveTheme();
  return (
    <Card
      testID="telegram-chat-detail-shell"
      variant="filled"
      shape="large"
      containerColor="surfaceContainerLowest"
    >
      <View class="flex-col" style={{ flex: 1, padding: 12, gap: 10 }}>
        <View class="flex-row items-center justify-between">
          <Text style={{ fontSize: 14, fontWeight: "800", color: themeState().colors.onSurface }}>
            {props.detailTitle ?? "会话详情"}
          </Text>
          {props.onCloseDetail ? (
            <Button
              variant="text"
              size="extraSmall"
              accessibilityLabel="关闭会话详情"
              label="关闭"
              onPress={props.onCloseDetail}
            />
          ) : null}
        </View>
        <View style={{ flex: 1, minHeight: 0 }}>{props.detailBody}</View>
      </View>
    </Card>
  );
}

export function Tree__ChatsState_build(props: TelegramChatsProps = {}) {
  const localSelected = signal<string | null>(props.activeChatId ?? null);
  const activeId = () => (props.activeChatId !== undefined ? props.activeChatId : localSelected());

  return (
    <Tree__TelegramChatLayout__buildChats
      chats={props.chats}
      activeChatId={activeId()}
      isCompact={props.isCompact}
      onSelectChat={(chatId) => {
        localSelected.set(chatId);
        props.onSelectChat?.(chatId);
      }}
      detailSlot={
        props.detailBody ? (
          <Tree__ChatsState__buildDetailShell {...props} />
        ) : undefined
      }
    />
  );
}
