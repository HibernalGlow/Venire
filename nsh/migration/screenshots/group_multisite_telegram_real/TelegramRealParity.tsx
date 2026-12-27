import { Canvas, mount, signal, Text, View } from "nsh";
import { FREYA_PTILO_DEFAULTS } from "../../../packages/venire-ui/src/tokens/freya_defaults";
import { getTelegramUiScheme } from "../../../packages/venire-ui/src/components/telegram/telegram_tokens";
import {
  TelegramFeedMessageRow,
  type TelegramFeedMessageItem,
} from "../../../packages/venire-ui/src/components/telegram/TelegramFeedMessageRow";
import { TelegramMediaGroupBadge } from "../../../packages/venire-ui/src/components/telegram/TelegramMediaGroupBadge";
import { TelegramMessageImagePlaceholder } from "../../../packages/venire-ui/src/components/telegram/TelegramMessageImagePlaceholder";
import { TelegramVideoPreviewPlaceholder } from "../../../packages/venire-ui/src/components/telegram/TelegramVideoPreviewPlaceholder";

export type TelegramNavTabId = "chats" | "messages" | "account" | "settings";
export type TelegramFilterId = "all" | "direct" | "groups" | "channels";
export type TelegramViewModeId = "chat" | "waterfall" | "feed";

export const TELEGRAM_STANDALONE_DOCK_TABS: readonly {
  readonly id: TelegramNavTabId;
  readonly label: string;
  readonly glyph: string;
}[] = [
  { id: "chats", label: "对话", glyph: "💬" },
  { id: "messages", label: "搜索", glyph: "⌕" },
  { id: "account", label: "我的", glyph: "◉" },
  { id: "settings", label: "设置", glyph: "⚙" },
];

const CHAT_FILTERS: readonly { readonly id: TelegramFilterId; readonly label: string }[] = [
  { id: "all", label: "全部" },
  { id: "direct", label: "私聊" },
  { id: "groups", label: "群组" },
  { id: "channels", label: "频道" },
];

const VIEW_MODES: readonly { readonly id: TelegramViewModeId; readonly label: string }[] = [
  { id: "chat", label: "对话" },
  { id: "waterfall", label: "瀑布流" },
  { id: "feed", label: "信息流" },
];

interface SampleChat {
  readonly id: number;
  readonly title: string;
  readonly kind: "channel" | "saved" | "group" | "user";
  readonly subtitle: string;
  readonly preview: string;
  readonly time: string;
  readonly unread: number;
  readonly pinned?: boolean;
  readonly online?: boolean;
}

const SAMPLE_CHATS: readonly SampleChat[] = [
  {
    id: -100101,
    title: "Venire Design Lab",
    kind: "channel",
    subtitle: "@venire_lab · 频道",
    preview: "新版本 NSH 0.11 迁移进度同步",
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
    preview: "图包已经上传，4张预览",
    time: "09:30",
    unread: 0,
    online: true,
  },
];

// Deterministic timestamp: 2026-12-27 12:00:00 local
const FIXED_TS_MS = new Date(2026, 11, 27, 12, 0, 0).getTime();

const SAMPLE_FEED_ITEMS: readonly TelegramFeedMessageItem[] = [
  {
    id: 901,
    senderName: "Venire Design Lab",
    chatTitle: "Venire Design Lab",
    sentAtMs: FIXED_TS_MS,
    forwardedFromName: "Ptilo Release",
    text: "NSH 0.11 Telegram 独立站点原型：支持对话、瀑布流、信息流三视图与 4P 相册合并。",
    mediaCount: 4,
    tags: ["nsh", "telegram"],
  },
  {
    id: 902,
    senderName: "Mika",
    chatTitle: "Venire Design Lab",
    sentAtMs: FIXED_TS_MS - 18 * 60 * 1000,
    text: "已同步默认设置（saveWhileReading.telegram=true）与桌面双栏分栏宽度。",
    mediaCount: 1,
    tags: ["design"],
  },
];

/**
 * 1:1 port of `_gSiteTelegram` (`vendor/ptilo/flutter/lib/shell/ptilo_site_glyphs.dart:574-585`).
 */
