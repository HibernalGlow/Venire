// Typed RPC client for Venire X workspace backed by ptilo-engine (`x.*` & `social_cache.x.*`).
import type { XFeedPostItem } from "../../packages/venire-ui/src/components/x/ptilo_x_feed";
import type {
  XCapabilityItem,
  XSearchProduct,
  XUserResultItem,
} from "../../packages/venire-ui/src/components/x/ptilo_x_sections";
import { dispatchRpc } from "./ptiloBackend";

export interface XCapabilitiesResult {
  readonly available: boolean;
  readonly authenticated: boolean;
  readonly hasSession: boolean;
  readonly transport?: string;
  readonly accountName?: string;
  readonly accountHandle?: string;
  readonly accountId?: string;
  readonly accountDescription?: string;
  readonly capabilities: readonly XCapabilityItem[];
  readonly errorCode?: string | null;
}

export interface XTimelineResult {
  readonly items: readonly XFeedPostItem[];
  readonly nextCursor?: string | null;
  readonly fromCache: boolean;
  readonly errorCode?: string | null;
}

export interface XSearchPostsResult {
  readonly items: readonly XFeedPostItem[];
  readonly nextCursor?: string | null;
  readonly fromCache: boolean;
  readonly errorCode?: string | null;
}

export interface XUserSearchResult {
  readonly items: readonly XUserResultItem[];
  readonly nextCursor?: string | null;
  readonly errorCode?: string | null;
}

export interface XUserProfileResult {
  readonly userId?: string;
  readonly displayName: string;
  readonly handle: string;
  readonly bio?: string;
  readonly avatarUrl?: string;
  readonly bannerUrl?: string;
  readonly verified?: boolean;
  readonly followed?: boolean;
  readonly followersCount?: number;
  readonly followingCount?: number;
  readonly postsCount?: number;
  readonly fromCache: boolean;
  readonly errorCode?: string | null;
}

type RawRecord = Record<string, unknown>;

function asRecord(value: unknown): RawRecord | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as RawRecord)
    : null;
}

function asString(value: unknown): string | undefined {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return undefined;
}

function asNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

function extractErrorCode(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err ?? "");
  const match = msg.match(/\b(X_[A-Z0-9_]+|AUTH_[A-Z0-9_]+|NETWORK_[A-Z0-9_]+)\b/);
  if (match) return match[1];
  return msg.slice(0, 120) || "X_REQUEST_FAILED";
}

function unwrapItems(payload: unknown): RawRecord[] {
  const rec = asRecord(payload);
  const rawList = Array.isArray(payload)
    ? payload
    : Array.isArray(rec?.items)
      ? rec.items
      : Array.isArray(rec?.posts)
        ? rec.posts
        : [];
  const out: RawRecord[] = [];
  for (const item of rawList) {
    const obj = asRecord(item);
    if (obj) out.push(obj);
  }
  return out;
}

export function mapRawXPost(raw: RawRecord): XFeedPostItem | null {
  const id = asString(raw.id ?? raw.postId ?? raw.rest_id ?? raw.tweetId);
  if (!id) return null;
  const author = asRecord(raw.author ?? raw.user);
  const mediaList = Array.isArray(raw.media ?? raw.mediaItems)
    ? ((raw.media ?? raw.mediaItems) as unknown[])
    : [];
  const hasVideo = mediaList.some((m) => {
    const mr = asRecord(m);
    const t = asString(mr?.type ?? mr?.kind)?.toLowerCase();
    return t === "video" || t === "animated_gif";
  });
  const isAnimatedGif = mediaList.some((m) => {
    const mr = asRecord(m);
    return asString(mr?.type ?? mr?.kind)?.toLowerCase() === "animated_gif";
  });
  const quotedRaw = asRecord(raw.quotedPost ?? raw.quoted);
  const quotedAuthor = asRecord(quotedRaw?.author ?? quotedRaw?.user);
  const noteRaw = asRecord(raw.birdwatchNote ?? raw.communityNote);

  return {
    id,
    authorId: asString(raw.authorId ?? author?.id ?? author?.userId),
    authorName: asString(raw.authorName ?? author?.name ?? author?.displayName),
    authorHandle: asString(
      raw.authorHandle ?? author?.handle ?? author?.screenName ?? author?.username,
    ),
    text: asString(raw.text ?? raw.fullText ?? raw.body) ?? "",
    createdAt: asString(raw.createdAt ?? raw.created_at),
    isArticle: raw.isArticle === true || raw.article === true,
    favorited: raw.favorited === true || raw.liked === true,
    retweeted: raw.retweeted === true || raw.reposted === true,
    bookmarked: raw.bookmarked === true,
    following: raw.following === true || author?.following === true,
    mediaCount: asNumber(raw.mediaCount) ?? mediaList.length,
    hasVideo: raw.hasVideo === true || hasVideo,
    isAnimatedGif: raw.isAnimatedGif === true || isAnimatedGif,
    mediaDurationLabel: asString(raw.mediaDurationLabel),
    replyCount: asNumber(raw.replyCount ?? raw.replies),
    retweetCount: asNumber(raw.retweetCount ?? raw.reposts),
    favoriteCount: asNumber(raw.favoriteCount ?? raw.likes),
    quotedPost: quotedRaw
      ? {
          id: asString(quotedRaw.id ?? quotedRaw.postId),
          authorName: asString(
            quotedRaw.authorName ?? quotedAuthor?.name ?? quotedAuthor?.displayName,
          ),
          authorHandle: asString(
            quotedRaw.authorHandle ?? quotedAuthor?.handle ?? quotedAuthor?.screenName,
          ),
          text: asString(quotedRaw.text ?? quotedRaw.fullText),
        }
      : null,
    birdwatchNote: noteRaw
      ? {
          title: asString(noteRaw.title),
          subtitle: asString(noteRaw.subtitle ?? noteRaw.text),
        }
      : null,
  };
}

