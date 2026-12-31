// Isolated zero-dependency parity harness for NSH-29 X/Twitter multi-site adaptation.
// Mounts the real `venire-ui` X components (`PtiloSiteGlyph`, `XPostCard`, `XDmRoomRow`,
// `XDmMessageRow`, `XNotificationStatePane`) with `nsh-m3@0.3.3` shims.
import { mount, Scroll, signal, Text, View } from "nsh";
import {
  Badge,
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  Chip,
  NavigationBar,
  NavigationBarItem,
  NavigationRail,
  NavigationRailItem,
  ThemeProvider,
} from "nsh-m3";
import { PtiloSiteGlyph } from "../../../packages/venire-ui/src/components/sites/PtiloSiteGlyph";
import {
  resolveSiteDockLayout,
  X_DEFAULT_HOME_TIMELINE_TABS,
  X_SITE_PRESET,
} from "../../../packages/venire-ui/src/components/sites/site_archetype_config";
import {
  XDmMessageRow,
  XDmRoomRow,
  type XDmMessageItem,
  type XDmRoomItem,
} from "../../../packages/venire-ui/src/components/x/XDmMessageRow";
import {
  XNotificationStatePane,
  type XNotificationItem,
} from "../../../packages/venire-ui/src/components/x/XNotificationRow";
import {
  XPostCard,
  type XPostCardItem,
} from "../../../packages/venire-ui/src/components/x/XPostCard";
import { getXUiScheme } from "../../../packages/venire-ui/src/components/x/x_tokens";

export type XHarnessState = "ready" | "empty" | "error";

const SEARCH_MODES = [
  { id: "posts", label: "帖子" },
  { id: "users", label: "用户" },
  { id: "timeline", label: "时间线" },
] as const;

const POST_PRODUCTS = [
  { id: "Top", label: "热门" },
  { id: "Latest", label: "最新" },
  { id: "Media", label: "媒体" },
] as const;

const X_SAMPLE_POSTS: readonly XPostCardItem[] = [
  {
    id: "x-101",
    authorName: "Venire Design Lab",
    handle: "@venire_design",
    verified: true,
    createdAtMs: 1735344000000,
    text: "全新 M3 Expressive 社交时间线已完成组件级迁移，支持双列瀑布、视频时长角标、长文胶囊、社区注释与 Dark / Light / Energy 三套动态主题无缝切换，长文本在卡片内自动省略截断避免布局溢出。",
    isArticle: true,
    articleTitle: "Venire 社交组件迁移说明",
    birdwatchNote: "该卡片演示本地离线样例，不含线上会话或实时请求。",
    replyCount: 42,
    retweetCount: 1280,
    likeCount: 5400,
    liked: true,
    media: [
      { kind: "photo", previewUrl: "local://sample-1" },
      { kind: "photo", previewUrl: "local://sample-2" },
      { kind: "photo", previewUrl: "local://sample-3" },
      { kind: "photo", previewUrl: "local://sample-4" },
      { kind: "photo", previewUrl: "local://sample-5" },
    ],
  },
  {
    id: "x-102",
    authorName: "Ptilo Archive",
    handle: "@ptilo_app",
    retweetedBy: "Venire Design Lab",
    createdAtMs: 1735340400000,
    text: "3 图与视频混排示例，点击任意媒体占位块可进入独立详情宿主。",
    poll: { totalVotes: 1842, votingEnded: false },
    quotedPost: {
      id: "x-099",
      authorName: "Rossi Reader",
      handle: "@rossi_reader",
      text: "边看边存开启后，多图与长图文可一键移交至 Rossi 全屏阅读。",
    },
    replyCount: 19,
    retweetCount: 304,
    likeCount: 980,
    media: [
      { kind: "video", previewUrl: "local://vid-1", durationMs: 45200 },
      { kind: "animated_gif", previewUrl: "local://gif-1" },
      { kind: "photo", previewUrl: "local://sample-6" },
    ],
  },
];