function TelegramSiteGlyph(props: { readonly size?: number; readonly color: () => string }) {
  const size = props.size ?? 20;
  return (
    <Canvas
      testID="telegram-site-glyph"
      style={{ width: size, height: size }}
      draw={(ctx, dim) => {
        const s = Math.min(dim.width, dim.height);
        const u = s / 24;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.strokeStyle = props.color();
        ctx.lineWidth = Math.max(1.3, 1.8 * u);
        // Closed paper-plane silhouette: (3.0,11.4)->(20.6,4.6)->(17.6,19.4)->(10.2,14.0)
        ctx.beginPath();
        ctx.moveTo(3.0 * u, 11.4 * u);
        ctx.lineTo(20.6 * u, 4.6 * u);
        ctx.lineTo(17.6 * u, 19.4 * u);
        ctx.lineTo(10.2 * u, 14.0 * u);
        ctx.closePath();
        ctx.stroke();
        // Center fold detail: (10.2,14.0)->(16.0,8.6)
        ctx.lineWidth = Math.max(1.1, 1.4 * u);
        ctx.beginPath();
        ctx.moveTo(10.2 * u, 14.0 * u);
        ctx.lineTo(16.0 * u, 8.6 * u);
        ctx.stroke();
      }}
    />
  );
}

export default function TelegramRealParity() {
  const isDark = signal(FREYA_PTILO_DEFAULTS.appearance.brightness === "dark");
  const isCompact = signal(false);
  const activeNav = signal<TelegramNavTabId>("chats");
  const activeFilter = signal<TelegramFilterId>("all");
  const viewMode = signal<TelegramViewModeId>("chat");
  const selectedChatId = signal<number>(-100101);
  const mediaState = signal<"ready" | "spoiler" | "error">("ready");

  const scheme = () => getTelegramUiScheme(isDark());

  const filteredChats = () => {
    const f = activeFilter();
    if (f === "all") return SAMPLE_CHATS;
    if (f === "direct") return SAMPLE_CHATS.filter((c) => c.kind === "user" || c.kind === "saved");
    if (f === "groups") return SAMPLE_CHATS.filter((c) => c.kind === "group");
    return SAMPLE_CHATS.filter((c) => c.kind === "channel");
  };

  const activeChat = () =>
    SAMPLE_CHATS.find((c) => c.id === selectedChatId()) ?? SAMPLE_CHATS[0];

  return (
    <View
      testID="telegram-parity-root"
      style={{
        width: "100%",
        height: "100%",
        backgroundColor: scheme().surfaceContainer,
        flexDirection: isCompact() ? "column" : "row",
      }}
    >
      {/* Desktop Collapsed Rail (PtiloStandaloneSiteShell -> VenireSidebar 64px) */}
      <If when={!isCompact()}>
        <View
          testID="telegram-desktop-sidebar"
          style={{
            width: 68,
            height: "100%",
            backgroundColor: scheme().surfaceContainer,
            paddingTop: 14,
            paddingBottom: 14,
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <View style={{ alignItems: "center", rowGap: 10 }}>
            {/* Active Site Emblem */}
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 14,
                backgroundColor: scheme().primaryContainer,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <TelegramSiteGlyph size={20} color={() => scheme().onPrimaryContainer} />
            </View>
            {/* 4 Standalone Telegram Tabs */}
            <Each of={TELEGRAM_STANDALONE_DOCK_TABS} key="id">
              {(tab) => {
                const selected = () => activeNav() === tab().id;
                return (
                  <View
                    testID={`telegram-nav-${tab().id}`}
                    role="button"
                    accessibilityLabel={tab().label}
                    onPress={() => activeNav.set(tab().id)}
                    style={{
                      width: 52,
                      paddingVertical: 6,
                      borderRadius: 14,
                      backgroundColor: selected()
                        ? scheme().secondaryContainer
                        : "transparent",
                      alignItems: "center",
                      rowGap: 2,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 13,
                        color: selected()
                          ? scheme().onSecondaryContainer
                          : scheme().onSurfaceVariant,
                      }}
                    >
                      {tab().glyph}
                    </Text>
                    <Text
                      style={{
                        fontSize: 10,
                        fontWeight: selected() ? "700" : "500",
                        color: selected()
                          ? scheme().onSecondaryContainer
                          : scheme().onSurfaceVariant,
                      }}
                    >
                      {tab().label}
                    </Text>
                  </View>
                );
              }}
            </Each>
          </View>
          <Text style={{ fontSize: 10, color: scheme().onSurfaceVariant }}>{"TG"}</Text>
        </View>
      </If>

      {/* Main Content Surface (rounded 24dp rightPane on desktop) */}
      <View
        style={{
          flex: 1,
          marginRight: isCompact() ? 0 : 10,
          marginBottom: isCompact() ? 0 : 10,
          marginTop: isCompact() ? 0 : 8,
          borderRadius: isCompact() ? 0 : 24,
          backgroundColor: scheme().surface,
          overflow: "hidden",
          flexDirection: isCompact() ? "column" : "row",
        }}
      >
        {/* Left Chat List Pane */}
        <View
          testID="telegram-chat-list-pane"
          style={{
            width: isCompact() ? "100%" : 316,
            flex: isCompact() ? 1 : undefined,
            height: "100%",
            backgroundColor: scheme().surfaceLow,
            padding: 12,
            rowGap: 10,
          }}
        >
          {/* Header Row */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
              <TelegramSiteGlyph size={18} color={() => scheme().primary} />
              <Text style={{ fontSize: 16, fontWeight: "700", color: scheme().onSurface }}>
                {"Telegram"}
              </Text>
            </View>
            <View
              style={{
                paddingHorizontal: 8,
                paddingVertical: 3,
                borderRadius: 999,
                backgroundColor: scheme().surfaceHigh,
              }}
            >
              <Text style={{ fontSize: 10.5, color: scheme().onSurfaceVariant }}>
                {"社交 · CHATS"}
              </Text>
            </View>
          </View>

          {/* Search Pill */}
          <View
            style={{
              height: 36,
              borderRadius: 999,
              backgroundColor: scheme().surfaceHigh,
              paddingHorizontal: 12,
              justifyContent: "center",
            }}
          >
            <Text style={{ fontSize: 12, color: scheme().onSurfaceVariant }}>
              {"搜索会话或消息…"}
            </Text>
          </View>

          {/* 4 Chat Filters (TelegramChatFilter) */}
          <View style={{ flexDirection: "row", columnGap: 6 }}>
            <Each of={CHAT_FILTERS} key="id">
              {(f) => {
                const selected = () => activeFilter() === f().id;
                return (
                  <View
                    testID={`telegram-filter-${f().id}`}
                    role="button"
                    onPress={() => activeFilter.set(f().id)}
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 5,
                      borderRadius: 999,
                      backgroundColor: selected()
                        ? scheme().secondaryContainer
                        : scheme().surfaceHigh,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 11.5,
                        fontWeight: selected() ? "700" : "500",
                        color: selected()
                          ? scheme().onSecondaryContainer
                          : scheme().onSurfaceVariant,
                      }}
                    >
                      {f().label}
                    </Text>
                  </View>
                );
              }}
            </Each>
          </View>

          {/* Chat List Items */}
          <View style={{ flex: 1, rowGap: 6 }}>
            <Each of={filteredChats()} key="id">
              {(chat) => {
                const selected = () => !isCompact() && selectedChatId() === chat().id;
                return (
                  <View
                    testID={`telegram-chat-row-${chat().id}`}
                    role="button"
                    onPress={() => selectedChatId.set(chat().id)}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      padding: 10,
                      borderRadius: 16,
                      columnGap: 10,
                      backgroundColor: selected()
                        ? scheme().secondaryContainer
                        : scheme().surfaceContainer,
                    }}
                  >
                    <View
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 20,
                        backgroundColor: scheme().primaryContainer,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 14,
                          fontWeight: "700",
                          color: scheme().onPrimaryContainer,
                        }}
                      >
                        {chat().title.slice(0, 1)}
                      </Text>
                    </View>
                    <View style={{ flex: 1, rowGap: 2 }}>
                      <View
                        style={{
                          flexDirection: "row",
                          justifyContent: "space-between",
                          alignItems: "center",
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 13,
                            fontWeight: "700",
                            color: selected()
                              ? scheme().onSecondaryContainer
                              : scheme().onSurface,
                          }}
                        >
                          {chat().title}
                        </Text>
                        <Text style={{ fontSize: 10.5, color: scheme().onSurfaceVariant }}>
                          {chat().time}
                        </Text>
                      </View>
                      <View
                        style={{
                          flexDirection: "row",
                          justifyContent: "space-between",
                          alignItems: "center",
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 11.5,
                            color: scheme().onSurfaceVariant,
                            flex: 1,
                          }}
                        >
                          {chat().preview}
                        </Text>
                        <If when={chat().unread > 0}>
                          <View
                            style={{
                              minWidth: 18,
                              height: 18,
                              paddingHorizontal: 5,
                              borderRadius: 999,
                              backgroundColor: scheme().primary,
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            <Text
                              style={{
                                fontSize: 10,
                                fontWeight: "700",
                                color: scheme().surface,
                              }}
                            >
                              {String(chat().unread)}
                            </Text>
                          </View>
                        </If>
                      </View>
                    </View>
                  </View>
                );
              }}
            </Each>
          </View>
        </View>

        {/* Desktop Split-Pane Divider + Conversation Thread */}
        <If when={!isCompact()}>
          <View
            testID="telegram-split-divider"
            style={{
              width: 10,
              height: "100%",
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: scheme().surface,
            }}
          >
            <View
              style={{
                width: 4,
                height: 44,
                borderRadius: 999,
                backgroundColor: scheme().outlineVariant,
              }}
            />
          </View>

          <View
            testID="telegram-thread-pane"
            style={{
              flex: 1,
              height: "100%",
              padding: 12,
              rowGap: 10,
              backgroundColor: scheme().surface,
            }}
          >
            {/* Unified Top Bar (chatIdentity + 3 view mode tabs + actions) */}
            <View
              testID="telegram-thread-topbar"
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                paddingHorizontal: 10,
                paddingVertical: 8,
                borderRadius: 16,
                backgroundColor: scheme().surfaceLow,
              }}
            >
              <View style={{ rowGap: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: "700", color: scheme().onSurface }}>
                  {activeChat().title}
                </Text>
                <Text style={{ fontSize: 11, color: scheme().onSurfaceVariant }}>
                  {activeChat().subtitle}
                </Text>
              </View>
              <View style={{ flexDirection: "row", columnGap: 4 }}>
                <Each of={VIEW_MODES} key="id">
                  {(m) => {
                    const selected = () => viewMode() === m().id;
                    return (
                      <View
                        testID={`telegram_mode_${m().id}`}
                        role="button"
                        onPress={() => viewMode.set(m().id)}
                        style={{
                          paddingHorizontal: 10,
                          paddingVertical: 5,
                          borderRadius: 999,
                          backgroundColor: selected()
                            ? scheme().secondaryContainer
                            : scheme().surfaceHigh,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 11.5,
                            fontWeight: selected() ? "700" : "500",
                            color: selected()
                              ? scheme().onSecondaryContainer
                              : scheme().onSurfaceVariant,
                          }}
                        >
                          {m().label}
                        </Text>
                      </View>
                    );
                  }}
                </Each>
              </View>
            </View>

            {/* Thread Body */}
            <View style={{ flex: 1, rowGap: 10 }}>
              <If when={viewMode() === "feed"}>
                <View style={{ flexDirection: "column", rowGap: 8, width: "100%" }}>
                  <Each of={SAMPLE_FEED_ITEMS} key="id">
                    {(item) => <TelegramFeedMessageRow item={item()} scheme={scheme} />}
                  </Each>
                </View>
              </If>
              <If when={viewMode() === "chat"}>
                <View style={{ rowGap: 10 }}>
                  <View
                    style={{
                      padding: 12,
                      borderRadius: 18,
                      backgroundColor: scheme().surfaceLow,
                      rowGap: 8,
                    }}
                  >
                    <View
                      style={{
                        flexDirection: "row",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <Text style={{ fontSize: 12.5, fontWeight: "700", color: scheme().primary }}>
                        {activeChat().title}
                      </Text>
                      <TelegramMediaGroupBadge count={4} />
                    </View>
                    <TelegramMessageImagePlaceholder
                      state={mediaState}
                      width={1280}
                      height={720}
                      maxDisplayWidth={360}
                      maxDisplayHeight={160}
                      label="相册封面 · 1280×720"
                      scheme={scheme}
                    />
                    <Text style={{ fontSize: 12.5, color: scheme().onSurface }}>
                      {"新版本 NSH 0.11 迁移进度同步：支持对话/瀑布流/信息流三视图。"}
                    </Text>
                    <View style={{ flexDirection: "row", columnGap: 8 }}>
                      <Text style={{ fontSize: 10.5, color: scheme().onSurfaceVariant }}>
                        {"12:00"}
                      </Text>
                      <Text style={{ fontSize: 10.5, color: scheme().onSurfaceVariant }}>
                        {"👁 1,240"}
                      </Text>
                    </View>
                  </View>
                  <TelegramVideoPreviewPlaceholder
                    width={1280}
                    height={720}
                    maxDisplayWidth={360}
                    maxDisplayHeight={110}
                    durationMs={65900}
                    scheme={scheme}
                  />
                </View>
              </If>
              <If when={viewMode() === "waterfall"}>
                <View style={{ flexDirection: "row", columnGap: 10 }}>
                  <View style={{ flex: 1, rowGap: 6 }}>
                    <TelegramMessageImagePlaceholder
                      state={() => "ready"}
                      width={800}
                      height={1000}
                      maxDisplayWidth={240}
                      maxDisplayHeight={200}
                      label="瀑布流媒体 #1"
                      scheme={scheme}
                    />
                    <TelegramMediaGroupBadge count={4} />
                  </View>
                  <View style={{ flex: 1, rowGap: 6 }}>
                    <TelegramVideoPreviewPlaceholder
                      width={1280}
                      height={720}
                      maxDisplayWidth={240}
                      maxDisplayHeight={160}
                      durationMs={65900}
                      scheme={scheme}
                    />
                  </View>
                </View>
              </If>
            </View>

            {/* Compose Bar */}
            <View
              style={{
                height: 44,
                borderRadius: 999,
                backgroundColor: scheme().surfaceLow,
                paddingHorizontal: 14,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <Text style={{ fontSize: 12.5, color: scheme().onSurfaceVariant }}>
                {"输入消息…"}
              </Text>
              <View
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 5,
                  borderRadius: 999,
                  backgroundColor: scheme().primary,
                }}
              >
                <Text style={{ fontSize: 11.5, fontWeight: "700", color: scheme().surface }}>
                  {"发送"}
                </Text>
              </View>
            </View>
          </View>
        </If>
      </View>

      {/* Mobile Floating Bottom Dock (4 Standalone Telegram Tabs) */}
      <If when={isCompact()}>
        <View
          testID="telegram-mobile-dock"
          style={{
            paddingHorizontal: 14,
            paddingTop: 8,
            paddingBottom: 14,
            backgroundColor: scheme().surfaceLow,
          }}
        >
          <View
            style={{
              height: 60,
              borderRadius: 30,
              backgroundColor: scheme().surfaceHigh,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-around",
              paddingHorizontal: 8,
            }}
          >
            <Each of={TELEGRAM_STANDALONE_DOCK_TABS} key="id">
              {(tab) => {
                const selected = () => activeNav() === tab().id;
                return (
                  <View
                    testID={`telegram-mobile-nav-${tab().id}`}
                    role="button"
                    onPress={() => activeNav.set(tab().id)}
                    style={{
                      paddingHorizontal: 14,
                      paddingVertical: 7,
                      borderRadius: 999,
                      backgroundColor: selected()
                        ? scheme().secondaryContainer
                        : "transparent",
                      flexDirection: "row",
                      alignItems: "center",
                      columnGap: 4,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: selected() ? "700" : "500",
                        color: selected()
                          ? scheme().onSecondaryContainer
                          : scheme().onSurfaceVariant,
                      }}
                    >
                      {tab().label}
                    </Text>
                  </View>
                );
              }}
            </Each>
          </View>
        </View>
      </If>
      {/* Hidden test-only controls for mode/theme switching (on top in z-order) */}
      <View
        style={{
          position: "absolute",
          top: 0,
          right: 0,
          opacity: 0.001,
          flexDirection: "row",
        }}
      >
        <View testID="toggle-theme" role="button" onPress={() => isDark.update((v) => !v)}>
          <Text>{"toggle-theme"}</Text>
        </View>
        <View testID="toggle-compact" role="button" onPress={() => isCompact.update((v) => !v)}>
          <Text>{"toggle-compact"}</Text>
        </View>
        <View
          testID="toggle-spoiler"
          role="button"
          onPress={() => mediaState.set(mediaState() === "spoiler" ? "ready" : "spoiler")}
        >
          <Text>{"toggle-spoiler"}</Text>
        </View>
      </View>
    </View>
  );
}

mount(TelegramRealParity);
