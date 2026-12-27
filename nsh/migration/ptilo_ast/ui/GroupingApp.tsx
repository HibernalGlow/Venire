import { colorScheme, keymap, mount, setColorScheme, signal, Text, token, View } from "nsh";
import {
  getDetailScheme,
  PtiloSearchCategoryGroupedWrap,
  PtiloSearchHeaderTogglePill,
  PtiloSearchTimelineView,
  type PtiloSearchCategoryGroup,
  type PtiloSearchTimelineBucket,
} from "../../../packages/venire-ui/src";

interface DemoTerm {
  readonly id: string;
  readonly label: string;
  readonly ts: number;
}

const FIXED_NOW = new Date(2026, 11, 27, 20, 0, 0);

const DEMO_GROUPS: readonly PtiloSearchCategoryGroup<DemoTerm>[] = [
  {
    token: "character",
    items: [{ id: "c1", label: "白面鸮", ts: new Date(2026, 11, 27, 19, 35, 0).getTime() }],
  },
  {
    token: "anime",
    items: [
      { id: "a1", label: "魔卡少女樱", ts: new Date(2026, 11, 26, 14, 20, 0).getTime() },
      { id: "a2", label: "葬送的芙莉莲", ts: new Date(2026, 11, 26, 10, 5, 0).getTime() },
    ],
  },
  {
    token: null,
    items: [{ id: "u1", label: "雨夜电车", ts: new Date(2025, 11, 10, 8, 0, 0).getTime() }],
  },
];

const DEMO_BUCKETS: readonly PtiloSearchTimelineBucket<DemoTerm>[] = [
  { key: "today", label: "今天", items: [DEMO_GROUPS[0].items[0]] },
  { key: "yesterday", label: "昨天", items: DEMO_GROUPS[1].items },
  { key: "earlier", label: "更早", items: DEMO_GROUPS[2].items },
];

function GroupingApp() {
  setColorScheme("light");
  const energy = signal(false);
  const mode = signal<"category" | "timeline">("category");
  const scheme = () => {
    const base = getDetailScheme(colorScheme() === "dark", "calm_m3e");
    if (!energy()) {
      return {
        ...base,
        onPrimaryContainer: token("ptilo-sage-on-primary-container"),
        secondaryContainer: token("ptilo-sage-secondary-container"),
        onSecondaryContainer: token("ptilo-sage-on-secondary-container"),
      };
    }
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
    e: () => energy.set(!energy()),
  });

  return (
    <View style={{ flex: 1, backgroundColor: scheme().surface, padding: 12, gap: 10 }}>
      <View style={{ flexDirection: "row", columnGap: 8, alignItems: "center" }}>
        <PtiloSearchHeaderTogglePill
          testID="mode-category"
          scheme={scheme}
          icon="category_outlined"
          label={() => (mode() === "category" ? "分类中" : "按分类")}
          active={() => mode() === "category"}
          onTap={() => mode.set("category")}
        />
        <PtiloSearchHeaderTogglePill
          testID="mode-timeline"
          scheme={scheme}
          icon="timeline_rounded"
          label={() => "时间线"}
          active={() => mode() === "timeline"}
          onTap={() => mode.set("timeline")}
        />
      </View>

      <If when={mode() === "category"}>
        <PtiloSearchCategoryGroupedWrap
          testID="category-wrap"
          groups={() => DEMO_GROUPS}
          scheme={scheme}
          itemKey={(item) => item.id}
          itemBuilder={(item) => (
            <View
              testID={"cat-item-" + item.id}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 4,
                borderRadius: 999,
                backgroundColor: scheme().surfaceContainerHigh,
              }}
            >
              <Text style={{ fontSize: 12, color: scheme().onSurface }}>{item.label}</Text>
            </View>
          )}
        />
      </If>

      <If when={mode() === "timeline"}>
        <PtiloSearchTimelineView
          testID="timeline-view"
          buckets={() => DEMO_BUCKETS}
          scheme={scheme}
          timestampOf={(item) => item.ts}
          now={() => FIXED_NOW}
          itemKey={(item) => item.id}
          itemBuilder={(item, timeLabel) => (
            <View
              testID={"tl-item-" + item.id}
              style={{
                flexDirection: "row",
                columnGap: 5,
                paddingHorizontal: 10,
                paddingVertical: 4,
                borderRadius: 999,
                backgroundColor: scheme().surfaceContainerHigh,
              }}
            >
              <Text style={{ fontSize: 12, color: scheme().onSurface }}>{item.label}</Text>
              <Text style={{ fontSize: 11, color: scheme().onSurfaceVariant }}>{timeLabel}</Text>
            </View>
          )}
        />
      </If>
    </View>
  );
}

mount(GroupingApp);