const SAMPLE_DM_ROOMS: readonly XDmRoomItem[] = [
  {
    id: "room-1",
    title: "设计评审同步群 · Material 3 Expressive 讨论",
    isGroup: true,
    unread: true,
    lastMessageText: "今晚完成 X 站点的双尺寸三主题截图核对与组件复用审计。",
  },
  {
    id: "room-2",
    title: "Alex",
    unread: false,
    lastMessageText: "收到，离线 fixture 已就绪。",
  },
];

const SAMPLE_DM_MESSAGES: readonly XDmMessageItem[] = [
  { id: "msg-1", senderId: "other", text: "XPostCard 的 +1 遮罩已经接好。", timeLabel: "14:02" },
  { id: "msg-2", senderId: "me", text: "好，我补上 Energy 主题与空/错态测试。", timeLabel: "14:03" },
];

const SAMPLE_NOTIFICATIONS: readonly XNotificationItem[] = [
  {
    id: "n-1",
    kind: "like",
    message: "Alex 赞了你的推文",
    targetPostText: "全新 M3 Expressive 社交时间线已完成组件级迁移，支持双列瀑布...",
  },
  {
    id: "n-2",
    kind: "follow",
    message: "Rossi Reader 关注了你",
    firstUserId: "u-rossi",
    firstUserHandle: "@rossi_reader",
  },
];

