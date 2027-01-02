import { BreezePictureRef, VenireBreezePictureUrl } from "./flutter_parity/venire_source_contracts/breeze_plugin_bridge";
import type { DetailCommentItem, PtiloArtworkDetailData } from "../../packages/venire-ui/src/components/detail/detail_tokens";

type Row = Record<string, unknown>;
export interface RossiSearchRequest {
  readonly pluginId?: string;
  readonly keyword?: string;
  readonly extern?: Row;
  readonly subscription?: boolean;
}

function record(value: unknown): Row {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Row : {};
}
function entries(value: unknown, jsonColumn = false): unknown[] {
  // Only persisted array columns contain JSON. A byline like "[A]" is literal.
  if (jsonColumn && typeof value === "string" && value.trim().startsWith("[")) {
    try { value = JSON.parse(value); } catch { return []; }
  }
  return Array.isArray(value) ? value : value == null ? [] : [value];
}
function name(value: unknown) {
  return String(typeof value === "string" ? value : record(value).name ?? "").trim();
}

// Breeze action metadata may also be a JSON column in an offline shelf entry.
export function comicMetadata(raw: Row) {
  const authors: string[] = [];
  const circles: string[] = [];
  const tags = new Map<string, RossiSearchRequest>();
  const actions = new Map<string, RossiSearchRequest>();
  let hasTags = false;
  const add = (entry: unknown, isTag = true, category = false) => {
    const label = name(entry);
    if (!label) return;
    if (isTag && !category) hasTags = true;
    const action = record(record(entry).onTap);
    const payload = action.type === "openSearch" ? record(action.payload) : {};
    const search = {keyword: String(payload.keyword ?? "").trim() || label, extern: record(payload.extern)};
    if (action.type === "openSearch" && !actions.has(label)) actions.set(label, search);
    if (isTag && !tags.has(label)) tags.set(label, search);
  };
  const artistKeys = ["artist","artists","author","authors","creator","creators","illustrator","painter","drawer","作者","画师","畫師","绘者","繪者","漫画家"];
  const circleKeys = ["group","groups","circle","circles","社团","社團","团体","團體","同人社团"];
  for (const group of entries(raw.metadata, true).map(record)) {
    const kind = String(group.type ?? "").trim().toLowerCase();
    const type = kind.replace(/^tag[:：]/, "");
    const keys = [type, name(group.name).toLowerCase()];
    if (keys.some(key => circleKeys.includes(key))) {
      circles.push(...entries(group.value).map(name).filter(Boolean));
      entries(group.value).forEach(value => add(value, false));
    } else if (keys.some(key => artistKeys.includes(key))) {
      authors.push(...entries(group.value).map(name).filter(Boolean));
      entries(group.value).forEach(value => add(value, false));
    } else if (["tag", "tags", "category", "categories"].includes(type) || kind !== type) {
      const category = type === "category" || type === "categories";
      entries(group.value).forEach(value => add(value, true, category));
    }
  }
  if (!hasTags) entries(raw.tags).forEach(value => add(value));
  if (!tags.size) entries(raw.categories).forEach(value => add(value, true, true));
  // Older bundles return the SDK demo tuple for missing list metadata. Only
  // discard the complete tuple, leaving legitimate individual words intact.
  if (authors.length === 1 && authors[0] === "example-author" &&
      tags.size === 2 && tags.has("example") && tags.has("placeholder")) {
    authors.length = 0;
    hasTags = false;
    tags.clear();
    actions.clear();
  }
  entries(raw.creator).forEach(value => add(value, false));
  return {author: entries(raw.creator).map(name).filter(Boolean).join(", ") ||
    entries(raw.author).map(name).filter(Boolean).join(", ") || authors.join(", "), tags, hasTags, actions, artists:authors, circles};
}

export function rossiTagSearch(detail: PtiloArtworkDetailData | null, label: string): RossiSearchRequest | undefined {
  if (!detail?.breezePluginId) return;
  const metadata = comicMetadata(detail.breezeMetadata ?? {});
  const action = metadata.actions.get(label) ?? metadata.tags.get(label);
  // The selected source owns the action. Never route a plugin-provided id into a different source.
  return {pluginId: detail.breezePluginId, keyword: action?.keyword || label, extern: action?.extern};
}

