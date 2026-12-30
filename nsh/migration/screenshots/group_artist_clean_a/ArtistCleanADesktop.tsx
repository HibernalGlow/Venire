import { mount, signal, Text, View } from "nsh";
import {
  PtiloShaftTrendingArtistCard,
  type PtiloShaftTrendingArtistData,
} from "../../../packages/venire-ui/src/components/shaft_rank_cards/PtiloShaftTrendingArtistCard";

const ARTISTS: readonly PtiloShaftTrendingArtistData[] = [
  { rank: 1, name: "成田大进", account: "user_xast8588", followDeltaLabel: "+109 关注" },
  { rank: 2, name: "misaka", account: "980326355", followDeltaLabel: "+99 关注" },
  { rank: 3, name: "召唤小妖", account: "user_gcam5453", followDeltaLabel: "+90 关注" },
  { rank: 4, name: "爸爸", account: "user_zewk7452", followDeltaLabel: "+85 关注" },
  { rank: 5, name: "槲栎鲸", account: "297919372", followDeltaLabel: "+78 关注" },
  { rank: 6, name: "Koryax", account: "user_zgyd4444", followDeltaLabel: "+67 关注" },
  { rank: 7, name: "dorodoro", account: "dorodoro_nya", followDeltaLabel: "+63 关注" },
  { rank: 8, name: "KawaGawa", account: "kawagawaaa", followDeltaLabel: "+63 关注" },
];

const RANK_TABS = [
  "画师总榜",
  "画师均赞",
  "人气画师",
  "全站收藏",
  "浏览榜",
  "系列榜",
  "年代榜",
  "标签榜",
  "壁纸榜",
  "AI 榜",
  "新作榜",
];

const PERIOD_TABS = ["24小时", "本周", "本月"];

export function ArtistCleanADesktop() {
  const isDark = signal(true);

  return (
    <View
      style={{
        width: 1920,
        height: 1209,
        flexDirection: "row",
        backgroundColor: "#11140e",
      }}
    >
      {/* Left compact sidebar rail matching Flutter baseline */}
      <View
        style={{
          width: 108,
          height: 1209,
          backgroundColor: "#11140e",
          alignItems: "center",
          paddingTop: 46,
          gap: 18,
          borderRightWidth: 1,
          borderRightColor: "#1e211a",
        }}
      >
        <View
          style={{
            width: 56,
            height: 56,
            borderRadius: 16,
            backgroundColor: "#232a1e",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 14,
          }}
        >
          <Text style={{ fontSize: 28, fontWeight: "700", color: "#b7cf9d" }}>p</Text>
        </View>
        {["✦", "⊞", "▤", "⌕", "◉", "⚙"].map((icon, idx) => (
          <View
            style={{
              width: 72,
              height: 52,
              borderRadius: 18,
              backgroundColor: idx === 1 ? "#3f4a34" : "transparent",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ fontSize: 22, color: idx === 1 ? "#e6efe0" : "#b8beb1" }}>
              {icon}
            </Text>
          </View>
        ))}
      </View>

      {/* Main content area */}
      <View
        style={{
          flex: 1,
          paddingHorizontal: 36,
          paddingTop: 22,
          paddingBottom: 16,
          gap: 16,
        }}
      >
        {/* Top bar */}
        <View style={{ flexDirection: "row", alignItems: "center", gap: 18 }}>
          <View
            style={{
              width: 58,
              height: 58,
              borderRadius: 999,
              backgroundColor: "#2a3123",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ fontSize: 24, color: "#dce4d4" }}>←</Text>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ fontSize: 28, fontWeight: "800", color: "#e6ebe1" }}>
              人气画师
            </Text>
            <Text style={{ fontSize: 16, color: "#a6ada0" }}>
              近期关注增速飙升画师
            </Text>
          </View>
          <View
            style={{
              width: 58,
              height: 58,
              borderRadius: 999,
              backgroundColor: "#2a3123",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ fontSize: 24, color: "#dce4d4" }}>↻</Text>
          </View>
        </View>

        {/* Rank category pills */}
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12, overflow: "hidden" }}>
          {RANK_TABS.map((label, idx) => (
            <View
              style={{
                paddingHorizontal: 22,
                paddingVertical: 13,
                borderRadius: 999,
                borderWidth: idx === 2 ? 0 : 1,
                borderColor: "#33392e",
                backgroundColor: idx === 2 ? "#3f4a34" : "#181c14",
                flexShrink: 0,
              }}
            >
              <Text
                style={{
                  fontSize: 18,
                  fontWeight: idx === 2 ? "700" : "500",
                  color: idx === 2 ? "#e6efe0" : "#cfd5c8",
                }}
              >
                {label}
              </Text>
            </View>
          ))}
        </View>

        {/* Period segmented chips */}
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          {PERIOD_TABS.map((label, idx) => (
            <View
              style={{
                paddingHorizontal: 24,
                paddingVertical: 14,
                borderRadius: idx === 1 ? 999 : 14,
                backgroundColor: idx === 1 ? "#3f4a34" : "#22261e",
              }}
            >
              <Text
                style={{
                  fontSize: 18,
                  fontWeight: idx === 1 ? "700" : "500",
                  color: idx === 1 ? "#e6efe0" : "#c4c8ba",
                }}
              >
                {label}
              </Text>
            </View>
          ))}
        </View>

        {/* Real PtiloShaftTrendingArtistCard list */}
        <View style={{ gap: 14, marginTop: 6 }}>
          {ARTISTS.map((item) => (
            <PtiloShaftTrendingArtistCard
              item={item}
              isDark={isDark}
              testID={`artist-card-${item.rank}`}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

mount(ArtistCleanADesktop);
export default ArtistCleanADesktop;
