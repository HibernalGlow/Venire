// vendor/ptilo/flutter/lib/features/x/ui/x_dm_view.dart
// Rewritten from AST stub into a real typed NSH component ([V28-GEN-REWRITE-DIALOGS-X-REST-R46]).

import { Scroll, Text, View, signal } from "nsh";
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
      {rooms.length === 0 ? (
        <View class="flex-1 items-center justify-center p-[24px]">
          <Text class="text-[13px]" style={{ color: theme().colors.onSurfaceVariant }}>
            暂无私信会话
          </Text>
        </View>
      ) : null}
      <Scroll class="flex-1">
        <View class="p-[12px] gap-[8px]">
          {rooms.map((room) => {
            const selected = props.activeRoomId === room.id;
            return (
              <View
                role="button"
                accessibilityLabel={`会话：${room.title}`}
                onPress={() => props.onSelectRoom?.(room.id)}
              >
                <Card
                  variant={selected ? "filled" : "outlined"}
                  radius={14}
                  containerColor={selected ? "secondaryContainer" : "surfaceContainerLow"}
                >
                  <View class="flex-row items-center gap-[10px] p-[12px]">
                    <Avatar name={room.title} src={room.avatarUrl} size={36} />
                    <View class="flex-1 gap-[2px]">
                      <Text class="text-[13px] font-semibold" style={{ color: theme().colors.onSurface }}>
                        {room.title}
                      </Text>
                      {room.lastMessage ? (
                        <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
                          {room.lastMessage}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                </Card>
              </View>
            );
          })}
          {props.onLoadMoreRooms ? (
            <Button variant="text" label="加载更多会话" onPress={() => props.onLoadMoreRooms?.()} />
          ) : null}
        </View>
      </Scroll>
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
          {props.onBackToList ? (
            <IconButton icon="arrow_back" accessibilityLabel="返回会话列表" onPress={() => props.onBackToList?.()} />
          ) : null}
          <Text class="text-[15px] font-semibold" style={{ color: theme().colors.onSurface }}>
            会话消息
          </Text>
        </View>
        <View class="flex-row items-center gap-[4px]">
          <Button variant="text" label="刷新消息" onPress={() => props.onRefreshMessages?.()} />
          {props.onDeleteRoom && props.activeRoomId ? (
            <Button
              variant="text"
              label="删除 / 退出会话"
              onPress={() => props.activeRoomId && props.onDeleteRoom?.(props.activeRoomId)}
            />
          ) : null}
        </View>
      </View>
      <Divider />
      <Scroll class="flex-1">
        <View class="p-[12px] gap-[8px]">
          {props.onLoadOlderMessages ? (
            <Button variant="text" label="加载更早消息" onPress={() => props.onLoadOlderMessages?.()} />
          ) : null}
          {messages.map((msg) => (
            <Card
              variant="filled"
              radius={14}
              containerColor={msg.isMine ? "primaryContainer" : "surfaceContainerHigh"}
            >
              <View class="p-[10px] gap-[4px]">
                <View class="flex-row items-center justify-between gap-[8px]">
                  <Text class="text-[11px] font-medium" style={{ color: theme().colors.onSurfaceVariant }}>
                    {msg.senderName}
                  </Text>
                  {props.onDeleteMessage ? (
                    <View
                      role="button"
                      accessibilityLabel="删除消息"
                      onPress={() => props.onDeleteMessage?.(msg.id)}
                    >
                      <Text class="text-[11px]" style={{ color: theme().colors.error }}>
                        删除
                      </Text>
                    </View>
                  ) : null}
                </View>
                <Text class="text-[13px]" style={{ color: theme().colors.onSurface }}>
                  {msg.text}
                </Text>
              </View>
            </Card>
          ))}
        </View>
      </Scroll>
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
      {props.activeRoomId ? (
        <View class="flex-1">
          <Tree__XDmViewState__buildConversation {...props} />
        </View>
      ) : null}
    </View>
  );
}