export interface BreezeCommentMeta {
  readonly isPinned: boolean;
  readonly replyCount: number;
  readonly extern: Row;
}

export interface BreezeCommentFeedResult {
  readonly comments: readonly DetailCommentItem[];
  readonly more: boolean;
  readonly replyMode: "embedded" | "lazy";
  readonly canCommentComic: boolean;
  readonly canCommentReply: boolean;
  readonly meta: Readonly<Record<string, BreezeCommentMeta>>;
}

export function commentFeed(data: Row): BreezeCommentFeedResult {
  if (!Array.isArray(data.items)) throw Error("Invalid Breeze comment feed");
  const meta: Record<string, BreezeCommentMeta> = {};
  function item(value: unknown, nested = false): DetailCommentItem {
    const row = record(value);
    const id = String(row.id ?? "");
    const replies = nested ? [] : entries(row.replies).map(r => item(r, true));
    return {id, author: name(row.author), timestamp: String(row.createdAt ?? ""),
      text: String(row.content ?? ""), replies};
  }
  const seen = new Set<string>();
  const comments: DetailCommentItem[] = [];
  const pushUnique = (value: unknown, isPinned: boolean) => {
    const row = record(value);
    const parsed = item(value, false);
    if (parsed.id && seen.has(parsed.id)) return;
    if (parsed.id) {
      seen.add(parsed.id);
      const countRaw = Number(row.replyCount ?? row.repliesCount ?? parsed.replies?.length ?? 0);
      meta[parsed.id] = {
        isPinned,
        replyCount: Number.isFinite(countRaw) && countRaw >= 0 ? Math.floor(countRaw) : (parsed.replies?.length ?? 0),
        extern: record(row.extern),
      };
    }
    comments.push(parsed);
  };
  entries(data.topItems).forEach(row => pushUnique(row, true));
  data.items.forEach(row => pushUnique(row, false));
  const replyMode = data.replyMode === "embedded" ? "embedded" : "lazy";
  const canComment = record(data.canComment);
  return {
    comments,
    more: data.items.length > 0 && record(data.paging).hasReachedMax === false,
    replyMode,
    canCommentComic: canComment.comic === true,
    canCommentReply: canComment.reply === true,
    meta,
  };
}

// Match ComicPreviewCapability.fromInfo: an explicit disabled capability wins
// over a legacy declaration, even when both are present.
export function previewExtern(normal: Row, entryExtern: unknown) {
  const preview = [normal.preview, record(normal.extern).preview, record(record(normal.comicInfo).extern).preview]
    .map(record).find(item => Object.keys(item).length > 0);
  return preview?.enabled === true ? {...record(entryExtern), ...record(preview.extern)} : undefined;
}

export function previewFeed(pluginId: string, comicId: string, envelope: Row) {
  const data = record(envelope.data);
  const body = [data.preview, data, envelope].map(record).find(row => Array.isArray(row.items));
  if (!Array.isArray(body?.items)) throw Error("Invalid Breeze preview");
  const paging = record(body.paging);
  const pageNumber = (value: unknown) => {
    const n = Number(value);
    return Number.isInteger(n) && n >= 0 && n <= 0xffffffff ? n : 1;
  };
  const items = body.items.map(raw => {
    const item = record(raw);
    const src = [item.thumbnail, item.image, item].map(record)
      .find(row => row.path || row.url || row.fileServer);
    if (!src) return {key: "", url: ""};
    const url = String(src.url ?? src.fileServer ?? "");
    const path = String(src.path ?? "");
    const id = String(item.id ?? "").trim();
    return {
      key: id ? "id:" + id : JSON.stringify([path, url]),
      url: VenireBreezePictureUrl.encode(new BreezePictureRef({
        pluginId, cartoonId: comicId, chapterId: "preview", pictureType: "comic",
        url, path, extern: record(item.extern),
      })),
    };
  });
  const total = Number(paging.total);
  return {items, extern: record(envelope.extern), page: pageNumber(paging.page),
    total: Number.isInteger(total) && total > 0 && total <= 0xffffffff ? total : 0,
    pages: pageNumber(paging.pages), ended: paging.hasReachedMax === true};
}