export function XM3SiteHome() {
  const isDark = signal(true);
  const isEnergy = signal(false);
  const isCompact = signal(false);
  const feedState = signal<XHarnessState>("ready");

  const dockLayout = resolveSiteDockLayout(X_SITE_PRESET.canonicalKey, X_SITE_PRESET.archetype);
  const scheme = () => getXUiScheme(isDark(), isEnergy());

  const activeDockTab = signal("home");
  const activeTimelineTab = signal(X_DEFAULT_HOME_TIMELINE_TABS[0].id);
  const searchMode = signal<"posts" | "users" | "timeline">("posts");
  const postProduct = signal<"Top" | "Latest" | "Media">("Top");
  const selectedRoomId = signal("room-1");
  const likedMap = signal<Record<string, boolean>>({ "x-101": true });

  const toggleLike = (postId: string) => {
    likedMap.update((prev) => ({ ...prev, [postId]: !prev[postId] }));
  };

  const renderPosts = () =>
    X_SAMPLE_POSTS.map((post) => ({
      ...post,
      liked: !!likedMap()[post.id],
      likeCount:
        (post.likeCount ?? 0) +
        (likedMap()[post.id] && !post.liked ? 1 : !likedMap()[post.id] && post.liked ? -1 : 0),
    }));

  return (
    <ThemeProvider
      appearance={isDark() ? "dark" : "light"}
      scheme="expressive"
      style={{ flex: 1, width: "100%", height: "100%" }}
    >
      <View
        testID="x-site-showcase"
        accessibilityLabel="X 社交站点适配展示页"
        style={{
          flex: 1,
          width: "100%",
          height: "100%",
          flexDirection: isCompact() ? "column" : "row",
          backgroundColor: scheme().surface,
        }}
      >
        {!isCompact() && (
          <NavigationRail
            accessibilityLabel="X 站点导航"
            header={
              <View
                testID="x-glyph-badge"
                accessibilityLabel="X 品牌图标"
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 14,
                  backgroundColor: scheme().primary,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <PtiloSiteGlyph
                  siteKey="x"
                  size={22}
                  color={() => scheme().onPrimary}
                  accessibilityLabel="X 站点矢量徽标"
                />
              </View>
            }
          >
            {dockLayout.desktopTabs.map((tab) => (
              <NavigationRailItem
                testID={`x-dock-${tab.id}`}
                accessibilityLabel={`切换到${tab.label}`}
                label={tab.label}
                selected={activeDockTab() === tab.id}
                onPress={() => activeDockTab.set(tab.id)}
              />
            ))}
          </NavigationRail>
        )}

        <View style={{ flex: 1, flexDirection: "column", minWidth: 0 }}>
          <View
            style={{
              paddingHorizontal: isCompact() ? 12 : 20,
              paddingTop: 12,
              paddingBottom: 10,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
              backgroundColor: scheme().surfaceLow,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, minWidth: 0 }}>
              {isCompact() && (
                <View
                  testID="x-glyph-badge-compact"
                  accessibilityLabel="X 品牌图标"
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 9,
                    backgroundColor: scheme().primary,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <PtiloSiteGlyph siteKey="x" size={16} color={() => scheme().onPrimary} />
                </View>
              )}
              <View style={{ flexDirection: "column", gap: 1, minWidth: 0 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                  <Text style={{ fontSize: 18, fontWeight: "700", color: scheme().onSurface }}>
                    {X_SITE_PRESET.name}
                  </Text>
                  <Badge
                    inline
                    accessibilityLabel="站点原型：社交"
                    label={X_SITE_PRESET.archetypeBadge}
                    containerColor="primaryContainer"
                    contentColor="onPrimaryContainer"
                  />
                </View>
                {!isCompact() && (
                  <Text style={{ fontSize: 11.5, color: scheme().onSurfaceVariant }}>
                    {X_SITE_PRESET.subtitle}
                  </Text>
                )}
              </View>
            </View>

            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Chip
                testID="x-toggle-energy"
                label={isEnergy() ? "Energy" : "常规"}
                selected={isEnergy()}
                onPress={() => isEnergy.update((v) => !v)}
              />
              <Chip
                testID="x-toggle-theme"
                label={isDark() ? "暗" : "亮"}
                selected={!isDark()}
                onPress={() => isDark.update((v) => !v)}
              />
            </View>
          </View>

          <View
            style={{
              paddingHorizontal: isCompact() ? 10 : 20,
              paddingVertical: 8,
              flexDirection: "row",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 6,
            }}
          >
            <ButtonGroup variant="connected" size="small">
              {X_DEFAULT_HOME_TIMELINE_TABS.map((tab) => (
                <ButtonGroupItem
                  testID={`x-timeline-tab-${tab.id}`}
                  accessibilityLabel={`切换到${tab.label}`}
                  label={tab.label}
                  selected={activeTimelineTab() === tab.id}
                  onPress={() => activeTimelineTab.set(tab.id)}
                />
              ))}
            </ButtonGroup>

            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4 }}>
              {SEARCH_MODES.map((m) => (
                <Chip
                  testID={`x-search-mode-${m.id}`}
                  accessibilityLabel={`搜索模式：${m.label}`}
                  variant="filter"
                  label={m.label}
                  selected={searchMode() === m.id}
                  onPress={() => searchMode.set(m.id)}
                />
              ))}
              {searchMode() === "posts" &&
                POST_PRODUCTS.map((p) => (
                  <Chip
                    testID={`x-search-product-${p.id}`}
                    accessibilityLabel={`帖子筛选：${p.label}`}
                    variant="suggestion"
                    label={p.label}
                    selected={postProduct() === p.id}
                    onPress={() => postProduct.set(p.id)}
                  />
                ))}
            </View>
          </View>

          <Scroll style={{ flex: 1 }} accessibilityLabel="X 站点主内容区">
            <View
              style={{
                paddingHorizontal: isCompact() ? 10 : 20,
                paddingBottom: isCompact() ? 16 : 24,
                flexDirection: "column",
                gap: 12,
              }}
            >
              {feedState() === "error" ? (
                <Card
                  testID="x-feed-error-state"
                  accessibilityLabel="X 时间线加载失败"
                  variant="outlined"
                  shape="large"
                  containerColor="surfaceContainerHigh"
                  style={{
                    padding: 18,
                    gap: 10,
                    borderWidth: 1,
                    borderColor: scheme().error,
                  }}
                >
                  <Text style={{ fontSize: 15, fontWeight: "700", color: scheme().error }}>
                    时间线加载失败
                  </Text>
                  <Text style={{ fontSize: 12.5, color: scheme().onSurfaceVariant }}>
                    当前会话已失效或触发频率限制，请重试。
                  </Text>
                  <View style={{ flexDirection: "row" }}>
                    <Button
                      testID="x-btn-error-retry"
                      accessibilityLabel="重试加载 X 时间线"
                      variant="filled"
                      size="small"
                      label="重试"
                      onPress={() => feedState.set("ready")}
                    />
                  </View>
                </Card>
              ) : feedState() === "empty" ? (
                <Card
                  testID="x-feed-empty-state"
                  accessibilityLabel="暂无推文空状态"
                  variant="outlined"
                  shape="large"
                  style={{ padding: 18, gap: 10 }}
                >
                  <Text style={{ fontSize: 15, fontWeight: "700", color: scheme().onSurface }}>
                    暂无推文
                  </Text>
                  <Text style={{ fontSize: 12.5, color: scheme().onSurfaceVariant }}>
                    当前筛选条件下没有可显示的动态。
                  </Text>
                  <View style={{ flexDirection: "row" }}>
                    <Button
                      testID="x-btn-empty-reset"
                      accessibilityLabel="恢复示例推文"
                      variant="tonal"
                      size="small"
                      label="恢复示例"
                      onPress={() => feedState.set("ready")}
                    />
                  </View>
                </Card>
              ) : (
                <>
                  {renderPosts().map((post) => (
                    <XPostCard post={post} scheme={scheme} onToggleLike={toggleLike} />
                  ))}

                  <Text style={{ fontSize: 13, fontWeight: "700", color: scheme().onSurface }}>
                    通知示例
                  </Text>
                  <XNotificationStatePane items={() => SAMPLE_NOTIFICATIONS} scheme={scheme} />

                  <Text style={{ fontSize: 13, fontWeight: "700", color: scheme().onSurface }}>
                    私信示例
                  </Text>
                  <View style={{ flexDirection: "column", gap: 8 }}>
                    {SAMPLE_DM_ROOMS.map((room) => (
                      <XDmRoomRow
                        room={room}
                        selected={selectedRoomId() === room.id}
                        scheme={scheme}
                        onSelect={(r) => selectedRoomId.set(r.id)}
                      />
                    ))}
                    {SAMPLE_DM_MESSAGES.map((msg) => (
                      <XDmMessageRow message={msg} myUserId="me" scheme={scheme} />
                    ))}
                  </View>
                </>
              )}
            </View>
          </Scroll>
        </View>

        {isCompact() && (
          <NavigationBar layout="vertical" accessibilityLabel="X 底部导航">
            {dockLayout.mobileTabs.map((tab) => (
              <NavigationBarItem
                testID={`x-mobile-dock-${tab.id}`}
                accessibilityLabel={`切换到${tab.label}`}
                label={tab.label}
                selected={activeDockTab() === tab.id}
                onPress={() => activeDockTab.set(tab.id)}
              />
            ))}
          </NavigationBar>
        )}

        {/* Hidden test triggers for viewport/state switches */}
        <View style={{ position: "absolute", top: 0, right: 0, flexDirection: "row", opacity: 0.001 }}>
          <View
            role="button"
            testID="x-toggle-compact"
            accessibilityLabel="切换桌面或移动布局"
            onPress={() => isCompact.update((v) => !v)}
          >
            <Text>toggle-compact</Text>
          </View>
          <View
            role="button"
            testID="x-toggle-state-empty"
            accessibilityLabel="切换空状态"
            onPress={() => feedState.set("empty")}
          >
            <Text>toggle-empty</Text>
          </View>
          <View
            role="button"
            testID="x-toggle-state-error"
            accessibilityLabel="切换错误状态"
            onPress={() => feedState.set("error")}
          >
            <Text>toggle-error</Text>
          </View>
        </View>
      </View>
    </ThemeProvider>
  );
}

mount(XM3SiteHome);

export default XM3SiteHome;
