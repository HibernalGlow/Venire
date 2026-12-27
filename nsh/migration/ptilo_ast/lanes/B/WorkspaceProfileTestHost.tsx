import { colorScheme, keymap, mount, setColorScheme, signal, Text, View } from "nsh";
import { getDetailScheme } from "../../../../packages/venire-ui/src/components/detail/detail_tokens";
import { PtiloMangaSeriesWorkspaceHost } from "../../../../packages/venire-ui/src/components/detail/PtiloMangaSeriesWorkspaceAdapter";
import {
  PtiloArtistWorkspaceProfile,
  type PtiloArtistProfileData,
} from "../../../../packages/venire-ui/src/components/detail/PtiloArtistWorkspaceProfileAdapter";
import type { PtiloArtistMangaWorkItem } from "../../../../packages/venire-ui/src/components/detail/PtiloArtistMangaSeriesSectionAdapter";

const EPISODES: PtiloArtistMangaWorkItem[] = [
  {
    id: "5001",
    title: "第 1 话 启程",
    artistId: "artist:99",
    artistName: "漫画画师",
    previewUrl: "",
    pageCount: 16,
    bookmarkCount: 320,
    mediaType: "manga",
    seriesId: 42,
    seriesTitle: "海风连载",
  },
  {
    id: "5002",
    title: "第 2 话 归航",
    artistId: "artist:99",
    artistName: "漫画画师",
    previewUrl: "",
    pageCount: 20,
    bookmarkCount: 410,
    mediaType: "manga",
    seriesId: 42,
    seriesTitle: "海风连载",
  },
];

const PROFILE: PtiloArtistProfileData = {
  id: 99,
  name: "海风画师",
  account: "umikaze",
  comment: "第一行\n第二行\n第三行\n第四行\n第五行\n第六行\n第七行\n第八行",
  region: "Tokyo",
  twitterAccount: "@umikaze_art",
  webpage: "https://offline.invalid/umikaze",
  avatarUrl: "",
  backgroundImageUrl: "",
  isPremium: true,
  totalIllusts: 120,
  totalManga: 8,
  totalNovels: 0,
  totalFollowUsers: 50,
  totalIllustBookmarksPublic: 4200,
};

function WorkspaceProfileTestHost() {
  setColorScheme("light");
  const scheme = () => getDetailScheme(colorScheme() === "dark", "energy");
  const emptyManga = signal(false);
  const singleManga = signal(false);
  const invalidSeriesId = signal(false);
  const remoteError = signal<string | null>(null);
  const nullProfile = signal(false);
  const liveBackend = signal(true);
  const muted = signal(false);
  const canOpenArtist = signal(true);
  const holdBatch = signal(false);
  let resolveBatch: (() => void) | null = null;
  const workLog = signal("");
  const handoffLog = signal("");
  const batchCount = signal(0);
  const refreshCount = signal(0);
  const muteCount = signal(0);
  const pixivCount = signal(0);

  keymap.bind({ t: () => setColorScheme(colorScheme() === "dark" ? "light" : "dark") });

  return (
    <View style={{ flex: 1, backgroundColor: scheme().surface, padding: 12, rowGap: 10 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 4 }}>
        <View role="button" testID="toggle_manga_empty" onPress={() => emptyManga.set(!emptyManga())}>
          <Text style={{ color: scheme().onSurface }}>mangaEmpty</Text>
        </View>
        <View role="button" testID="toggle_single_manga" onPress={() => singleManga.set(!singleManga())}>
          <Text style={{ color: scheme().onSurface }}>singleManga</Text>
        </View>
        <View role="button" testID="toggle_invalid_series_id" onPress={() => invalidSeriesId.set(!invalidSeriesId())}>
          <Text style={{ color: scheme().onSurface }}>invalidSid</Text>
        </View>
        <View role="button" testID="toggle_remote_error" onPress={() => remoteError.set(remoteError() ? null : "超时")}>
          <Text style={{ color: scheme().onSurface }}>remoteErr</Text>
        </View>
        <View role="button" testID="toggle_null_profile" onPress={() => nullProfile.set(!nullProfile())}>
          <Text style={{ color: scheme().onSurface }}>nullProfile</Text>
        </View>
        <View role="button" testID="toggle_live_backend" onPress={() => liveBackend.set(!liveBackend())}>
          <Text style={{ color: scheme().onSurface }}>liveBackend</Text>
        </View>
        <View role="button" testID="toggle_can_open_artist" onPress={() => canOpenArtist.set(!canOpenArtist())}>
          <Text style={{ color: scheme().onSurface }}>canArtist</Text>
        </View>
        <View role="button" testID="toggle_hold_batch" onPress={() => holdBatch.set(!holdBatch())}>
          <Text style={{ color: scheme().onSurface }}>holdBatch</Text>
        </View>
        <View role="button" testID="resolve_batch" onPress={() => {
          const fn = resolveBatch;
          resolveBatch = null;
          fn?.();
        }}>
          <Text style={{ color: scheme().onSurface }}>resolveBatch</Text>
        </View>
      </View>

      <PtiloMangaSeriesWorkspaceHost
        scheme={scheme}
        seriesTitle={() => "海风连载"}
        seriesId={() => (invalidSeriesId() ? "bad" : "42")}
        artistId={() => (canOpenArtist() ? "artist:99" : "")}
        authorName={() => "漫画画师"}
        currentArtworkId={() => "5001"}
        initialWorks={() => (emptyManga() ? [] : singleManga() ? EPISODES.slice(0, 1) : EPISODES)}
        remoteError={remoteError}
        onOpenWork={(w, opts) => workLog.set(`${w.id}:${opts.preferReader ? "reader" : "detail"}`)}
        onHandoffWorks={(p) => handoffLog.set(`${p.title}:${p.items.map((i) => i.id).join(",")}`)}
        onBatchDownload={async () => {
          batchCount.set(batchCount() + 1);
          if (holdBatch()) {
            await new Promise<void>((r) => {
              resolveBatch = r;
            });
          }
        }}
        onRefreshRemote={async () => {
          refreshCount.set(refreshCount() + 1);
        }}
      />

      <PtiloArtistWorkspaceProfile
        scheme={scheme}
        profile={() => (nullProfile() ? null : PROFILE)}
        artistId={() => "booru:danbooru:123"}
        displayName={() => "外部画师"}
        isLiveBackend={liveBackend}
        muted={muted}
        onOpenPixiv={() => pixivCount.set(pixivCount() + 1)}
        onToggleMute={(next) => {
          muted.set(next);
          muteCount.set(muteCount() + 1);
        }}
      />

      <View style={{ rowGap: 2 }}>
        <Text testID="ws_work_log" style={{ color: scheme().onSurfaceVariant }}>{workLog()}</Text>
        <Text testID="ws_handoff_log" style={{ color: scheme().onSurfaceVariant }}>{handoffLog()}</Text>
        <Text testID="ws_batch_count" style={{ color: scheme().onSurfaceVariant }}>{String(batchCount())}</Text>
        <Text testID="ws_refresh_count" style={{ color: scheme().onSurfaceVariant }}>{String(refreshCount())}</Text>
        <Text testID="prof_mute_count" style={{ color: scheme().onSurfaceVariant }}>{String(muteCount())}</Text>
        <Text testID="prof_muted" style={{ color: scheme().onSurfaceVariant }}>{String(muted())}</Text>
        <Text testID="prof_pixiv_count" style={{ color: scheme().onSurfaceVariant }}>{String(pixivCount())}</Text>
      </View>
    </View>
  );
}

mount(WorkspaceProfileTestHost);
