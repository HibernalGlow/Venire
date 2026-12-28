// Standalone adapter for XDmView room list & message bubble rows (`x_dm_view.dart`).
// Offline read-only fixtures only; never sends messages or modifies real accounts.
// Reuses `nsh-m3@0.3.3` `Badge` and `Button`.
import { Text, View } from "nsh";
import { Badge, Button } from "nsh-m3";
import { xRowIdentity } from "./x_formatters";
import type { XUiScheme } from "./x_tokens";

export interface XDmRoomItem {
  readonly id: string;
  readonly title?: string;
  readonly isGroup?: boolean;
  readonly unread?: boolean;
  readonly lastMessageText?: string;
}

export interface XDmMessageItem {
  readonly id: string;
  readonly senderId?: string;
  readonly text: string;
  readonly timeLabel?: string;
}

export function XDmRoomRow(props: {
  readonly room: XDmRoomItem;
  readonly selected?: boolean;
  readonly scheme: () => XUiScheme;
  readonly onSelect?: (room: XDmRoomItem) => void;
}) {
  const title = () => {
    const t = (props.room.title ?? "").trim();
    return t.length > 0 ? t : props.room.id;
  };
  const preview = () => (props.room.lastMessageText ?? "").trim();
  const rowId = () => xRowIdentity("x_dm_room", props.room.id, 0);

  return (
    <View
      testID={rowId()}
      role="button"
      accessibilityLabel={`私信会话 ${title()}${props.room.unread ? "，有未读消息" : ""}`}
      accessibilityState={{ selected: !!props.selected }}
      onPress={() => props.onSelect?.(props.room)}
      style={{
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderRadius: 12,
        columnGap: 10,
        backgroundColor: props.selected
          ? props.scheme().secondaryContainer
          : props.scheme().surfaceLow,
      }}
    >
      <View
        accessibilityLabel={props.room.isGroup ? "群聊会话" : "单聊会话"}
        style={{
          width: 34,
          height: 34,
          borderRadius: 17,
          backgroundColor: props.scheme().surfaceHighest,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text style={{ fontSize: 12, fontWeight: "700", color: props.scheme().onSurface }}>
          {props.room.isGroup ? "群" : "人"}
        </Text>
      </View>
      <View style={{ flex: 1, flexDirection: "column", rowGap: 2, minWidth: 0 }}>
        <Text
          class="line-clamp-1"
          style={{
            fontSize: 13,
            fontWeight: "600",
            color: props.selected ? props.scheme().onSecondaryContainer : props.scheme().onSurface,
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {title()}
        </Text>
        <If when={preview().length > 0}>
          <Text
            class="line-clamp-1"
            style={{
              fontSize: 11.5,
              color: props.scheme().onSurfaceVariant,
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {preview()}
          </Text>
        </If>
      </View>
      <If when={!!props.room.unread}>
        <Badge
          testID={`${rowId()}_unread`}
          inline
          accessibilityLabel="未读消息"
          containerColor="primary"
        />
      </If>
    </View>
  );
}

export function XDmMessageRow(props: {
  readonly message: XDmMessageItem;
  readonly myUserId?: string;
  readonly scheme: () => XUiScheme;
  readonly onDeleteMessage?: (messageId: string) => void;
}) {
  const isMe = () =>
    props.myUserId != null &&
    props.myUserId.length > 0 &&
    props.message.senderId === props.myUserId;
  const msgId = () => xRowIdentity("x_dm_msg", props.message.id, 0);

  return (
    <View
      testID={msgId()}
      accessibilityLabel={`${isMe() ? "我的消息" : "对方消息"}：${props.message.text}`}
      style={{
        width: "100%",
        flexDirection: "row",
        justifyContent: isMe() ? "flex-end" : "flex-start",
      }}
    >
      <View
        style={{
          maxWidth: 420,
          paddingHorizontal: 12,
          paddingVertical: 8,
          borderRadius: 14,
          flexDirection: "row",
          alignItems: "flex-end",
          columnGap: 8,
          backgroundColor: isMe()
            ? props.scheme().primaryContainer
            : props.scheme().surfaceHighest,
        }}
      >
        <View style={{ flexDirection: "column", rowGap: 2, flexShrink: 1, minWidth: 0 }}>
          <Text
            style={{
              fontSize: 12.5,
              color: isMe() ? props.scheme().onPrimaryContainer : props.scheme().onSurface,
            }}
          >
            {props.message.text}
          </Text>
          <If when={(props.message.timeLabel ?? "").length > 0}>
            <Text style={{ fontSize: 10.5, color: props.scheme().onSurfaceVariant }}>
              {props.message.timeLabel ?? ""}
            </Text>
          </If>
        </View>
        <If when={isMe()}>
          <Button
            testID={`x_dm_delete_${props.message.id}`}
            accessibilityLabel="删除消息"
            variant="text"
            size="extraSmall"
            label="删"
            onPress={() => {
              if (props.message.id.length > 0) props.onDeleteMessage?.(props.message.id);
            }}
          />
        </If>
      </View>
    </View>
  );
}
