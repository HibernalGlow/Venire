// Typed X write actions, notifications, lists CRUD, and DM RPC wrappers.
import type { XDmMessage, XDmRoom } from "../../packages/venire-ui/src/components/x/ui/x_dm_view";
import type {
  XListMember,
  XListSummary,
} from "../../packages/venire-ui/src/components/x/ui/x_lists_view";
import type { XNotificationItem } from "../../packages/venire-ui/src/components/x/ui/x_notifications_view";
import { dispatchRpc } from "./ptiloBackend";

export type XStandardActionMethod =
  | "x.like"
  | "x.unlike"
  | "x.retweet"
  | "x.unretweet"
  | "x.bookmark"
  | "x.unbookmark"
  | "x.deletePost"
  | "x.follow"
  | "x.unfollow"
  | "x.block"
  | "x.unblock"
  | "x.mute"
  | "x.unmute";

export interface XActionResult {
  readonly ok: boolean;
  readonly errorCode?: string | null;
}

type RawRecord = Record<string, unknown>;

function asRecord(v: unknown): RawRecord | null {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as RawRecord) : null;
}

function asString(v: unknown): string | undefined {
  if (typeof v === "string") {
    const t = v.trim();
    return t.length > 0 ? t : undefined;
  }
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  return undefined;
}

function asNumber(v: unknown): number | undefined {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim()) {
    const n = Number(v);
    if (Number.isFinite(n)) return n;
  }
  return undefined;
}

function errCode(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err ?? "");
  const m = msg.match(/\b(X_[A-Z0-9_]+|AUTH_[A-Z0-9_]+|NETWORK_[A-Z0-9_]+)\b/);
  return m ? m[1] : msg.slice(0, 120) || "X_ACTION_FAILED";
}

function withSession(params: Record<string, unknown>, sessionRef?: string | null) {
  if (sessionRef) params.sessionRef = sessionRef;
  return params;
}

function listFrom(payload: unknown): RawRecord[] {
  const rec = asRecord(payload);
  const arr = Array.isArray(payload)
    ? payload
    : Array.isArray(rec?.items)
      ? rec.items
      : [];
  const out: RawRecord[] = [];
  for (const item of arr) {
    const r = asRecord(item);
    if (r) out.push(r);
  }
  return out;
}

export async function runXAction(
  method: XStandardActionMethod,
  targetId: string,
  sessionRef?: string | null,
): Promise<XActionResult> {
  try {
    await dispatchRpc(method, withSession({ targetId }, sessionRef));
    return { ok: true, errorCode: null };
  } catch (err) {
    return { ok: false, errorCode: errCode(err) };
  }
}

export async function publishXPost(opts: {
  text: string;
  replyToId?: string;
  quoteId?: string;
  sessionRef?: string | null;
}): Promise<XActionResult> {
  try {
    const params: Record<string, unknown> = { text: opts.text };
    if (opts.replyToId) params.replyToId = opts.replyToId;
    if (opts.quoteId) params.quoteId = opts.quoteId;
    await dispatchRpc("x.publishPost", withSession(params, opts.sessionRef));
    return { ok: true, errorCode: null };
  } catch (err) {
    return { ok: false, errorCode: errCode(err) };
  }
}

export async function createXPoll(opts: {
  text: string;
  choices: readonly string[];
  durationMinutes?: number;
  sessionRef?: string | null;
}): Promise<XActionResult> {
  try {
    await dispatchRpc(
      "x.createPoll",
      withSession(
        {
          text: opts.text,
          choices: opts.choices,
          durationMinutes: opts.durationMinutes ?? 1440,
        },
        opts.sessionRef,
      ),
    );
    return { ok: true, errorCode: null };
  } catch (err) {
    return { ok: false, errorCode: errCode(err) };
  }
}

export async function fetchXBadgeCounts(sessionRef?: string | null): Promise<{
  notifications: number;
  dm: number;
}> {
  try {
    const data = await dispatchRpc<RawRecord>(
      "x.badgeCount",
      withSession({}, sessionRef),
    );
    return {
      notifications: asNumber(data?.notifications ?? data?.unreadNotifications) ?? 0,
      dm: asNumber(data?.dm ?? data?.unreadDm) ?? 0,
    };
  } catch {
    return { notifications: 0, dm: 0 };
  }
}

export async function fetchXNotifications(opts: {
  sessionRef?: string | null;
  cursor?: string | null;
  limit?: number;
} = {}): Promise<{ items: readonly XNotificationItem[]; errorCode?: string | null }> {
  try {
    const params: Record<string, unknown> = { limit: opts.limit ?? 40 };
    if (opts.cursor) params.cursor = opts.cursor;
    const data = await dispatchRpc<RawRecord>(
      "x.notifications",
      withSession(params, opts.sessionRef),
    );
    const items: XNotificationItem[] = [];
    for (const r of listFrom(data)) {
      const id = asString(r.id);
      if (!id) continue;
      items.push({
        id,
        message: asString(r.message ?? r.text) ?? "",
        actorName: asString(r.actorName ?? asRecord(r.actor)?.name),
        createdAt: asString(r.createdAt),
        isMention: r.isMention === true || r.type === "mention",
      });
    }
    return { items, errorCode: null };
  } catch (err) {
    return { items: [], errorCode: errCode(err) };
  }
}

