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
];

export function ArtistCleanAMobile() {
  const isDark = signal(true);

  return (
    <View
      style={{
        width: 585,
        height: 1209,
        position: "relative",
        backgroundColor: "#11140e",
        paddingHorizontal: 18,
        paddingTop: 58,
        gap: 14,
      }}
    >
      {/* Top bar */}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
        <View
          style={{
            width: 52,
            height: 52,
            borderRadius: 999,
            backgroundColor: "#2a3123",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ fontSize: 22, color: "#dce4d4" }}>←</Text>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ fontSize: 24, fontWeight: "800", color: "#e6ebe1" }}>
            人气画师
          </Text>
          <Text style={{ fontSize: 13, color: "#a6ada0" }}>
            近期关注增速飙升画师
          </Text>
        </View>
        <View
          style={{
            width: 52,
            height: 52,
            borderRadius: 999,
            backgroundColor: "#2a3123",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ fontSize: 22, color: "#dce4d4" }}>↻</Text>
        </View>
      </View>

      {/* Rank category pills */}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, overflow: "hidden" }}>
        {["画师总榜", "画师均赞", "人气画师"].map((label, idx) => (
          <View
            style={{
              paddingHorizontal: 16,
              paddingVertical: 10,
              borderRadius: 999,
              borderWidth: idx === 2 ? 0 : 1,
              borderColor: "#33392e",
              backgroundColor: idx === 2 ? "#3f4a34" : "#181c14",
              flexShrink: 0,
            }}
          >
            <Text
              style={{
                fontSize: 15,
                fontWeight: idx === 2 ? "700" : "500",
                color: idx === 2 ? "#e6efe0" : "#cfd5c8",
              }}
            >
              {label}
            </Text>
          </View>
        ))}
      </View>

      {/* Period chips */}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        {["24小时", "本周", "本月"].map((label, idx) => (
          <View
            style={{
              paddingHorizontal: 18,
              paddingVertical: 12,
              borderRadius: idx === 1 ? 999 : 14,
              backgroundColor: idx === 1 ? "#3f4a34" : "#22261e",
            }}
          >
            <Text
              style={{
                fontSize: 15,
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
      <View style={{ gap: 12, marginTop: 4 }}>
        {ARTISTS.map((item) => (
          <PtiloShaftTrendingArtistCard
            item={item}
            isDark={isDark}
            testID={`artist-mobile-card-${item.rank}`}
          />
        ))}
      </View>

      {/* Bottom floating nav pill matching mobile baseline */}
      <View
        style={{
          position: "absolute",
          left: 24,
          right: 24,
          bottom: 24,
          height: 68,
          borderRadius: 999,
          backgroundColor: "#27371a",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-around",
          paddingHorizontal: 10,
        }}
      >
        {["推荐", "发现", "动态", "我的"].map((label, idx) => (
          <View
            style={{
              paddingHorizontal: 18,
              paddingVertical: 12,
              borderRadius: 999,
              backgroundColor: idx === 1 ? "#9ecb78" : "transparent",
            }}
          >
            <Text
              style={{
                fontSize: 15,
                fontWeight: idx === 1 ? "700" : "500",
                color: idx === 1 ? "#1a280e" : "#dbe7cf",
              }}
            >
              {label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

mount(ArtistCleanAMobile);
export default ArtistCleanAMobile;
