import { mount, signal, Text, View } from "nsh";
import { VenireExpressiveThemeProvider } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  PtiloDetailSidebarModes,
  type PtiloDetailSidebarMode,
} from "../../../packages/venire-ui/src/components/detail/PtiloDetailSidebarModes";
import {
  DEFAULT_DETAIL_SIDEBAR_MODULES,
  PtiloDetailModuleOrderCustomizer,
  PtiloDetailSidebarTabStrip,
  type PtiloDetailSidebarTab,
} from "../../../packages/venire-ui/src/components/detail/PtiloDetailSidebarTabsAndOrder";
import { PtiloResponsiveMediaStage } from "../../../packages/venire-ui/src/components/detail/PtiloResponsiveMediaStage";
import {
  VenireGlobalCarousel,
  type VenireCarouselItem,
} from "../../../packages/venire-ui/src/components/carousel/VenireGlobalCarousel";
import { VenireFloatingBackButton } from "../../../packages/venire-ui/src/components/chrome/VenireFloatingBackButton";

const SAMPLE_TABS: readonly PtiloDetailSidebarTab[] = [
  { id: "153713680", title: "红之森", iconLabel: "红", subtitle: "8P" },
  { id: "153713681", title: "暮色中的村庄遗迹", iconLabel: "暮", subtitle: "3P" },
  { id: "153713682", title: "星海回廊", iconLabel: "星", subtitle: "1P" },
];

const CAROUSEL_ITEMS: readonly VenireCarouselItem[] = [
  { id: "p1", label: "红之森 · 1/4", meta: "3000×1379 · landscape" },
  { id: "p2", label: "红之森 · 2/4", meta: "1200×1800 · portrait" },
  { id: "p3", label: "红之森 · 3/4", meta: "1600×1600 · square" },
  { id: "p4", label: "红之森 · 4/4", meta: "3840×1200 · panorama" },
];

export function Nsh53DetailParity(props?: {
  initialMode?: PtiloDetailSidebarMode;
  width?: number;
  height?: number;
  isPhone?: boolean;
}) {
  const mode = signal<PtiloDetailSidebarMode>(props?.initialMode ?? "dockedRight");
  const expanded = signal(true);
  const activeTabId = signal<string>("153713680");
  const carouselIndex = signal<number>(0);
  const showOrder = signal(false);
  const width = props?.width ?? 1920;
  const height = props?.height ?? 1209;
  const isPhone = props?.isPhone ?? false;

  return (
    <VenireExpressiveThemeProvider
      preset="ptiloSage"
      appearanceOverride="dark"
      containerColor="surface"
    >
      <View
        testID="r237q_nsh53_root"
        style={{ width, height, overflow: "hidden", position: "relative" }}
      >
        <PtiloDetailSidebarModes
          mode={mode()}
          expanded={expanded()}
          availableWidth={width}
          availableHeight={height}
          sidebarWidth={isPhone ? width : 520}
          isPhone={isPhone}
          autoAdaptForNarrowWidth={true}
          onChangeMode={(m) => mode.set(m)}
          onChangeExpanded={(e) => expanded.set(e)}
          background={
            <PtiloResponsiveMediaStage
              viewportWidth={width}
              viewportHeight={height}
              mediaWidth={1920}
              mediaHeight={1080}
              sidebarForm={mode()}
              sidebarWidth={isPhone ? width : 520}
              autoYieldByOrientation={true}
              isPhone={isPhone}
              showLayoutBadge={true}
              media={
                <View class="flex-1 flex-col items-center justify-center p-[24px]" style={{ gap: 16 }}>
                  <VenireGlobalCarousel
                    items={CAROUSEL_ITEMS}
                    activeIndex={carouselIndex()}
                    loop={true}
                    showIndicators={true}
                    showArrows={!isPhone}
                    showThumbnails={!isPhone}
                    onChangeIndex={(next) => carouselIndex.set(next)}
                    renderItem={(item) => (
                      <View class="flex-1 items-center justify-center p-[20px]">
                        <Text style={{ fontSize: 18, fontWeight: "700" }}>
                          {item.label ?? item.id}
                        </Text>
                        <Text style={{ fontSize: 13 }}>
                          {item.meta ?? ""}
                        </Text>
                      </View>
                    )}
                  />
                </View>
              }
            />
          }
          sidebar={
            <View class="flex-1 flex-col p-[12px]" style={{ gap: 10 }}>
              <PtiloDetailSidebarTabStrip
                tabs={SAMPLE_TABS}
                activeTabId={activeTabId()}
                tabStyle="standard"
                showCloseAll={true}
                onSelectTab={(id) => activeTabId.set(id)}
                onCloseTab={() => {}}
                onNewTab={() => {}}
              />
              {showOrder() ? (
                <PtiloDetailModuleOrderCustomizer
                  modules={DEFAULT_DETAIL_SIDEBAR_MODULES}
                />
              ) : (
                <View class="flex-1 flex-col p-[12px]" style={{ gap: 8 }}>
                  <Text style={{ fontSize: 18, fontWeight: "700" }}>红之森 · 小行星</Text>
                  <Text style={{ fontSize: 13 }}>
                    作品标签分组 · 评论区 · 左右滑动切换 · 轮播联动
                  </Text>
                  <View
                    testID="r237q_toggle_order"
                    onPress={() => showOrder.set(!showOrder())}
                    style={{ paddingVertical: 8, paddingHorizontal: 12, borderRadius: 12 }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: "600" }}>自定义模块排序</Text>
                  </View>
                </View>
              )}
            </View>
          }
        />
        {!isPhone ? (
          <View style={{ position: "absolute", left: 20, top: 20 }}>
            <VenireFloatingBackButton
              testID="r237q_floating_back"
              label="返回"
              onPress={() => {}}
            />
          </View>
        ) : null}
      </View>
    </VenireExpressiveThemeProvider>
  );
}

export default Nsh53DetailParity;
mount(Nsh53DetailParity);