export async function fetchXLists(opts: {
  sessionRef?: string | null;
  cursor?: string | null;
  limit?: number;
} = {}): Promise<{ items: readonly XListSummary[]; errorCode?: string | null }> {
  try {
    const params: Record<string, unknown> = { limit: opts.limit ?? 40 };
    if (opts.cursor) params.cursor = opts.cursor;
    const data = await dispatchRpc<RawRecord>(
      "x.lists",
      withSession(params, opts.sessionRef),
    );
    const items: XListSummary[] = [];
    for (const r of listFrom(data)) {
      const id = asString(r.id ?? r.listId);
      const name = asString(r.name);
      if (!id || !name) continue;
      items.push({
        id,
        name,
        description: asString(r.description),
        memberCount: asNumber(r.memberCount),
      });
    }
    return { items, errorCode: null };
  } catch (err) {
    return { items: [], errorCode: errCode(err) };
  }
}

export async function createXList(
  name: string,
  description: string,
  sessionRef?: string | null,
): Promise<XActionResult> {
  try {
    await dispatchRpc(
      "x.createList",
      withSession({ name, description }, sessionRef),
    );
    return { ok: true, errorCode: null };
  } catch (err) {
    return { ok: false, errorCode: errCode(err) };
  }
}

export async function updateXList(
  listId: string,
  name: string,
  description: string,
  sessionRef?: string | null,
): Promise<XActionResult> {
  try {
    await dispatchRpc(
      "x.updateList",
      withSession({ listId, name, description }, sessionRef),
    );
    return { ok: true, errorCode: null };
  } catch (err) {
    return { ok: false, errorCode: errCode(err) };
  }
}

export async function deleteXList(
  listId: string,
  sessionRef?: string | null,
): Promise<XActionResult> {
  try {
    await dispatchRpc("x.deleteList", withSession({ listId }, sessionRef));
    return { ok: true, errorCode: null };
  } catch (err) {
    return { ok: false, errorCode: errCode(err) };
  }
}

export async function fetchXListMembers(
  listId: string,
  sessionRef?: string | null,
): Promise<{ items: readonly XListMember[]; errorCode?: string | null }> {
  try {
    const data = await dispatchRpc<RawRecord>(
      "x.listMembers",
      withSession({ listId }, sessionRef),
    );
    const items: XListMember[] = [];
    for (const r of listFrom(data)) {
      const id = asString(r.id ?? r.userId);
      const handle = asString(r.handle ?? r.screenName);
      if (!id || !handle) continue;
      items.push({ id, name: asString(r.name ?? r.displayName) ?? handle, handle });
    }
    return { items, errorCode: null };
  } catch (err) {
    return { items: [], errorCode: errCode(err) };
  }
}

export async function fetchXDmRooms(opts: {
  sessionRef?: string | null;
  cursor?: string | null;
  limit?: number;
} = {}): Promise<{ items: readonly XDmRoom[]; errorCode?: string | null }> {
  try {
    const params: Record<string, unknown> = { limit: opts.limit ?? 40 };
    if (opts.cursor) params.cursor = opts.cursor;
    const data = await dispatchRpc<RawRecord>(
      "x.dmRooms",
      withSession(params, opts.sessionRef),
    );
    const items: XDmRoom[] = [];
    for (const r of listFrom(data)) {
      const id = asString(r.id ?? r.roomId);
      if (!id) continue;
      items.push({
        id,
        title: asString(r.title ?? r.name) ?? id,
        lastMessage: asString(r.lastMessage),
        updatedAt: asString(r.updatedAt),
        avatarUrl: asString(r.avatarUrl),
        unreadCount: asNumber(r.unreadCount),
      });
    }
    return { items, errorCode: null };
  } catch (err) {
    return { items: [], errorCode: errCode(err) };
  }
}

export async function fetchXDmMessages(
  roomId: string,
  sessionRef?: string | null,
): Promise<{ items: readonly XDmMessage[]; fromCache: boolean; errorCode?: string | null }> {
  const mapItems = (payload: unknown): XDmMessage[] => {
    const out: XDmMessage[] = [];
    for (const r of listFrom(payload)) {
      const id = asString(r.id ?? r.messageId);
      if (!id) continue;
      out.push({
        id,
        senderName: asString(r.senderName ?? asRecord(r.sender)?.name) ?? "",
        text: asString(r.text ?? r.body) ?? "",
        createdAt: asString(r.createdAt),
        isMine: r.isMine === true,
      });
    }
    return out;
  };
  try {
    const data = await dispatchRpc<RawRecord>(
      "x.dmMessages",
      withSession({ roomId, limit: 100 }, sessionRef),
    );
    return { items: mapItems(data), fromCache: false, errorCode: null };
  } catch (err) {
    try {
      const cached = await dispatchRpc<RawRecord>("social_cache.x.dm_messages", {
        roomId,
        limit: 100,
      });
      const items = mapItems(cached);
      if (items.length > 0) return { items, fromCache: true, errorCode: errCode(err) };
    } catch {
      // Ignore cache miss.
    }
    return { items: [], fromCache: false, errorCode: errCode(err) };
  }
}

export async function sendXDmMessage(
  roomId: string,
  text: string,
  sessionRef?: string | null,
): Promise<XActionResult> {
  try {
    await dispatchRpc("x.dmSend", withSession({ roomId, text }, sessionRef));
    return { ok: true, errorCode: null };
  } catch (err) {
    return { ok: false, errorCode: errCode(err) };
  }
}
