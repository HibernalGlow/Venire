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

export function commentFeed(data: Row) {
  if (!Array.isArray(data.items)) throw Error("Invalid Breeze comment feed");
  function item(value: unknown, nested = false): DetailCommentItem {
    const row = record(value);
    return {id: String(row.id ?? ""), author: name(row.author), timestamp: String(row.createdAt ?? ""),
      text: String(row.content ?? ""), replies: nested ? [] : entries(row.replies).map(r => item(r, true))};
  }
  const comments = [...entries(data.topItems), ...data.items].map(row => item(row));
  return {comments, more: data.items.length > 0 && record(data.paging).hasReachedMax === false};
}