export function mapRawXUser(raw: RawRecord): XUserResultItem | null {
  const id = asString(raw.id ?? raw.userId ?? raw.rest_id);
  if (!id) return null;
  return {
    id,
    name: asString(raw.name ?? raw.displayName),
    handle: asString(raw.handle ?? raw.screenName ?? raw.username),
    followed: raw.followed === true || raw.following === true,
  };
}

export async function readLocalXSessionRef(): Promise<string | null> {
  try {
    const data = await dispatchRpc<RawRecord>("x.session.local.read", {});
    const ref = asString(data?.sessionRef);
    return ref ?? null;
  } catch {
    return null;
  }
}

export async function fetchXCapabilities(
  sessionRef?: string | null,
): Promise<XCapabilitiesResult> {
  try {
    const params: Record<string, unknown> = {};
    if (sessionRef) params.sessionRef = sessionRef;
    const data = await dispatchRpc<RawRecord>("x.capabilities", params);
    const capsRaw = asRecord(data?.capabilities);
    const capabilities: XCapabilityItem[] = [];
    if (capsRaw) {
      for (const [label, val] of Object.entries(capsRaw)) {
        if (typeof val === "boolean") capabilities.push({ label, available: val });
      }
    }
    const user = asRecord(data?.account ?? data?.user ?? data?.viewer);
    return {
      available: data?.available !== false,
      authenticated: data?.authenticated === true,
      hasSession: data?.hasSession === true || data?.authenticated === true || Boolean(sessionRef),
      transport: asString(data?.transport),
      accountId: asString(user?.id ?? user?.userId ?? data?.accountId),
      accountName: asString(user?.name ?? user?.displayName ?? data?.accountName),
      accountHandle: asString(
        user?.handle ?? user?.screenName ?? user?.username ?? data?.accountHandle,
      ),
      accountDescription: asString(user?.description ?? user?.bio),
      capabilities,
      errorCode: null,
    };
  } catch (err) {
    return {
      available: false,
      authenticated: false,
      hasSession: false,
      capabilities: [],
      errorCode: extractErrorCode(err),
    };
  }
}

export async function openXBrowserLogin(): Promise<{ ok: boolean; errorCode?: string }> {
  try {
    await dispatchRpc("x.browser.open", {});
    return { ok: true };
  } catch (err) {
    return { ok: false, errorCode: extractErrorCode(err) };
  }
}

export async function importXSessionFromBrowser(): Promise<{
  ok: boolean;
  sessionRef?: string;
  browser?: string;
  errorCode?: string;
}> {
  try {
    const data = await dispatchRpc<RawRecord>("x.session.importFromBrowser", {});
    return {
      ok: true,
      sessionRef: asString(data?.sessionRef),
      browser: asString(data?.browser),
    };
  } catch (err) {
    return { ok: false, errorCode: extractErrorCode(err) };
  }
}

export async function importXSessionBrowserJson(
  browserJson: string,
): Promise<{ ok: boolean; sessionRef?: string; errorCode?: string }> {
  try {
    const data = await dispatchRpc<RawRecord>("x.session.importBrowserJson", {
      browserJson,
    });
    return { ok: true, sessionRef: asString(data?.sessionRef) };
  } catch (err) {
    return { ok: false, errorCode: extractErrorCode(err) };
  }
}

