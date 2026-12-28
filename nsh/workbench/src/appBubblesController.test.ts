import { expect, test } from "nsh/test";
import { createAppBubblesController } from "./appBubblesController";

test("appBubblesController starts empty with zero fake bubbles", () => {
  const ctrl = createAppBubblesController({
    accountId: () => 123,
    rpc: async () => null as never,
  });
  expect(ctrl.items()).toEqual([]);
  expect(ctrl.activeBubbleId()).toBeNull();
  expect(ctrl.loaded()).toBe(false);
});

test("appBubblesController loads, selects, dismisses, and persists real bubbles", async () => {
  const calls: Array<{ method: string; params?: Record<string, unknown> }> = [];
  const ctrl = createAppBubblesController({
    accountId: () => 42,
    rpc: (async (method: string, params?: Record<string, unknown>) => {
      calls.push({ method, params });
      if (method === "bubbles.load") {
        return {
          workspaces: [
            {
              workspaceId: "artist:1001",
              displayTitle: "Real Artist",
              kind: "artist",
              artistId: "1001",
              avatarUrl: "https://example.com/a.jpg",
              itemCount: 12,
              localDetailStack: ["999"],
            },
            {
              workspaceId: "special:search",
              displayTitle: "搜索",
              kind: "specialPanel",
              specialPanelKind: "search",
            },
          ],
          selectedWorkspaceId: "artist:1001",
          focusStack: ["artist:1001"],
          windowMode: "fullscreen",
          barState: "collapsed",
        };
      }
      return { ok: true };
    }) as never,
  });

  await ctrl.load(42);
  expect(ctrl.loaded()).toBe(true);
  expect(ctrl.items().length).toBe(2);
  expect(ctrl.items()[0].workspaceId).toBe("artist:1001");
  expect(ctrl.items()[0].displayTitle).toBe("Real Artist");
  expect(ctrl.activeBubbleId()).toBe("artist:1001");

  // Select second bubble -> updates active & persists preserving unknown fields on first
  const selected = ctrl.select("special:search");
  expect(selected?.workspaceId).toBe("special:search");
  expect(ctrl.activeBubbleId()).toBe("special:search");

  const saveCall = calls.find((c) => c.method === "bubbles.save");
  expect(saveCall).toBeTruthy();
  const savedState = saveCall!.params!.state as Record<string, unknown>;
  expect(savedState.selectedWorkspaceId).toBe("special:search");
  const savedWs = savedState.workspaces as Array<Record<string, unknown>>;
  expect(savedWs[0].avatarUrl).toBe("https://example.com/a.jpg");
  expect(savedWs[0].localDetailStack).toEqual(["999"]);

  // Dismiss removes item & falls back focusStack
  ctrl.dismiss("special:search");
  expect(ctrl.items().length).toBe(1);
  expect(ctrl.activeBubbleId()).toBe("artist:1001");

  // Clear empties list and calls bubbles.clear
  ctrl.clear();
  expect(ctrl.items()).toEqual([]);
  expect(ctrl.activeBubbleId()).toBeNull();
  expect(calls.some((c) => c.method === "bubbles.clear")).toBe(true);
});
