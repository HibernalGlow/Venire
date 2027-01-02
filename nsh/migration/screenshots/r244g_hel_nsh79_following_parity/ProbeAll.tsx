import { mount, signal, Text, View } from "nsh";
import { setShimAppearance } from "nsh-m3";
import {
  VenireExpressiveThemeProvider,
} from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { FollowingHeaderBar } from "../../../workbench/pages/ptilo_following_page_header";
import {
  FollowingArtistRail,
  FollowingToolbarRow,
} from "../../../workbench/pages/ptilo_following_page_sections";
import { useFollowingPalette } from "../../../workbench/pages/ptilo_following_page_shared";

function ProbeContent(props: { compact: boolean; dark: boolean }) {
  setShimAppearance(props.dark ? "dark" : "light");
  const pal = useFollowingPalette();
  const isCompact = () => props.compact;
  const mediaLens = signal<"all" | "illust" | "novel">("all");
  return (
    <View style={{ flex: 1, backgroundColor: pal().canvas, padding: props.compact ? 12 : 16, gap: props.compact ? 8 : 12 }}>
      <FollowingHeaderBar
        pal={pal}
        isCompact={isCompact}
        mediaLens={mediaLens}
        allCount={() => 60}
        illustCount={() => 48}
        novelCount={() => 12}
        dataStatus={() => "live"}
        onSelectMediaLens={(l) => mediaLens.set(l)}
        onOpenQuickReview={() => {}}
        onRefresh={() => {}}
        onOpenFilterSheet={() => {}}
      />
      <FollowingToolbarRow
        pal={pal}
        isCompact={isCompact}
        filterSummary={() => "全部"}
        hasActiveFilters={() => false}
        quickBarMode={() => "groupAndArtists"}
        groupByArtist={() => false}
        hideBookmarked={() => false}
        hideAi={() => false}
        restrict={() => "all"}
        sortOrder={() => "newest"}
        layoutMode={() => "masonry"}
        onToggleFilterSheet={() => {}}
        onOpenFilterSheet={() => {}}
        onToggleGroupByArtist={() => {}}
        onToggleHideBookmarked={() => {}}
        onToggleHideAi={() => {}}
        onSelectRestrict={() => {}}
        onToggleQuickBarSheet={() => {}}
        onToggleSortOrder={() => {}}
        onToggleLayoutMode={() => {}}
      />
      <FollowingArtistRail
        isCompact={isCompact}
        activeArtists={() => [
          { id: "1001", name: "佐藤空気", count: 2 },
          { id: "1002", name: "STOLOTA", count: 1 },
          { id: "1003", name: "ATypo", count: 1 },
          { id: "1004", name: "アイズキラー", count: 1 },
        ]}
        selectedArtistId={() => null}
        onSelectArtistId={() => {}}
      />
    </View>
  );
}

export function ProbeDesktopDark() {
  return (
    <VenireExpressiveThemeProvider preset="ptiloSage" customSeedColor={null} amoledBlack={false} scheme="tonalSpot" appearanceOverride="dark" containerColor={null}>
      <ProbeContent compact={false} dark={true} />
    </VenireExpressiveThemeProvider>
  );
}

export function ProbeDesktopLight() {
  return (
    <VenireExpressiveThemeProvider preset="ptiloSage" customSeedColor={null} amoledBlack={false} scheme="tonalSpot" appearanceOverride="light" containerColor={null}>
      <ProbeContent compact={false} dark={false} />
    </VenireExpressiveThemeProvider>
  );
}

export function ProbeMobileDark() {
  return (
    <VenireExpressiveThemeProvider preset="ptiloSage" customSeedColor={null} amoledBlack={false} scheme="tonalSpot" appearanceOverride="dark" containerColor={null}>
      <ProbeContent compact={true} dark={true} />
    </VenireExpressiveThemeProvider>
  );
}
