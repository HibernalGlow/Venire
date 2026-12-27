import { mount, signal, Text, View } from "nsh";
import {
  PtiloTopBar,
  type PtiloTopBarActionItem,
} from "../../../packages/venire-ui/src/components/chrome/PtiloTopBar";
import type { VenireSegmentOption } from "../../../packages/venire-ui/src/components/chrome/VenireSegmentedBar";
import {
  DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG,
  EMPTY_PTILO_TOP_BAR_CUSTOMIZATION,
  K_PTILO_MOBILE_BUBBLE_PLACEMENT_KEY,
  K_PTILO_TOP_BAR_CUSTOMIZATION_KEY,
  parseMobileBubblePlacement,
  resolveTopBarZoneForPage,
  saveTopBarCustomizationToStore,
  type PtiloMobileBubblePlacement,
  type PtiloTopBarCustomization,
  type TopBarSharedStoreLike,
} from "../../../packages/site-shell/src/shell/ptilo_top_bar_config";
import {
  PtiloTopBarCustomizerPanel,
  type PtiloTopBarEditorActionMeta,
} from "../../../packages/site-shell/src/shell/ptilo_top_bar_editor";

const SAMPLE_TABS: readonly VenireSegmentOption<string>[] = [
  { value: "recommend", label: "推荐", glyph: "sparkle", family: "blue" },
  { value: "discover", label: "发现", glyph: "apps", family: "red" },
  { value: "ranking", label: "榜单", glyph: "leaderboard", family: "yellow" },
];

const ACTION_METAS: readonly PtiloTopBarEditorActionMeta[] = [
  {
    id: "bubble",
    label: "工作区气泡",
    glyph: "apps",
    defaultPlacement: "visible",
    isSlotPlaceholder: true,
  },
  { id: "uiMode", label: "切换模式", glyph: "apps", defaultPlacement: "visible" },
  { id: "sync", label: "同步", glyph: "refresh", defaultPlacement: "visible" },
  { id: "settings", label: "设置", glyph: "settings", defaultPlacement: "visible" },
  { id: "search", label: "搜索", glyph: "search", defaultPlacement: "hidden" },
  { id: "quickReview", label: "回顾", glyph: "play", defaultPlacement: "hidden" },
  { id: "refresh", label: "刷新", glyph: "refresh", defaultPlacement: "hidden" },
];

/**
 * Lightweight in-memory implementation matching `FreyaSharedStore`'s
 * `TopBarSharedStoreLike` contract so the standalone harness tests full
 * hydrate -> edit -> save -> re-hydrate round-trip without native FFI.
 */
function createHarnessSharedStore(initial: Record<string, unknown> = {}) {
  const backing: Record<string, unknown> = { ...initial };
  let current: PtiloTopBarCustomization = EMPTY_PTILO_TOP_BAR_CUSTOMIZATION;

  const store: TopBarSharedStoreLike = {
    resolveTopBarCustomization: () => current,
    resolveTopBarConfigForPage: (pageId) => resolveTopBarZoneForPage(current, pageId),
    stringValue: (key, fallback) => {
      const val = backing[key];
      return typeof val === "string" && val.length > 0 ? val : fallback;
    },
    async setSettingValue(key, value) {
      backing[key] = value;
      if (key === K_PTILO_TOP_BAR_CUSTOMIZATION_KEY && value && typeof value === "object") {
        const rec = value as Record<string, unknown>;
        current = {
          defaultConfig: (rec.default as typeof current.defaultConfig) ?? DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG,
          pageOverrides: (rec.pages as typeof current.pageOverrides) ?? {},
        };
      }
    },
  };

  return { store, backing };
}

