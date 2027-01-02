/**
 * Unified contract between Venire's standalone Telegram sidebar and the embedded
 * `HibernalGlow/quill` content view (`dev.venire/quill`, `NSH-88`).
 *
 * - Primary tabs mirror Quill's `SidebarTab` (`src/ui/chat_list_state.rs`).
 * - Menu actions mirror Quill's `main_menu::Entry` / `NavigationAction`
 *   (`src/ui/main_menu_grid.rs`, `src/ui/navigation.rs`).
 * - Outbound events (`open_in_reader` / `open_image_detail`) route clicked media
 *   to Venire Reader and Ptilo-style image detail.
 *
 * Pure TypeScript: zero DOM, zero `node:*`, zero reactive signals.
 */

import { defaultNavLayersForId } from "./defaultNavLayers";
import type { VenireGlyphName } from "../../packages/venire-ui/src/components/icons/VenireGlyph";
import type { VenireSidebarDestinationSpec } from "../../packages/venire-ui/src/components/sidebar/VenireSidebar";

export const QUILL_NAV_PREFIX = "tg:";

export type QuillSidebarTab = "chats" | "contacts" | "calls";

export type QuillMenuAction =
  | "my_profile"
  | "my_stories"
  | "emoji_status"
  | "new_group"
  | "new_channel"
  | "communities"
  | "my_groups"
  | "my_channels"
  | "downloads"
  | "archive"
  | "archive_to_list"
  | "mark_all_read"
  | "accounts"
  | "settings"
  | "night_mode"
  | "saved";

export interface QuillSidebarTabSpec {
  readonly id: QuillSidebarTab;
  readonly label: string;
  readonly glyph: VenireGlyphName;
}

export interface QuillSidebarActionSpec {
  readonly id: QuillMenuAction;
  readonly label: string;
  readonly glyph: VenireGlyphName;
  readonly group: "个人与动态" | "群组与频道" | "工具与账号";
  /** Corresponding Rust enum variant in `quill/src/ui/navigation.rs`. */
  readonly quillAction: string;
}

export const QUILL_SIDEBAR_TABS: readonly QuillSidebarTabSpec[] = [
  { id: "chats", label: "聊天", glyph: "comment" },
  { id: "contacts", label: "联系人", glyph: "people" },
  { id: "calls", label: "通话", glyph: "headphones" },
];

export const QUILL_SIDEBAR_ACTIONS: readonly QuillSidebarActionSpec[] = [
  { id: "my_profile", label: "我的资料", glyph: "account", group: "个人与动态", quillAction: "MyProfile" },
  { id: "my_stories", label: "我的动态", glyph: "dynamicFeed", group: "个人与动态", quillAction: "MyStories" },
  { id: "emoji_status", label: "表情状态", glyph: "sparkle", group: "个人与动态", quillAction: "EmojiStatus" },
  { id: "saved", label: "收藏夹", glyph: "bookmark", group: "个人与动态", quillAction: "Saved" },

  { id: "new_group", label: "新建群组", glyph: "personAdd", group: "群组与频道", quillAction: "Group" },
  { id: "new_channel", label: "新建频道", glyph: "rssFeed", group: "群组与频道", quillAction: "Channel" },
  { id: "communities", label: "社群", glyph: "workspaces", group: "群组与频道", quillAction: "Communities" },
  { id: "my_groups", label: "我的群组", glyph: "people", group: "群组与频道", quillAction: "MyGroups" },
  { id: "my_channels", label: "我的频道", glyph: "layers", group: "群组与频道", quillAction: "MyChannels" },

  { id: "downloads", label: "下载", glyph: "download", group: "工具与账号", quillAction: "Downloads" },
  { id: "mark_all_read", label: "全部标记为已读", glyph: "checkDouble", group: "工具与账号", quillAction: "MarkRead" },
  { id: "accounts", label: "账号", glyph: "person", group: "工具与账号", quillAction: "Accounts" },
  { id: "settings", label: "设置", glyph: "settings", group: "工具与账号", quillAction: "Settings" },
];

export interface QuillNativeCommand {
  readonly type: "tab" | "navigate" | "search" | "setTheme" | "setOptions" | "closeMediaDetail";
  readonly [key: string]: unknown;
}

export function buildQuillTabCommand(tab: QuillSidebarTab): QuillNativeCommand {
  return { type: "tab", tab };
}

export function buildQuillNavigateCommand(action: QuillMenuAction): QuillNativeCommand {
  return { type: "navigate", action };
}

