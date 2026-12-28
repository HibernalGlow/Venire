// Adapter for Telegram feed message card row (`telegram_thread.dart:908-996`).
// Reuses `nsh-m3@0.3.3` `Avatar`, `Button`, `Card`, `Chip`, `LoadingIndicator`.
import { Text, View } from "nsh";
import { Avatar, Button, Card, Chip, LoadingIndicator } from "nsh-m3";
import { formatTelegramMessageTime, truncateTelegramText } from "./telegram_formatters";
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
  readonly maxTextChars?: number;
  readonly onOpenWork?: (item: TelegramFeedMessageItem) => void;
  readonly onSearchTag?: (tag: string) => void;
}) {
  const sender = () => {
    const s = (props.item.senderName ?? "").trim();
    return s.length > 0 ? s : props.item.chatTitle;
  };
  const timeLabel = () => formatTelegramMessageTime(props.item.sentAtMs);
  const bodyText = () =>
    truncateTelegramText(props.item.text, props.maxTextChars ?? 160);

  return (
    <Card
      testID={`telegram-feed-card-${props.item.id}`}
      variant="filled"
      radius={16}
      containerColor="surfaceContainerLow"
      accessibilityLabel={`${sender()} 的消息，${timeLabel()}`}
    >
      <View style={{ padding: 12, flexDirection: "column", rowGap: 8 }}>
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 10 }}>
          <Avatar
            name={sender()}
            size={34}
            tone="secondary"
            accessibilityLabel={`${sender()} 头像`}
          />
          <View style={{ flex: 1, flexDirection: "column", rowGap: 1 }}>
            <Text style={{ fontSize: 13, fontWeight: "700", color: props.scheme().onSurface }}>
              {truncateTelegramText(sender(), 32)}
            </Text>
            <Text style={{ fontSize: 11, color: props.scheme().onSurfaceVariant }}>
              {timeLabel()}
            </Text>
          </View>
          <If when={(props.item.forwardedFromName ?? "").length > 0}>
            <Text style={{ fontSize: 11, fontWeight: "600", color: props.scheme().primary }}>
              {`转发自 ${truncateTelegramText(props.item.forwardedFromName, 20)}`}
            </Text>
          </If>
          <If when={(props.item.mediaCount ?? 0) > 1}>
            <TelegramMediaGroupBadge count={props.item.mediaCount ?? 0} />
          </If>
          <Button
            testID={`telegram-feed-detail-${props.item.id}`}
            variant="tonal"
            size="extraSmall"
            label="详情"
            accessibilityLabel={`查看 ${sender()} 的消息详情`}
            onPress={() => props.onOpenWork?.(props.item)}
          />
        </View>
        <If when={bodyText().length > 0}>
          <Text style={{ fontSize: 12.5, color: props.scheme().onSurface }}>
            {bodyText()}
          </Text>
        </If>
        <If when={(props.item.tags?.length ?? 0) > 0}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
            <Each of={props.item.tags ?? []} key={(t) => t}>
              {(tag) => (
                <Chip
                  variant="assist"
                  label={`#${tag()}`}
                  accessibilityLabel={`按标签 ${tag()} 搜索`}
                  onPress={() => props.onSearchTag?.(tag())}
                />
              )}
            </Each>
          </View>
        </If>
      </View>
    </Card>
  );
}

export function TelegramFeedStatePane(props: {
  readonly items: () => ReadonlyArray<TelegramFeedMessageItem>;
  readonly error?: string | null;
  readonly loading?: boolean;
  readonly maxTextChars?: number;
  readonly scheme: () => TelegramUiScheme;
  readonly onRetry?: () => void;
  readonly onOpenWork?: (item: TelegramFeedMessageItem) => void;
  readonly onSearchTag?: (tag: string) => void;
}) {
  return (
    <View style={{ flexDirection: "column", rowGap: 8, width: "100%" }}>
      <If when={props.error != null}>
        <Card
          testID="tg_feed_error_banner"
          variant="outlined"
          radius={12}
          containerColor="surfaceContainerHigh"
          accessibilityLabel={`加载错误：${props.error ?? ""}`}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              padding: 12,
              columnGap: 8,
            }}
          >
            <Text style={{ fontSize: 12, color: props.scheme().error, flex: 1 }}>
              {props.error ?? ""}
            </Text>
            <If when={props.onRetry != null}>
              <Button
                testID="tg_feed_retry_btn"
                variant="tonal"
                size="extraSmall"
                label="重试"
                loading={!!props.loading}
                disabled={!!props.loading}
                accessibilityLabel="重试加载消息"
                onPress={() => {
                  if (!props.loading) props.onRetry?.();
                }}
              />
            </If>
          </View>
        </Card>
      </If>
      <If when={!!props.loading && props.items().length === 0}>
        <View
          testID="tg_feed_loading"
          accessibilityLabel="正在加载消息"
          style={{ padding: 24, alignItems: "center", justifyContent: "center", rowGap: 8 }}
        >
          <LoadingIndicator size={28} accessibilityLabel="消息加载中" />
          <Text style={{ fontSize: 12, color: props.scheme().onSurfaceVariant }}>
            {"正在同步消息…"}
          </Text>
        </View>
      </If>
      <If when={props.items().length === 0 && props.error == null && !props.loading}>
        <Card
          testID="tg_feed_empty"
          variant="filled"
          radius={16}
          containerColor="surfaceContainerLow"
          accessibilityLabel="暂无消息"
        >
          <View
            style={{ padding: 20, alignItems: "center", justifyContent: "center", rowGap: 6 }}
          >
            <Text style={{ fontSize: 13, fontWeight: "600", color: props.scheme().onSurface }}>
              {"暂无消息"}
            </Text>
            <Text style={{ fontSize: 11.5, color: props.scheme().onSurfaceVariant }}>
              {"切换频道或稍后刷新以查看最新动态"}
            </Text>
          </View>
        </Card>
      </If>
      <If when={props.items().length > 0}>
        <Each of={props.items()} key={(item) => item.id}>
          {(item) => (
            <TelegramFeedMessageRow
              item={item()}
              maxTextChars={props.maxTextChars}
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
