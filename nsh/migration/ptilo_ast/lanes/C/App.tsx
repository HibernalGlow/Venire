import {
  colorScheme,
  keymap,
  mount,
  Scroll,
  setColorScheme,
  signal,
  Text,
  View,
} from "nsh";
import { getDetailScheme } from "../../../../packages/venire-ui/src/components/detail/detail_tokens";
import { PtiloShaftRankBadge } from "../../../../packages/venire-ui/src/components/shaft_rank_cards/PtiloShaftRankBadgeReactive";
import {
  K_FEATURED_SHAFT_RANK_CHANNELS,
  PTILO_SHAFT_RANK_CHANNELS,
  type PtiloShaftArtistRankEntry,
  type PtiloShaftRankChannelId,
  type PtiloShaftSeriesRankEntry,
  type PtiloShaftTrendingArtistEntry,
} from "../../../../packages/venire-ui/src/components/discover/ptilo_shaft_rank_models";
import {
  PtiloShaftBentoChannelChip,
  PtiloShaftBentoHeader,
  PtiloShaftChannelBar,
  PtiloShaftEmptyState,
  PtiloShaftErrorState,
} from "../../../../packages/venire-ui/src/components/discover/PtiloShaftRankControls";
import {
  PtiloShaftArtistRankCardAdapter,
  PtiloShaftSeriesRankCardAdapter,
  PtiloShaftTrendingArtistRankCard,
} from "../../../../packages/venire-ui/src/components/discover/PtiloShaftRankCardsAdapter";

const TRENDING_SAMPLES: readonly PtiloShaftTrendingArtistEntry[] = [
  { userId: 1001, name: "成田大进", account: "user_xast8588", avatarUrl: "", followCount: 109 },
  { userId: 980326355, name: "misaka", account: "980326355", avatarUrl: "", followCount: 1234 },
  { userId: 1003, name: "召唤小妖", account: "", avatarUrl: "", followCount: 123456 },
  { userId: 42, name: "", account: "no_name", avatarUrl: "", followCount: 1234567 },
];

const ARTIST_SAMPLE: PtiloShaftArtistRankEntry = {
  userId: 101,
  name: "サインこす",
  account: "sincostan0231",
  avatarUrl: "",
  totalBookmarks: 27030000,
  workCount: 1383,
  previewWorks: [
    { id: "w1", thumbnailUrl: "", fallbackColor: "#3D4F3B", bookmarkCount: 161000 },
    { id: "w2", thumbnailUrl: "", fallbackColor: "#4F3B3D", bookmarkCount: 151000 },
    { id: "w3", thumbnailUrl: "", fallbackColor: "#3B4459", bookmarkCount: 150000 },
    { id: "w4", thumbnailUrl: "", fallbackColor: "#594A3B", bookmarkCount: 140000 },
    { id: "w5", thumbnailUrl: "", fallbackColor: "#3B5952", bookmarkCount: 130000 },
    { id: "w6", thumbnailUrl: "", fallbackColor: "#543B59", bookmarkCount: 120000 },
    { id: "w7", thumbnailUrl: "", fallbackColor: "#3B3B3B", bookmarkCount: 110000 },
  ],
};

const ARTIST_EMPTY_SAMPLE: PtiloShaftArtistRankEntry = {
  userId: 404,
  name: "",
  account: "",
  avatarUrl: "",
  totalBookmarks: 0,
  workCount: 0,
  previewWorks: [],
};

const SERIES_MANGA_SAMPLE: PtiloShaftSeriesRankEntry = {
  seriesId: 202,
  title: "気になる男子に〇〇する女の子。",
  type: "manga",
  workCount: 120,
  totalBookmarks: 2000000,
  userId: 202,
  userName: "ゲンツキ",
  avatarUrl: "",
  coverUrl: "",
  coverWork: { id: "cov-202", thumbnailUrl: "", fallbackColor: "#44513F", bookmarkCount: 200000 },
};

const SERIES_NOVEL_FALLBACK_SAMPLE: PtiloShaftSeriesRankEntry = {
  seriesId: 77,
  title: "",
  type: "novel",
  workCount: 12,
  totalBookmarks: 8400,
  userId: 0,
  userName: "未知作者",
  avatarUrl: "",
  coverUrl: "",
  coverWork: null,
};

