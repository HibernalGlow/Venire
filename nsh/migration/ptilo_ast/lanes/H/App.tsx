import { ScrollView, Text, View, createSignal, onKeyDown } from "nsh";
import { XActionButton } from "../../../../packages/venire-ui/src/components/x/XActionButton";
import { XDmMessageRow, XDmRoomRow, type XDmMessageItem, type XDmRoomItem } from "../../../../packages/venire-ui/src/components/x/XDmMessageRow";
import { XNotificationStatePane, type XNotificationItem } from "../../../../packages/venire-ui/src/components/x/XNotificationRow";
import { XPostMediaGalleryPlaceholder } from "../../../../packages/venire-ui/src/components/x/XPostMediaGalleryPlaceholder";
import type { XPostLike } from "../../../../packages/venire-ui/src/components/x/x_formatters";
import { getXUiScheme } from "../../../../packages/venire-ui/src/components/x/x_tokens";
import {
  TelegramFeedStatePane,
  type TelegramFeedMessageItem,
} from "../../../../packages/venire-ui/src/components/telegram/TelegramFeedMessageRow";
import { TelegramMessageImagePlaceholder } from "../../../../packages/venire-ui/src/components/telegram/TelegramMessageImagePlaceholder";
import { TelegramVideoPreviewPlaceholder } from "../../../../packages/venire-ui/src/components/telegram/TelegramVideoPreviewPlaceholder";
import { getTelegramUiScheme } from "../../../../packages/venire-ui/src/components/telegram/telegram_tokens";

type Tab = "x" | "telegram";
type Scenario = "normal" | "empty" | "error" | "spoiler";

const SAMPLE_MS = new Date(2026, 11, 27, 8, 5).getTime();
const MY_X_USER_ID = "u_self";

const X_SAMPLE_POST: XPostLike = {
  id: "p1",
  media: [
    { kind: "animated_gif", previewUrl: "https://offline.invalid/gif.webp" },
    { kind: "video", playbackUrl: "https://offline.invalid/v.mp4", durationMs: 65400 },
    { kind: "photo", previewUrl: "https://offline.invalid/2.jpg" },
    { kind: "photo", previewUrl: "https://offline.invalid/3.jpg" },
    { kind: "photo", previewUrl: "https://offline.invalid/4.jpg" },
  ],
};

const X_SAMPLE_NOTIFS: ReadonlyArray<XNotificationItem> = [
  {
    id: "n1",
    kind: "like",
    message: "画师 A 赞了你的帖子",
    targetPostText: "离线样本帖子正文",
    firstUserId: "u_artist_a",
    firstUserHandle: "artist_a",
  },
];

const X_SAMPLE_ROOMS: ReadonlyArray<XDmRoomItem> = [
  { id: "r1", title: "离线测试会话", isGroup: false, unread: true, lastMessageText: "你好" },
];

const X_SAMPLE_DMS: ReadonlyArray<XDmMessageItem> = [
  { id: "m_peer", senderId: "u_peer", text: "对方消息（不可删除）", timeLabel: "08:04" },
  { id: "m_self", senderId: MY_X_USER_ID, text: "我的消息（可删除）", timeLabel: "08:05" },
];

const INITIAL_TG_ITEMS: ReadonlyArray<TelegramFeedMessageItem> = [
  {
    id: 101,
    senderName: "Offline Channel",
    chatTitle: "离线画师频道",
    sentAtMs: SAMPLE_MS,
    forwardedFromName: "原作频道",
    text: "离线测试消息 101",
    mediaCount: 4,
    tags: ["sketch", "offline"],
  },
  {
    id: 102,
    chatTitle: "离线画师频道",
    sentAtMs: SAMPLE_MS - 60_000,
    text: "离线测试消息 102",
    mediaCount: 1,
    tags: ["daily"],
  },
];

