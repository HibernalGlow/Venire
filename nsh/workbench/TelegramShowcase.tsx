// Interactive Showcase for NSH-28 Telegram multi-site components (`nsh-m3@0.3.3` + dynamic theme).
import { computed, mount, Scroll, signal, Text, View } from "nsh";
import { Button, ButtonGroup, ButtonGroupItem, Card, Chip, Divider } from "nsh-m3";
import {
  useVenireExpressiveTheme,
  VenireExpressiveThemeProvider,
} from "../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  TelegramChannelCard,
  type TelegramChannelItem,
} from "../packages/venire-ui/src/components/telegram/TelegramChannelCard";
import {
  TelegramFeedStatePane,
  type TelegramFeedMessageItem,
} from "../packages/venire-ui/src/components/telegram/TelegramFeedMessageRow";
import {
  TelegramMediaGrid,
  type TelegramMediaGridItem,
} from "../packages/venire-ui/src/components/telegram/TelegramMediaGrid";
import { resolveTelegramUiScheme } from "../packages/venire-ui/src/components/telegram/telegram_tokens";
import { telegramErrorForCode } from "../packages/venire-ui/src/components/telegram/telegram_formatters";

type FilterId = "all" | "direct" | "groups" | "channels";
type ViewModeId = "chat" | "feed" | "media";

const SAMPLE_CHANNELS: readonly TelegramChannelItem[] = [
  {
    id: -100101,
    title: "Venire Design Lab",
    kind: "channel",
    subtitle: "@venire_lab · 频道",
    preview: "新版本 NSH 0.11 与 nsh-m3@0.3.3 迁移进度同步，含长文本截断与相册网格边界测试内容。",
    time: "12:00",
    unread: 3,
    pinned: true,
  },
  {
    id: 1,
    title: "收藏夹",
    kind: "saved",
    subtitle: "已保存的消息",
    preview: "待整理的高清壁纸与动效参考",
    time: "11:42",
    unread: 0,
  },
  {
    id: -202,
    title: "Ptilo Core Dev",
    kind: "group",
    subtitle: "群组 · 18 位成员",
    preview: "Telegram 独立站点外壳已对齐",
    time: "10:15",
    unread: 1,
  },
  {
    id: 303,
    title: "Mika",
    kind: "user",
    subtitle: "@mika_art · 在线",
    preview: "图包已经上传，6张预览",
    time: "09:30",
    unread: 0,
    online: true,
  },
];

const FIXED_TS_MS = new Date(2026, 11, 27, 12, 0, 0).getTime();

const SAMPLE_FEED_BY_CHANNEL: Record<number, readonly TelegramFeedMessageItem[]> = {
  [-100101]: [
    {
      id: 901,
      senderName: "Venire Design Lab",
      chatTitle: "Venire Design Lab",
      sentAtMs: FIXED_TS_MS,
      forwardedFromName: "Ptilo Release",
      text: "NSH 0.11 Telegram 独立站点已升级至 nsh-m3@0.3.3 原语：复用 Card、Avatar、Badge、Button、ButtonGroup、Chip 与 LoadingIndicator，并彻底清除硬编码 hex、numberOfLines 与内联 svg。",
      mediaCount: 4,
      tags: ["nsh", "telegram", "m3"],
    },
    {
      id: 902,
      senderName: "Mika",
      chatTitle: "Venire Design Lab",
      sentAtMs: FIXED_TS_MS - 18 * 60 * 1000,
      text: "已同步默认设置与桌面双栏/移动端双尺寸切换。",
      mediaCount: 1,
      tags: ["design"],
    },
  ],
  [1]: [],
  [-202]: [
    {
      id: 903,
      senderName: "Ptilo Core Dev",
      chatTitle: "Ptilo Core Dev",
      sentAtMs: FIXED_TS_MS - 45 * 60 * 1000,
      text: "验证频道切换后信息流与媒体网格边界是否即时刷新。",
      mediaCount: 2,
      tags: ["dev"],
    },
  ],
  [303]: [
    {
      id: 904,
      senderName: "Mika",
      chatTitle: "Mika",
      sentAtMs: FIXED_TS_MS - 90 * 60 * 1000,
      text: "6 张图包已就绪，请查收媒体网格溢出 +2 徽标。",
      mediaCount: 6,
      tags: ["album"],
    },
  ],
};