export function buildQuillSearchCommand(query: string): QuillNativeCommand {
  return { type: "search", query: query.trim() };
}

export function buildQuillThemeCommand(isDark: boolean): QuillNativeCommand {
  return { type: "setTheme", mode: isDark ? "dark" : "light" };
}

export interface QuillThemePaletteOverrides {
  readonly accent?: string;
  readonly accentInk?: string;
  readonly bg?: string;
  readonly surface?: string;
  readonly sidebar?: string;
  readonly text?: string;
  readonly textMuted?: string;
  readonly border?: string;
  readonly outlineVariant?: string;
  readonly selection?: string;
  readonly selectionText?: string;
  readonly error?: string;
}

function normalizeQuillHex6(raw?: string): string | undefined {
  if (!raw) return undefined;
  const cleaned = raw.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) return `#${cleaned.toUpperCase()}`;
  if (/^[0-9a-fA-F]{8}$/.test(cleaned)) return `#${cleaned.slice(0, 6).toUpperCase()}`;
  return undefined;
}

function blendQuillHex(baseHex: string, tintHex: string, weight: number): string {
  const b = parseInt(baseHex.slice(1), 16);
  const t = parseInt(tintHex.slice(1), 16);
  const mix = (shift: number) => {
    const bv = (b >> shift) & 0xff;
    const tv = (t >> shift) & 0xff;
    return Math.round(bv * (1 - weight) + tv * weight)
      .toString(16)
      .padStart(2, "0")
      .toUpperCase();
  };
  return `#${mix(16)}${mix(8)}${mix(0)}`;
}

function pickQuillContrastInk(hex: string): string {
  const v = parseInt(hex.slice(1), 16);
  const r = (v >> 16) & 0xff;
  const g = (v >> 8) & 0xff;
  const b = v & 0xff;
  const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luma > 160 ? "#111315" : "#FFFFFF";
}

/**
 * Mirrors `buildSkwirThemePalette` so embedded Quill inherits Venire's exact
 * MD3E / EnergyUI / AMOLED surface and accent colors as opaque `#RRGGBB` hex.
 */
export function buildQuillThemePalette(
  dark: boolean,
  overrides?: QuillThemePaletteOverrides,
): Record<string, unknown> {
  const bg = normalizeQuillHex6(overrides?.bg) ?? (dark ? "#0B0C0E" : "#F5F7FA");
  const surface = normalizeQuillHex6(overrides?.surface) ?? (dark ? "#15171B" : "#FFFFFF");
  const sidebar = normalizeQuillHex6(overrides?.sidebar) ?? (dark ? "#101215" : "#EEF1F6");
  const text = normalizeQuillHex6(overrides?.text) ?? (dark ? "#F2F4F8" : "#16181D");
  const textMuted = normalizeQuillHex6(overrides?.textMuted) ?? (dark ? "#9097A3" : "#5D6472");
  const border = normalizeQuillHex6(overrides?.border) ?? (dark ? "#2A2E36" : "#D5DAE3");
  const accent = normalizeQuillHex6(overrides?.accent) ?? (dark ? "#4BA8FF" : "#0A6ED1");
  const accentInk = normalizeQuillHex6(overrides?.accentInk) ?? pickQuillContrastInk(accent);
  const outlineVariant = normalizeQuillHex6(overrides?.outlineVariant) ?? accent;
  const selection =
    normalizeQuillHex6(overrides?.selection) ?? blendQuillHex(surface, accent, dark ? 0.3 : 0.2);
  const selectionText = normalizeQuillHex6(overrides?.selectionText) ?? text;
  const error = normalizeQuillHex6(overrides?.error) ?? (dark ? "#FF5E7E" : "#D9304E");

  return {
    dark,
    bg,
    surface,
    sidebar,
    text,
    textMuted,
    border,
    outlineVariant,
    accent,
    accentInk,
    selection,
    selectionText,
    error,
  };
}

export function buildQuillSetOptionsCommand(opts: {
  readonly locale?: string;
  readonly theme?: Record<string, unknown> | string;
}): Record<string, unknown> {
  const payload: Record<string, unknown> = { type: "setOptions" };
  if (opts.locale) payload.locale = opts.locale;
  if (opts.theme !== undefined) payload.theme = opts.theme;
  return payload;
}

/**
 * Builds `VenireSidebar` destination specs for the standalone Telegram site
 * (`PtiloStandaloneSiteShell` parity): outer `VenireSidebar` stays intact while
 * Quill replaces the content area and receives tab/navigation commands directly.
 */
