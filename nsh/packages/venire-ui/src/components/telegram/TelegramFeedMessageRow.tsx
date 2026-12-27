// Standalone adapter for Telegram feed message card row (`telegram_thread.dart:908-996`).
import { Text, View } from "nsh";
import { formatTelegramMessageTime } from "./telegram_formatters";
import { TelegramMediaGroupBadge } from "./TelegramMediaGroupBadge";
import type { TelegramUiScheme } from "./telegram_tokens";

export interface TelegramFeedMessageItem {
  readonly id: number;
  readonly senderName?: string;
  readonly chatTitle: string;
  readonly sentAtMs: number;
  readonly forwardedFromName?: string;
  readonly text: string;
  readonly mediaCount?: number;
  readonly tags?: ReadonlyArray<string>;
}

export function TelegramFeedMessageRow(props: {
  readonly item: TelegramFeedMessageItem;
  readonly scheme: () => TelegramUiScheme;
  readonly onOpenWork?: (item: TelegramFeedMessageItem) => void;
  readonly onSearchTag?: (tag: string) => void;
}) {
  const sender = () => {
    const s = (props.item.senderName ?? "").trim();
    return s.length > 0 ? s : props.item.chatTitle;
  };
  const timeLabel = () => formatTelegramMessageTime(props.item.sentAtMs);

  return (
    <View
      testID={`telegram-feed-card-${props.item.id}`}
      style={{
        width: "100%",
        borderRadius: 16,
        backgroundColor: props.scheme().surfaceLow,
        padding: 12,
        flexDirection: "column",
        rowGap: 8,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", columnGap: 10 }}>
        <View
          style={{
            width: 34,
            height: 34,
            borderRadius: 17,
            backgroundColor: props.scheme().secondaryContainer,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text
            style={{
              fontSize: 13,
              fontWeight: "700",
              color: props.scheme().onSecondaryContainer,
            }}
          >
            {sender().slice(0, 1).toUpperCase() || "?"}
          </Text>
        </View>
        <View style={{ flex: 1, flexDirection: "column", rowGap: 1 }}>
          <Text style={{ fontSize: 13, fontWeight: "700", color: props.scheme().onSurface }}>
            {sender()}
          </Text>
          <Text style={{ fontSize: 11, color: props.scheme().onSurfaceVariant }}>
            {timeLabel()}
          </Text>
        </View>
        <If when={(props.item.forwardedFromName ?? "").length > 0}>
          <Text style={{ fontSize: 11, fontWeight: "600", color: props.scheme().primary }}>
            {`转发自 ${props.item.forwardedFromName}`}
          </Text>
        </If>
        <If when={(props.item.mediaCount ?? 0) > 1}>
          <TelegramMediaGroupBadge count={props.item.mediaCount ?? 0} />
        </If>
        <View
          role="button"
          accessibilityLabel="作品详情"
          onPress={() => props.onOpenWork?.(props.item)}
          style={{
            paddingHorizontal: 8,
            paddingVertical: 4,
            borderRadius: 8,
            backgroundColor: props.scheme().surfaceHigh,
          }}
        >
          <Text style={{ fontSize: 11, color: props.scheme().onSurface }}>{"详情"}</Text>
        </View>
      </View>
      <If when={props.item.text.length > 0}>
        <Text style={{ fontSize: 12.5, color: props.scheme().onSurface }}>{props.item.text}</Text>
      </If>
      <If when={(props.item.tags?.length ?? 0) > 0}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
          <Each of={props.item.tags ?? []} key="self">
            {(tag) => (
              <View
                role="button"
                onPress={() => props.onSearchTag?.(tag)}
                style={{
                  paddingHorizontal: 8,
                  paddingVertical: 3,
                  borderRadius: 999,
                  backgroundColor: props.scheme().surfaceHigh,
                }}
              >
                <Text style={{ fontSize: 11, color: props.scheme().onSurfaceVariant }}>
                  {`#${tag}`}
                </Text>
              </View>
            )}
          </Each>
        </View>
      </If>
    </View>
  );
}

export function TelegramFeedStatePane(props: {
  readonly items: () => ReadonlyArray<TelegramFeedMessageItem>;
  readonly error?: string | null;
  readonly loading?: boolean;
  readonly scheme: () => TelegramUiScheme;
  readonly onRetry?: () => void;
  readonly onOpenWork?: (item: TelegramFeedMessageItem) => void;
  readonly onSearchTag?: (tag: string) => void;
}) {
  return (
    <View style={{ flexDirection: "column", rowGap: 8, width: "100%" }}>
      <If when={props.error != null}>
        <View
          testID="tg_feed_error_banner"
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            padding: 12,
            borderRadius: 12,
            backgroundColor: props.scheme().surfaceHigh,
            columnGap: 8,
          }}
        >
          <Text style={{ fontSize: 12, color: props.scheme().error, flex: 1 }}>
            {props.error ?? ""}
          </Text>
          <If when={props.onRetry != null}>
            <View
              testID="tg_feed_retry_btn"
              role="button"
              accessibilityLabel="重试"
              disabled={!!props.loading}
              onPress={() => {
                if (!props.loading) props.onRetry?.();
              }}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 4,
                borderRadius: 8,
                backgroundColor: props.scheme().secondaryContainer,
                opacity: props.loading ? 0.5 : 1,
              }}
            >
              <Text style={{ fontSize: 11.5, fontWeight: "600", color: props.scheme().onSecondaryContainer }}>
                {"重试"}
              </Text>
            </View>
          </If>
        </View>
      </If>
      <If when={props.items().length === 0 && props.error == null && !props.loading}>
        <View
          testID="tg_feed_empty"
          style={{ padding: 20, alignItems: "center", justifyContent: "center" }}
        >
          <Text style={{ fontSize: 12.5, color: props.scheme().onSurfaceVariant }}>{"暂无消息"}</Text>
        </View>
      </If>
      <If when={props.items().length > 0}>
        <Each of={props.items()} key="id">
          {(item) => (
            <TelegramFeedMessageRow
              item={item}
              scheme={props.scheme}
              onOpenWork={props.onOpenWork}
              onSearchTag={props.onSearchTag}
            />
          )}
        </Each>
      </If>
    </View>
  );
}
