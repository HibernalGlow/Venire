/**
 * Independent WNACG (绅士漫画) site adapter contracts for Rossi (NSH-107).
 *
 * Keeps all WNACG detail, comment state machine, and single-source in-site
 * search logic decoupled from shared hotspot files (`theme.json`, `index.ts`,
 * `App.tsx`, `RossiDiscoverPage.tsx`).
 *
 * Pure TypeScript: zero DOM, zero `node:*`, zero reactive signals.
 */

export const WNACG_SITE_ID = "breeze.shenshi";
export const WNACG_SITE_NAME = "绅士漫画";

export interface WnacgRawObject {
  readonly [key: string]: unknown;
}

export interface WnacgTagAction {
  readonly label: string;
  readonly kind: "tag" | "category" | "artist" | "circle";
  readonly keyword: string;
  readonly extern: WnacgRawObject;
  readonly isFavorite?: boolean;
}

export interface WnacgChapterRef {
  readonly chapterId: string;
  readonly title: string;
  readonly order: number;
  readonly read?: boolean;
  readonly downloaded?: boolean;
}

export interface WnacgDetailViewModel {
  readonly pluginId: string;
  readonly comicId: string;
  readonly title: string;
  readonly coverUrl: string;
  readonly description: string;
  readonly authors: readonly string[];
  readonly circles: readonly string[];
  readonly tags: readonly WnacgTagAction[];
  readonly hasTags: boolean;
  readonly chapters: readonly WnacgChapterRef[];
  readonly allowComments: boolean;
  readonly previewEnabled: boolean;
  readonly pageCount: number;
  readonly updatedAt?: string;
}

export interface WnacgCommentReply {
  readonly id: string;
  readonly author: string;
  readonly timestamp: string;
  readonly text: string;
}

export interface WnacgCommentEntry extends WnacgCommentReply {
  readonly isPinned?: boolean;
  readonly replies: readonly WnacgCommentReply[];
}

export type WnacgCommentStatus =
  | "disabled"
  | "idle"
  | "loading"
  | "empty"
  | "error"
  | "ready";

export interface WnacgCommentState {
  readonly status: WnacgCommentStatus;
  readonly items: readonly WnacgCommentEntry[];
  readonly page: number;
  readonly hasMore: boolean;
  readonly errorMessage: string | null;
}

export interface WnacgSearchRequest {
  readonly scope: "single-source" | "aggregate";
  readonly pluginId?: string;
  readonly keyword: string;
  readonly extern: WnacgRawObject;
  readonly page: number;
}

export interface WnacgSearchItem {
  readonly comicId: string;
  readonly title: string;
  readonly author: string;
  readonly tags: readonly string[];
  readonly pageCount: number;
  readonly coverUrl?: string;
}

export interface WnacgSearchState {
  readonly keyword: string;
  readonly scope: "single-source" | "aggregate";
  readonly pluginId: string;
  readonly status: "idle" | "loading" | "empty" | "error" | "ready";
  readonly items: readonly WnacgSearchItem[];
  readonly errorMessage: string | null;
}

function asRecord(value: unknown): WnacgRawObject {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as WnacgRawObject)
    : {};
}

