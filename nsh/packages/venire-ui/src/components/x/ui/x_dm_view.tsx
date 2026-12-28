// vendor/ptilo/flutter/lib/features/x/ui/x_dm_view.dart
// Rewritten from AST stub into a real typed NSH component ([V28-GEN-REWRITE-DIALOGS-X-REST-R46]).

import { Each, If, Pressable, ScrollView, Text, View, signal } from "nsh";
import { Avatar, Button, Card, Divider, IconButton, TextField } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../expressive/expressive_theme";

export interface XDmRoom {
  id: string;
  title: string;
  lastMessage?: string;
  updatedAt?: string;
  avatarUrl?: string;
  unreadCount?: number;
}

export interface XDmMessage {
  id: string;
  senderName: string;
  text: string;
  createdAt?: string;
  isMine?: boolean;
}

export interface XDmViewProps {
  rooms?: readonly XDmRoom[];
  activeRoomId?: string;
  messages?: readonly XDmMessage[];
  loading?: boolean;
  onSelectRoom?: (roomId: string) => void;
  onBackToList?: () => void;
  onRefreshRooms?: () => void;
  onLoadMoreRooms?: () => void;
  onRefreshMessages?: () => void;
  onLoadOlderMessages?: () => void;
  onDeleteRoom?: (roomId: string) => void;
  onDeleteMessage?: (messageId: string) => void;
  onSendMessage?: (text: string) => void;
}

export function Tree__XDmViewState__buildRoomList(props: XDmViewProps) {
  const theme = useVenireExpressiveTheme();
  const rooms = props.rooms ?? [];

  return (
    <View class="flex-1 gap-[8px]" style={{ backgroundColor: theme().colors.surface }}>
      <View class="flex-row items-center justify-between px-[16px] py-[10px]">
        <Text class="text-[16px] font-semibold" style={{ color: theme().colors.onSurface }}>
          私信
        </Text>
        <Button variant="text" label="刷新会话" onPress={() => props.onRefreshRooms?.()} />
      </View>
      <Divider />
      <If when={() => rooms.length === 0}>
        <View class="flex-1 items-center justify-center p-[24px]">
          <Text class="text-[13px]" style={{ color: theme().colors.onSurfaceVariant }}>
            暂无私信会话
          </Text>
        </View>
      </If>
      <ScrollView class="flex-1">
        <View class="p-[12px] gap-[8px]">
          <Each items={() => rooms} key={(room) => room.id}>
            {(room) => {
              const selected = props.activeRoomId === room().id;
              return (
                <Pressable
                  accessibilityLabel={`会话：${room().title}`}
                  onPress={() => props.onSelectRoom?.(room().id)}
                >
                  <Card
                    variant={selected ? "filled" : "outlined"}
                    radius={14}
                    containerColor={selected ? "secondaryContainer" : "surfaceContainerLow"}
                  >
                    <View class="flex-row items-center gap-[10px] p-[12px]">
                      <Avatar name={room().title} src={room().avatarUrl} size={36} />
                      <View class="flex-1 gap-[2px]">
                        <Text class="text-[13px] font-semibold" style={{ color: theme().colors.onSurface }}>
                          {room().title}
                        </Text>
                        <If when={() => Boolean(room().lastMessage)}>
                          <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
                            {room().lastMessage}
                          </Text>
                        </If>
                      </View>
                    </View>
                  </Card>
                </Pressable>
              );
            }}
          </Each>
          <If when={() => Boolean(props.onLoadMoreRooms)}>
            <Button variant="text" label="加载更多会话" onPress={() => props.onLoadMoreRooms?.()} />
          </If>
        </View>
      </ScrollView>
    </View>
  );
}

export function Tree__XDmViewState__buildConversation(props: XDmViewProps) {
  const theme = useVenireExpressiveTheme();
  const [draft, setDraft] = signal("");
  const messages = props.messages ?? [];

  const handleSend = () => {
    const text = draft().trim();
    if (!text) return;
    setDraft("");
    props.onSendMessage?.(text);
  };

  return (
    <View class="flex-1" style={{ backgroundColor: theme().colors.surface }}>
      <View class="flex-row items-center justify-between px-[12px] py-[8px] gap-[8px]">
        <View class="flex-row items-center gap-[6px]">
          <If when={() => Boolean(props.onBackToList)}>
            <IconButton icon="arrow_back" accessibilityLabel="返回会话列表" onPress={() => props.onBackToList?.()} />
          </If>
          <Text class="text-[15px] font-semibold" style={{ color: theme().colors.onSurface }}>
            会话消息
          </Text>
        </View>
        <View class="flex-row items-center gap-[4px]">
          <Button variant="text" label="刷新消息" onPress={() => props.onRefreshMessages?.()} />
          <If when={() => Boolean(props.onDeleteRoom && props.activeRoomId)}>
            <Button
              variant="text"
              label="删除 / 退出会话"
              onPress={() => props.activeRoomId && props.onDeleteRoom?.(props.activeRoomId)}
            />
          </If>
        </View>
      </View>
      <Divider />
      <ScrollView class="flex-1">
        <View class="p-[12px] gap-[8px]">
          <If when={() => Boolean(props.onLoadOlderMessages)}>
            <Button variant="text" label="加载更早消息" onPress={() => props.onLoadOlderMessages?.()} />
          </If>
          <Each items={() => messages} key={(msg) => msg.id}>
            {(msg) => (
              <Card
                variant="filled"
                radius={14}
                containerColor={msg().isMine ? "primaryContainer" : "surfaceContainerHigh"}
              >
                <View class="p-[10px] gap-[4px]">
                  <View class="flex-row items-center justify-between gap-[8px]">
                    <Text class="text-[11px] font-medium" style={{ color: theme().colors.onSurfaceVariant }}>
                      {msg().senderName}
                    </Text>
                    <If when={() => Boolean(props.onDeleteMessage)}>
                      <Pressable
                        accessibilityLabel="删除消息"
                        onPress={() => props.onDeleteMessage?.(msg().id)}
                      >
                        <Text class="text-[11px]" style={{ color: theme().colors.error }}>
                          删除
                        </Text>
                      </Pressable>
                    </If>
                  </View>
                  <Text class="text-[13px]" style={{ color: theme().colors.onSurface }}>
                    {msg().text}
                  </Text>
                </View>
              </Card>
            )}
          </Each>
        </View>
      </ScrollView>
      <Divider />
      <View class="flex-row items-center gap-[8px] p-[12px]">
        <View class="flex-1">
          <TextField
            value={draft()}
            placeholder="输入私信内容..."
            onChange={(val) => setDraft(val)}
          />
        </View>
        <Button variant="filled" label="发送" onPress={handleSend} />
      </View>
    </View>
  );
}

export function Tree__XDmViewState_build(props: XDmViewProps) {
  const theme = useVenireExpressiveTheme();
  return (
    <View class="flex-1 flex-row" style={{ backgroundColor: theme().colors.surface }}>
      <View class="flex-1">
        <Tree__XDmViewState__buildRoomList {...props} />
      </View>
      <If when={() => Boolean(props.activeRoomId)}>
        <View class="flex-1">
          <Tree__XDmViewState__buildConversation {...props} />
        </View>
      </If>
    </View>
  );
}
