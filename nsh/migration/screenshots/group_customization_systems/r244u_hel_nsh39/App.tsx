import { Canvas, mount, signal, Text, View } from "nsh";
import {
  drawChromeGlyph,
  resolveChromePalette,
  type ChromeGlyphName,
} from "../../../../packages/venire-ui/src/components/chrome/chrome_tokens";
import {
  DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG,
  EMPTY_PTILO_TOP_BAR_CUSTOMIZATION,
  K_PTILO_MOBILE_BUBBLE_PLACEMENT_KEY,
  K_PTILO_TOP_BAR_CUSTOMIZATION_KEY,
  normalizeTopBarRules,
  PTILO_MOBILE_BUBBLE_PLACEMENT_LABELS,
  PTILO_TOP_BAR_TAB_MODE_LABELS,
  resolveTopBarZoneForPage,
  saveTopBarCustomizationToStore,
  withTopBarDefault,
  type PtiloMobileBubblePlacement,
  type PtiloTopBarCustomization,
  type PtiloTopBarTabMode,
  type PtiloTopBarZoneConfig,
  type TopBarSharedStoreLike,
} from "../../../../packages/site-shell/src/shell/ptilo_top_bar_config";
import {
  PtiloTopBarShapeToggleStrip,
  type PtiloTopBarEditorActionMeta,
} from "../../../../packages/site-shell/src/shell/ptilo_top_bar_editor";

const TOP_BAR_ACTION_METAS: readonly PtiloTopBarEditorActionMeta[] = [
  {
    id: "bubble",
    label: "工作区气泡",
    glyph: "apps",
    defaultPlacement: "visible",
    isSlotPlaceholder: true,
  },
  { id: "sync", label: "云同步", glyph: "refresh", defaultPlacement: "visible" },
  { id: "settings", label: "设置", glyph: "settings", defaultPlacement: "visible" },
  { id: "search", label: "搜索", glyph: "search", defaultPlacement: "hidden" },
  { id: "quickReview", label: "快速回顾", glyph: "play", defaultPlacement: "hidden" },
  { id: "refresh", label: "刷新", glyph: "refresh", defaultPlacement: "hidden" },
];

const PREVIEW_TABS: readonly { readonly id: string; readonly label: string; readonly glyph: ChromeGlyphName }[] = [
  { id: "recommend", label: "推荐", glyph: "sparkle" },
  { id: "tags", label: "标签", glyph: "layers" },
  { id: "following", label: "动态", glyph: "list" },
];

const PREVIEW_PAGE_ACTIONS: readonly { readonly id: string; readonly glyph: ChromeGlyphName }[] = [
  { id: "layout", glyph: "list" },
  { id: "quickReview", glyph: "play" },
  { id: "r18", glyph: "apps" },
  { id: "refresh", glyph: "refresh" },
  { id: "more", glyph: "more" },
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
          defaultConfig: (rec.default as PtiloTopBarZoneConfig) ?? DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG,
          pageOverrides: (rec.pages as Record<string, PtiloTopBarZoneConfig>) ?? {},
        };
      }
    },
  };

  return { store, backing };
}