export async function revokeXSession(
  sessionRef?: string | null,
): Promise<{ ok: boolean; errorCode?: string }> {
  try {
    const params: Record<string, unknown> = {};
    if (sessionRef) params.sessionRef = sessionRef;
    await dispatchRpc("x.session.revoke", params);
    return { ok: true };
  } catch (err) {
    return { ok: false, errorCode: extractErrorCode(err) };
  }
}

export async function fetchXTimeline(
  feed: "home" | "following" | "bookmarks",
  opts: { sessionRef?: string | null; cursor?: string | null; limit?: number; preferCache?: boolean } = {},
): Promise<XTimelineResult> {
  const method =
    feed === "following"
      ? "x.followingTimeline"
      : feed === "bookmarks"
        ? "x.bookmarkTimeline"
        : "x.homeTimeline";
  const cacheKey = feed === "following" ? "following" : feed === "bookmarks" ? "bookmarks" : "for_you";
  const params: Record<string, unknown> = {};
  if (opts.sessionRef) params.sessionRef = opts.sessionRef;
  if (opts.cursor) params.cursor = opts.cursor;
  if (opts.limit) params.limit = opts.limit;

  if (opts.preferCache && !opts.cursor) {
    try {
      const cached = await dispatchRpc<RawRecord>("social_cache.x.timeline", {
        feedKey: cacheKey,
        limit: opts.limit ?? 60,
      });
      const items = unwrapItems(cached)
        .map(mapRawXPost)
        .filter((x): x is XFeedPostItem => x !== null);
      if (items.length > 0) {
        return {
          items,
          nextCursor: asString(cached?.nextCursor) ?? null,
          fromCache: true,
          errorCode: null,
        };
      }
    } catch {
      // Fall through to live fetch when cache is unavailable.
    }
  }

  try {
    const data = await dispatchRpc<RawRecord>(method, params);
    const items = unwrapItems(data)
      .map(mapRawXPost)
      .filter((x): x is XFeedPostItem => x !== null);
    return {
      items,
      nextCursor: asString(data?.nextCursor) ?? null,
      fromCache: false,
      errorCode: null,
    };
  } catch (liveErr) {
    if (!opts.cursor) {
      try {
        const cached = await dispatchRpc<RawRecord>("social_cache.x.timeline", {
          feedKey: cacheKey,
          limit: opts.limit ?? 60,
        });
        const items = unwrapItems(cached)
          .map(mapRawXPost)
          .filter((x): x is XFeedPostItem => x !== null);
        if (items.length > 0) {
          return {
            items,
            nextCursor: asString(cached?.nextCursor) ?? null,
            fromCache: true,
            errorCode: extractErrorCode(liveErr),
          };
        }
      } catch {
        // Ignore cache miss and surface the primary error.
      }
    }
    return {
      items: [],
      nextCursor: null,
      fromCache: false,
      errorCode: extractErrorCode(liveErr),
    };
  }
}

export async function searchXPosts(
  query: string,
  opts: {
    sessionRef?: string | null;
    product?: XSearchProduct;
    cursor?: string | null;
    limit?: number;
  } = {},
): Promise<XSearchPostsResult> {
  const trimmed = query.trim();
  if (!trimmed) return { items: [], nextCursor: null, fromCache: false, errorCode: null };
  const params: Record<string, unknown> = { query: trimmed };
  if (opts.sessionRef) params.sessionRef = opts.sessionRef;
  if (opts.product) params.product = opts.product;
  if (opts.cursor) params.cursor = opts.cursor;
  if (opts.limit) params.limit = opts.limit;

  try {
    const data = await dispatchRpc<RawRecord>("x.searchPosts", params);
    const items = unwrapItems(data)
      .map(mapRawXPost)
      .filter((x): x is XFeedPostItem => x !== null);
    return {
      items,
      nextCursor: asString(data?.nextCursor) ?? null,
      fromCache: false,
      errorCode: null,
    };
  } catch (liveErr) {
    if (!opts.cursor) {
      try {
        const cached = await dispatchRpc<RawRecord>("social_cache.x.search", {
          query: trimmed,
          limit: opts.limit ?? 50,
        });
        const items = unwrapItems(cached)
          .map(mapRawXPost)
          .filter((x): x is XFeedPostItem => x !== null);
        if (items.length > 0) {
          return {
            items,
            nextCursor: null,
            fromCache: true,
            errorCode: extractErrorCode(liveErr),
          };
        }
      } catch {
        // Ignore cache miss.
      }
    }
    return {
      items: [],
      nextCursor: null,
      fromCache: false,
      errorCode: extractErrorCode(liveErr),
    };
  }
}

