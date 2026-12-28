/**
 * NSH-34 / NSH-39 Multi-state Top Bar Customization Showcase (`nsh-m3@0.3.3`).
 *
 * Covers Default + 3 non-default configurations AND an interactive
 * `PtiloTopBarCustomizerPanel` wired to an in-memory `TopBarSharedStoreLike`
 * matching `workbench/src/freyaSharedStore.ts` (`navigation.topBarCustomization`
 * and `navigation.mobileBubblePlacement`).
 */

import { mount, Scroll, signal, Text, View } from "nsh";
import { VENIRE_EXPRESSIVE_SURFACES } from "../packages/venire-ui/src/tokens/venire_theme";
import { Badge, Button, Card, ThemeProvider } from "nsh-m3";
import {
  resolveChromePalette,
  type VenireThemeMode,
} from "../packages/venire-ui/src/components/chrome/chrome_tokens";
import {
  PtiloTopBar,
  type PtiloTopBarActionItem,
} from "../packages/venire-ui/src/components/chrome/PtiloTopBar";
import type { VenireSegmentOption } from "../packages/venire-ui/src/components/chrome/VenireSegmentedBar";
import {
  clearTopBarPageOverride,
  DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG,
  EMPTY_PTILO_TOP_BAR_CUSTOMIZATION,
  hasTopBarPageOverride,
  K_PTILO_MOBILE_BUBBLE_PLACEMENT_KEY,
  K_PTILO_TOP_BAR_CUSTOMIZATION_KEY,
  parseMobileBubblePlacement,
  PTILO_TOP_BAR_ACTION_IDS,
  readBubblePlacementFromStore,
  resolveTopBarZoneForPage,
  sanitizeTopBarCustomization,
  saveTopBarCustomizationToStore,
  serializeTopBarCustomization,
  withTopBarPageOverride,
  type PtiloMobileBubblePlacement,
  type PtiloTopBarCustomization,
  type PtiloTopBarZoneConfig,
  type TopBarSharedStoreLike,
} from "../packages/site-shell/src/shell/ptilo_top_bar_config";
import {
  PtiloTopBarCustomizerPanel,
  type PtiloTopBarEditorActionMeta,
} from "../packages/site-shell/src/shell/ptilo_top_bar_editor";

const SAMPLE_TABS: readonly VenireSegmentOption<string>[] = [
  { value: "recommend", label: "推荐", glyph: "sparkle", family: "blue" },
  { value: "discover", label: "发现", glyph: "apps", family: "red" },
  { value: "ranking", label: "榜单", glyph: "leaderboard", family: "yellow" },
  { value: "following", label: "动态", glyph: "sparkle", family: "cyan" },
];

const ACTION_METAS: readonly PtiloTopBarEditorActionMeta[] = [
  {
    id: PTILO_TOP_BAR_ACTION_IDS.bubble,
    label: "空间气泡",
    glyph: "apps",
    defaultPlacement: "visible",
    isSlotPlaceholder: true,
  },
  {
    id: PTILO_TOP_BAR_ACTION_IDS.uiMode,
    label: "界面模式",
    glyph: "sparkle",
    defaultPlacement: "visible",
  },
  {
    id: PTILO_TOP_BAR_ACTION_IDS.sync,
    label: "同步",
    glyph: "refresh",
    defaultPlacement: "visible",
  },
  {
    id: PTILO_TOP_BAR_ACTION_IDS.settings,
    label: "设置",
    glyph: "settings",
    defaultPlacement: "visible",
  },
  {
    id: PTILO_TOP_BAR_ACTION_IDS.search,
    label: "搜索",
    glyph: "search",
    defaultPlacement: "hidden",
  },
  {
    id: PTILO_TOP_BAR_ACTION_IDS.quickReview,
    label: "快速回顾",
    glyph: "sparkle",
    defaultPlacement: "hidden",
  },
  {
    id: PTILO_TOP_BAR_ACTION_IDS.refresh,
    label: "刷新",
    glyph: "refresh",
    defaultPlacement: "hidden",
  },
];

const TOP_BAR_ACTIONS: readonly PtiloTopBarActionItem[] = ACTION_METAS.map((m) => ({
  id: m.id,
  glyph: m.glyph,
  defaultPlacement: m.defaultPlacement,
  isSlotPlaceholder: m.isSlotPlaceholder,
  onPress: () => {},
}));