function ConnectedMiniGroup<T extends string>(props: {
  readonly items: readonly { readonly value: T; readonly label: string }[];
  readonly selected: () => T;
  readonly onSelect: (value: T) => void;
  readonly testIdPrefix: string;
}) {
  const count = props.items.length;
  const height = 30;
  const outer = height / 2;
  const inner = 6;

  return (
    <View class="flex-row items-center" style={{ gap: 2 }}>
      {props.items.map((item, idx) => {
        const isSel = () => props.selected() === item.value;
        const leftR = () => (isSel() || idx === 0 ? outer : inner);
        const rightR = () => (isSel() || idx === count - 1 ? outer : inner);
        return (
          <View
            testID={`${props.testIdPrefix}-${item.value}`}
            role="button"
            accessibilityLabel={item.label}
            onPress={() => props.onSelect(item.value)}
            class="items-center justify-center px-[12px]"
            style={{
              height,
              borderTopLeftRadius: leftR(),
              borderBottomLeftRadius: leftR(),
              borderTopRightRadius: rightR(),
              borderBottomRightRadius: rightR(),
              backgroundColor: isSel() ? "#414B35" : "#282B24",
            }}
          >
            <Text
              class="text-[12px] font-semibold"
              style={{ color: isSel() ? "#DDEAC9" : "#E2E3D8" }}
            >
              {item.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

function ConnectedIconButtonGroup(props: {
  readonly items: readonly { readonly id: string; readonly glyph: ChromeGlyphName; readonly selected?: boolean }[];
  readonly size: number;
}) {
  const count = props.items.length;
  const outer = props.size / 2;
  const inner = 8;

  return (
    <View class="flex-row items-center" style={{ gap: 2 }}>
      {props.items.map((item, idx) => {
        const isSel = Boolean(item.selected);
        const leftR = isSel || idx === 0 ? outer : inner;
        const rightR = isSel || idx === count - 1 ? outer : inner;
        return (
          <View
            class="items-center justify-center"
            style={{
              width: props.size,
              height: props.size,
              borderTopLeftRadius: leftR,
              borderBottomLeftRadius: leftR,
              borderTopRightRadius: rightR,
              borderBottomRightRadius: rightR,
              backgroundColor: isSel ? "#414B35" : "#282B24",
            }}
          >
            <Canvas
              style={{ width: 17, height: 17 }}
              draw={(cx, sz) => {
                drawChromeGlyph(
                  cx,
                  item.glyph,
                  sz.width / 2,
                  sz.height / 2,
                  17,
                  isSel ? "#DDEAC9" : "#C4C8BA",
                  isSel,
                );
              }}
            />
          </View>
        );
      })}
    </View>
  );
}

export default function App() {
  const { store } = createHarnessSharedStore({
    [K_PTILO_MOBILE_BUBBLE_PLACEMENT_KEY]: "floatingAboveDock",
  });
  const customization = signal<PtiloTopBarCustomization>({
    defaultConfig: {
      ...DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG,
      showSearchBox: false,
      mergeHeaderRows: true,
      tabDisplayMode: "compact",
      topBarActions: DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG.topBarActions.filter(
        (r) => r.id !== "uiMode",
      ),
    },
    pageOverrides: {},
  });
  const bubblePlacement = signal<PtiloMobileBubblePlacement>("floatingAboveDock");
  const selectedTab = signal<string>("recommend");
  const isMobile = signal<boolean>(false);
  const isDark = signal<boolean>(true);
  const lastSavedText = signal<string>("");

  const palette = () => resolveChromePalette(isDark(), "calm_m3e");
  const defaultCfg = () => customization().defaultConfig;

  const updateDefault = async (
    transform: (cur: PtiloTopBarZoneConfig) => PtiloTopBarZoneConfig,
  ) => {
    const next = withTopBarDefault(customization(), transform(defaultCfg()));
    customization.set(next);
    await saveTopBarCustomizationToStore(store, next, bubblePlacement());
    lastSavedText.set("已写回共享配置");
  };

  const setBubble = async (next: PtiloMobileBubblePlacement) => {
    bubblePlacement.set(next);
    await saveTopBarCustomizationToStore(store, customization(), next);
    lastSavedText.set("已写回共享配置");
  };

  const normalizedTopRules = () =>
    normalizeTopBarRules(
      defaultCfg().topBarActions,
      TOP_BAR_ACTION_METAS.map((m) => ({
        id: m.id,
        defaultPlacement: m.defaultPlacement,
        isSlotPlaceholder: m.isSlotPlaceholder,
      })),
    );

  const visibleTopActionIcons = () => {
    const byId = new Map(TOP_BAR_ACTION_METAS.map((m) => [m.id, m]));
    return normalizedTopRules()
      .filter((r) => r.placement === "visible" && r.id !== "bubble" && byId.has(r.id))
      .map((r) => {
        const m = byId.get(r.id)!;
        return { id: m.id, glyph: m.glyph };
      });
  };

  const resetAll = async () => {
    const next = withTopBarDefault(customization(), {
      ...DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG,
      showSearchBox: false,
      mergeHeaderRows: true,
      tabDisplayMode: "compact",
      topBarActions: DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG.topBarActions.filter(
        (r) => r.id !== "uiMode",
      ),
    });
    customization.set(next);
    bubblePlacement.set("floatingAboveDock");
    await saveTopBarCustomizationToStore(store, next, "floatingAboveDock");
    lastSavedText.set("已恢复默认");
  };

  const tabModeItems: readonly { readonly value: PtiloTopBarTabMode; readonly label: string }[] = [
    { value: "expanded", label: PTILO_TOP_BAR_TAB_MODE_LABELS.expanded },
    { value: "compact", label: PTILO_TOP_BAR_TAB_MODE_LABELS.compact },
    { value: "selectedOnly", label: PTILO_TOP_BAR_TAB_MODE_LABELS.selectedOnly },
  ];

  const bubbleModeItems: readonly { readonly value: PtiloMobileBubblePlacement; readonly label: string }[] = [
    { value: "inTopBar", label: PTILO_MOBILE_BUBBLE_PLACEMENT_LABELS.inTopBar },
    { value: "inBottomDock", label: PTILO_MOBILE_BUBBLE_PLACEMENT_LABELS.inBottomDock },
    { value: "floatingAboveDock", label: PTILO_MOBILE_BUBBLE_PLACEMENT_LABELS.floatingAboveDock },
  ];

  return (
    <View
      class="w-full h-full"
      style={{ backgroundColor: "#0C0F09" }}
    >
      {/* Hidden layout mode switch button for test automation */}
      <View
        class="w-full flex-row items-center justify-between px-[16px]"
        style={{ height: 56, backgroundColor: "#0C0F09" }}
      >
        <View testID="topcustom-title" role="button" accessibilityLabel="虚拟顶部功能区标题" onPress={() => isMobile.set(!isMobile())} style={{ flexShrink: 1 }}>
          <Text
            class="text-[22px] font-medium"
            style={{ color: palette().onSurface }}
          >
            {isMobile() ? "虚拟顶部功..." : "虚拟顶部功能区（全局默认）"}
          </Text>
        </View>
        <View
          testID="topcustom-reset"
          role="button"
          accessibilityLabel="恢复默认"
          onPress={resetAll}
          class="flex-row items-center px-[8px] py-[6px]"
          style={{ gap: 6 }}
        >
          <Canvas
            style={{ width: 16, height: 16 }}
            draw={(cx, sz) => {
              drawChromeGlyph(cx, "refresh", sz.width / 2, sz.height / 2, 16, "#ACD28B", false);
            }}
          />
          <Text class="text-[13px] font-semibold" style={{ color: "#ACD28B" }}>
            恢复默认
          </Text>
        </View>
      </View>

      {/* Main Content Column (maxWidth 820px on desktop, full-width on mobile) */}
      <View class="w-full items-center" style={{ paddingTop: isMobile() ? 0 : 8 }}>
        <View
          class="w-full px-[16px]"
          style={{
            maxWidth: isMobile() ? 586 : 820,
            gap: 0,
          }}
        >
          {/* 1. Virtual Top Bar Live Preview Card */}
          <View
            class="w-full px-[16px] pt-[12px]"
            style={{
              paddingBottom: isMobile() ? 24 : 14,
              borderRadius: 24,
              backgroundColor: "#11140E",
              borderWidth: 1,
              borderColor: "#282B24",
              gap: isMobile() ? 16 : 12,
            }}
          >
            {/* Eyebrow */}
            <View class="flex-row items-center" style={{ gap: 6 }}>
              <Canvas
                style={{ width: 14, height: 14 }}
                draw={(cx, sz) => {
                  drawChromeGlyph(cx, "apps", sz.width / 2, sz.height / 2, 14, "#ACD28B", false);
                }}
              />
              <Text class="text-[12px] font-bold" style={{ color: "#ACD28B" }}>
                虚拟顶部功能区 · 实时交互预览
              </Text>
            </View>

            {/* Brand Top Bar Row */}
            <View class="w-full flex-row items-center justify-between">
              <View class="flex-row items-center" style={{ gap: 8 }}>
                <Canvas
                  style={{ width: 28, height: 28 }}
                  draw={(cx, sz) => {
                    cx.beginPath();
                    cx.arc(sz.width / 2, sz.height / 2, 13, 0, Math.PI * 2);
                    cx.fillStyle = "#5F7D43";
                    cx.fill();
                    cx.beginPath();
                    cx.arc(sz.width / 2, sz.height / 2, 6, 0, Math.PI * 2);
                    cx.fillStyle = "#D4E8B8";
                    cx.fill();
                  }}
                />
                <Text class="text-[15px] font-bold" style={{ color: palette().onSurface }}>
                  Ptilo
                </Text>
              </View>

              <View class="flex-row items-center" style={{ gap: 6 }}>
                <View
                  class="flex-row items-center px-[10px]"
                  style={{
                    height: 38,
                    borderRadius: 19,
                    backgroundColor:
                      bubblePlacement() === "inTopBar" ? "#414B35" : "#1B1E17",
                    borderWidth: 1,
                    borderColor:
                      bubblePlacement() === "inTopBar" ? "#6E9448" : "#3A3E35",
                    gap: 5,
                  }}
                >
                  <Canvas
                    style={{ width: 14, height: 14 }}
                    draw={(cx, sz) => {
                      drawChromeGlyph(
                        cx,
                        "apps",
                        sz.width / 2,
                        sz.height / 2,
                        14,
                        bubblePlacement() === "inTopBar" ? "#DDEAC9" : "#C4C8BA",
                        true,
                      );
                    }}
                  />
                  <Text
                    class="text-[12px] font-bold"
                    style={{
                      color:
                        bubblePlacement() === "inTopBar" ? "#DDEAC9" : "#C4C8BA",
                    }}
                  >
                    {bubblePlacement() === "inTopBar" ? "气泡 · 2" : "气泡虚位"}
                  </Text>
                </View>

                <ConnectedIconButtonGroup
                  items={visibleTopActionIcons()}
                  size={38}
                />
              </View>
            </View>

            {/* Control Row: Compact 3-tab group + Page action buttons */}
            <View class="w-full flex-row items-center justify-between">
              <View class="flex-row items-center" style={{ gap: 2 }}>
                {PREVIEW_TABS.map((t, idx) => {
                  const isSel = () => selectedTab() === t.id;
                  const szBtn = () => (isMobile() ? 26 : 38);
                  const glyphSz = () => (isMobile() ? 13 : 17);
                  const outer = () => szBtn() / 2;
                  const inner = () => (isMobile() ? 6 : 8);
                  const leftR = () => (isSel() || idx === 0 ? outer() : inner());
                  const rightR = () => (isSel() || idx === PREVIEW_TABS.length - 1 ? outer() : inner());
                  return (
                    <View
                      role="button"
                      accessibilityLabel={t.label}
                      onPress={() => selectedTab.set(t.id)}
                      class="items-center justify-center"
                      style={{
                        width: szBtn(),
                        height: szBtn(),
                        borderTopLeftRadius: leftR(),
                        borderBottomLeftRadius: leftR(),
                        borderTopRightRadius: rightR(),
                        borderBottomRightRadius: rightR(),
                        backgroundColor: isSel() ? "#414B35" : "#282B24",
                      }}
                    >
                      <Canvas
                        style={{ width: glyphSz(), height: glyphSz() }}
                        draw={(cx, sz) => {
                          drawChromeGlyph(
                            cx,
                            t.glyph,
                            sz.width / 2,
                            sz.height / 2,
                            glyphSz(),
                            isSel() ? "#DDEAC9" : "#C4C8BA",
                            isSel(),
                          );
                        }}
                      />
                    </View>
                  );
                })}
              </View>

              <ConnectedIconButtonGroup
                items={PREVIEW_PAGE_ACTIONS}
                size={isMobile() ? 26 : 38}
              />
            </View>
          </View>

          {/* 2. Section Header: 默认布局与形态 */}
          <View class="px-[4px]" style={{ marginTop: isMobile() ? 18 : 16, gap: 4 }}>
            <Text class="text-[14px] font-bold" style={{ color: "#ACD28B" }}>
              默认布局与形态
            </Text>
            <Text class="text-[11px]" style={{ color: "#C4C8BA" }}>
              所有未单独覆盖的页面都会即时继承这里的设置
            </Text>
          </View>

          {/* 3. Layout & Mode Card */}
          <View
            class="w-full px-[16px]"
            style={{
              paddingTop: isMobile() ? 12 : 10,
              paddingBottom: isMobile() ? 14 : 11,
              marginTop: 10,
              borderRadius: 20,
              backgroundColor: "#1E211A",
              gap: isMobile() ? 13 : 9,
            }}
          >
            {/* Compact Toggle Tags */}
            <View class="flex-row flex-wrap items-center" style={{ gap: 8 }}>
              <View
                testID="topcustom-toggle-search"
                role="button"
                accessibilityLabel="顶栏嵌入搜索框"
                onPress={() =>
                  updateDefault((c) => ({ ...c, showSearchBox: !c.showSearchBox }))
                }
                class="flex-row items-center px-[10px] py-[7px]"
                style={{
                  borderRadius: 12,
                  backgroundColor: defaultCfg().showSearchBox ? "#3B4D29" : "#282B24",
                  borderWidth: 1,
                  borderColor: defaultCfg().showSearchBox ? "#6E9448" : "#44483E",
                  gap: 6,
                }}
              >
                <Canvas
                  style={{ width: 14, height: 14 }}
                  draw={(cx, sz) => {
                    drawChromeGlyph(
                      cx,
                      "search",
                      sz.width / 2,
                      sz.height / 2,
                      14,
                      defaultCfg().showSearchBox ? "#DDEAC9" : "#C4C8BA",
                      false,
                    );
                  }}
                />
                <Text
                  class="text-[12px] font-semibold"
                  style={{ color: defaultCfg().showSearchBox ? "#DDEAC9" : "#C4C8BA" }}
                >
                  {defaultCfg().showSearchBox ? "顶栏嵌入搜索框 ✓" : "顶栏嵌入搜索框"}
                </Text>
              </View>

              <View
                testID="topcustom-toggle-merge"
                role="button"
                accessibilityLabel="合并为单行"
                onPress={() =>
                  updateDefault((c) => ({ ...c, mergeHeaderRows: !c.mergeHeaderRows }))
                }
                class="flex-row items-center px-[10px] py-[7px]"
                style={{
                  borderRadius: 12,
                  backgroundColor: defaultCfg().mergeHeaderRows ? "#3B4D29" : "#282B24",
                  borderWidth: 1,
                  borderColor: defaultCfg().mergeHeaderRows ? "#6E9448" : "#44483E",
                  gap: 6,
                }}
              >
                <Canvas
                  style={{ width: 14, height: 14 }}
                  draw={(cx, sz) => {
                    drawChromeGlyph(
                      cx,
                      "list",
                      sz.width / 2,
                      sz.height / 2,
                      14,
                      defaultCfg().mergeHeaderRows ? "#DDEAC9" : "#C4C8BA",
                      false,
                    );
                  }}
                />
                <Text
                  class="text-[12px] font-semibold"
                  style={{ color: defaultCfg().mergeHeaderRows ? "#DDEAC9" : "#C4C8BA" }}
                >
                  {defaultCfg().mergeHeaderRows ? "合并为单行 ✓" : "合并为单行"}
                </Text>
              </View>
            </View>

            {/* Tab 样式 Row (wraps to 2 rows at narrow mobile width matching Flutter) */}
            {isMobile() ? (
              <View class="w-full" style={{ gap: 8 }}>
                <Text class="text-[14px] font-semibold" style={{ color: palette().onSurface }}>
                  Tab 样式
                </Text>
                <View class="w-full flex-row justify-end">
                  <ConnectedMiniGroup
                    items={tabModeItems}
                    selected={() => defaultCfg().tabDisplayMode}
                    onSelect={(m) => updateDefault((c) => ({ ...c, tabDisplayMode: m }))}
                    testIdPrefix="topcustom-tabmode"
                  />
                </View>
              </View>
            ) : (
              <View class="w-full flex-row items-center justify-between">
                <Text class="text-[14px] font-semibold" style={{ color: palette().onSurface }}>
                  Tab 样式
                </Text>
                <ConnectedMiniGroup
                  items={tabModeItems}
                  selected={() => defaultCfg().tabDisplayMode}
                  onSelect={(m) => updateDefault((c) => ({ ...c, tabDisplayMode: m }))}
                  testIdPrefix="topcustom-tabmode"
                />
              </View>
            )}

            {/* 气泡摆位 Row (wraps to 2 rows at narrow mobile width matching Flutter) */}
            {isMobile() ? (
              <View class="w-full" style={{ gap: 8 }}>
                <Text class="text-[14px] font-semibold" style={{ color: palette().onSurface }}>
                  气泡摆位
                </Text>
                <View class="w-full flex-row justify-end">
                  <ConnectedMiniGroup
                    items={bubbleModeItems}
                    selected={bubblePlacement}
                    onSelect={setBubble}
                    testIdPrefix="topcustom-bubble"
                  />
                </View>
              </View>
            ) : (
              <View class="w-full flex-row items-center justify-between">
                <Text class="text-[14px] font-semibold" style={{ color: palette().onSurface }}>
                  气泡摆位
                </Text>
                <ConnectedMiniGroup
                  items={bubbleModeItems}
                  selected={bubblePlacement}
                  onSelect={setBubble}
                  testIdPrefix="topcustom-bubble"
                />
              </View>
            )}
          </View>

          {/* 4. Section Header: 默认右上角顶栏按钮组 */}
          <View class="px-[4px]" style={{ marginTop: 20, gap: 4 }}>
            <Text class="text-[14px] font-bold" style={{ color: "#ACD28B" }}>
              默认右上角顶栏按钮组
            </Text>
            <Text class="text-[11px]" style={{ color: "#C4C8BA" }}>
              控制全局默认的右上角按钮顺序、形状与「显示 / 更多 / 隐藏」
            </Text>
          </View>

          {/* 5. Shape Toggle Strip (reuses real component from ptilo_top_bar_editor.tsx) */}
          <View class="w-full" style={{ marginTop: isMobile() ? 12 : 10, minHeight: 73 }}>
            <PtiloTopBarShapeToggleStrip
              metas={TOP_BAR_ACTION_METAS}
              rules={normalizedTopRules}
              onToggleShape={(id, shaped) =>
                updateDefault((c) => ({
                  ...c,
                  topBarActions: normalizedTopRules().map((r) =>
                    r.id === id ? { ...r, shaped } : r,
                  ),
                }))
              }
              onSetAll={(shaped) =>
                updateDefault((c) => ({
                  ...c,
                  topBarActions: normalizedTopRules().map((r) => ({ ...r, shaped })),
                }))
              }
              isDark={isDark}
              themeMode={() => "calm_m3e"}
            />
          </View>

          {/* 6. Editor Mode Bar */}
          <View class="w-full flex-row items-center justify-between" style={{ marginTop: 6 }}>
            <View class="flex-row items-center" style={{ gap: 2 }}>
              <View
                class="flex-row items-center px-[12px]"
                style={{
                  height: 32,
                  borderRadius: 16,
                  backgroundColor: "#414B35",
                  gap: 4,
                }}
              >
                <Canvas
                  style={{ width: 14, height: 14 }}
                  draw={(cx, sz) => {
                    drawChromeGlyph(cx, "apps", sz.width / 2, sz.height / 2, 14, "#DDEAC9", true);
                  }}
                />
                <Text class="text-[12px] font-semibold" style={{ color: "#DDEAC9" }}>
                  标签
                </Text>
              </View>
              <ConnectedIconButtonGroup
                items={[
                  { id: "m1", glyph: "list" },
                  { id: "m2", glyph: "layers" },
                  { id: "m3", glyph: "edit" },
                  { id: "m4", glyph: "more" },
                ]}
                size={32}
              />
            </View>

            <View
              testID="topcustom-layout-mobile"
              role="button"
              accessibilityLabel="切换移动布局"
              onPress={() => isMobile.set(!isMobile())}
              class="flex-row items-center px-[12px]"
              style={{
                height: 32,
                borderRadius: 16,
                backgroundColor: "#1E211A",
                borderWidth: 1,
                borderColor: "#44483E",
                gap: 5,
              }}
            >
              <Canvas
                style={{ width: 14, height: 14 }}
                draw={(cx, sz) => {
                  drawChromeGlyph(cx, "sparkle", sz.width / 2, sz.height / 2, 14, "#ACD28B", false);
                }}
              />
              <Text class="text-[12px] font-semibold" style={{ color: "#E2E3D8" }}>
                预设
              </Text>
            </View>
          </View>

          {/* Next card top peek matching Flutter (y=1186..1210) */}
          <View
            class="w-full px-[14px] py-[10px]"
            style={{
              marginTop: 10,
              borderRadius: 20,
              backgroundColor: "#1E211A",
            }}
          >
            <Text class="text-[12px] font-semibold" style={{ color: "#C4C8BA" }}>
              {lastSavedText() || "主栏显示 3"}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

mount(App);
