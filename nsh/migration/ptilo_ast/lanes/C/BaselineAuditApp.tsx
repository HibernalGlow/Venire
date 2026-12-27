import { mount, setColorScheme, View } from "nsh";
import { PtiloShaftTrendingArtistCard } from "../../../../../packages/venire-ui/src/components/shaft_rank_cards/PtiloShaftTrendingArtistCard";

// Read-only audit fixture reproducing Dart parity gaps in shared shaft_rank_cards.
function BaselineAuditApp() {
  setColorScheme("dark");
  return (
    <View style={{ flex: 1, padding: 12, rowGap: 10, backgroundColor: "#11140E" }}>
      <PtiloShaftTrendingArtistCard
        testID="shared-empty-account"
        isDark={() => true}
        item={{ rank: 1, name: "成田大进", account: "", followDeltaLabel: "+109 关注" }}
      />
      <PtiloShaftTrendingArtistCard
        testID="shared-empty-name"
        isDark={() => true}
        item={{ rank: 4, name: "", account: "no_name", followDeltaLabel: "+85 关注" }}
      />
      <PtiloShaftTrendingArtistCard
        testID="shared-normal"
        isDark={() => true}
        item={{ rank: 2, name: "misaka", account: "980326355", followDeltaLabel: "+99 关注" }}
      />
    </View>
  );
}

mount(BaselineAuditApp);
