import { expect, test } from "nsh/test";
import { BubblesFacade } from "venire-bubbles-nshm";

// Exercise the native Crux contract with a private in-memory handle. No second
// engine, network calls, access to the active account, or filesystem fixtures.
test("native facade rejects invalid transitions without changing its revision", () => {
  const handle = BubblesFacade.engineCreate("{}");
  const send = (event: object) => JSON.parse(BubblesFacade.engineDispatch(handle, JSON.stringify(event)));
  try {
    const first = send({ op: "openArtist", artistId: "77", artistName: "Ada" });
    expect(first.ok).toBe(true);
    const id = first.snapshot.selectedWorkspaceId;
    expect(send({ op: "openLocalDetail", workspaceId: "unknown", workId: "1" }).ok).toBe(false);
    const same = send({ op: "setBarState", state: "collapsed" });
    expect(same.revision).toBe(first.revision);
    expect(same.changed).toBe(false);
    expect(JSON.parse(BubblesFacade.engineSnapshot(handle))).toEqual(first.snapshot);
    expect(send({ op: "openLocalDetail", workspaceId: id, workId: "illust:42" }).snapshot.detailId).toBe("illust:42");
    expect(send({ op: "navigateBackInWorkspace" }).snapshot.selectedWorkspaceId).toBe(id);
    expect(send({ op: "dismissWorkspace", workspaceId: id }).snapshot.workspaces).toEqual([]);
  } finally {
    BubblesFacade.engineDispose(handle);
  }
  expect(BubblesFacade.engineSnapshot(handle)).toBe("{}");
});

test("gesture classification is stateless, directional and reversible", () => {
  const sample = (edge: string, dx: number, dy: number, wasDragging = false, inDropZone = false) =>
    BubblesFacade.dragFeedback(JSON.stringify({ edge, dx, dy, wasDragging, inDropZone, elapsedMs: 70 }));
  expect(sample("down", 0, 0)).toBe("idle");
  expect(sample("down", 0, 64)).toBe("overDropZone");
  expect(sample("up", 0, -12, true, true)).toBe("overDropZone");
  expect(sample("up", 0, 0, true, true)).toBe("dragging");
  expect(sample("left", -64, 0)).toBe("overDropZone");
  expect(sample("left", 64, 0)).toBe("dragging");
  expect(sample("down", 54, 0)).toBe("previous");
  expect(sample("up", -54, 0)).toBe("next");
});