export default function App() {
  const [dark, setDark] = createSignal(false);
  const [tab, setTab] = createSignal<Tab>("x");
  const [scenario, setScenario] = createSignal<Scenario>("normal");

  const [xActionCount, setXActionCount] = createSignal(0);
  const [xRetryCount, setXRetryCount] = createSignal(0);
  const [xDeletedIds, setXDeletedIds] = createSignal<ReadonlyArray<string>>([]);

  const [tgRevealCount, setTgRevealCount] = createSignal(0);
  const [tgRetryCount, setTgRetryCount] = createSignal(0);
  const [tgFeedRetryCount, setTgFeedRetryCount] = createSignal(0);
  const [tgItems, setTgItems] = createSignal<ReadonlyArray<TelegramFeedMessageItem>>(INITIAL_TG_ITEMS);

  const xScheme = () => getXUiScheme(dark());
  const tgScheme = () => getTelegramUiScheme(dark());
  const activeScheme = () => (tab() === "x" ? xScheme() : tgScheme());

  onKeyDown((e) => {
    if (e.key === "t" || e.key === "T") {
      setDark((v) => !v);
    }
  });

  const prependTgItem = () => {
    const current = tgItems();
    const minId = current.length > 0 ? Math.min(...current.map((i) => i.id)) : 101;
    const nextId = minId - 1;
    setTgItems([
      {
        id: nextId,
        senderName: "Prepended Sender",
        chatTitle: "离线画师频道",
        sentAtMs: SAMPLE_MS + 60_000,
        text: `前置消息 ${nextId}`,
        mediaCount: 2,
        tags: ["new"],
      },
      ...current,
    ]);
  };

  return (
    <View
      style={{
        flex: 1,
        width: "100%",
        height: "100%",
        backgroundColor: activeScheme().surface,
        padding: 12,
        flexDirection: "column",
        rowGap: 10,
      }}
    >
      {/* Top switchers */}
      <View style={{ flexDirection: "row", columnGap: 6, flexWrap: "wrap", alignItems: "center" }}>
        <View
          testID="tab_x"
          role="button"
          onPress={() => setTab("x")}
          style={{
            paddingHorizontal: 10,
            paddingVertical: 5,
            borderRadius: 8,
            backgroundColor: tab() === "x" ? activeScheme().primaryContainer : activeScheme().surfaceHigh,
          }}
        >
          <Text style={{ fontSize: 12, fontWeight: "600", color: activeScheme().onSurface }}>{"X"}</Text>
        </View>
        <View
          testID="tab_telegram"
          role="button"
          onPress={() => setTab("telegram")}
          style={{
            paddingHorizontal: 10,
            paddingVertical: 5,
            borderRadius: 8,
            backgroundColor: tab() === "telegram" ? activeScheme().primaryContainer : activeScheme().surfaceHigh,
          }}
        >
          <Text style={{ fontSize: 12, fontWeight: "600", color: activeScheme().onSurface }}>{"Telegram"}</Text>
        </View>
        {(["normal", "empty", "error", "spoiler"] as const).map((s) => (
          <View
            testID={`scenario_${s}`}
            role="button"
            onPress={() => setScenario(s)}
            style={{
              paddingHorizontal: 8,
              paddingVertical: 4,
              borderRadius: 6,
              backgroundColor: scenario() === s ? activeScheme().secondaryContainer : activeScheme().surfaceLow,
            }}
          >
            <Text style={{ fontSize: 11, color: activeScheme().onSurface }}>{s}</Text>
          </View>
        ))}
        <View
          testID="prepend_item"
          role="button"
          onPress={prependTgItem}
          style={{
            paddingHorizontal: 8,
            paddingVertical: 4,
            borderRadius: 6,
            backgroundColor: activeScheme().surfaceHigh,
          }}
        >
          <Text style={{ fontSize: 11, color: activeScheme().onSurface }}>{"+ 前置"}</Text>
        </View>
      </View>

      <ScrollView style={{ flex: 1 }}>
        <If when={tab() === "x"}>
          <View style={{ flexDirection: "column", rowGap: 10 }}>
            {/* Action counts */}
            <View style={{ flexDirection: "row", columnGap: 10, alignItems: "center" }}>
              <XActionButton
                testID="x_like_btn_p1"
                icon="like"
                tooltip="点赞"
                count={1250}
                active={xActionCount() > 0}
                scheme={xScheme}
                onPress={() => setXActionCount((c) => c + 1)}
              />
              <XActionButton
                testID="x_view_btn_p1"
                icon="bookmark"
                tooltip="收藏"
                count={2_450_000}
                scheme={xScheme}
              />
              <Text testID="x_action_count" style={{ fontSize: 11, color: xScheme().onSurfaceVariant }}>
                {String(xActionCount())}
              </Text>
              <Text testID="x_retry_count" style={{ fontSize: 11, color: xScheme().onSurfaceVariant }}>
                {String(xRetryCount())}
              </Text>
            </View>

            {/* Offline media gallery placeholder */}
            <XPostMediaGalleryPlaceholder post={X_SAMPLE_POST} scheme={xScheme} />

            {/* Notifications */}
            <XNotificationStatePane
              items={() => (scenario() === "empty" ? [] : X_SAMPLE_NOTIFS)}
              errorCode={scenario() === "error" ? "X_RATE_LIMITED" : null}
              scheme={xScheme}
              onRetry={() => setXRetryCount((c) => c + 1)}
            />

            {/* DM rooms & messages */}
            <If when={scenario() === "empty"}>
              <Text style={{ fontSize: 12, color: xScheme().onSurfaceVariant }}>{"暂无私信会话"}</Text>
            </If>
            <If when={scenario() !== "empty"}>
              <View style={{ flexDirection: "column", rowGap: 6 }}>
                <Each of={X_SAMPLE_ROOMS} key="id">
                  {(room) => <XDmRoomRow room={room} selected scheme={xScheme} />}
                </Each>
                <Each of={X_SAMPLE_DMS.filter((m) => !xDeletedIds().includes(m.id))} key="id">
                  {(msg) => (
                    <XDmMessageRow
                      message={msg}
                      myUserId={MY_X_USER_ID}
                      scheme={xScheme}
                      onDeleteMessage={(id) => setXDeletedIds((prev) => [...prev, id])}
                    />
                  )}
                </Each>
              </View>
            </If>
          </View>
        </If>

        <If when={tab() === "telegram"}>
          <View style={{ flexDirection: "column", rowGap: 10 }}>
            <View style={{ flexDirection: "row", columnGap: 12, alignItems: "center" }}>
              <Text testID="tg_reveal_count" style={{ fontSize: 11, color: tgScheme().onSurfaceVariant }}>
                {String(tgRevealCount())}
              </Text>
              <Text testID="tg_retry_count" style={{ fontSize: 11, color: tgScheme().onSurfaceVariant }}>
                {String(tgRetryCount())}
              </Text>
              <Text testID="tg_feed_retry_count" style={{ fontSize: 11, color: tgScheme().onSurfaceVariant }}>
                {String(tgFeedRetryCount())}
              </Text>
            </View>

            <View style={{ flexDirection: "row", columnGap: 10, flexWrap: "wrap", rowGap: 10 }}>
              <TelegramMessageImagePlaceholder
                state={() =>
                  scenario() === "spoiler"
                    ? "spoiler"
                    : scenario() === "error"
                      ? "error"
                      : "ready"
                }
                width={400}
                height={300}
                maxDisplayWidth={220}
                maxDisplayHeight={140}
                label="离线图片"
                scheme={tgScheme}
                onOpen={() => setTgRevealCount((c) => c + 1)}
                onRetry={() => setTgRetryCount((c) => c + 1)}
              />
              <TelegramVideoPreviewPlaceholder
                width={1280}
                height={720}
                maxDisplayWidth={220}
                maxDisplayHeight={140}
                durationMs={65_900}
                spoiler={scenario() === "spoiler"}
                hasCover
                scheme={tgScheme}
              />
            </View>

            <TelegramFeedStatePane
              items={() => (scenario() === "empty" ? [] : tgItems())}
              error={scenario() === "error" ? "无法连接 Telegram，请检查网络后重试。" : null}
              scheme={tgScheme}
              onRetry={() => setTgFeedRetryCount((c) => c + 1)}
            />
          </View>
        </If>
      </ScrollView>
    </View>
  );
}
