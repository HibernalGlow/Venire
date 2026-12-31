/**
 * Isolated macOS host harness for NSH-44 (`V29-R237N-HEL-NSH-44`).
 *
 * Exercises `createVenireDomainAdapters(createVenireStateBridge())` against the real
 * in-process Crux runtime (`venire-state-nshm::StateFacade`) covering:
 * - DownloadQueue full lifecycle + clearFinished + retry/cancel
 * - NovelProgress updateProgress -> markFinished -> resetProgress
 * - ArtistWorkspace openArtist -> selectTab -> setTagFilter -> setFollow -> closeArtist
 * - LibraryGuard Pixiv vs External mute isolation + hydrateAccountLibrary
 * - AccountSync requestSync -> updateSyncStatus (with clamping)
 */

import { mount, signal, Text, View } from "nsh";
import { createVenireStateBridge } from "./src/venireStateBridge";
import { createVenireDomainAdapters } from "./src/venireStateDomainAdapters";

export function Nsh44DomainAdaptersHarness() {
  const bridge = createVenireStateBridge();
  const adapters = createVenireDomainAdapters(bridge);
  bridge.hydrate();

  const lastEffectCount = signal(0);
  const lastStep = signal("idle");

  const run = (label: string, fn: () => void | Promise<void>) => {
    lastStep.set(label);
    void fn();
  };

  const trackEffects = (count: number) => {
    lastEffectCount.set(count);
  };

  const activeArtistLabel = () => {
    const a = adapters.artistWorkspace.view().active;
    if (!a) return "artist:none";
    return `artist:${a.source_id}:${a.artist_id} tab:${a.active_tab} filter:${a.tag_filter ?? "none"} follow:${a.is_following}`;
  };

  const dlSummary = () => {
    const s = adapters.downloads.view().summary;
    return `dl:t${s.total}/q${s.queued}/r${s.running}/p${s.paused}/c${s.completed}/f${s.failed}/x${s.cancelled}`;
  };

  const novelSummary = () => {
    const n = adapters.novelProgress.view();
    return `novel:last=${n.last_read_novel_id ?? "none"} tracked=${n.total_tracked} done=${n.finished_count}`;
  };

  const muteSummary = () => {
    const g = adapters.libraryGuard.view();
    return `mute:tag=${g.muted_tags.join(",")} pu=${g.muted_pixiv_user_ids.length} pw=${g.muted_pixiv_work_ids.length} ext=${g.muted_external_keys.length}`;
  };

  return (
    <View
      class="flex-1 flex-col p-6 gap-3"
      style={{ backgroundColor: "#141614" }}
    >
      <Text style={{ color: "#E6ECE1", fontSize: 18, fontWeight: "700" }}>
        NSH-44 Domain Adapters (Crux Runtime Closure)
      </Text>

      <View
        class="flex-col p-4 rounded-xl gap-1"
        style={{ backgroundColor: "#1E221E" }}
      >
        <Text style={{ color: "#D5DEC9", fontSize: 13 }}>
          {`rev:${bridge.revision()} effects:${lastEffectCount()} step:${lastStep()}`}
        </Text>
        <Text style={{ color: "#D5DEC9", fontSize: 13 }}>
          {`sync:${adapters.accountSync.view().sync_status.kind} account:${adapters.accountSync.view().active_account_id ?? "none"}`}
        </Text>
        <Text style={{ color: "#D5DEC9", fontSize: 13 }}>{dlSummary()}</Text>
        <Text style={{ color: "#D5DEC9", fontSize: 13 }}>{novelSummary()}</Text>
        <Text style={{ color: "#D5DEC9", fontSize: 13 }}>{activeArtistLabel()}</Text>
        <Text style={{ color: "#9FB48D", fontSize: 12 }}>{muteSummary()}</Text>
        <Text style={{ color: "#F2B8B5", fontSize: 12 }}>
          {`error:${bridge.lastError() ?? "none"}`}
        </Text>
      </View>

      <View class="flex-row flex-wrap gap-2">
        <View
          class="px-3 py-2 rounded-lg"
          style={{ backgroundColor: "#2C332B" }}
          onPress={() =>
            run("reset", async () => {
              await bridge.resetForTest();
              trackEffects(bridge.lastEffects().length);
            })
          }
        >
          <Text style={{ color: "#E6ECE1", fontSize: 12 }}>Reset</Text>
        </View>

        <View
          class="px-3 py-2 rounded-lg"
          style={{ backgroundColor: "#2C332B" }}
          onPress={() =>
            run("account_sync", () => {
              adapters.accountSync.register(
                { account_id: "acct_hel", display_name: "Hel", provider: "pixiv" },
                true,
              );
              const req = adapters.accountSync.requestSync();
              trackEffects(req.effects?.length ?? 0);
              adapters.accountSync.updateSyncStatus({ kind: "syncing", progress: 1.5 });
              adapters.accountSync.updateSyncStatus({ kind: "succeeded", synced_at_ms: 1700000000000 });
            })
          }
        >
          <Text style={{ color: "#E6ECE1", fontSize: 12 }}>Run AccountSync</Text>
        </View>

        <View
          class="px-3 py-2 rounded-lg"
          style={{ backgroundColor: "#2C332B" }}
          onPress={() =>
            run("mute_isolation", () => {
              adapters.libraryGuard.hydrateAccountLibrary("acct_hel", {
                kept_keys: ["pixiv:1"],
                bookmarked_ids: ["pixiv:2"],
                muted_tags: ["  Spoiler  "],
                muted_pixiv_user_ids: ["9001"],
                muted_pixiv_work_ids: ["555"],
                muted_external_keys: ["Danbooru:555"],
              });
              const r = adapters.libraryGuard.addMutedExternalWork("Gelbooru", "555");
              trackEffects(r.effects?.length ?? 0);
              adapters.libraryGuard.addMutedPixivUser("9002");
              adapters.libraryGuard.removeMutedPixivWork("555");
            })
          }
        >
          <Text style={{ color: "#E6ECE1", fontSize: 12 }}>Run MuteGuard</Text>
        </View>

        <View
          class="px-3 py-2 rounded-lg"
          style={{ backgroundColor: "#2C332B" }}
          onPress={() =>
            run("download_cycle", () => {
              adapters.downloads.enqueue("dl_a", "pixiv", "Cover A", "/tmp/a.png");
              adapters.downloads.markRunning("dl_a");
              adapters.downloads.updateProgress("dl_a", 0.5, 512, 1024);
              adapters.downloads.pause("dl_a");
              adapters.downloads.resume("dl_a");
              adapters.downloads.markRunning("dl_a");
              const c = adapters.downloads.complete("dl_a", 1024);
              trackEffects(c.effects?.length ?? 0);

              adapters.downloads.enqueue("dl_b", "booru", "Cover B", "/tmp/b.png");
              adapters.downloads.fail("dl_b", "timeout");
              adapters.downloads.retry("dl_b");
              adapters.downloads.clearFinished();
            })
          }
        >
          <Text style={{ color: "#E6ECE1", fontSize: 12 }}>Run Downloads</Text>
        </View>

        <View
          class="px-3 py-2 rounded-lg"
          style={{ backgroundColor: "#2C332B" }}
          onPress={() =>
            run("novel_cycle", () => {
              adapters.novelProgress.updateProgress({
                novelId: "novel_9",
                chapterIndex: 2,
                charOffset: 300,
                totalChars: 1000,
                progress: 0.3,
              });
              const fin = adapters.novelProgress.markFinished("novel_9");
              trackEffects(fin.effects?.length ?? 0);
              adapters.novelProgress.updateProgress({
                novelId: "novel_10",
                progress: 0.25,
              });
              adapters.novelProgress.resetProgress("novel_10");
            })
          }
        >
          <Text style={{ color: "#E6ECE1", fontSize: 12 }}>Run Novel</Text>
        </View>

        <View
          class="px-3 py-2 rounded-lg"
          style={{ backgroundColor: "#2C332B" }}
          onPress={() =>
            run("artist_cycle", () => {
              adapters.artistWorkspace.openArtist("Pixiv", "1234", "Mika");
              adapters.artistWorkspace.selectTab("manga");
              adapters.artistWorkspace.setTagFilter("  landscape  ");
              const fl = adapters.artistWorkspace.setFollow("Pixiv", "1234", true);
              trackEffects(fl.effects?.length ?? 0);
            })
          }
        >
          <Text style={{ color: "#E6ECE1", fontSize: 12 }}>Run Artist</Text>
        </View>

        <View
          class="px-3 py-2 rounded-lg"
          style={{ backgroundColor: "#3A4238" }}
          onPress={() =>
            run("artist_close", () => {
              adapters.artistWorkspace.closeArtist();
            })
          }
        >
          <Text style={{ color: "#E6ECE1", fontSize: 12 }}>Close Artist</Text>
        </View>
      </View>
    </View>
  );
}

mount(Nsh44DomainAdaptersHarness);
