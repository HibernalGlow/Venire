import { expect, test } from "nsh/test";
import {
  QUILL_SIDEBAR_ACTIONS,
  QUILL_SIDEBAR_TABS,
  buildQuillNavigateCommand,
  buildQuillSearchCommand,
  buildQuillSidebarDestinations,
  buildQuillTabCommand,
  buildQuillThemeCommand,
  canMountQuillNativeView,
  isQuillNavId,
  normalizeQuillOutboundEvent,
  resolveQuillNavCommand,
} from "./src/quillContract";

test("Quill sidebar tabs & menu actions mirror Quill screenshot 1:1", () => {
  expect(QUILL_SIDEBAR_TABS.map((t) => t.id)).toEqual(["chats", "contacts", "calls"]);
  const ids = QUILL_SIDEBAR_ACTIONS.map((a) => a.id);
  for (const required of [
    "my_profile",
    "my_stories",
    "emoji_status",
    "new_group",
    "new_channel",
    "communities",
    "my_groups",
    "my_channels",
    "downloads",
    "mark_all_read",
    "accounts",
    "settings",
  ]) {
    expect(ids.includes(required as typeof ids[number])).toBe(true);
  }
  expect(buildQuillTabCommand("calls")).toEqual({ type: "tab", tab: "calls" });
  expect(buildQuillNavigateCommand("my_groups")).toEqual({ type: "navigate", action: "my_groups" });
  expect(buildQuillSearchCommand("  rust  ")).toEqual({ type: "search", query: "rust" });
  expect(buildQuillThemeCommand(true)).toEqual({ type: "setTheme", mode: "dark" });

  const destinations = buildQuillSidebarDestinations();
  expect(destinations.length).toBe(QUILL_SIDEBAR_TABS.length + QUILL_SIDEBAR_ACTIONS.length);
  expect(destinations[0]?.id).toBe("tg:chats");
  expect(destinations[0]?.group).toBe("Telegram");
  expect(isQuillNavId("tg:calls")).toBe(true);
  expect(isQuillNavId("recommend")).toBe(false);
  expect(resolveQuillNavCommand("tg:contacts")).toEqual({ type: "tab", tab: "contacts" });
  expect(resolveQuillNavCommand("tg:my_channels")).toEqual({ type: "navigate", action: "my_channels" });
  expect(resolveQuillNavCommand("tg:unknown")).toBeNull();
});

test("Quill routes repeated Chats selections independently of the last menu action", () => {
  expect(["tg:settings", "tg:chats", "tg:my_profile", "tg:chats", "tg:chats"].map(resolveQuillNavCommand)).toEqual([
    { type: "navigate", action: "settings" },
    { type: "tab", tab: "chats" },
    { type: "navigate", action: "my_profile" },
    { type: "tab", tab: "chats" },
    { type: "tab", tab: "chats" },
  ]);
});

test("canMountQuillNativeView allows only macOS AppKit host", () => {
  expect(canMountQuillNativeView({ os: "macos", name: "macos", idiom: "desktop" }, true)).toBe(true);
  expect(canMountQuillNativeView({ os: "macos", name: "macos", idiom: "desktop" }, false)).toBe(false);
  expect(canMountQuillNativeView({ os: "macos", name: "gpui", idiom: "desktop" }, true)).toBe(false);
  expect(canMountQuillNativeView({ os: "android", name: "android", idiom: "phone" }, true)).toBe(false);
  expect(canMountQuillNativeView({ os: "ios", name: "ios", idiom: "phone" }, true)).toBe(false);
});

test("normalizeQuillOutboundEvent validates open_in_reader and clamps initialIndex", () => {
  const ev = normalizeQuillOutboundEvent({
    type: "open_in_reader",
    chatId: "-100123456",
    messageId: "42",
    albumId: "9001",
    initialIndex: 99,
    mediaItems: [
      { id: "m1", kind: "image", localPath: "/Users/glow/.freya/projects/quill/a.jpg", width: 800, height: 1200 },
      { id: "m2", kind: "image", localPath: "relative/unsafe.jpg" },
    ],
  });
  expect(ev).not.toBeNull();
  expect(ev?.type).toBe("open_in_reader");
  if (ev?.type === "open_in_reader") {
    expect(ev.sourceKind).toBe("telegram");
    expect(ev.initialIndex).toBe(1);
    expect(ev.mediaItems[0]?.localPath).toBe("/Users/glow/.freya/projects/quill/a.jpg");
    expect(ev.mediaItems[1]?.localPath).toBeUndefined();
  }
});

test("normalizeQuillOutboundEvent validates open_image_detail and rejects malformed payloads", () => {
  const detail = normalizeQuillOutboundEvent({
    type: "open_image_detail",
    chatId: "-100123456",
    messageId: "77",
    senderName: "Artist Channel",
    caption: "New sketch",
    timestamp: 1798600000,
    mediaItems: [{ id: "d1", kind: "image", localPath: "file:///tmp/x.png" }],
  });
  expect(detail?.type).toBe("open_image_detail");
  if (detail?.type === "open_image_detail") {
    expect(detail.pageCount).toBe(1);
    expect(detail.senderName).toBe("Artist Channel");
  }

  expect(normalizeQuillOutboundEvent(null)).toBeNull();
  expect(normalizeQuillOutboundEvent({ type: "unknown" })).toBeNull();
  expect(normalizeQuillOutboundEvent({ type: "open_in_reader", chatId: "1", messageId: "2", mediaItems: [] })).toBeNull();
  expect(normalizeQuillOutboundEvent({ type: "open_image_detail", chatId: "1", messageId: "2", mediaItems: [{ id: "a" }] })).toBeNull();
});
