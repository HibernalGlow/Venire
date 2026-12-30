import { mount, signal, View } from "nsh";
import { PtiloFollowingPage } from "../../../workbench/pages/PtiloFollowingPage";
import { createFixtureStore, FIXTURE_ARTWORKS } from "./fixtures";

const { store } = createFixtureStore();

export function FollowingUnifyMobile() {
  const bookmarkedIds = signal<readonly string[]>(["illust:900103"]);
  return (
    <View style={{ width: 390, height: 806 }}>
      <PtiloFollowingPage
        sharedStore={store}
        viewportWidth={() => 390}
        items={FIXTURE_ARTWORKS}
        dataSource="preset"
        nowIso="2026-12-27"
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

mount(FollowingUnifyMobile);
