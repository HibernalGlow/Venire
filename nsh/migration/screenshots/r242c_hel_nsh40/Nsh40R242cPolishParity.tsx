import { mount, Scroll, signal, Text, View, type JSX } from "nsh";
import { VenireExpressiveThemeProvider } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { PtiloShaftMetricPill } from "../../../packages/venire-ui/src/components/shaft_rank_cards/PtiloShaftMetricPill";
import { PtiloTrendingTagCard } from "../../../packages/venire-ui/src/components/cards/PtiloTrendingTagCard";
import { Tree__PixivResultToolbar_build } from "../../../packages/venire-ui/src/components/search_workspace/ptilo_search_pixiv_toolbar";
import {
  Tree_PresetNameField_build,
  Tree_PresetSitesField_build,
  Tree_PresetTagField_build,
} from "../../../packages/venire-ui/src/components/search_workspace/ptilo_search_preset_fields";
import {
  Tree__SearchMenus__ratingMenu,
  Tree__SearchMenus__sortMenu,
} from "../../../packages/venire-ui/src/components/search_workspace/ptilo_search_external_menus";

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

export default function Nsh40R242cPolishParity(): JSX.Element {
  const isDark = signal(true);
  const presetName = signal("原创风景精选");
  const presetQuery = signal("landscape sunset \"blue hour\"");
  const primarySite = signal("pixiv");
  const extraSites = signal<string[]>(["danbooru", "yandere"]);
  const selectedSort = signal("popular");
  const selectedRating = signal("all");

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
        testID="nsh40-r242c-root"
        style={{ flex: 1, backgroundColor: bg(), padding: 18, rowGap: 14 }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 8 }}>
          <Text style={{ fontSize: 16, fontWeight: "700", color: fg() }}>
            NSH-40 R242C 细节打磨核验
          </Text>
          <View
            testID="nsh40-r242c-toggle-theme"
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
          <View style={{ rowGap: 14 }}>
            {/* 1. PtiloShaftMetricPill + PtiloTrendingTagCard */}
            <View
              style={{
                padding: 14,
                borderRadius: 16,
                backgroundColor: cardBg(),
                borderWidth: 1,
                borderColor: border(),
                rowGap: 10,
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: "700", color: fg() }}>
                1. 指标胶囊令牌化与热词卡片单行省略
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 8 }}>
                {safe("pill_hi", () => (
                  <PtiloShaftMetricPill label="飙升 +182%" highlighted={true} isDark={isDark} />
                ))}
                {safe("pill_norm", () => (
                  <PtiloShaftMetricPill label="本周收藏 24.6K" highlighted={false} isDark={isDark} />
                ))}
                {safe("pill_long", () => (
                  <View style={{ maxWidth: 140 }}>
                    <PtiloShaftMetricPill label="超长指标文本单行省略测试" highlighted={false} isDark={isDark} />
                  </View>
                ))}
              </View>
              <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 12, rowGap: 10 }}>
                {safe("tag_card_1", () => (
                  <PtiloTrendingTagCard
                    zh="原创风景・超长标签名截断验证示例"
                    jp="オリジナル風景イラストレーション"
                    previews={[]}
                    accentFamily="blue"
                    isDark={isDark}
                  />
                ))}
                {safe("tag_card_2", () => (
                  <PtiloTrendingTagCard
                    zh="夜景与光影"
                    jp="night_city_lights"
                    previews={[]}
                    accentFamily="green"
                    isDark={isDark}
                  />
                ))}
              </View>
            </View>

            {/* 2. Pixiv Result Toolbar */}
            <View
              style={{
                padding: 14,
                borderRadius: 16,
                backgroundColor: cardBg(),
                borderWidth: 1,
                borderColor: border(),
                rowGap: 10,
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: "700", color: fg() }}>
                2. Pixiv 搜索结果工具栏（FILTER_ALT / SORT / CLOSE / DOWN）
              </Text>
              {safe("pixiv_toolbar", () => (
                <Tree__PixivResultToolbar_build
                  searchMode={0}
                  resultCount={128}
                  activeFilterCount={3}
                  activeSortLabel="按收藏数"
                  activeMediaLabel="插画"
                  activeSourceLabel="Pixiv"
                  activeChips={[
                    { id: "c1", label: "全年龄", onRemove: () => {} },
                    { id: "c2", label: "近 30 天", onRemove: () => {} },
                  ]}
                  showTranslateToggle={true}
                  layoutLabel="瀑布流"
                  onToggleTranslate={() => {}}
                  onCycleLayout={() => {}}
                />
              ))}
            </View>

            {/* 3. Preset Fields */}
            <View
              style={{
                padding: 14,
                borderRadius: 16,
                backgroundColor: cardBg(),
                borderWidth: 1,
                borderColor: border(),
                rowGap: 10,
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: "700", color: fg() }}>
                3. 搜索预设表单字段（EDIT / CLOSE 图标）
              </Text>
              {safe("preset_name", () => (
                <Tree_PresetNameField_build
                  value={presetName()}
                  onChange={(next) => presetName.set(next)}
                />
              ))}
              {safe("preset_tags", () => (
                <Tree_PresetTagField_build
                  value={presetQuery()}
                  quickTags={["anime", "sky", "night"]}
                  onChange={(next) => presetQuery.set(next)}
                />
              ))}
              {safe("preset_sites", () => (
                <Tree_PresetSitesField_build
                  primary={primarySite()}
                  availableSites={["pixiv", "danbooru", "yandere", "gelbooru"]}
                  extra={extraSites()}
                  editing={true}
                  onPrimary={(s) => primarySite.set(s)}
                  onExtra={(list) => extraSites.set(list)}
                />
              ))}
            </View>

            {/* 4. External Search Menus */}
            <View
              style={{
                padding: 14,
                borderRadius: 16,
                backgroundColor: cardBg(),
                borderWidth: 1,
                borderColor: border(),
                rowGap: 10,
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: "700", color: fg() }}>
                4. 外部搜索排序与分级菜单（CHECK 图标）
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 12, rowGap: 10 }}>
                <View style={{ width: 220 }}>
                  {safe("sort_menu", () => (
                    <Tree__SearchMenus__sortMenu
                      options={[
                        { id: "latest", label: "最新发布" },
                        { id: "popular", label: "热门排行" },
                        { id: "score", label: "评分最高" },
                      ]}
                      selectedSort={selectedSort()}
                      onSelectSort={(id) => selectedSort.set(id)}
                      onPickPopularDate={() => {}}
                      onOpenAdvancedSort={() => {}}
                    />
                  ))}
                </View>
                <View style={{ width: 220 }}>
                  {safe("rating_menu", () => (
                    <Tree__SearchMenus__ratingMenu
                      options={[
                        { id: "all", label: "全部" },
                        { id: "safe", label: "安全" },
                        { id: "questionable", label: "敏感" },
                      ]}
                      selectedRating={selectedRating()}
                      onSelectRating={(id) => selectedRating.set(id)}
                    />
                  ))}
                </View>
              </View>
            </View>
          </View>
        </Scroll>
      </View>
    </VenireExpressiveThemeProvider>
  );
}

mount(Nsh40R242cPolishParity);
