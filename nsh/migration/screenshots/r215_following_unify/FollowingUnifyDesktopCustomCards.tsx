import { mount, signal, View } from "nsh";
import { PtiloFollowingPage } from "../../../workbench/pages/PtiloFollowingPage";
import { createFixtureStore, FIXTURE_ARTWORKS, FIXTURE_RECOMMENDED } from "./fixtures";

const { store } = createFixtureStore({
  "cards.cardGridSpacingDp": "22",
  "cards.cardCornerRadiusDp": "22",
  "cards.cardMinWidthDp": "290",
  "cards.densityOffset": "-1",
  "cards.cardAspectMode": "square",
  "cards.cardInfoStyle": "below",
  "cards.cardShowTags": "false",
  "cards.cardShowAiBadge": "false",
  "cards.masonryMultiImageCarousel": "false",
});

export function FollowingUnifyDesktopCustomCards() {
  const bookmarkedIds = signal<readonly string[]>(["illust:900103"]);
  return (
    <View style={{ width: 1280, height: 800 }}>
      <PtiloFollowingPage
        sharedStore={store}
        viewportWidth={() => 1280}
        items={FIXTURE_ARTWORKS}
        dataSource="preset"
        nowIso="2026-12-27"
        initialShowRecommended={false}
        recommendedArtists={FIXTURE_RECOMMENDED}
        bookmarkedIds={bookmarkedIds}
        onToggleBookmark={(id) =>
          bookmarkedIds.update((prev) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
          )
        }
      />
    </View>
  );
}

mount(FollowingUnifyDesktopCustomCards);
