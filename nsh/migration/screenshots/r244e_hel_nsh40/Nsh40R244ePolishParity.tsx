import { mount, Scroll, signal, Text, View, type JSX } from "nsh";
import { VenireExpressiveThemeProvider, useVenireExpressiveTheme } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { PtiloRealDetailTopToolbar } from "../../../packages/venire-ui/src/components/detail_real/PtiloRealDetailTopToolbar";
import { Tree_PtiloExternalCapabilityControlBar_build } from "../../../packages/venire-ui/src/components/search_workspace/ptilo_search_external_controls_bar";
import {
  MeAppearanceWidget,
  MeCardStyleWidget,
  MeDockNavWidget,
  MeFrequentSettingsWidget,
  MeSystemQuickWidget,
} from "../../../packages/venire-ui/src/components/me/PtiloMeControlWidgets";

const BASE_PLACEMENT = {
  order: 0,
  cols: 2,
  rows: 1,
  surfaceStyle: "card" as const,
  chromeMode: "header" as const,
  shapeToken: "softBoom" as const,
};

function safe(name: string, fn: () => JSX.Element): JSX.Element {
  try {
    return fn();
  } catch (err: any) {
    return (
      <Text style={{ fontSize: 12, color: "#FF6B6B" }}>
        {`ERR[${name}]: ${err?.message ?? String(err)}`}
      </Text>
    );
  }
}

