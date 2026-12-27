import { keymap, mount, signal, Text, View } from "nsh";
import {
  PtiloSearchArtistScopeBar, PtiloShaftRankBadge, LegacyRankBadge as LegacyBadge, getDetailScheme,
} from "../../../packages/venire-ui/src";

const sample = [{ id: "a", name: "林间" }, { id: "b", name: "云海" }, { id: "c", name: "星河" }];

function App() {
  const filters = signal(sample);
  const dark = signal(false);
  const rank = signal(1);
  const scheme = () => getDetailScheme(dark(), "calm_m3e");
  const controller = {
    searchArtistFilters: filters,
    removeSearchArtistFilter(id: string) {
      filters.set(filters().filter((artist) => artist.id !== id));
    },
    clearSearchArtistFilters() {
      if (filters().length) filters.set([]);
    },
  };
  keymap.bind({
    r: () => filters.set(sample),
    t: () => dark.set(!dark()),
    n: () => rank.set(rank() + 1),
  });
  return (
    <View class="flex-1 p-4 gap-3" style={{ backgroundColor: scheme().surface }}>
      <Text style={{ color: scheme().onSurface }}>{"限定画师 · " + filters().length}</Text>
      <PtiloSearchArtistScopeBar controller={controller} scheme={scheme} />
      <View style={{ flexDirection: "row", columnGap: 8 }}>
        <PtiloShaftRankBadge rank={rank} scheme={scheme} />
        <LegacyBadge rank={9} isDark={dark} />
      </View>
    </View>
  );
}
mount(App);
