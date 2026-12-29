import { signal, Text, View, type JSX } from "nsh";
import { Button, Card } from "nsh-m3";
import { VenireExpressiveThemeProvider } from "../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  Tree__PtiloXFlareHome__openPostDetail,
  Tree__PtiloXFlareHome__openUserProfile,
} from "../packages/venire-ui/src/components/x/ptilo_x_flare_home";
import type { XFeedPostItem } from "../packages/venire-ui/src/components/x/ptilo_x_feed";

const SAMPLE_POST: XFeedPostItem = {
  id: "900123",
  authorId: "u_venire",
  authorName: "Venire Design Lab",
  authorHandle: "venire_lab",
  text: "正在验证 X Flare 帖子详情与用户主页的 nsh-m3 0.3.3 语义布局与交互回调。",
  createdAt: "2026-12-28",
  favorited: false,
  retweeted: false,
  bookmarked: false,
};

const SAMPLE_PROFILE_POSTS: readonly XFeedPostItem[] = [
  SAMPLE_POST,
  {
    id: "900124",
    authorId: "u_venire",
    authorName: "Venire Design Lab",
    authorHandle: "venire_lab",
    text: "第二条时间线帖子，用于测试个人主页帖子列表与打开详情回调。",
  },
];

export default function XFlareDetailHarness(): JSX.Element {
  const mode = signal<"post" | "post-empty" | "profile">("post");
  const isDark = signal(true);
  const isEnergy = signal(false);
  const lastEvent = signal("none");
  const sort = signal<"relevance" | "latest" | "likes">("relevance");
  const following = signal(false);
  const muted = signal(false);
  const blocked = signal(false);

  return (
    <VenireExpressiveThemeProvider
      preset={isEnergy() ? "energy" : "ptiloSage"}
      appearanceOverride={isDark() ? "dark" : "light"}
    >
      <View style={{ flex: 1, padding: 14, rowGap: 10 }}>
        <Card
          variant="outlined"
          shape="large"
          containerColor="surfaceContainer"
          style={{ padding: 10, rowGap: 8 }}
        >
          <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
            <Button
              testID="xflare-mode-post"
              variant={mode() === "post" ? "filled" : "tonal"}
              size="extraSmall"
              label="帖子详情"
              onPress={() => mode.set("post")}
            />
            <Button
              testID="xflare-mode-empty"
              variant={mode() === "post-empty" ? "filled" : "tonal"}
              size="extraSmall"
              label="空详情态"
              onPress={() => mode.set("post-empty")}
            />
            <Button
              testID="xflare-mode-profile"
              variant={mode() === "profile" ? "filled" : "tonal"}
              size="extraSmall"
              label="用户主页"
              onPress={() => mode.set("profile")}
            />
            <Button
              testID="xflare-toggle-theme"
              variant="outlined"
              size="extraSmall"
              label={isDark() ? "暗" : "亮"}
              onPress={() => isDark.set(!isDark())}
            />
            <Button
              testID="xflare-toggle-energy"
              variant="outlined"
              size="extraSmall"
              label={isEnergy() ? "Energy" : "常规"}
              onPress={() => isEnergy.set(!isEnergy())}
            />
          </View>
          <Text testID="xflare-last-event" style={{ fontSize: 11.5 }}>
            {`event:${lastEvent()}|sort:${sort()}|follow:${following()}|mute:${muted()}|block:${blocked()}`}
          </Text>
        </Card>

        {mode() === "post" ? (
          <Tree__PtiloXFlareHome__openPostDetail
            postId={SAMPLE_POST.id}
            post={SAMPLE_POST}
            articleTitle="X Flare 架构笔记"
            articleBody="复用 nsh-m3 0.3.3 与 XPostDetailView。"
            spaceTitle="设计系统同步语音空间"
            pollChoices={[
              { label: "选项 A", votes: 62, percent: 62 },
              { label: "选项 B", votes: 38, percent: 38 },
            ]}
            replies={[
              {
                id: "r_1",
                authorName: "Reviewer",
                authorHandle: "reviewer",
                text: "语义主题和回调已就绪。",
              },
            ]}
            replySort={sort()}
            onReplySortChange={(next) => {
              sort.set(next);
              lastEvent.set(`sort:${next}`);
            }}
            onOpenUser={(uid, handle) => {
              lastEvent.set(`openUser:${uid}:${handle}`);
              mode.set("profile");
            }}
            onReply={(post) => lastEvent.set(`reply:${post.id}`)}
            onQuote={(post) => lastEvent.set(`quote:${post.id}`)}
            onRefresh={() => lastEvent.set("refreshPost")}
            onLoadMoreReplies={() => lastEvent.set("loadMoreReplies")}
            onClose={() => lastEvent.set("closePost")}
          />
        ) : mode() === "post-empty" ? (
          <Tree__PtiloXFlareHome__openPostDetail
            onRefresh={() => lastEvent.set("refreshEmpty")}
            onClose={() => lastEvent.set("closeEmpty")}
          />
        ) : (
          <Tree__PtiloXFlareHome__openUserProfile
            userId="u_venire"
            handle="@venire_lab"
            displayName="Venire Design Lab"
            bio="Cross-platform Flutter-to-NSH UI migration."
            followingCount={42}
            followersCount={1280}
            statusesCount={2}
            isFollowing={following()}
            isMuted={muted()}
            isBlocked={blocked()}
            posts={SAMPLE_PROFILE_POSTS}
            onRefresh={() => lastEvent.set("refreshProfile")}
            onToggleFollow={(next) => {
              following.set(next);
              lastEvent.set(`follow:${next}`);
            }}
            onSendDm={(uid, handle) => lastEvent.set(`dm:${uid}:${handle}`)}
            onToggleMute={(next) => {
              muted.set(next);
              lastEvent.set(`mute:${next}`);
            }}
            onToggleBlock={(next) => {
              blocked.set(next);
              lastEvent.set(`block:${next}`);
            }}
            onOpenPost={(post) => {
              lastEvent.set(`openPost:${post.id}`);
              mode.set("post");
            }}
            onHandoffPosts={(pid, title, posts) =>
              lastEvent.set(`handoff:${pid}:${title}:${posts.length}`)
            }
            onClose={() => lastEvent.set("closeProfile")}
          />
        )}
      </View>
    </VenireExpressiveThemeProvider>
  );
}
