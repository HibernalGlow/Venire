// Hand-maintained NSH TSX component (R45 verified against Dart source & live callers).
// vendor/ptilo/flutter/lib/features/search/ptilo_search_artist_and_result_slivers.dart#PtiloSearchArtistScopeBar.build
import { Text, View } from "nsh";
import type { VenireDetailScheme } from "../detail/detail_tokens";
import { ArtistGlyph } from "./ArtistGlyph";

export interface ArtistFilters {
  searchArtistFilters: () => readonly { id: string; name: string }[];
  removeSearchArtistFilter: (id: string) => void;
  clearSearchArtistFilters: () => void;
}

export function PtiloSearchArtistScopeBar(props: { controller: ArtistFilters; scheme: () => VenireDetailScheme }) {
  const filters = () => props.controller.searchArtistFilters();
  const fg = () => props.scheme().onSecondaryContainer;
  return (
    <If when={filters().length > 0} else={<View style={{ width: 0, height: 0 }} />}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 6, rowGap: 6 }}>
        <Each of={filters()} key={(artist) => artist.id}>{(artist) => (
          <View role="button" accessibilityLabel={artist().name} testID={"artist-" + artist().id}
            onPress={() => props.controller.removeSearchArtistFilter(artist().id)}
            style={{ flexDirection: "row", alignItems: "center", columnGap: 6, backgroundColor: props.scheme().secondaryContainer,
              paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, cursor: "pointer" }} activeStyle={{ borderRadius: 8 }}>
            <ArtistGlyph size={16} color={fg} name="person" />
            <Text class="line-clamp-1" style={{ color: fg(), flexShrink: 1, fontSize: 14, lineHeight: 20, fontWeight: "500" }}>{artist().name}</Text>
            <ArtistGlyph size={16} color={fg} name="close" />
          </View>
        )}</Each>
        <If when={filters().length >= 2}>
          <View role="button" testID="clear-artists" onPress={() => props.controller.clearSearchArtistFilters()} style={{ padding: 8, cursor: "pointer" }}>
            <Text style={{ color: props.scheme().primary, fontSize: 14, fontWeight: "500" }}>{"清空画师"}</Text>
          </View>
        </If>
      </View>
    </If>
  );
}