export async function fetchXUserTimeline(
  userId: string,
  opts: {
    sessionRef?: string | null;
    tab?: string;
    cursor?: string | null;
    limit?: number;
    preferCache?: boolean;
  } = {},
): Promise<XTimelineResult> {
  const tab = opts.tab ?? "posts";
  const params: Record<string, unknown> = { userId, tab };
  if (opts.sessionRef) params.sessionRef = opts.sessionRef;
  if (opts.cursor) params.cursor = opts.cursor;
  if (opts.limit) params.limit = opts.limit;

  if (opts.preferCache && !opts.cursor) {
    try {
      const cached = await dispatchRpc<RawRecord>("social_cache.x.timeline", {
        feedKey: `user:${userId}:${tab}`,
        limit: opts.limit ?? 50,
      });
      const items = unwrapItems(cached)
        .map(mapRawXPost)
        .filter((x): x is XFeedPostItem => x !== null);
      if (items.length > 0) {
        return {
          items,
          nextCursor: asString(cached?.nextCursor) ?? null,
          fromCache: true,
          errorCode: null,
        };
      }
    } catch {
      // Fall through to live fetch.
    }
  }

  try {
    const data = await dispatchRpc<RawRecord>("x.userTimeline", params);
    const items = unwrapItems(data)
      .map(mapRawXPost)
      .filter((x): x is XFeedPostItem => x !== null);
    return {
      items,
      nextCursor: asString(data?.nextCursor) ?? null,
      fromCache: false,
      errorCode: null,
    };
  } catch (liveErr) {
    if (!opts.cursor) {
      try {
        const cached = await dispatchRpc<RawRecord>("social_cache.x.timeline", {
          feedKey: `user:${userId}:${tab}`,
          limit: opts.limit ?? 50,
        });
        const items = unwrapItems(cached)
          .map(mapRawXPost)
          .filter((x): x is XFeedPostItem => x !== null);
        if (items.length > 0) {
          return {
            items,
            nextCursor: asString(cached?.nextCursor) ?? null,
            fromCache: true,
            errorCode: extractErrorCode(liveErr),
          };
        }
      } catch {
        // Ignore cache miss.
      }
    }
    return {
      items: [],
      nextCursor: null,
      fromCache: false,
      errorCode: extractErrorCode(liveErr),
    };
  }
}

export async function fetchXUserProfile(opts: {
  userId?: string;
  handle?: string;
  sessionRef?: string | null;
}): Promise<XUserProfileResult | null> {
  const method = opts.userId ? "x.userById" : "x.userByHandle";
  const params: Record<string, unknown> = {};
  if (opts.userId) params.userId = opts.userId;
  if (opts.handle) params.handle = opts.handle.replace(/^@/, "");
  if (opts.sessionRef) params.sessionRef = opts.sessionRef;

  const parse = (raw: RawRecord | null, fromCache: boolean): XUserProfileResult | null => {
    const u = asRecord(raw?.user) ?? raw;
    if (!u) return null;
    const handle = asString(u.handle ?? u.screenName ?? u.username) ?? opts.handle ?? "";
    const displayName = asString(u.name ?? u.displayName) ?? handle;
    if (!displayName && !handle) return null;
    return {
      userId: asString(u.id ?? u.userId ?? u.rest_id) ?? opts.userId,
      displayName,
      handle,
      bio: asString(u.bio ?? u.description),
      avatarUrl: asString(u.avatarUrl ?? u.avatar),
      bannerUrl: asString(u.bannerUrl ?? u.banner),
      verified: u.verified === true,
      followed: u.followed === true || u.following === true,
      followersCount: asNumber(u.followersCount ?? u.followers),
      followingCount: asNumber(u.followingCount ?? u.following),
      postsCount: asNumber(u.postsCount ?? u.statusesCount),
      fromCache,
      errorCode: null,
    };
  };

  try {
    const data = await dispatchRpc<RawRecord>(method, params);
    return parse(data, false);
  } catch (err) {
    try {
      const cached = await dispatchRpc<RawRecord>("social_cache.x.user", {
        userId: opts.userId,
        handle: opts.handle?.replace(/^@/, ""),
      });
      return parse(cached, true);
    } catch {
      return {
        userId: opts.userId,
        displayName: opts.handle ?? opts.userId ?? "",
        handle: opts.handle?.replace(/^@/, "") ?? "",
        fromCache: false,
        errorCode: extractErrorCode(err),
      };
    }
  }
}
