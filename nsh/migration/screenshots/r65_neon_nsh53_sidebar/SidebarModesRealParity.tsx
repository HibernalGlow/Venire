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

const SAMPLE_TABS: readonly PtiloDetailSidebarTab[] = [
  { id: "153713680", title: "红之森", iconLabel: "红", subtitle: "8P" },
  { id: "153713681", title: "暮色中的村庄遗迹", iconLabel: "暮", subtitle: "3P" },
  { id: "153713682", title: "星海回廊", iconLabel: "星", subtitle: "1P" },
];

export function SidebarModesRealParity(props?: {
  initialMode?: PtiloDetailSidebarMode;
  width?: number;
  height?: number;
  isPhone?: boolean;
}) {
  const mode = signal<PtiloDetailSidebarMode>(props?.initialMode ?? "dockedRight");
  const expanded = signal(true);
  const activeTabId = signal<string>("153713680");
  const showOrder = signal(false);
  const width = props?.width ?? 960;
  const height = props?.height ?? 604;
  const isPhone = props?.isPhone ?? false;

  return (
    <VenireExpressiveThemeProvider
      preset="ptiloSage"
      appearanceOverride="dark"
      containerColor="surface"
    >
      <View
        testID="r65_sidebar_parity_root"
        style={{ width, height, overflow: "hidden" }}
      >
        <PtiloDetailSidebarModes
          mode={mode()}
          expanded={expanded()}
          availableWidth={width}
          availableHeight={height}
          sidebarWidth={isPhone ? width : 360}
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
              sidebarWidth={360}
              autoYieldByOrientation={true}
              isPhone={isPhone}
              showLayoutBadge={true}
              media={
                <View class="flex-1 items-center justify-center p-[16px]">
                  <Text style={{ fontSize: 16, fontWeight: "700" }}>
                    红之森 · 3000×1379 · 第 3 页 / 8P
                  </Text>
                </View>
              }
            />
          }
          sidebar={
            <View class="flex-1 flex-col p-[8px]" style={{ gap: 8 }}>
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
                <View class="flex-1 flex-col p-[10px]" style={{ gap: 8 }}>
                  <Text style={{ fontSize: 16, fontWeight: "700" }}>红之森 · 小行星</Text>
                  <Text style={{ fontSize: 12 }}>作品标签 · 作品评论 · 相关作品推荐</Text>
                </View>
              )}
            </View>
          }
        />
      </View>
    </VenireExpressiveThemeProvider>
  );
}

export default SidebarModesRealParity;
mount(SidebarModesRealParity);
