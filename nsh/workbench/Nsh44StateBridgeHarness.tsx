/**
 * Isolated macOS host harness for NSH-44 (`core/venire_state_core` + `venire-state-nshm`).
 *
 * Mounts a minimal NSH UI backed directly by `createVenireStateBridge()` (real in-process
 * Crux runtime via `StateFacade`), verifying:
 * 1. `dispatch` / `subscribe` / `getViewModel` / `execute` over all 5 core domains.
 * 2. Incremental `revision`-based UI updates (no-op events do not bump revision/re-render).
 * 3. Account isolation (`acct_a` vs `acct_b`) for Keep/Bookmark/Mute.
 * 4. UI transients (`popoverOpen`) stay strictly local in NSH and never cross into Rust.
 */

import { mount, Pressable, signal, Text, View } from "nsh";
import { createVenireStateBridge } from "./src/venireStateBridge";

export function Nsh44StateBridgeHarness() {
  const bridge = createVenireStateBridge();
  bridge.hydrate();

  // Pure UI transient: strictly local to NSH, never crosses into Rust.
  const popoverOpen = signal(false);
  const lastActionLabel = signal("idle");

  const runAction = (label: string, fn: () => void | Promise<void>) => {
    lastActionLabel.set(label);
    void fn();
  };

  const vmJsonClean = () => {
    const raw = JSON.stringify(bridge.snapshot());
    for (const forbidden of ["items", "waterfall", "hover", "popover", "scroll", "draft_input"]) {
      if (raw.includes(forbidden)) return `leak:${forbidden}`;
    }
    return "clean";
  };

  return (
    <View
      class="flex-1 flex-col p-6 gap-4"
      style={{ backgroundColor: "#141614" }}
    >
      <Text style={{ color: "#E6ECE1", fontSize: 18, fontWeight: "700" }}>
        NSH-44 Crux Embedded State Runtime
      </Text>

      <View
        class="flex-col p-4 rounded-xl gap-1"
        style={{ backgroundColor: "#1E221E" }}
      >
        <Text style={{ color: "#D5DEC9", fontSize: 13 }}>
          {`rev:${bridge.revision()} updates:${bridge.updateCount()}`}
        </Text>
        <Text style={{ color: "#D5DEC9", fontSize: 13 }}>
          {`account:${bridge.activeAccountId() ?? "none"} sync:${bridge.syncStatus().kind}`}
        </Text>
        <Text style={{ color: "#D5DEC9", fontSize: 13 }}>
          {`bookmarks:${bridge.libraryGuard().bookmarked_count} keeps:${bridge.libraryGuard().kept_count} muted:${bridge.libraryGuard().muted_tag_count}`}
        </Text>
        <Text style={{ color: "#D5DEC9", fontSize: 13 }}>
          {`downloads:${bridge.downloads().summary.total} novel:${bridge.novelProgress().last_read_novel_id ?? "none"} follows:${bridge.followedArtistKeys().length}`}
        </Text>
        <Text style={{ color: "#9FB48D", fontSize: 12 }}>
          {`projection:${vmJsonClean()} popover:${popoverOpen() ? "open" : "closed"} action:${lastActionLabel()}`}
        </Text>
        <Text style={{ color: "#F2B8B5", fontSize: 12 }}>
          {`error:${bridge.lastError() ?? "none"}`}
        </Text>
      </View>

      <View class="flex-row flex-wrap gap-2">
        <Pressable
          class="px-3 py-2 rounded-lg"
          style={{ backgroundColor: "#2C332B" }}
          onPress={() => runAction("reset", async () => { await bridge.resetForTest(); })}
        >
          <Text style={{ color: "#E6ECE1", fontSize: 12 }}>Reset Runtime</Text>
        </Pressable>

        <Pressable
          class="px-3 py-2 rounded-lg"
          style={{ backgroundColor: "#2C332B" }}
          onPress={() =>
            runAction("bookmark_no_account", () => {
              bridge.setBookmarked("pixiv:100", true);
            })
          }
        >
          <Text style={{ color: "#E6ECE1", fontSize: 12 }}>Bookmark pixiv:100</Text>
        </Pressable>

        <Pressable
          class="px-3 py-2 rounded-lg"
          style={{ backgroundColor: "#2C332B" }}
          onPress={() =>
            runAction("register_a", () => {
              bridge.registerAccount(
                { account_id: "acct_a", display_name: "Alice", provider: "pixiv" },
                true,
              );
            })
          }
        >
          <Text style={{ color: "#E6ECE1", fontSize: 12 }}>Register acct_a</Text>
        </Pressable>

        <Pressable
          class="px-3 py-2 rounded-lg"
          style={{ backgroundColor: "#2C332B" }}
          onPress={() =>
            runAction("keep_exec", async () => {
              await bridge.execute({ kind: "persist_keep", key: "danbooru:42", kept: true });
            })
          }
        >
          <Text style={{ color: "#E6ECE1", fontSize: 12 }}>Execute Keep</Text>
        </Pressable>

        <Pressable
          class="px-3 py-2 rounded-lg"
          style={{ backgroundColor: "#2C332B" }}
          onPress={() =>
            runAction("register_b", () => {
              bridge.registerAccount(
                { account_id: "acct_b", display_name: "Bob", provider: "booru" },
                true,
              );
            })
          }
        >
          <Text style={{ color: "#E6ECE1", fontSize: 12 }}>Switch acct_b</Text>
        </Pressable>

        <Pressable
          class="px-3 py-2 rounded-lg"
          style={{ backgroundColor: "#2C332B" }}
          onPress={() =>
            runAction("sync_a", async () => {
              await bridge.execute({ kind: "sync_account", account_id: "acct_a" });
            })
          }
        >
          <Text style={{ color: "#E6ECE1", fontSize: 12 }}>Sync acct_a</Text>
        </Pressable>

        <Pressable
          class="px-3 py-2 rounded-lg"
          style={{ backgroundColor: "#2C332B" }}
          onPress={() =>
            runAction("domains", () => {
              bridge.dispatch({
                domain: "download",
                payload: {
                  type: "enqueue",
                  task_id: "dl_100",
                  source: "pixiv",
                  title: "Illust 100",
                  target_path: "/tmp/dl_100.png",
                },
              });
              bridge.dispatch({
                domain: "novel_progress",
                payload: {
                  type: "update_progress",
                  novel_id: "novel_88",
                  chapter_index: 1,
                  char_offset: 512,
                  total_chars: 1024,
                  progress: 0.5,
                },
              });
              bridge.setArtistFollow("Pixiv", "777", true);
            })
          }
        >
          <Text style={{ color: "#E6ECE1", fontSize: 12 }}>Dispatch 3 Domains</Text>
        </Pressable>

        <Pressable
          class="px-3 py-2 rounded-lg"
          style={{ backgroundColor: "#3A4238" }}
          onPress={() => {
            lastActionLabel.set("toggle_popover");
            popoverOpen.update((v) => !v);
          }}
        >
          <Text style={{ color: "#E6ECE1", fontSize: 12 }}>Toggle Local Popover</Text>
        </Pressable>
      </View>
    </View>
  );
}

mount(Nsh44StateBridgeHarness);
