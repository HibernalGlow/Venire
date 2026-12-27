import { colorScheme, keymap, mount, setColorScheme, signal, Text, View } from "nsh";
import { getDetailScheme } from "../../../../packages/venire-ui/src/components/detail/detail_tokens";
import {
  K_FEATURED_SHAFT_RANK_CHANNELS,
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

const TRENDING: readonly PtiloShaftTrendingArtistEntry[] = [
  { userId: 1, name: "成田大进", account: "user_xast8588", avatarUrl: "", followCount: 109 },
  { userId: 2, name: "misaka", account: "980326355", avatarUrl: "", followCount: 99 },
  { userId: 3, name: "召唤小妖", account: "user_gcam5453", avatarUrl: "", followCount: 90 },
  { userId: 4, name: "爸爸", account: "user_zewk7452", avatarUrl: "", followCount: 85 },
];

const ARTIST: PtiloShaftArtistRankEntry = {
  userId: 101,
  name: "サインこす",
  account: "sincostan0231",
  avatarUrl: "",
  totalBookmarks: 27030000,
  workCount: 1383,
  previewWorks: [
    { id: "p1", thumbnailUrl: "", fallbackColor: "#50463E", bookmarkCount: 161000 },
    { id: "p2", thumbnailUrl: "", fallbackColor: "#3D4754", bookmarkCount: 151000 },
    { id: "p3", thumbnailUrl: "", fallbackColor: "#54473D", bookmarkCount: 150000 },
  ],
};

const SERIES: PtiloShaftSeriesRankEntry = {
  seriesId: 202,
  title: "気になる男子に〇〇する女の子。",
  type: "manga",
  workCount: 120,
  totalBookmarks: 2000000,
  userId: 202,
  userName: "ゲンツキ",
  avatarUrl: "",
  coverUrl: "",
  coverWork: null,
};

function CaptureApp() {
  const dark = signal(true);
  const view = signal<"trending" | "cards" | "states">("trending");
  const channel = signal<PtiloShaftRankChannelId>("trending_artist");
  setColorScheme("dark");
  keymap.bind({
    t: () => {
      dark.set(!dark());
      setColorScheme(dark() ? "dark" : "light");
    },
    v: () => {
      view.set(view() === "trending" ? "cards" : view() === "cards" ? "states" : "trending");
    },
  });
  const scheme = () => getDetailScheme(colorScheme() === "dark", "calm_m3e");

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: scheme().surface,
        padding: 16,
        rowGap: 12,
      }}
    >
      <View style={{ rowGap: 2 }}>
        <Text style={{ fontFamily: "PingFang SC", fontSize: 22, lineHeight: 28, fontWeight: "900", color: scheme().onSurface }}>
          {"人气画师"}
        </Text>
        <Text style={{ fontFamily: "PingFang SC", fontSize: 12, lineHeight: 16, color: scheme().onSurfaceVariant }}>
          {"近期关注增速飙升画师"}
        </Text>
      </View>

      <PtiloShaftChannelBar
        activeId={channel}
        scheme={scheme}
        onSelect={(ch) => channel.set(ch.id)}
      />

      <If when={view() === "trending"}>
        <View style={{ rowGap: 8 }}>
          {TRENDING.map((item, i) => (
            <PtiloShaftTrendingArtistRankCard
              rank={i + 1}
              item={item}
              scheme={scheme}
              onOpenArtist={() => {}}
            />
          ))}
        </View>
      </If>

      <If when={view() === "cards"}>
        <PtiloShaftBentoHeader scheme={scheme} onOpenAll={() => {}} />
        <View style={{ flexDirection: "row", columnGap: 8, overflow: "hidden" }}>
          {K_FEATURED_SHAFT_RANK_CHANNELS.slice(0, 5).map((ch) => (
            <PtiloShaftBentoChannelChip channel={ch} scheme={scheme} onOpenChannel={() => {}} />
          ))}
        </View>
        <PtiloShaftArtistRankCardAdapter
          rank={1}
          item={ARTIST}
          sortMode={() => "total"}
          scheme={scheme}
          onOpenArtist={() => {}}
          onOpenDetail={() => {}}
        />
        <PtiloShaftSeriesRankCardAdapter
          rank={1}
          item={SERIES}
          scheme={scheme}
          onOpenArtist={() => {}}
          onOpenDetail={() => {}}
        />
      </If>

      <If when={view() === "states"}>
        <View style={{ borderRadius: 18, borderWidth: 1, borderColor: scheme().outlineVariant }}>
          <PtiloShaftEmptyState
            channel={() => ({
              id: "trending_artist",
              label: "人气画师",
              shortLabel: "人气画师",
              subtitle: "",
              icon: "trending_up_rounded",
              apiChannel: "trending_artists",
              isArtistRank: false,
              isTrendingArtist: true,
              isSeriesRank: false,
              supportsTypeFilter: false,
              supportsWindowFilter: false,
              supportsScreenFilter: false,
              supportsEraPicker: false,
              supportsTagPicker: false,
              supportsSearch: false,
            })}
            scheme={scheme}
          />
        </View>
        <View style={{ borderRadius: 18, borderWidth: 1, borderColor: scheme().outlineVariant }}>
          <PtiloShaftErrorState
            message={() => "RPC shaft_discover.trending_artists timeout"}
            scheme={scheme}
            onRetry={() => {}}
          />
        </View>
      </If>
    </View>
  );
}

mount(CaptureApp);