export function buildQuillSidebarDestinations(): readonly VenireSidebarDestinationSpec[] {
  const tabs: VenireSidebarDestinationSpec[] = QUILL_SIDEBAR_TABS.map((t) => {
    const id = `${QUILL_NAV_PREFIX}${t.id}`;
    return {
      id,
      label: t.label,
      glyph: t.glyph,
      group: "Telegram",
      family: t.id === "chats" ? "blue" : t.id === "contacts" ? "cyan" : "green",
      layers: defaultNavLayersForId(id),
    };
  });
  const actions: VenireSidebarDestinationSpec[] = QUILL_SIDEBAR_ACTIONS.map((a) => {
    const id = `${QUILL_NAV_PREFIX}${a.id}`;
    return {
      id,
      label: a.label,
      glyph: a.glyph,
      group: a.group,
      family:
        a.group === "个人与动态"
          ? "violet"
          : a.group === "群组与频道"
            ? "blue"
            : "yellow",
      layers: defaultNavLayersForId(id),
    };
  });
  return [...tabs, ...actions];
}

export function isQuillNavId(navId: string | null | undefined): boolean {
  return (navId ?? "").trim().startsWith(QUILL_NAV_PREFIX);
}

/** Maps a `VenireSidebar` Telegram nav id (`tg:*`) back to a Quill native command. */
export function resolveQuillNavCommand(navId: string | null | undefined): QuillNativeCommand | null {
  const trimmed = (navId ?? "").trim();
  if (!trimmed.startsWith(QUILL_NAV_PREFIX)) return null;
  const key = trimmed.slice(QUILL_NAV_PREFIX.length);
  if (key === "chats" || key === "contacts" || key === "calls") {
    return buildQuillTabCommand(key);
  }
  const match = QUILL_SIDEBAR_ACTIONS.find((a) => a.id === key);
  if (match) {
    return buildQuillNavigateCommand(match.id);
  }
  return null;
}

export interface QuillNativePlatformHint {
  readonly name?: string;
  readonly os?: string;
  readonly idiom?: string;
}

/**
 * Determine whether the macOS AppKit `dev.venire/quill` dylib `NSView` can mount.
 *
 * Note: `nsh-platform-gpui 0.11.1` leaves `Environment::platform = None`, so
 * `platform.name` still reports `"macos"` on macOS GPUI hosts. Always pair this
 * check with `QuillNative.nativeViewAvailable()` (short-circuited on the right
 * of `&&`), which gates `dlopen` behind actual `nsh-platform-macos` registration.
 */
export function canMountQuillNativeView(
  platformInfo: QuillNativePlatformHint,
  dylibAvailable: boolean,
): boolean {
  if (!dylibAvailable) return false;
  const os = (platformInfo.os ?? "").toLowerCase();
  const name = (platformInfo.name ?? "").toLowerCase();
  const idiom = (platformInfo.idiom ?? "").toLowerCase();
  if (os !== "macos") return false;
  if (name.includes("gpui")) return false;
  if (name.length > 0 && name !== "macos") return false;
  if (idiom === "terminal") return false;
  return true;
}

export interface QuillMediaItem {
  readonly id: string;
  readonly kind: "image" | "video" | "document";
  readonly localPath?: string;
  /** Temporary, seekable input from the embedded Quill chat. */
  readonly streamUrl?: string;
  readonly width?: number;
  readonly height?: number;
  readonly mimeType?: string;
  readonly caption?: string;
}

export interface QuillOpenInReaderEvent {
  readonly type: "open_in_reader";
  readonly sourceKind: "telegram";
  readonly chatId: string;
  readonly messageId: string;
  readonly albumId?: string;
  readonly initialIndex: number;
  readonly mediaItems: readonly QuillMediaItem[];
}

export interface QuillOpenImageDetailEvent {
  readonly type: "open_image_detail";
  readonly initialIndex?: number;
  readonly sourceKind: "telegram";
  readonly chatId: string;
  readonly messageId: string;
  readonly albumId?: string;
  readonly senderName: string;
  readonly caption?: string;
  readonly timestamp?: number;
  readonly pageCount: number;
  readonly mediaItems: readonly QuillMediaItem[];
}

export type QuillOutboundEvent = QuillOpenInReaderEvent | QuillOpenImageDetailEvent;

const CONTROL_CHAR_RE = /[\u0000-\u001F\u007F]/;

function safeNonEmpty(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || CONTROL_CHAR_RE.test(trimmed)) return null;
  return trimmed;
}