function HarnessBody(props: { isDark: () => boolean; onToggleTheme: () => void }) {
  const theme = useVenireExpressiveTheme();
  const expanded = signal(false);

  const bg = () => (props.isDark() ? "#11140E" : "#F8FAF1");
  const cardBg = () => (props.isDark() ? "#181C14" : "#F2F5EC");
  const border = () => (props.isDark() ? "#43493E" : "#C3C8BB");
  const fg = () => (props.isDark() ? "#E2E4DB" : "#191D17");
  const muted = () => (props.isDark() ? "#C3C8BB" : "#43493E");

  return (
    <View
      testID="nsh40-r244e-root"
      style={{ flex: 1, backgroundColor: bg(), padding: 18, rowGap: 14 }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 8 }}>
        <Text
          style={{
            fontSize: 16,
            fontWeight: "700",
            color: fg(),
            flexShrink: 1,
            minWidth: 0,
            numberOfLines: 1,
            textOverflow: "ellipsis",
          }}
        >
          NSH-40 R244E 细节打磨核验
        </Text>
        <View
          testID="nsh40-r244e-toggle-theme"
          role="button"
          accessibilityLabel="切换深浅色主题"
          onPress={props.onToggleTheme}
          style={{
            paddingHorizontal: 10,
            paddingVertical: 5,
            borderRadius: 999,
            borderCurve: "continuous",
            backgroundColor: props.isDark() ? "#3D4B36" : "#D8E7CC",
          }}
        >
          <Text style={{ fontSize: 11.5, fontWeight: "600", color: props.isDark() ? "#D8E7CC" : "#121F0E" }}>
            {props.isDark() ? "DARK" : "LIGHT"}
          </Text>
        </View>
      </View>

      <Scroll style={{ flex: 1 }}>
        <View style={{ rowGap: 14 }}>
          {/* 1. PtiloRealDetailTopToolbar: MORE_VERT icon + a11y + continuous pill */}
          <View
            style={{
              padding: 14,
              borderRadius: 16,
              borderCurve: "continuous",
              backgroundColor: cardBg(),
              borderWidth: 1,
              borderColor: border(),
              rowGap: 10,
            }}
          >
            <Text style={{ fontSize: 13, fontWeight: "700", color: fg() }}>
              1. 详情顶栏（MORE_VERT + 连续圆角 + 无障碍标签）
            </Text>
            {safe("detailTopToolbar", () => (
              <PtiloRealDetailTopToolbar
                isDark={props.isDark}
                expanded={expanded}
                onToggleExpand={() => expanded.set(!expanded())}
              />
            ))}
          </View>

          {/* 2. Tree_PtiloExternalCapabilityControlBar_build: Material Icons replacing ▾ */}
          <View
            style={{
              padding: 14,
              borderRadius: 16,
              borderCurve: "continuous",
              backgroundColor: cardBg(),
              borderWidth: 1,
              borderColor: border(),
              rowGap: 10,
            }}
          >
            <Text style={{ fontSize: 13, fontWeight: "700", color: fg() }}>
              2. 搜索外源控制栏（KEYBOARD_ARROW_DOWN / FILTER_ALT / MORE_HORIZ / REFRESH）
            </Text>
            {safe("externalControlsBar", () => (
              <Tree_PtiloExternalCapabilityControlBar_build
                sourceLabel="Pixiv 综合插画源"
                sortLabel="按热度排序"
                ratingLabel="全年龄"
                supportsRatings={true}
                totalCount={12840}
                visibleCount={320}
                activeFilterCount={3}
                layoutMode="masonry"
                onOpenSourceMenu={() => {}}
                onOpenSortMenu={() => {}}
                onOpenRatingMenu={() => {}}
                onOpenFilterSheet={() => {}}
                onOpenMoreMenu={() => {}}
                onCycleLayout={() => {}}
                onRefresh={() => {}}
                onSavePreset={() => {}}
              />
            ))}
          </View>

          {/* 3. PtiloMeControlWidgets: explicit numberOfLines: 1 + textOverflow: ellipsis */}
          <View style={{ rowGap: 10 }}>
            <Text style={{ fontSize: 13, fontWeight: "700", color: muted() }}>
              3. 我的小组件（显式单行省略与圆角状态一致性）
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 10, rowGap: 10 }}>
              <View style={{ flex: 1, minWidth: 220 }}>
                {safe("meCardStyle", () => (
                  <MeCardStyleWidget
                    placement={{ ...BASE_PLACEMENT, id: "me_card_style" }}
                    isDark={props.isDark}
                  />
                ))}
              </View>
              <View style={{ flex: 1, minWidth: 220 }}>
                {safe("meAppearance", () => (
                  <MeAppearanceWidget
                    placement={{ ...BASE_PLACEMENT, id: "me_appearance", surfaceStyle: "tinted" }}
                    isDark={props.isDark}
                  />
                ))}
              </View>
            </View>
            <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 10, rowGap: 10 }}>
              <View style={{ flex: 1, minWidth: 160 }}>
                {safe("meDockNav", () => (
                  <MeDockNavWidget
                    placement={{ ...BASE_PLACEMENT, id: "me_dock_nav", cols: 1 }}
                    isDark={props.isDark}
                  />
                ))}
              </View>
              <View style={{ flex: 1, minWidth: 160 }}>
                {safe("meSystemQuick", () => (
                  <MeSystemQuickWidget
                    placement={{ ...BASE_PLACEMENT, id: "me_system_quick", cols: 1 }}
                    isDark={props.isDark}
                    directConnect={true}
                  />
                ))}
              </View>
              <View style={{ flex: 1, minWidth: 200 }}>
                {safe("meFrequentSettings", () => (
                  <MeFrequentSettingsWidget
                    placement={{ ...BASE_PLACEMENT, id: "settings:frequent", cols: 2 }}
                    isDark={props.isDark}
                    rows={[
                      { id: "r1", label: "这是一个特别特别长的设置项名称用于验证单行省略号截断行为", count: "11×" },
                      { id: "r2", label: "流式布局与交互 · 组件设置", count: "10×" },
                      { id: "r3", label: "推荐画师作品数", count: "8×" },
                    ]}
                  />
                ))}
              </View>
            </View>
          </View>
        </View>
      </Scroll>
    </View>
  );
}

export default function Nsh40R244ePolishParity(): JSX.Element {
  const isDark = signal(true);
  return (
    <VenireExpressiveThemeProvider
      preset="ptiloSage"
      appearanceOverride={isDark() ? "dark" : "light"}
    >
      <HarnessBody isDark={isDark} onToggleTheme={() => isDark.set(!isDark())} />
    </VenireExpressiveThemeProvider>
  );
}

mount(Nsh40R244ePolishParity);