export default function App() {
  const { store } = createHarnessSharedStore({
    [K_PTILO_MOBILE_BUBBLE_PLACEMENT_KEY]: "inTopBar",
  });
  const customization = signal<PtiloTopBarCustomization>({
    defaultConfig: {
      ...DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG,
      tabDisplayMode: "expanded",
    },
    pageOverrides: {},
  });
  const bubblePlacement = signal<PtiloMobileBubblePlacement>("inTopBar");
  const selectedTab = signal<string>("recommend");
  const overflowOpen = signal<boolean>(false);
  const isMobile = signal<boolean>(false);
  const isDark = signal<boolean>(true);
  const lastSavedText = signal<string>("未保存");

  const activeActions = (): PtiloTopBarActionItem[] =>
    ACTION_METAS.map((m) => ({
      id: m.id,
      label: isMobile() ? undefined : m.label,
      glyph: m.glyph,
      defaultPlacement: m.defaultPlacement,
      isSlotPlaceholder: m.isSlotPlaceholder,
      onPress: () => {},
    }));

  const currentZone = () =>
    resolveTopBarZoneForPage(customization(), "recommend");

  return (
    <View
      class="w-full h-full p-[16px]"
      style={{ backgroundColor: "#11140E", gap: 12 }}
    >
      {/* Live PtiloTopBar Header under test */}
      <View
        class="w-full"
        style={{
          borderRadius: 16,
          overflow: "hidden",
          borderWidth: 1,
          borderColor: "#44483E",
        }}
      >
        <PtiloTopBar
          title={() => "推荐"}
          badgeIcon={() => "sparkle"}
          badgeFamily={() => "blue"}
          isDark={isDark}
          themeMode={() => "calm_m3e"}
          tabs={SAMPLE_TABS}
          selectedTab={selectedTab}
          onSelectTab={(v) => selectedTab.set(v)}
          actions={activeActions()}
          zoneConfig={currentZone}
          layout={() => (isMobile() ? "mobile" : "desktop")}
          bubblePlacement={bubblePlacement}
          bubbleBadgeText={() => "+1"}
          overflowOpen={overflowOpen}
          onToggleOverflow={() => overflowOpen.set(!overflowOpen())}
        />
      </View>

      {/* Mode toggle row for harness inspection */}
      <View class="flex-row items-center justify-between px-[4px]">
        <View class="flex-row items-center" style={{ gap: 8 }}>
          <View
            testID="topcustom-layout-desktop"
            role="button"
            accessibilityLabel="切换桌面布局"
            onPress={() => isMobile.set(false)}
            class="px-[10px] py-[5px]"
            style={{
              borderRadius: 999,
              backgroundColor: !isMobile() ? "#414B35" : "#282B24",
            }}
          >
            <Text class="text-[11px] font-semibold" style={{ color: "#E2E3D8" }}>
              桌面布局
            </Text>
          </View>
          <View
            testID="topcustom-layout-mobile"
            role="button"
            accessibilityLabel="切换移动布局"
            onPress={() => isMobile.set(true)}
            class="px-[10px] py-[5px]"
            style={{
              borderRadius: 999,
              backgroundColor: isMobile() ? "#414B35" : "#282B24",
            }}
          >
            <Text class="text-[11px] font-semibold" style={{ color: "#E2E3D8" }}>
              移动布局
            </Text>
          </View>
        </View>
        <Text class="text-[11px]" style={{ color: "#C4C8BA" }}>
          {lastSavedText()}
        </Text>
      </View>

      {/* Live Customizer Panel */}
      <PtiloTopBarCustomizerPanel
        pageId="recommend"
        customization={customization}
        bubblePlacement={bubblePlacement}
        topBarActionMetas={ACTION_METAS}
        sampleTabs={SAMPLE_TABS}
        isDark={isDark}
        themeMode={() => "calm_m3e"}
        previewLayout={() => (isMobile() ? "mobile" : "desktop")}
        onDraftChange={(next, bubble) => {
          customization.set(next);
          bubblePlacement.set(bubble);
        }}
        onSave={async (next, bubble) => {
          customization.set(next);
          bubblePlacement.set(parseMobileBubblePlacement(bubble));
          await saveTopBarCustomizationToStore(store, next, bubble);
          lastSavedText.set("已写回共享配置");
        }}
      />
    </View>
  );
}

mount(App);
