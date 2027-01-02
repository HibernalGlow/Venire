import { mount, Scroll, signal, Text, View, type JSX } from "nsh";
import { ThemeProvider } from "nsh-m3";
import {
  VenireExpressiveThemeProvider,
  useVenireExpressiveTheme,
} from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  Tree_PtiloCollectionActiveFilterChips_build,
  Tree_PtiloCollectionFilterButton_build,
} from "../../../packages/venire-ui/src/components/search_workspace/ptilo_collection_filter_bar";
import { PtiloShaftTrendingArtistCard } from "../../../packages/venire-ui/src/components/shaft_rank_cards/PtiloShaftTrendingArtistCard";
import {
  Tree_PtiloQuickReviewControlDial_build,
  Tree__PtiloQuickReviewControlDialCustomizerState_build,
} from "../../../packages/venire-ui/src/components/quick_review/ptilo_quick_review_control_dial";
import { DEFAULT_QUICK_REVIEW_CONTROL_CONFIG } from "../../../packages/venire-ui/src/components/quick_review/ptilo_quick_review_models";

function safe(label: string, fn: () => JSX.Element): JSX.Element {
  try {
    return fn();
  } catch (e: any) {
    return (
      <Text style={{ fontSize: 12, color: "#FF6B6B" }}>
        {`ERR[${label}]: ${e?.message ?? String(e)}`}
      </Text>
    );
  }
}

export default function Nsh40PolishParity(): JSX.Element {
  const isDark = signal(true);
  const chips = signal([
    { dimKey: "rating", label: "全年龄" },
    { dimKey: "tag", label: "原创插画・超长标签截断测试文字内容示例" },
    { dimKey: "period", label: "近 30 天" },
  ]);
  const sortRules = signal<readonly { field: string; descending: boolean; shortLabel: string }[]>([
    { field: "bookmarks", descending: true, shortLabel: "收藏↓" },
  ]);
  const dialConfig = signal({
    ...DEFAULT_QUICK_REVIEW_CONTROL_CONFIG,
    radialActions: ["next_batch", "open_bubbles", "toggle_layout", "open_settings"] as const,
  });

  const bg = () => (isDark() ? "#11140E" : "#F8FAF1");
  const cardBg = () => (isDark() ? "#181C14" : "#F2F5EC");
  const border = () => (isDark() ? "#43493E" : "#C3C8BB");
  const fg = () => (isDark() ? "#E2E4DB" : "#191D17");

  return (
    <VenireExpressiveThemeProvider
      preset="ptiloSage"
      appearanceOverride={isDark() ? "dark" : "light"}
    >
      <View
        testID="nsh40-root"
        style={{ flex: 1, backgroundColor: bg(), padding: 18, rowGap: 14 }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 8 }}>
          <Text style={{ fontSize: 16, fontWeight: "700", color: fg() }}>
            NSH-40 跨页小细节打磨核验
          </Text>
          <View
            testID="nsh40-toggle-theme"
            role="button"
            onPress={() => isDark.set(!isDark())}
            style={{
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: 999,
              backgroundColor: isDark() ? "#3D4B36" : "#D8E7CC",
            }}
          >
            <Text style={{ fontSize: 11.5, fontWeight: "600", color: isDark() ? "#D8E7CC" : "#121F0E" }}>
              {isDark() ? "DARK" : "LIGHT"}
            </Text>
          </View>
        </View>

        <Scroll style={{ flex: 1 }}>
          <View style={{ rowGap: 16 }}>
            <View
              testID="nsh40-section-filter"
              style={{ padding: 14, borderRadius: 16, backgroundColor: cardBg(), borderWidth: 1, borderColor: border(), rowGap: 10 }}
            >
              <Text style={{ fontSize: 13, fontWeight: "700", color: fg() }}>
                1. 筛选栏与排序图标（ptilo_collection_filter_bar）
              </Text>
              {safe("filter_btn", () => (
                <Tree_PtiloCollectionFilterButton_build
                  scopeKey="nsh40_search"
                  activeCount={chips().length}
                  activeRules={sortRules()}
                  onOpenFilterSheet={() => {}}
                  onApplySort={(rules) => sortRules.set(rules)}
                />
              ))}
              {safe("filter_chips", () => (
                <Tree_PtiloCollectionActiveFilterChips_build
                  scopeKey="nsh40_search"
                  chips={chips()}
                  filteredCount={42}
                  totalCount={128}
                  onRemoveChip={(k) => chips.update((prev) => prev.filter((c) => c.dimKey !== k))}
                  onReset={() =>
                    chips.set([
                      { dimKey: "rating", label: "全年龄" },
                      { dimKey: "tag", label: "原创插画・超长标签截断测试文字内容示例" },
                    ])
                  }
                />
              ))}
            </View>

            <View
              testID="nsh40-section-artist"
              style={{ padding: 14, borderRadius: 16, backgroundColor: cardBg(), borderWidth: 1, borderColor: border(), rowGap: 10 }}
            >
              <Text style={{ fontSize: 13, fontWeight: "700", color: fg() }}>
                2. 趋势画师卡片令牌与单行截断（PtiloShaftTrendingArtistCard）
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
                {safe("artist_1", () => (
                  <View style={{ width: 320 }}>
                    <PtiloShaftTrendingArtistCard
                      item={{
                        rank: 1,
                        name: "夜雪绘卷（超长画师名称单行省略验证）",
                        account: "yoyuki_illust_long_account",
                        followDeltaLabel: "飙升 +182%",
                      }}
                      isDark={isDark}
                    />
                  </View>
                ))}
                {safe("artist_2", () => (
                  <View style={{ width: 320 }}>
                    <PtiloShaftTrendingArtistCard
                      item={{
                        rank: 2,
                        name: "青空アトリエ",
                        account: "aozora_studio",
                        followDeltaLabel: "飙升 +141%",
                      }}
                      isDark={isDark}
                    />
                  </View>
                ))}
              </View>
            </View>

            <View
              testID="nsh40-section-dial"
              style={{ padding: 14, borderRadius: 16, backgroundColor: cardBg(), borderWidth: 1, borderColor: border(), rowGap: 10 }}
            >
              <Text style={{ fontSize: 13, fontWeight: "700", color: fg() }}>
                3. 快审悬浮轮盘与自定义面板（ptilo_quick_review_control_dial）
              </Text>
              {safe("dial", () => (
                <Tree_PtiloQuickReviewControlDial_build
                  config={dialConfig()}
                  isPhone={true}
                  hasActiveBatch={true}
                  bubbleCount={3}
                />
              ))}
              {safe("dial_customizer", () => (
                <Tree__PtiloQuickReviewControlDialCustomizerState_build
                  config={dialConfig()}
                  onChanged={(next) => dialConfig.set(next)}
                  onReset={() => dialConfig.set(DEFAULT_QUICK_REVIEW_CONTROL_CONFIG)}
                />
              ))}
            </View>
          </View>
        </Scroll>
      </View>
    </VenireExpressiveThemeProvider>
  );
}

mount(Nsh40PolishParity);