function App() {
  setColorScheme("dark");
  const activeChannelId = signal<PtiloShaftRankChannelId>("trending_artist");
  const sortMode = signal<"total" | "avg">("total");
  const mode = signal<"cards" | "badges" | "badge10" | "empty" | "error">("cards");
  const lastArtist = signal("none");
  const lastDetail = signal("none");
  const retryCount = signal(0);
  const artistCalls = signal(0);
  const detailCalls = signal(0);
  const openAllCalls = signal(0);

  const scheme = () => getDetailScheme(colorScheme() === "dark", "calm_m3e");
  const activeChannel = () =>
    PTILO_SHAFT_RANK_CHANNELS.find((c) => c.id === activeChannelId()) ??
    PTILO_SHAFT_RANK_CHANNELS[0];

  keymap.bind({
    t: () => setColorScheme(colorScheme() === "dark" ? "light" : "dark"),
    b: () => mode.set(mode() === "badges" ? "cards" : "badges"),
    z: () => mode.set(mode() === "badge10" ? "cards" : "badge10"),
    s: () => sortMode.set(sortMode() === "total" ? "avg" : "total"),
    e: () => mode.set(mode() === "empty" ? "cards" : "empty"),
    x: () => mode.set(mode() === "error" ? "cards" : "error"),
  });

  const onOpenArtist = (artistId: string, artistName: string) => {
    artistCalls.set(artistCalls() + 1);
    lastArtist.set(`${artistId}|${artistName}`);
  };
  const onOpenDetail = (art: { readonly id: string }) => {
    detailCalls.set(detailCalls() + 1);
    lastDetail.set(art.id);
  };

  return (
    <Scroll style={{ flex: 1, backgroundColor: scheme().surface }}>
      <View style={{ padding: 16, rowGap: 14 }}>
      <Text testID="telemetry-artist">{`${artistCalls()}:${lastArtist()}`}</Text>
      <Text testID="telemetry-detail">{`${detailCalls()}:${lastDetail()}`}</Text>
      <Text testID="telemetry-retry">{`${retryCount()}`}</Text>
      <Text testID="telemetry-open-all">{`${openAllCalls()}:${activeChannelId()}`}</Text>

      <View
        testID="rank-badge-strip"
        style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}
      >
        <If when={mode() !== "badge10"}>
          <View testID="badge-1">
            <PtiloShaftRankBadge rank={() => 1} scheme={scheme} />
          </View>
          <View testID="badge-2">
            <PtiloShaftRankBadge rank={() => 2} scheme={scheme} />
          </View>
          <View testID="badge-3">
            <PtiloShaftRankBadge rank={() => 3} scheme={scheme} />
          </View>
          <View testID="badge-4">
            <PtiloShaftRankBadge rank={() => 4} scheme={scheme} />
          </View>
          <View testID="badge-9">
            <PtiloShaftRankBadge rank={() => 9} scheme={scheme} />
          </View>
        </If>
        <If when={mode() === "badge10"}>
          <View testID="badge-10">
            <PtiloShaftRankBadge rank={() => 10} scheme={scheme} />
          </View>
        </If>
      </View>

      <PtiloShaftBentoHeader
        scheme={scheme}
        onOpenAll={() => {
          openAllCalls.set(openAllCalls() + 1);
          activeChannelId.set("artist_total");
        }}
      />

      <Scroll horizontal={true} style={{ flexGrow: 0 }}>
        <View style={{ flexDirection: "row", columnGap: 8 }}>
          {K_FEATURED_SHAFT_RANK_CHANNELS.map((ch) => (
            <PtiloShaftBentoChannelChip
              channel={ch}
              scheme={scheme}
              onOpenChannel={(picked) => activeChannelId.set(picked.id)}
            />
          ))}
        </View>
      </Scroll>

      <PtiloShaftChannelBar
        activeId={activeChannelId}
        scheme={scheme}
        onSelect={(ch) => activeChannelId.set(ch.id)}
      />

      <If when={mode() === "cards"}>
        <View style={{ rowGap: 10 }}>
          {TRENDING_SAMPLES.map((item, idx) => (
            <PtiloShaftTrendingArtistRankCard
              rank={idx + 1}
              item={item}
              scheme={scheme}
              onOpenArtist={onOpenArtist}
            />
          ))}
          <PtiloShaftArtistRankCardAdapter
            rank={1}
            item={ARTIST_SAMPLE}
            sortMode={sortMode}
            scheme={scheme}
            onOpenArtist={onOpenArtist}
            onOpenDetail={onOpenDetail}
          />
          <PtiloShaftArtistRankCardAdapter
            rank={2}
            item={ARTIST_EMPTY_SAMPLE}
            sortMode={sortMode}
            scheme={scheme}
            onOpenArtist={onOpenArtist}
            onOpenDetail={onOpenDetail}
          />
          <PtiloShaftSeriesRankCardAdapter
            rank={1}
            item={SERIES_MANGA_SAMPLE}
            scheme={scheme}
            onOpenArtist={onOpenArtist}
            onOpenDetail={onOpenDetail}
          />
          <PtiloShaftSeriesRankCardAdapter
            rank={2}
            item={SERIES_NOVEL_FALLBACK_SAMPLE}
            scheme={scheme}
            onOpenArtist={onOpenArtist}
            onOpenDetail={onOpenDetail}
          />
        </View>
      </If>

      <If when={mode() === "empty"}>
        <PtiloShaftEmptyState channel={activeChannel} scheme={scheme} />
      </If>

      <If when={mode() === "error"}>
        <PtiloShaftErrorState
          message={() => "network timeout"}
          scheme={scheme}
          onRetry={() => retryCount.set(retryCount() + 1)}
        />
      </If>
      </View>
    </Scroll>
  );
}

mount(App);
