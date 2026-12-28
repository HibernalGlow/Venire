// Rewritten NSH TSX implementation of vendor/ptilo/flutter/lib/features/telegram/telegram_thread.dart
import { Scroll, Text, View, type ImageAsset, type JSX } from "nsh";
import { Badge, Button, Card, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { Tree__MessageImageState_build } from "./telegram_image.gen";
import { Tree__MessageVideoState_build } from "./telegram_video.gen";

export interface TelegramThreadMessage {
  readonly id: number;
  readonly author?: string;
  readonly timestamp?: string;
  readonly text?: string;
  readonly mediaType?: "image" | "video";
  readonly src?: string | ImageAsset | null;
  readonly thumbnail?: string | ImageAsset | null;
  readonly spoiler?: boolean;
  readonly durationLabel?: string;
  readonly groupCount?: number;
}

export interface TelegramThreadProps {
  readonly title?: string;
  readonly subtitle?: string;
  readonly messages?: readonly TelegramThreadMessage[];
  readonly viewMode?: "feed" | "waterfall";
  readonly onBack?: () => void;
  readonly onToggleViewMode?: (mode: "feed" | "waterfall") => void;
  readonly onSelectMessage?: (msg: TelegramThreadMessage) => void;
  readonly onLoadOlder?: () => void;
}

export function Tree__ThreadState__wrapGroupBadge(props: {
  readonly count?: number;
  readonly children?: JSX.Element;
} = {}) {
  const count = props.count ?? 0;
  return (
    <View style={{ position: "relative" }}>
      {props.children}
      {count > 1 ? (
        <View style={{ position: "absolute", top: 8, right: 8 }}>
          <Badge
            inline={true}
            label={`${count} 项`}
            containerColor="inverseSurface"
            contentColor="inverseOnSurface"
          />
        </View>
      ) : null}
    </View>
  );
}

export function Tree__ThreadState__buildSingleMedia(props: {
  readonly message?: TelegramThreadMessage;
  readonly onPress?: () => void;
} = {}) {
  const msg = props.message;
  if (!msg || !msg.mediaType) return null;
  if (msg.mediaType === "video") {
    return (
      <Tree__MessageVideoState_build
        thumbnail={msg.thumbnail ?? msg.src}
        durationLabel={msg.durationLabel}
        onPlay={props.onPress}
      />
    );
  }
  return (
    <Tree__MessageImageState_build
      src={msg.src}
      alt={msg.text ?? `消息 #${msg.id}`}
      spoiler={msg.spoiler}
      onPress={props.onPress}
    />
  );
}

export function Tree__ThreadState__buildMedia_buildCell(props: {
  readonly message?: TelegramThreadMessage;
  readonly extraCount?: number;
  readonly onPress?: () => void;
} = {}) {
  return (
    <Tree__ThreadState__wrapGroupBadge count={props.extraCount ?? props.message?.groupCount}>
      <Tree__ThreadState__buildSingleMedia message={props.message} onPress={props.onPress} />
    </Tree__ThreadState__wrapGroupBadge>
  );
}

export function Tree__ThreadState__buildMedia(props: {
  readonly message?: TelegramThreadMessage;
  readonly onPress?: () => void;
} = {}) {
  if (!props.message?.mediaType) return null;
  return (
    <Tree__ThreadState__buildMedia_buildCell
      message={props.message}
      extraCount={props.message.groupCount}
      onPress={props.onPress}
    />
  );
}

export function Tree__ThreadState__buildUnifiedTopBar(props: TelegramThreadProps = {}) {
  const themeState = useVenireExpressiveTheme();
  const mode = () => props.viewMode ?? "feed";

  return (
    <View
      testID="telegram-thread-topbar"
      class="flex-row items-center justify-between"
      style={{
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: themeState().colors.outlineVariant,
        gap: 10,
      }}
    >
      <View class="flex-row items-center" style={{ gap: 8, flex: 1, minWidth: 0 }}>
        {props.onBack ? (
          <Button
            variant="text"
            size="extraSmall"
            accessibilityLabel="返回会话列表"
            label="返回"
            onPress={props.onBack}
          />
        ) : null}
        <View class="flex-col" style={{ flex: 1, minWidth: 0 }}>
          <Text
            style={{
              fontSize: 14,
              fontWeight: "800",
              color: themeState().colors.onSurface,
              textOverflow: "ellipsis",
            }}
          >
            {props.title ?? "会话消息"}
          </Text>
          {props.subtitle ? (
            <Text
              style={{
                fontSize: 11,
                color: themeState().colors.onSurfaceVariant,
                textOverflow: "ellipsis",
              }}
            >
              {props.subtitle}
            </Text>
          ) : null}
        </View>
      </View>
      <View class="flex-row items-center" style={{ gap: 4 }}>
        <Chip
          variant="filter"
          selected={mode() === "feed"}
          label="信息流"
          accessibilityLabel="切换为信息流视图"
          onPress={() => props.onToggleViewMode?.("feed")}
        />
        <Chip
          variant="filter"
          selected={mode() === "waterfall"}
          label="瀑布流"
          accessibilityLabel="切换为瀑布流视图"
          onPress={() => props.onToggleViewMode?.("waterfall")}
        />
      </View>
    </View>
  );
}

export function Tree__ThreadState__buildPtiloFeed_buildPost(props: {
  readonly message?: TelegramThreadMessage;
  readonly onSelect?: () => void;
} = {}) {
  const themeState = useVenireExpressiveTheme();
  const msg = props.message;
  if (!msg) return null;

  return (
    <Card
      testID={`telegram-post-${msg.id}`}
      variant="outlined"
      shape="large"
      containerColor="surfaceContainerLow"
    >
      <View class="flex-col" style={{ padding: 12, gap: 8 }}>
        <View class="flex-row items-center justify-between">
          <Text style={{ fontSize: 12, fontWeight: "700", color: themeState().colors.onSurface }}>
            {msg.author ?? `消息 #${msg.id}`}
          </Text>
          {msg.timestamp ? (
            <Text style={{ fontSize: 10.5, color: themeState().colors.onSurfaceVariant }}>
              {msg.timestamp}
            </Text>
          ) : null}
        </View>
        {msg.mediaType ? (
          <Tree__ThreadState__buildMedia message={msg} onPress={props.onSelect} />
        ) : null}
        {msg.text ? (
          <Text style={{ fontSize: 12.5, color: themeState().colors.onSurface }}>
            {msg.text}
          </Text>
        ) : null}
      </View>
    </Card>
  );
}

export function Tree__ThreadState__buildPtiloFeed(props: TelegramThreadProps = {}) {
  const messages = () => props.messages ?? [];
  return (
    <View testID="telegram-thread-feed" class="flex-col" style={{ padding: 12, gap: 10 }}>
      {messages().map((msg) => (
        <Tree__ThreadState__buildPtiloFeed_buildPost
          message={msg}
          onSelect={() => props.onSelectMessage?.(msg)}
        />
      ))}
    </View>
  );
}

export function Tree__ThreadState__buildPtiloWaterfall(props: TelegramThreadProps = {}) {
  const messages = () => (props.messages ?? []).filter((m) => Boolean(m.mediaType));
  return (
    <View
      testID="telegram-thread-waterfall"
      class="flex-row flex-wrap"
      style={{ padding: 12, gap: 10 }}
    >
      {messages().map((msg) => (
        <View style={{ width: "48%" }}>
          <Tree__ThreadState__buildMedia
            message={msg}
            onPress={() => props.onSelectMessage?.(msg)}
          />
        </View>
      ))}
    </View>
  );
}

export function Tree__ThreadState_build(props: TelegramThreadProps = {}) {
  const themeState = useVenireExpressiveTheme();
  return (
    <View
      testID="telegram-thread-page"
      style={{ flex: 1, backgroundColor: themeState().colors.surface }}
    >
      <Tree__ThreadState__buildUnifiedTopBar {...props} />
      <Scroll style={{ flex: 1 }}>
        {props.viewMode === "waterfall" ? (
          <Tree__ThreadState__buildPtiloWaterfall {...props} />
        ) : (
          <Tree__ThreadState__buildPtiloFeed {...props} />
        )}
        {props.onLoadOlder ? (
          <View class="items-center" style={{ paddingVertical: 14 }}>
            <Button
              variant="tonal"
              size="small"
              accessibilityLabel="加载更早消息"
              label="加载更早消息"
              onPress={props.onLoadOlder}
            />
          </View>
        ) : null}
      </Scroll>
    </View>
  );
}
