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
function entries(value: unknown): unknown[] {
  if (typeof value === "string" && value.trim().startsWith("[")) {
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
  const tags = new Map<string, RossiSearchRequest>();
  const add = (entry: unknown) => {
    const label = name(entry);
    if (!label || tags.has(label)) return;
    const action = record(record(entry).onTap);
    const payload = action.type === "openSearch" ? record(action.payload) : {};
    tags.set(label, {keyword: String(payload.keyword ?? "").trim() || label, extern: record(payload.extern)});
  };
  for (const group of entries(raw.metadata).map(record)) {
    const type = String(group.type).toLowerCase();
    if (["author", "authors", "creator", "artist"].includes(type)) {
      authors.push(...entries(group.value).map(name).filter(Boolean));
    } else if (["tag", "tags", "category", "categories"].includes(type)) {
      entries(group.value).forEach(add);
    }
  }
  if (!tags.size) entries(raw.tags ?? raw.categories).forEach(add);
  return {author: entries(raw.creator).map(name).filter(Boolean).join(", ") ||
    entries(raw.author).map(name).filter(Boolean).join(", ") || authors.join(", "), tags};
}

export function rossiTagSearch(detail: PtiloArtworkDetailData | null, label: string): RossiSearchRequest | undefined {
  if (!detail?.breezePluginId) return;
  const action = comicMetadata(detail.breezeMetadata ?? {}).tags.get(label);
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
