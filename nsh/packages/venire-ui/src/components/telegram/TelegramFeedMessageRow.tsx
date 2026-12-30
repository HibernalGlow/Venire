// Adapter for Telegram feed message card row (`telegram_thread.dart:908-996`).
// Reuses `nsh-m3@0.3.3` `Avatar`, `Button`, `Card`, `Chip`, `LoadingIndicator`.
import { Text, View } from "nsh";
import { Avatar, Button, Card, Chip, LoadingIndicator } from "nsh-m3";
import { tr } from "../../i18n/nsh_i18n";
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
      containerColor={props.scheme().surfaceLow}
      accessibilityLabel={tr("telegram.message_card_a11y", { sender: sender(), time: timeLabel() })}
    >
      <View style={{ padding: 12, flexDirection: "column", rowGap: 8 }}>
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 10 }}>
          <Avatar
            name={sender()}
            size={34}
            tone="secondary"
            accessibilityLabel={tr("telegram.avatar_a11y", { sender: sender() })}
          />
          <View style={{ flex: 1, flexDirection: "column", rowGap: 1 }}>
            <Text style={{ fontSize: 13, fontWeight: "700", color: props.scheme().onSurface }}>
              {truncateTelegramText(sender(), 32)}
            </Text>
            <Text style={{ fontSize: 11, color: props.scheme().onSurfaceVariant }}>
              {timeLabel()}
            </Text>
          </View>
          {(props.item.forwardedFromName ?? "").length > 0 ? (
            <Text style={{ fontSize: 11, fontWeight: "600", color: props.scheme().primary }}>
              {tr("telegram.forwarded_from", { name: truncateTelegramText(props.item.forwardedFromName, 20) })}
            </Text>
          ) : null}
          {(props.item.mediaCount ?? 0) > 1 ? (
            <TelegramMediaGroupBadge count={props.item.mediaCount ?? 0} />
          ) : null}
          <Button
            testID={`telegram-feed-detail-${props.item.id}`}
            variant="tonal"
            size="extraSmall"
            label={tr("common.details")}
            accessibilityLabel={tr("telegram.view_detail_a11y", { sender: sender() })}
            onPress={() => props.onOpenWork?.(props.item)}
          />
        </View>
        {bodyText().length > 0 ? (
          <Text style={{ fontSize: 12.5, color: props.scheme().onSurface }}>
            {bodyText()}
          </Text>
        ) : null}
        {(props.item.tags?.length ?? 0) > 0 ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
            {(props.item.tags ?? []).map((tag) => (
              <Chip
                variant="assist"
                label={`#${tag}`}
                accessibilityLabel={tr("telegram.search_tag_a11y", { tag })}
                onPress={() => props.onSearchTag?.(tag)}
              />
            ))}
          </View>
        ) : null}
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
      {props.error != null ? (
        <Card
          testID="tg_feed_error_banner"
          variant="outlined"
          radius={12}
          containerColor={props.scheme().surfaceHigh}
          accessibilityLabel={tr("telegram.load_error_a11y", { error: props.error ?? "" })}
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
            {props.onRetry != null ? (
              <Button
                testID="tg_feed_retry_btn"
                variant="tonal"
                size="extraSmall"
                label={tr("common.retry")}
                loading={!!props.loading}
                disabled={!!props.loading}
                accessibilityLabel={tr("telegram.retry_messages_a11y")}
                onPress={() => {
                  if (!props.loading) props.onRetry?.();
                }}
              />
            ) : null}
          </View>
        </Card>
      ) : null}
      {!!props.loading && props.items().length === 0 ? (
        <View
          testID="tg_feed_loading"
          accessibilityLabel={tr("telegram.loading_messages_a11y")}
          style={{ padding: 24, alignItems: "center", justifyContent: "center", rowGap: 8 }}
        >
          <LoadingIndicator size={28} accessibilityLabel={tr("telegram.messages_loading_a11y")} />
          <Text style={{ fontSize: 12, color: props.scheme().onSurfaceVariant }}>
            {tr("telegram.syncing_messages")}
          </Text>
        </View>
      ) : null}
      {props.items().length === 0 && props.error == null && !props.loading ? (
        <Card
          testID="tg_feed_empty"
          variant="filled"
          radius={16}
          containerColor={props.scheme().surfaceLow}
          accessibilityLabel={tr("telegram.no_messages")}
        >
          <View
            style={{ padding: 20, alignItems: "center", justifyContent: "center", rowGap: 6 }}
          >
            <Text style={{ fontSize: 13, fontWeight: "600", color: props.scheme().onSurface }}>
              {tr("telegram.no_messages")}
            </Text>
            <Text style={{ fontSize: 11.5, color: props.scheme().onSurfaceVariant }}>
              {tr("telegram.no_messages_hint")}
            </Text>
          </View>
        </Card>
      ) : null}
      {props.items().length > 0
        ? props.items().map((item) => (
            <TelegramFeedMessageRow
              item={item}
              maxTextChars={props.maxTextChars}
              scheme={props.scheme}
              onOpenWork={props.onOpenWork}
              onSearchTag={props.onSearchTag}
            />
          ))
        : null}
    </View>
  );
}