function asArray(value: unknown, jsonColumn = false): unknown[] {
  if (jsonColumn && typeof value === "string" && value.trim().startsWith("[")) {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  if (Array.isArray(value)) return value;
  return value == null ? [] : [value];
}

function labelOf(value: unknown): string {
  return String(typeof value === "string" ? value : asRecord(value).name ?? "").trim();
}

const ARTIST_KEYS = new Set([
  "artist", "artists", "author", "authors", "creator", "creators",
  "illustrator", "painter", "drawer", "作者", "画师", "畫師", "绘者", "繪者", "漫画家",
]);
const CIRCLE_KEYS = new Set([
  "group", "groups", "circle", "circles", "社团", "社團", "团体", "團體", "同人社团",
]);

/**
 * Parse WNACG comic metadata while preserving literal bracketed names and
 * dropping only the complete SDK placeholder tuple (`example-author` +
 * `["example", "placeholder"]`).
 */
export function parseWnacgMetadata(
  raw: WnacgRawObject,
  favoriteLabels: ReadonlySet<string> = new Set(),
): {
  readonly authors: readonly string[];
  readonly circles: readonly string[];
  readonly tags: readonly WnacgTagAction[];
  readonly hasTags: boolean;
} {
  const authors: string[] = [];
  const circles: string[] = [];
  const tagMap = new Map<string, WnacgTagAction>();
  let hasTags = false;

  const pushAction = (
    entry: unknown,
    kind: WnacgTagAction["kind"],
  ) => {
    const label = labelOf(entry);
    if (!label) return;
    if (kind === "tag") hasTags = true;
    const onTap = asRecord(asRecord(entry).onTap);
    const payload = onTap.type === "openSearch" ? asRecord(onTap.payload) : {};
    const keyword = String(payload.keyword ?? "").trim() || label;
    const extern = asRecord(payload.extern);
    if (!tagMap.has(label)) {
      tagMap.set(label, {
        label,
        kind,
        keyword,
        extern,
        isFavorite: favoriteLabels.has(label),
      });
    }
  };

  for (const rawGroup of asArray(raw.metadata, true)) {
    const group = asRecord(rawGroup);
    const rawType = String(group.type ?? "").trim().toLowerCase();
    const stripped = rawType.replace(/^tag[:：]/, "");
    const groupName = labelOf(group.name).toLowerCase();
    const keys = [stripped, groupName];
    const values = asArray(group.value);

    if (keys.some((k) => CIRCLE_KEYS.has(k))) {
      for (const v of values) {
        const name = labelOf(v);
        if (name) circles.push(name);
        pushAction(v, "circle");
      }
    } else if (keys.some((k) => ARTIST_KEYS.has(k))) {
      for (const v of values) {
        const name = labelOf(v);
        if (name) authors.push(name);
        pushAction(v, "artist");
      }
    } else if (
      stripped === "tag" ||
      stripped === "tags" ||
      stripped === "category" ||
      stripped === "categories" ||
      rawType !== stripped
    ) {
      const isCategory = stripped === "category" || stripped === "categories";
      for (const v of values) {
        pushAction(v, isCategory ? "category" : "tag");
      }
    }
  }

  if (!hasTags) {
    for (const v of asArray(raw.tags)) pushAction(v, "tag");
  }
  if (tagMap.size === 0) {
    for (const v of asArray(raw.categories)) pushAction(v, "category");
  }

  // Only discard the exact legacy placeholder tuple from older 0.1.8 list responses.
  const onlyExampleAuthor = authors.length === 1 && authors[0] === "example-author";
  const rawTagLabels = Array.from(tagMap.values())
    .filter((t) => t.kind === "tag" || t.kind === "category")
    .map((t) => t.label);
  const onlyExampleTags =
    rawTagLabels.length === 2 &&
    rawTagLabels.includes("example") &&
    rawTagLabels.includes("placeholder");
  if (onlyExampleAuthor && onlyExampleTags) {
    return { authors: [], circles: [], tags: [], hasTags: false };
  }

  for (const creator of asArray(raw.creator)) {
    const name = labelOf(creator);
    if (name && !authors.includes(name)) authors.push(name);
    pushAction(creator, "artist");
  }
  for (const author of asArray(raw.author)) {
    const name = labelOf(author);
    if (name && !authors.includes(name)) authors.push(name);
  }

  return {
    authors,
    circles,
    tags: Array.from(tagMap.values()),
    hasTags,
  };
}

/**
 * Capability-gated initial state for WNACG comments.
 * When `allowComments` is false (e.g., installed 0.1.8 bundle without comment API),
 * the host MUST NOT fire any comment network request.
 */
export function createInitialWnacgCommentState(allowComments: boolean): WnacgCommentState {
  return {
    status: allowComments ? "idle" : "disabled",
    items: [],
    page: 0,
    hasMore: false,
    errorMessage: null,
  };
}

export function beginWnacgCommentLoad(state: WnacgCommentState): WnacgCommentState {
  if (state.status === "disabled") return state;
  return {
    ...state,
    status: "loading",
    errorMessage: null,
  };
}

export function parseWnacgCommentFeed(data: WnacgRawObject): {
  readonly items: readonly WnacgCommentEntry[];
  readonly hasMore: boolean;
} {
  if (!Array.isArray(data.items)) {
    throw new Error("无效的绅士漫画评论响应：缺少 items 数组");
  }
  const mapReply = (raw: unknown): WnacgCommentReply => {
    const row = asRecord(raw);
    return {
      id: String(row.id ?? ""),
      author: labelOf(row.author) || "匿名用户",
      timestamp: String(row.createdAt ?? row.timestamp ?? ""),
      text: String(row.content ?? row.text ?? ""),
    };
  };
  const mapEntry = (raw: unknown, isPinned = false): WnacgCommentEntry => {
    const row = asRecord(raw);
    return {
      ...mapReply(row),
      isPinned,
      replies: asArray(row.replies).map(mapReply),
    };
  };

  const pinned = asArray(data.topItems).map((item) => mapEntry(item, true));
  const normal = data.items.map((item) => mapEntry(item, false));
  const items = [...pinned, ...normal];
  const paging = asRecord(data.paging);
  const hasMore = data.items.length > 0 && paging.hasReachedMax === false;
  return { items, hasMore };
}

export function applyWnacgCommentSuccess(
  state: WnacgCommentState,
  payload: { readonly items: readonly WnacgCommentEntry[]; readonly hasMore: boolean },
  page: number,
): WnacgCommentState {
  if (state.status === "disabled") return state;
  const dedup = new Map<string, WnacgCommentEntry>();
  for (const existing of state.items) dedup.set(existing.id, existing);
  const before = dedup.size;
  for (const next of payload.items) dedup.set(next.id, next);
  const merged = Array.from(dedup.values());
  return {
    status: merged.length === 0 ? "empty" : "ready",
    items: merged,
    page,
    hasMore: payload.hasMore && (page === 1 || merged.length > before),
    errorMessage: null,
  };
}

export function applyWnacgCommentError(
  state: WnacgCommentState,
  error: unknown,
): WnacgCommentState {
  if (state.status === "disabled") return state;
  return {
    ...state,
    status: "error",
    errorMessage: error instanceof Error ? error.message : String(error),
  };
}

/**
 * Tag / author taps strictly target the current WNACG source.
 * Plugin-supplied `pluginId` inside `onTap.payload` is ignored so requests
 * never leak into another installed source.
 */
export function buildWnacgTagSearchRequest(
  pluginId: string,
  tag: WnacgTagAction,
  page = 1,
): WnacgSearchRequest {
  return {
    scope: "single-source",
    pluginId,
    keyword: tag.keyword.trim() || tag.label,
    extern: tag.extern,
    page,
  };
}

export function buildWnacgAggregateSearchRequest(
  keyword: string,
  page = 1,
): WnacgSearchRequest {
  return {
    scope: "aggregate",
    keyword: keyword.trim(),
    extern: {},
    page,
  };
}
