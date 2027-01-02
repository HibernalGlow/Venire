// Pure projection helpers applying Crux x_workspace optimistic overrides onto X feed posts.
import type { XFeedPostItem } from "../../packages/venire-ui/src/components/x/ptilo_x_feed";
import type { VenireXWorkspaceView } from "./venireStateClient";

export function projectXPost(
  post: XFeedPostItem,
  state?: VenireXWorkspaceView | null,
): XFeedPostItem | null {
  if (!state) return post;
  if (state.deleted_post_ids?.includes(post.id)) return null;
  const liked = state.liked_overrides?.[post.id];
  const retweeted = state.retweeted_overrides?.[post.id];
  const bookmarked = state.bookmarked_overrides?.[post.id];
  const followed = post.authorId ? state.followed_overrides?.[post.authorId] : undefined;
  return {
    ...post,
    favorited: liked !== undefined ? liked : post.favorited,
    retweeted: retweeted !== undefined ? retweeted : post.retweeted,
    bookmarked: bookmarked !== undefined ? bookmarked : post.bookmarked,
    following: followed !== undefined ? followed : post.following,
  };
}

export function projectXPosts(
  posts: readonly XFeedPostItem[],
  state?: VenireXWorkspaceView | null,
): readonly XFeedPostItem[] {
  if (!state) return posts;
  const out: XFeedPostItem[] = [];
  for (const post of posts) {
    if (post.authorId && state.muted_overrides?.[post.authorId]) continue;
    if (post.authorId && state.blocked_overrides?.[post.authorId]) continue;
    const projected = projectXPost(post, state);
    if (projected) out.push(projected);
  }
  return out;
}
