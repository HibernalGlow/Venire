import { mount, Scroll, signal, Text, View } from "nsh";
import { getMeScheme } from "../../../../packages/venire-ui/src/components/me/me_tokens";
import {
  PtiloFollowingQuickFilterStripAdapter,
  PtiloLibraryHistoryListAdapter,
  PtiloLibraryKeepHeaderAdapter,
  PtiloWatchLaterTriageListAdapter,
  type PtiloFollowingActiveArtist,
  type PtiloFollowingQuickBarMode,
  type PtiloFollowingRestrict,
  type PtiloLibraryWorkRow,
} from "../../../../packages/venire-ui/src/components/library/PtiloLibraryAdapter";

const ARTISTS: readonly PtiloFollowingActiveArtist[] = [
  { id: "artist:101", name: "白夜画师", count: 3 },
  { id: "artist:202", name: "青鸟社", count: 1 },
];

const WORK_ITEMS: readonly PtiloLibraryWorkRow[] = [
  {
    id: "w-901",
    title: "暮色电车与猫",
    artistId: "artist:101",
    artistName: "白夜画师",
    pageCount: 4,
    bookmarkCount: 1200,
    visitedLabel: "5 分钟前",
    isBookmarked: false,
    isKept: true,
    isWatchLater: true,
  },
];

export default function LibraryApp() {
  const isDark = signal(true);
  const emptyMode = signal(false);
  const searchActive = signal(false);
  const barMode = signal<PtiloFollowingQuickBarMode>("groupAndArtists");
  const restrict = signal<PtiloFollowingRestrict>("all");
  const selectedArtist = signal<string | null>(null);
  const groupByArtist = signal(false);
  const hideBookmarked = signal(false);
  const hideAi = signal(false);
  const lockedToSite = signal(false);
  const lastEvent = signal("none");

  const scheme = () => getMeScheme(isDark());
  const rows = () => (emptyMode() ? [] : WORK_ITEMS);

  return (
    <View class="flex-1 flex-col" style={{ backgroundColor: scheme().surface }}>
      <View class="flex-row flex-wrap items-center gap-[6px] p-[8px]">
        <Text testID="lib-telemetry" style={{ color: scheme().onSurface, fontSize: 11 }}>
          {lastEvent()}
        </Text>
        <View testID="lib-toggle-empty" role="button" onPress={() => emptyMode.set(!emptyMode())}>
          <Text style={{ color: scheme().primary, fontSize: 11 }}>ToggleEmpty</Text>
        </View>
        <View testID="lib-toggle-search" role="button" onPress={() => searchActive.set(!searchActive())}>
          <Text style={{ color: scheme().primary, fontSize: 11 }}>ToggleSearch</Text>
        </View>
        <View testID="lib-mode-restrict" role="button" onPress={() => barMode.set("restrictTabs")}>
          <Text style={{ color: scheme().primary, fontSize: 11 }}>ModeRestrict</Text>
        </View>
        <View testID="lib-mode-toggles" role="button" onPress={() => barMode.set("quickToggles")}>
          <Text style={{ color: scheme().primary, fontSize: 11 }}>ModeToggles</Text>
        </View>
        <View testID="lib-mode-none" role="button" onPress={() => barMode.set("none")}>
          <Text style={{ color: scheme().primary, fontSize: 11 }}>ModeNone</Text>
        </View>
      </View>

      <Scroll class="flex-1">
        <View class="flex-col gap-[12px] p-[12px]">
          <View testID="quick-strip-host">
            <PtiloFollowingQuickFilterStripAdapter
              isDark={isDark}
              mode={barMode()}
              restrict={restrict()}
              artists={ARTISTS}
              selectedArtistId={selectedArtist()}
              groupByArtist={groupByArtist()}
              hideBookmarked={hideBookmarked()}
              hideAi={hideAi()}
              onSelectRestrict={(r) => {
                restrict.set(r);
                lastEvent.set(`restrict:${r}`);
              }}
              onSelectArtistFilter={(id) => {
                selectedArtist.set(id);
                lastEvent.set(`artistFilter:${id ?? "null"}`);
              }}
              onToggleGroupByArtist={() => {
                groupByArtist.set(!groupByArtist());
                lastEvent.set(`groupBy:${groupByArtist()}`);
              }}
              onToggleHideBookmarked={() => {
                hideBookmarked.set(!hideBookmarked());
                lastEvent.set(`hideBm:${hideBookmarked()}`);
              }}
              onToggleHideAi={() => {
                hideAi.set(!hideAi());
                lastEvent.set(`hideAi:${hideAi()}`);
              }}
              onCustomize={() => lastEvent.set("quick:customize")}
            />
          </View>

          <PtiloWatchLaterTriageListAdapter
            isDark={isDark}
            items={rows()}
            searchQuery={searchActive() ? "电车" : ""}
            onClearSearch={() => {
              searchActive.set(false);
              lastEvent.set("wl:clearSearch");
            }}
            onChangeSort={(s) => lastEvent.set(`wl:sort:${s}`)}
            onChangeViewMode={(m) => lastEvent.set(`wl:view:${m}`)}
            onKeepAll={(list) => lastEvent.set(`wl:keepAll:${list.length}`)}
            onDownloadAll={(list) => lastEvent.set(`wl:dlAll:${list.length}`)}
            onClearInbox={(list) => lastEvent.set(`wl:clearAll:${list.length}`)}
            onOpenDetail={(item) => lastEvent.set(`wl:detail:${item.id}`)}
            onOpenArtist={(id, name) => lastEvent.set(`wl:artist:${id}:${name}`)}
            onToggleBookmark={(item) => lastEvent.set(`wl:bm:${item.id}`)}
            onToggleKeep={(item) => lastEvent.set(`wl:keep:${item.id}`)}
            onDownload={(item) => lastEvent.set(`wl:dl:${item.id}`)}
            onMarkDone={(item) => lastEvent.set(`wl:done:${item.id}`)}
          />

          <PtiloLibraryKeepHeaderAdapter
            isDark={isDark}
            count={emptyMode() ? 0 : 11}
            onChangeSort={(s) => lastEvent.set(`keep:sort:${s}`)}
            onOpenFilter={() => lastEvent.set("keep:filter")}
          />

          <PtiloLibraryHistoryListAdapter
            isDark={isDark}
            items={rows()}
            lockedToSite={lockedToSite()}
            hasFilter={searchActive()}
            onToggleSiteLock={() => {
              lockedToSite.set(!lockedToSite());
              lastEvent.set(`hist:lock:${lockedToSite()}`);
            }}
            onChangeViewMode={(m) => lastEvent.set(`hist:view:${m}`)}
            onRefresh={() => lastEvent.set("hist:refresh")}
            onClearHistory={() => lastEvent.set("hist:clear")}
            onOpenDetail={(item) => lastEvent.set(`hist:detail:${item.id}`)}
            onOpenArtist={(id, name) => lastEvent.set(`hist:artist:${id}:${name}`)}
            onToggleBookmark={(item) => lastEvent.set(`hist:bm:${item.id}`)}
            onToggleKeep={(item) => lastEvent.set(`hist:keep:${item.id}`)}
            onToggleWatchLater={(item) => lastEvent.set(`hist:wl:${item.id}`)}
          />
        </View>
      </Scroll>
    </View>
  );
}

mount(LibraryApp);