/** Non-default State 1: Split 2-row + inline search + expanded tabs + overflow open. */
export const NON_DEFAULT_SPLIT_OVERFLOW_ZONE: PtiloTopBarZoneConfig = {
  showSearchBox: true,
  mergeHeaderRows: false,
  tabDisplayMode: "expanded",
  topBarActions: [
    { id: "bubble", placement: "visible", shaped: false },
    { id: "uiMode", placement: "visible", shaped: false },
    { id: "search", placement: "visible", shaped: false },
    { id: "sync", placement: "overflow", shaped: false },
    { id: "settings", placement: "overflow", shaped: false },
    { id: "quickReview", placement: "overflow", shaped: false },
    { id: "refresh", placement: "hidden", shaped: false },
  ],
  pageActions: [],
};

/** Non-default State 2: Connected shaped run + reordered + inTopBar bubble + selectedOnly tabs. */
export const NON_DEFAULT_SHAPED_CONNECTED_ZONE: PtiloTopBarZoneConfig = {
  showSearchBox: false,
  mergeHeaderRows: true,
  tabDisplayMode: "selectedOnly",
  topBarActions: [
    { id: "bubble", placement: "visible", shaped: false },
    { id: "refresh", placement: "visible", shaped: true },
    { id: "sync", placement: "visible", shaped: true },
    { id: "settings", placement: "visible", shaped: true },
    { id: "uiMode", placement: "hidden", shaped: false },
    { id: "search", placement: "hidden", shaped: false },
    { id: "quickReview", placement: "hidden", shaped: false },
  ],
  pageActions: [],
};

/** Non-default State 3: Minimal mobile compact + hidden actions + inBottomDock bubble. */
export const NON_DEFAULT_MOBILE_MINIMAL_ZONE: PtiloTopBarZoneConfig = {
  showSearchBox: false,
  mergeHeaderRows: false,
  tabDisplayMode: "compact",
  topBarActions: [
    { id: "bubble", placement: "visible", shaped: false },
    { id: "settings", placement: "visible", shaped: false },
    { id: "uiMode", placement: "hidden", shaped: false },
    { id: "sync", placement: "hidden", shaped: false },
    { id: "search", placement: "hidden", shaped: false },
    { id: "quickReview", placement: "hidden", shaped: false },
    { id: "refresh", placement: "hidden", shaped: false },
  ],
  pageActions: [],
};

/** In-memory adapter mirroring `freyaSharedStore` persistence contract. */
function createInMemoryTopBarStore(
  initialCustom: PtiloTopBarCustomization,
  initialBubble: PtiloMobileBubblePlacement,
): TopBarSharedStoreLike & { raw: Record<string, unknown>; writeCount: () => number } {
  const raw: Record<string, unknown> = {
    [K_PTILO_TOP_BAR_CUSTOMIZATION_KEY]: serializeTopBarCustomization(initialCustom),
    [K_PTILO_MOBILE_BUBBLE_PLACEMENT_KEY]: initialBubble,
  };
  let curCustom = initialCustom;
  let writes = 0;

  return {
    raw,
    writeCount: () => writes,
    resolveTopBarCustomization: () => curCustom,
    resolveTopBarConfigForPage: (pageId) => resolveTopBarZoneForPage(curCustom, pageId),
    stringValue: (key, fallback) => {
      const v = raw[key];
      return typeof v === "string" && v.length > 0 ? v : fallback;
    },
    async setSettingValue(key, value) {
      writes += 1;
      raw[key] = value;
      if (key === K_PTILO_TOP_BAR_CUSTOMIZATION_KEY) {
        curCustom = sanitizeTopBarCustomization(value);
      }
    },
  };
}

const INITIAL_CUSTOMIZATION: PtiloTopBarCustomization = withTopBarPageOverride(
  EMPTY_PTILO_TOP_BAR_CUSTOMIZATION,
  "discover",
  NON_DEFAULT_SHAPED_CONNECTED_ZONE,
);