function safeAbsolutePath(raw: unknown): string | undefined {
  const s = safeNonEmpty(raw);
  if (!s) return undefined;
  if (s.startsWith("/") || s.startsWith("file:///") || /^[A-Za-z]:[\\/]/.test(s)) {
    return s;
  }
  return undefined;
}

function quillStreamUrl(raw: unknown): string | undefined {
  if (typeof raw !== "string" || CONTROL_CHAR_RE.test(raw)) return undefined;
  const match = /^http:\/\/127\.0\.0\.1:([1-9]\d{3,4})\/quill\/[a-f0-9]{32}\/video$/.exec(raw);
  return match && +match[1] >= 1024 && +match[1] <= 65535 ? raw : undefined;
}

function normalizeMediaItem(raw: unknown, allowStream: boolean): QuillMediaItem | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const id = safeNonEmpty(obj.id);
  if (!id) return null;
  const kind = obj.kind === "video" || obj.kind === "document" ? obj.kind : "image";
  const localPath = safeAbsolutePath(obj.localPath);
  const streamUrl = allowStream && kind === "video" && !localPath ? quillStreamUrl(obj.streamUrl) : undefined;
  const width =
    typeof obj.width === "number" && Number.isFinite(obj.width) && obj.width > 0
      ? Math.floor(obj.width)
      : undefined;
  const height =
    typeof obj.height === "number" && Number.isFinite(obj.height) && obj.height > 0
      ? Math.floor(obj.height)
      : undefined;
  return {
    id,
    kind,
    ...(localPath ? { localPath } : {}),
    ...(streamUrl ? { streamUrl } : {}),
    ...(width !== undefined ? { width } : {}),
    ...(height !== undefined ? { height } : {}),
    ...(safeNonEmpty(obj.mimeType) ? { mimeType: safeNonEmpty(obj.mimeType)! } : {}),
    ...(typeof obj.caption === "string" && !CONTROL_CHAR_RE.test(obj.caption)
      ? { caption: obj.caption }
      : {}),
  };
}

/** Validates and normalizes an untrusted JSON payload received from Quill (IPC or native view). */
export function normalizeQuillOutboundEvent(raw: unknown): QuillOutboundEvent | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const type = obj.type;
  if (type !== "open_in_reader" && type !== "open_image_detail") return null;

  const chatId = safeNonEmpty(obj.chatId);
  const messageId = safeNonEmpty(obj.messageId);
  if (!chatId || !messageId) return null;

  const rawItems = Array.isArray(obj.mediaItems) ? obj.mediaItems : [];
  const rawIndex = typeof obj.initialIndex === "number" && Number.isFinite(obj.initialIndex)
    ? Math.floor(obj.initialIndex) : 0;
  const selectedIndex = Math.max(0, Math.min(rawIndex, rawItems.length - 1));
  const normalized = rawItems.map((item, index) =>
    normalizeMediaItem(item, type === "open_image_detail" && index === selectedIndex));
  const mediaItems = normalized
    .filter((item): item is QuillMediaItem => item !== null);
  if (mediaItems.length === 0) return null;

  const albumId = safeNonEmpty(obj.albumId) ?? undefined;

  const target = normalized[selectedIndex];
  if (!target) return null;
  const initialIndex = mediaItems.indexOf(target);
  if (type === "open_in_reader") {
    return {
      type: "open_in_reader",
      sourceKind: "telegram",
      chatId,
      messageId,
      ...(albumId ? { albumId } : {}),
      initialIndex,
      mediaItems,
    };
  }

  const senderName = safeNonEmpty(obj.senderName);
  if (!senderName) return null;
  const pageCount =
    typeof obj.pageCount === "number" && Number.isFinite(obj.pageCount) && obj.pageCount > 0
      ? Math.floor(obj.pageCount)
      : mediaItems.length;
  const timestamp =
    typeof obj.timestamp === "number" && Number.isFinite(obj.timestamp) && obj.timestamp > 0
      ? Math.floor(obj.timestamp)
      : undefined;

  return {
    type: "open_image_detail",
    initialIndex,
    sourceKind: "telegram",
    chatId,
    messageId,
    ...(albumId ? { albumId } : {}),
    senderName,
    ...(typeof obj.caption === "string" && !CONTROL_CHAR_RE.test(obj.caption)
      ? { caption: obj.caption }
      : {}),
    ...(timestamp !== undefined ? { timestamp } : {}),
    pageCount,
    mediaItems,
  };
}
