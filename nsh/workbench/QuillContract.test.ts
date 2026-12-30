import { expect, test } from "nsh/test";
import { normalizeQuillOutboundEvent } from "./src/quillContract";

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