export default function TopBarMultiStateShowcase() {
  const isDark = signal(true);
  const themeMode = signal<VenireThemeMode>("calm_m3e");
  const savedCustom = signal<PtiloTopBarCustomization>(INITIAL_CUSTOMIZATION);
  const savedBubble = signal<PtiloMobileBubblePlacement>("inTopBar");
  const lastStatus = signal("未修改（已加载 discover 独立覆盖）");
  const selectedTab = signal("discover");
  const store = createInMemoryTopBarStore(INITIAL_CUSTOMIZATION, "inTopBar");

  const palette = () => resolveChromePalette(isDark(), themeMode());
  const surfaceCanvas = () =>
    themeMode() === "energy"
      ? palette().surface
      : isDark()
        ? VENIRE_EXPRESSIVE_SURFACES.dark.canvas
        : VENIRE_EXPRESSIVE_SURFACES.light.canvas;

  const handleSave = async (
    next: PtiloTopBarCustomization,
    nextBubble: PtiloMobileBubblePlacement,
  ) => {
    await saveTopBarCustomizationToStore(store, next, nextBubble);
    const sanitized = store.resolveTopBarCustomization();
    savedCustom.set(sanitized);
    savedBubble.set(parseMobileBubblePlacement(readBubblePlacementFromStore(store)));
    const overrideFlag = hasTopBarPageOverride(sanitized, "discover")
      ? "已覆盖"
      : "跟随默认";
    lastStatus.set(
      `已保存(${store.writeCount()}次写回) · discover:${overrideFlag} · 气泡:${nextBubble}`,
    );
  };

  const handleResetDiscover = async () => {
    const next = clearTopBarPageOverride(savedCustom(), "discover");
    await handleSave(next, savedBubble());
  };

  return (
    <ThemeProvider>
      <Scroll class="flex-1">
        <View
          accessibilityLabel="顶部功能区多态配置验收"
          class="w-full px-[16px] py-[14px]"
          style={{
            gap: 14,
            backgroundColor: surfaceCanvas(),
          }}
        >
          {/* Title & Theme Toggles */}
          <View class="w-full flex-row flex-wrap items-center justify-between" style={{ gap: 8 }}>
            <View style={{ gap: 2 }}>
              <Text
                class="text-[18px] font-bold"
                style={{ color: palette().onSurface }}
              >
                顶部功能区多态配置验收（NSH-34 / NSH-39）
              </Text>
              <Text
                testID="topbar-multistate-status"
                class="text-[12px]"
                style={{ color: palette().onSurfaceVariant }}
              >
                {lastStatus()}
              </Text>
            </View>
            <View class="flex-row flex-wrap items-center" style={{ gap: 8 }}>
              <Button
                testID="topbar-multistate-reset-discover"
                variant="tonal"
                size="small"
                label="重置 discover"
                onPress={() => {
                  void handleResetDiscover();
                }}
              />
              <Button
                testID="topbar-multistate-energy"
                variant={themeMode() === "energy" ? "filled" : "outlined"}
                size="small"
                label={themeMode() === "energy" ? "Energy 开" : "切 Energy"}
                onPress={() =>
                  themeMode.set(themeMode() === "energy" ? "calm_m3e" : "energy")
                }
              />
              <Button
                testID="topbar-multistate-theme"
                variant="outlined"
                size="small"
                label={isDark() ? "切浅色" : "切深色"}
                onPress={() => isDark.set(!isDark())}
              />
            </View>
          </View>

          {/* State A: Default */}
          <Card variant="outlined" radius={18} containerColor="surfaceContainerLow" class="w-full">
            <View class="w-full px-[12px] py-[10px]" style={{ gap: 8 }}>
              <View class="flex-row items-center" style={{ gap: 8 }}>
                <Badge inline={true} label="默认态" containerColor="secondaryContainer" contentColor="onSecondaryContainer" />
                <Text class="text-[12px] font-semibold" style={{ color: palette().onSurface }}>
                  合并单行 · 紧凑 Tab · 悬浮气泡
                </Text>
              </View>
              <PtiloTopBar
                title={() => "推荐"}
                badgeIcon={() => "sparkle"}
                badgeFamily={() => "blue"}
                isDark={isDark}
                themeMode={themeMode}
                tabs={SAMPLE_TABS}
                selectedTab={selectedTab}
                onSelectTab={(v) => selectedTab.set(v)}
                actions={TOP_BAR_ACTIONS}
                zoneConfig={() => DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG}
                bubblePlacement={() => "floatingAboveDock"}
                bubbleBadgeText={() => "+1"}
                layout={() => "desktop"}
              />
            </View>
          </Card>

          {/* State B: Non-default 1 (Split 2-row + Search + Expanded + Overflow open) */}
          <Card variant="outlined" radius={18} containerColor="surfaceContainerLow" class="w-full">
            <View class="w-full px-[12px] py-[10px]" style={{ gap: 8 }}>
              <View class="flex-row items-center" style={{ gap: 8 }}>
                <Badge inline={true} label="非默认 1" containerColor="primaryContainer" contentColor="onPrimaryContainer" />
                <Text class="text-[12px] font-semibold" style={{ color: palette().onSurface }}>
                  拆分双行 · 内联搜索 · 展开 Tab · 更多菜单展开
                </Text>
              </View>
              <PtiloTopBar
                title={() => "搜索"}
                badgeIcon={() => "search"}
                badgeFamily={() => "yellow"}
                isDark={isDark}
                themeMode={themeMode}
                tabs={SAMPLE_TABS}
                selectedTab={() => "discover"}
                onSelectTab={(v) => selectedTab.set(v)}
                actions={TOP_BAR_ACTIONS}
                zoneConfig={() => NON_DEFAULT_SPLIT_OVERFLOW_ZONE}
                bubblePlacement={() => "inTopBar"}
                bubbleBadgeText={() => "+2"}
                overflowOpen={() => true}
                layout={() => "desktop"}
              />
            </View>
          </Card>

          {/* State C: Non-default 2 (Shaped Connected Run + Reordered + selectedOnly + discover override) */}
          <Card variant="outlined" radius={18} containerColor="surfaceContainerLow" class="w-full">
            <View class="w-full px-[12px] py-[10px]" style={{ gap: 8 }}>
              <View class="flex-row items-center" style={{ gap: 8 }}>
                <Badge inline={true} label="非默认 2" containerColor="tertiaryContainer" contentColor="onTertiaryContainer" />
                <Text class="text-[12px] font-semibold" style={{ color: palette().onSurface }}>
                  逐项 shaped 连接组 · 重排 · 顶栏气泡 · 仅选中展开 Tab
                </Text>
              </View>
              <PtiloTopBar
                title={() => "发现"}
                badgeIcon={() => "apps"}
                badgeFamily={() => "red"}
                isDark={isDark}
                themeMode={themeMode}
                tabs={SAMPLE_TABS}
                selectedTab={() => "ranking"}
                onSelectTab={(v) => selectedTab.set(v)}
                actions={TOP_BAR_ACTIONS}
                zoneConfig={() => NON_DEFAULT_SHAPED_CONNECTED_ZONE}
                bubblePlacement={() => "inTopBar"}
                bubbleBadgeText={() => "+3"}
                layout={() => "desktop"}
              />
            </View>
          </Card>

          {/* State D: Non-default 3 (Mobile minimal + hidden actions + inBottomDock bubble) */}
          <Card variant="outlined" radius={18} containerColor="surfaceContainerLow" class="w-full">
            <View class="w-full px-[12px] py-[10px]" style={{ gap: 8 }}>
              <View class="flex-row items-center" style={{ gap: 8 }}>
                <Badge inline={true} label="非默认 3" containerColor="errorContainer" contentColor="onErrorContainer" />
                <Text class="text-[12px] font-semibold" style={{ color: palette().onSurface }}>
                  移动端精简 · 隐藏多动作 · 底栏气泡摆位
                </Text>
              </View>
              <View style={{ width: 390 }}>
                <PtiloTopBar
                  title={() => "榜单"}
                  badgeIcon={() => "leaderboard"}
                  badgeFamily={() => "yellow"}
                  isDark={isDark}
                  themeMode={themeMode}
                  tabs={SAMPLE_TABS}
                  selectedTab={() => "recommend"}
                  onSelectTab={(v) => selectedTab.set(v)}
                  actions={TOP_BAR_ACTIONS}
                  zoneConfig={() => NON_DEFAULT_MOBILE_MINIMAL_ZONE}
                  bubblePlacement={() => "inBottomDock"}
                  bubbleBadgeText={() => "+1"}
                  layout={() => "mobile"}
                />
              </View>
            </View>
          </Card>

          {/* Live Editor Panel with Draft Preview -> Reset -> Save Persistence */}
          <PtiloTopBarCustomizerPanel
            pageId="discover"
            initialScope="currentPage"
            initialSection="layout"
            customization={savedCustom}
            bubblePlacement={savedBubble}
            topBarActionMetas={ACTION_METAS}
            sampleTabs={SAMPLE_TABS}
            isDark={isDark}
            themeMode={themeMode}
            onDraftChange={(_draft, nextBubble) => {
              lastStatus.set(`草稿预览中 · 气泡:${nextBubble}`);
            }}
            onSave={handleSave}
          />
        </View>
      </Scroll>
    </ThemeProvider>
  );
}

mount(TopBarMultiStateShowcase);
