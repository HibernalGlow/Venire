import { colorScheme, keymap, mount, setColorScheme, signal, token, View } from "nsh";
import {
  getDetailScheme, MeTinyBadge, PtiloShaftRankBadge,
  PtiloMiniBadgePill,
  PtiloSearchHeaderTogglePill,
  PtiloSearchMiniDockPill,
} from "../../../packages/venire-ui/src";

// Exercise the history toolbar's grouping and timeline rules without opening
// a user database. Pinning here is a controlled callback fixture only.
function App() {
  setColorScheme("light");
  const badges = signal(false);
  const energy = signal(false);
  const category = signal(false);
  const timeline = signal(false);
  const pinned = signal(false);
  const count = signal(0);
  const grouped = () => category() && !timeline();
  const scheme = () => {
    const base = getDetailScheme(colorScheme() === "dark", "calm_m3e");
    if (!energy()) return {
      ...base,
      onPrimaryContainer: token("ptilo-sage-on-primary-container"),
      secondaryContainer: token("ptilo-sage-secondary-container"),
      onSecondaryContainer: token("ptilo-sage-on-secondary-container"),
    };
    return {
      ...base,
      surface: token("surface"),
      onSurface: token("foreground"),
      surfaceContainerHigh: token("surface-container-high"),
      onSurfaceVariant: token("muted-foreground"),
      secondaryContainer: token("secondary"),
      onSecondaryContainer: token("secondary-foreground"),
      primaryContainer: token("primary-container"),
      onPrimaryContainer: token("primary-container-foreground"),
    };
  };
  keymap.bind({
    t: () => setColorScheme(colorScheme() === "dark" ? "light" : "dark"),
    b: () => badges.set(!badges()),
    e: () => energy.set(!energy()),
  });
  return (
    <View style={{
      flex: 1, backgroundColor: scheme().surface, alignItems: "center", justifyContent: "center",
    }}>
      <View style={{ flexDirection: "row", columnGap: 8, alignItems: "center" }}>
        <If when={badges()} else={<>
          <PtiloSearchHeaderTogglePill
            testID="search_history_category_toggle"
            scheme={scheme}
            icon="category_outlined"
            label={() => grouped() ? "分类中" : "按分类"}
            active={grouped}
            tooltip="按词典分类"
            onTap={() => {
              if (timeline()) {
                timeline.set(false);
                category.set(true);
              } else {
                category.set(!category());
              }
            }}
          />
          <PtiloSearchHeaderTogglePill
            testID="search_history_timeline_toggle"
            scheme={scheme}
            icon="timeline_rounded"
            label={() => "时间线"}
            active={timeline}
            onTap={() => timeline.set(!timeline())}
          />
          <PtiloSearchMiniDockPill
            testID="pin"
            label={() => pinned() ? "已置顶" : "置顶当前词"}
            bg={() => scheme().primaryContainer}
            fg={() => scheme().onPrimaryContainer}
            onTap={() => {
              count.set(count() + 1);
              pinned.set(!pinned());
            }}
          />
          <PtiloMiniBadgePill testID="count" text={() => String(count())}
            bg={() => scheme().secondaryContainer} fg={() => scheme().onSecondaryContainer} />
        </>}>
          <PtiloShaftRankBadge rank={() => 1} scheme={scheme} />
          <PtiloShaftRankBadge rank={() => 2} scheme={scheme} />
          <PtiloShaftRankBadge rank={() => 3} scheme={scheme} />
          <PtiloShaftRankBadge rank={() => 4} scheme={scheme} />
          <MeTinyBadge text={"收藏 " + count()} bg={scheme().secondaryContainer} fg={scheme().onSecondaryContainer} />
        </If>
      </View>
    </View>
  );
}

mount(App);