const SAMPLE_MEDIA_6: readonly TelegramMediaGridItem[] = [
  { id: "m1", kind: "photo", width: 1280, height: 720, label: "封面 #1", state: "ready" },
  { id: "m2", kind: "video", width: 1280, height: 720, durationMs: 65900 },
  { id: "m3", kind: "photo", width: 800, height: 1000, spoiler: true, label: "剧透 #3" },
  { id: "m4", kind: "photo", width: 1080, height: 1080, state: "error", label: "失败 #4" },
  { id: "m5", kind: "photo", width: 1200, height: 900, label: "额外 #5" },
  { id: "m6", kind: "photo", width: 1200, height: 900, label: "额外 #6" },
];

const FILTERS: readonly { readonly id: FilterId; readonly label: string }[] = [
  { id: "all", label: "全部" },
  { id: "direct", label: "私聊" },
  { id: "groups", label: "群组" },
  { id: "channels", label: "频道" },
];

function TelegramShowcaseBody(props: {
  readonly isDark: () => boolean;
  readonly onToggleTheme: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const scheme = computed(() => resolveTelegramUiScheme(theme()));

  const isCompact = signal(false);
  const activeFilter = signal<FilterId>("all");
  const viewMode = signal<ViewModeId>("feed");
  const selectedChannelId = signal<number>(-100101);
  const showError = signal(false);
  const retryCount = signal(0);

  const filteredChannels = computed(() => {
    const f = activeFilter();
    if (f === "all") return SAMPLE_CHANNELS;
    if (f === "direct") return SAMPLE_CHANNELS.filter((c) => c.kind === "user" || c.kind === "saved");
    if (f === "groups") return SAMPLE_CHANNELS.filter((c) => c.kind === "group");
    return SAMPLE_CHANNELS.filter((c) => c.kind === "channel");
  });

  const activeChannel = computed(
    () => SAMPLE_CHANNELS.find((c) => c.id === selectedChannelId()) ?? SAMPLE_CHANNELS[0],
  );

  const activeFeed = computed(() => SAMPLE_FEED_BY_CHANNEL[selectedChannelId()] ?? []);

  return (
    <View
      testID="telegram-showcase-root"
      style={{
        width: "100%",
        height: "100%",
        backgroundColor: scheme().surfaceContainer,
        flexDirection: "column",
        padding: 12,
        rowGap: 10,
      }}
    >
      {/* Top Toolbar */}
      <Card variant="filled" radius={16} containerColor="surfaceContainerLow">
        <View
          style={{
            paddingHorizontal: 12,
            paddingVertical: 8,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            columnGap: 8,
            rowGap: 6,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
            <Text style={{ fontSize: 15, fontWeight: "700", color: scheme().onSurface }}>
              {"Telegram"}
            </Text>
            <Text style={{ fontSize: 11, color: scheme().onSurfaceVariant }}>
              {`${activeChannel().title} · ${props.isDark() ? "暗色" : "亮色"}`}
            </Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}>
            <Button
              testID="tg_toggle_theme"
              variant="tonal"
              size="extraSmall"
              label={props.isDark() ? "切换亮色" : "切换暗色"}
              accessibilityLabel="切换暗色或亮色主题"
              onPress={props.onToggleTheme}
            />
            <Button
              testID="tg_toggle_compact"
              variant="tonal"
              size="extraSmall"
              label={isCompact() ? "切换桌面" : "切换移动"}
              accessibilityLabel="切换桌面或移动双尺寸"
              onPress={() => isCompact.update((v) => !v)}
            />
            <Button
              testID="tg_toggle_error"
              variant="outlined"
              size="extraSmall"
              label={showError() ? "清除错误" : "模拟错误"}
              accessibilityLabel="切换错误态演示"
              onPress={() => showError.update((v) => !v)}
            />
          </View>
        </View>
      </Card>

      {/* Main Split / Stacked Area */}
      <View
        style={{
          flex: 1,
          flexDirection: isCompact() ? "column" : "row",
          columnGap: isCompact() ? 0 : 12,
          rowGap: isCompact() ? 10 : 0,
        }}
      >
        {/* Left Channel List */}
        <View
          testID="telegram-showcase-channels"
          style={{
            width: isCompact() ? "100%" : 300,
            rowGap: 8,
          }}
        >
          <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
            <Each of={FILTERS} key={(f) => f.id}>
              {(f) => (
                <Chip
                  testID={`tg_filter_${f().id}`}
                  variant="filter"
                  label={f().label}
                  selected={activeFilter() === f().id}
                  accessibilityLabel={`筛选 ${f().label}`}
                  onPress={() => activeFilter.set(f().id)}
                />
              )}
            </Each>
          </View>
          <View style={{ rowGap: 6 }}>
            <Each of={filteredChannels()} key={(ch) => ch.id}>
              {(ch) => (
                <TelegramChannelCard
                  item={ch()}
                  selected={selectedChannelId() === ch().id}
                  scheme={scheme}
                  onSelect={(picked) => {
                    selectedChannelId.set(picked.id);
                    showError.set(false);
                  }}
                />
              )}
            </Each>
          </View>
        </View>

        <If when={!isCompact()}>
          <Divider orientation="vertical" />
        </If>

        {/* Right Thread / Feed / Media Pane */}
        <View
          testID="telegram-showcase-pane"
          style={{ flex: 1, flexDirection: "column", rowGap: 10 }}
        >
          <ButtonGroup variant="connected" size="extraSmall">
            <ButtonGroupItem
              testID="tg_mode_feed"
              label="信息流"
              selected={viewMode() === "feed"}
              accessibilityLabel="切换到信息流视图"
              onPress={() => viewMode.set("feed")}
            />
            <ButtonGroupItem
              testID="tg_mode_media"
              label="媒体网格"
              selected={viewMode() === "media"}
              accessibilityLabel="切换到媒体网格视图"
              onPress={() => viewMode.set("media")}
            />
            <ButtonGroupItem
              testID="tg_mode_chat"
              label="会话概览"
              selected={viewMode() === "chat"}
              accessibilityLabel="切换到会话概览视图"
              onPress={() => viewMode.set("chat")}
            />
          </ButtonGroup>

          <Scroll style={{ flex: 1 }}>
            <View style={{ rowGap: 10, paddingBottom: 16 }}>
              <If when={viewMode() === "feed" || viewMode() === "chat"}>
                <TelegramFeedStatePane
                  items={() => activeFeed()}
                  error={showError() ? telegramErrorForCode("RATE_LIMITED", "zh") : null}
                  maxTextChars={90}
                  scheme={scheme}
                  onRetry={() => {
                    retryCount.update((v) => v + 1);
                    showError.set(false);
                  }}
                />
              </If>
              <If when={viewMode() === "media" || viewMode() === "chat"}>
                <TelegramMediaGrid
                  items={SAMPLE_MEDIA_6}
                  maxWidth={isCompact() ? 350 : 420}
                  scheme={scheme}
                />
              </If>
              <If when={retryCount() > 0}>
                <Text style={{ fontSize: 11, color: scheme().onSurfaceVariant }}>
                  {`已重试 ${retryCount()} 次`}
                </Text>
              </If>
            </View>
          </Scroll>
        </View>
      </View>
    </View>
  );
}

export default function TelegramShowcase() {
  const isDark = signal(true);
  return (
    <VenireExpressiveThemeProvider
      preset="ptiloSage"
      appearanceOverride={isDark() ? "dark" : "light"}
    >
      <TelegramShowcaseBody
        isDark={isDark}
        onToggleTheme={() => isDark.update((v) => !v)}
      />
    </VenireExpressiveThemeProvider>
  );
}

mount(TelegramShowcase);
