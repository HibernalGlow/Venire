import { Image, mount, Scroll, signal, Text, View } from "nsh";
import {
  Badge,
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  Chip,
  NavigationBar,
  NavigationRail,
} from "nsh-m3";
import {
  VenireExpressiveThemeProvider,
  type VenirePalettePreset,
} from "../../../packages/venire-ui/src/components/expressive";
import {
  PtiloSiteGlyph,
  resolveBooruCardTitle,
  resolveSiteDockLayout,
  resolveSiteHomeTabs,
  type SiteFeedWorkItem,
  type SitePresetConfig,
} from "../../../packages/venire-ui/src/components/sites";
import {
  VENIRE_ENERGY_SURFACES,
  VENIRE_EXPRESSIVE_SURFACES,
} from "../../../packages/venire-ui/src/tokens/venire_theme";
import coverMain from "./assets/cover_main.png";
import coverA from "./assets/cover_a.png";
import coverB from "./assets/cover_b.png";
import coverC from "./assets/cover_c.png";

/**
 * Rule34 preset aligned with Flutter ground truth:
 * - `vendor/ptilo/flutter/lib/workspace/ptilo_qjs_rule34.dart`
 * - `vendor/ptilo/flutter/lib/workspace/ptilo_qjs_site_plugins.dart`
 * Uses `nsh-m3@0.3.3` + `VenireExpressiveThemeProvider` with Dark/Light/Energy,
 * empty state, error state (retry), and pagination controls.
 */
export const RULE34_SITE_PRESET: SitePresetConfig = {
  canonicalKey: "rule34",
  instanceId: "booru.rule34",
  providerId: "gelbooru",
  name: "Rule34",
  iconText: "RU",
  subtitle: "Rule34 DAPI QuickJS 站点适配器",
  archetype: "booru",
  archetypeBadge: "Booru",
  topBarPageId: "booruHome",
  defaultHomeTabName: "SEARCH",
  accentColor: VENIRE_EXPRESSIVE_SURFACES.dark.primary,
  homeFeeds: ["latest"],
  sorts: ["date_desc", "date_asc", "score_desc", "updated_desc"],
  contentTypes: ["illustration", "video"],
  booruTitleMode: "SEMANTIC",
  defaultMaxRating: "EXPLICIT",
};

export type Rule34ViewState = "ready" | "empty" | "error";

const SAMPLE_ITEMS: readonly SiteFeedWorkItem[] = [
  {
    id: "r34-9001",
    characters: ["frieren", "fern"],
    copyrights: ["sousou_no_frieren"],
    artistName: "mika_pikazo",
    bookmarkCount: 4820,
    cover: coverMain,
    aspectRatio: 0.78,
    ratingBadge: "G",
    tags: [
      { name: "frieren", kind: "favorite" },
      { name: "scenery", kind: "normal" },
    ],
  },
  {
    id: "r34-9002",
    characters: ["hatsune_miku"],
    copyrights: ["vocaloid"],
    artistName: "rella",
    bookmarkCount: 12400,
    cover: coverA,
    aspectRatio: 0.85,
    ratingBadge: "S",
    tags: [
      { name: "hatsune_miku", kind: "favorite" },
      { name: "twintails", kind: "normal" },
    ],
  },
  {
    id: "r34-9003",
    characters: ["raiden_shogun"],
    copyrights: ["genshin_impact"],
    artistName: "askzy",
    bookmarkCount: 8390,
    cover: coverB,
    aspectRatio: 0.72,
    ratingBadge: "Q",
    tags: [{ name: "lightning", kind: "normal" }],
  },
  {
    id: "r34-9004",
    characters: [],
    copyrights: ["original"],
    artistName: "loundraw",
    bookmarkCount: 3150,
    cover: coverC,
    aspectRatio: 0.8,
    ratingBadge: "E",
    tags: [{ name: "landscape", kind: "normal" }],
  },
];

function Rule34RealParity() {
  const isDark = signal(true);
  const preset = signal<VenirePalettePreset>("ptiloSage");
  const isCompact = signal(false);
  const viewState = signal<Rule34ViewState>("ready");
  const page = signal(1);
  const totalPages = 3;

  const tabs = resolveSiteHomeTabs(RULE34_SITE_PRESET);
  const dock = resolveSiteDockLayout(
    RULE34_SITE_PRESET.canonicalKey,
    RULE34_SITE_PRESET.archetype,
  );
  const selectedTabId = signal(tabs[0]?.id ?? "latest");
  const activeNavId = signal(dock.desktopTabs[0]?.id ?? "recommend");

  const activeTab = () =>
    tabs.find((t) => t.id === selectedTabId()) ?? tabs[0];

  const surface = () => {
    const isEnergy = preset() === "energy";
    if (isEnergy) {
      return isDark()
        ? {
            bg: VENIRE_ENERGY_SURFACES.dark.canvas,
            onSurface: VENIRE_ENERGY_SURFACES.dark.neutralInk,
            onSurfaceVariant: VENIRE_EXPRESSIVE_SURFACES.dark.onSurfaceVariant,
          }
        : {
            bg: VENIRE_ENERGY_SURFACES.light.canvas,
            onSurface: VENIRE_ENERGY_SURFACES.light.neutralInk,
            onSurfaceVariant: VENIRE_EXPRESSIVE_SURFACES.light.onSurfaceVariant,
          };
    }
    return isDark()
      ? {
          bg: VENIRE_EXPRESSIVE_SURFACES.dark.canvas,
          onSurface: VENIRE_EXPRESSIVE_SURFACES.dark.onSurface,
          onSurfaceVariant: VENIRE_EXPRESSIVE_SURFACES.dark.onSurfaceVariant,
        }
      : {
          bg: VENIRE_EXPRESSIVE_SURFACES.light.canvas,
          onSurface: VENIRE_EXPRESSIVE_SURFACES.light.onSurface,
          onSurfaceVariant: VENIRE_EXPRESSIVE_SURFACES.light.onSurfaceVariant,
        };
  };

  return (
    <VenireExpressiveThemeProvider
      preset={preset()}
      appearanceOverride={isDark() ? "dark" : "light"}
    >
      <View
        testID="rule34-site-home"
        style={{
          flex: 1,
          width: "100%",
          height: "100%",
          flexDirection: isCompact() ? "column" : "row",
          backgroundColor: surface().bg,
        }}
      >
        {!isCompact() ? (
          <NavigationRail
            testID="rule34-desktop-rail"
            accessibilityLabel="Rule34 桌面端导航栏"
            selectedValue={activeNavId()}
            onSelect={(val) => activeNavId.set(String(val))}
            items={dock.desktopTabs.map((t) => ({
              value: t.id,
              label: t.label,
            }))}
          />
        ) : null}

        <View style={{ flex: 1, minWidth: 0 }}>
          <Scroll class="flex-1">
            <View
              style={{
                paddingHorizontal: isCompact() ? 12 : 16,
                paddingTop: 12,
                paddingBottom: isCompact() ? 88 : 18,
                rowGap: 12,
              }}
            >
              {/* Header + Declarative 2-Tab Bar */}
              <View
                style={{
                  flexDirection: isCompact() ? "column" : "row",
                  alignItems: isCompact() ? "stretch" : "center",
                  justifyContent: "space-between",
                  gap: 10,
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
                  <PtiloSiteGlyph
                    siteKey={RULE34_SITE_PRESET.canonicalKey}
                    size={22}
                    color={() => surface().onSurface}
                    detailColor={() => RULE34_SITE_PRESET.accentColor}
                  />
                  <Text
                    style={{
                      fontSize: isCompact() ? 18 : 20,
                      fontWeight: "800",
                      color: surface().onSurface,
                    }}
                  >
                    {RULE34_SITE_PRESET.name}
                  </Text>
                  <Badge
                    inline={true}
                    label={RULE34_SITE_PRESET.archetypeBadge}
                    containerColor="secondaryContainer"
                    contentColor="onSecondaryContainer"
                  />
                </View>

                <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
                  {tabs.map((tab) => (
                    <ButtonGroupItem
                      testID={`site-home-tab-${tab.id}`}
                      label={tab.label}
                      selected={selectedTabId() === tab.id}
                      onPress={() => {
                        selectedTabId.set(tab.id);
                        page.set(1);
                      }}
                    />
                  ))}
                </ButtonGroup>

                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                  <Chip
                    testID="toggle-theme"
                    accessibilityLabel="切换深浅色"
                    variant="filter"
                    label={isDark() ? "深色" : "浅色"}
                    selected={isDark()}
                    onPress={() => isDark.update((v) => !v)}
                  />
                  <Chip
                    testID="toggle-energy"
                    accessibilityLabel="切换 Energy 主题"
                    variant="filter"
                    label={preset() === "energy" ? "Energy" : "Sage"}
                    selected={preset() === "energy"}
                    onPress={() =>
                      preset.set(preset() === "energy" ? "ptiloSage" : "energy")
                    }
                  />
                  <Chip
                    testID="toggle-compact"
                    accessibilityLabel="切换桌面或移动布局"
                    variant="filter"
                    label={isCompact() ? "移动" : "桌面"}
                    selected={isCompact()}
                    onPress={() => isCompact.update((v) => !v)}
                  />
                </View>
              </View>

              {/* Feed / Empty / Error States */}
              {viewState() === "error" ? (
                <Card
                  testID="rule34-error-state"
                  variant="outlined"
                  radius={20}
                  containerColor="surfaceContainer"
                >
                  <View style={{ padding: 20, rowGap: 10, alignItems: "center" }}>
                    <Text
                      style={{
                        fontSize: 15,
                        fontWeight: "700",
                        color: surface().onSurface,
                      }}
                    >
                      加载失败
                    </Text>
                    <Text style={{ fontSize: 12.5, color: surface().onSurfaceVariant }}>
                      Rule34 DAPI 暂时不可用或网络超时，请检查连接后重试。
                    </Text>
                    <Button
                      testID="rule34-retry-button"
                      accessibilityLabel="重新加载"
                      variant="filled"
                      size="small"
                      label="重试加载"
                      onPress={() => viewState.set("ready")}
                    />
                  </View>
                </Card>
              ) : viewState() === "empty" ? (
                <Card
                  testID="rule34-empty-state"
                  variant="outlined"
                  radius={20}
                  containerColor="surfaceContainer"
                >
                  <View style={{ padding: 20, rowGap: 8, alignItems: "center" }}>
                    <Text
                      style={{
                        fontSize: 15,
                        fontWeight: "700",
                        color: surface().onSurface,
                      }}
                    >
                      暂无匹配作品
                    </Text>
                    <Text style={{ fontSize: 12.5, color: surface().onSurfaceVariant }}>
                      请调整标签筛选或分级限制后再试。
                    </Text>
                    <Button
                      testID="rule34-restore-feed"
                      accessibilityLabel="恢复作品列表"
                      variant="tonal"
                      size="small"
                      label="返回列表"
                      onPress={() => viewState.set("ready")}
                    />
                  </View>
                </Card>
              ) : (
                <View
                  testID="rule34-feed-grid"
                  style={{
                    flexDirection: "row",
                    flexWrap: "wrap",
                    gap: 10,
                  }}
                >
                  {SAMPLE_ITEMS.map((item, idx) => {
                    const cardWidth = isCompact() ? 172 : 204;
                    const ratio = item.aspectRatio ?? 0.75;
                    const cardHeight = Math.round(cardWidth / ratio);
                    const semanticTitle = resolveBooruCardTitle(
                      item.characters,
                      item.copyrights,
                      RULE34_SITE_PRESET.booruTitleMode,
                    );
                    const showRank = Boolean(activeTab()?.usesRankingLayout);

                    return (
                      <Card
                        testID={`site-feed-card-${item.id}`}
                        variant="outlined"
                        radius={18}
                        containerColor="surfaceContainer"
                      >
                        <View style={{ width: cardWidth, rowGap: 6, paddingBottom: 8 }}>
                          <Image
                            src={item.cover}
                            accessibilityLabel={semanticTitle || item.artistName}
                            style={{
                              width: cardWidth,
                              height: cardHeight,
                              borderTopLeftRadius: 18,
                              borderTopRightRadius: 18,
                              objectFit: "cover",
                            }}
                          />
                          <View style={{ paddingHorizontal: 10, rowGap: 4 }}>
                            <View
                              style={{
                                flexDirection: "row",
                                alignItems: "center",
                                justifyContent: "space-between",
                                columnGap: 6,
                              }}
                            >
                              <Text
                                style={{
                                  flex: 1,
                                  fontSize: 12,
                                  fontWeight: "700",
                                  color: surface().onSurface,
                                }}
                              >
                                {semanticTitle || item.artistName}
                              </Text>
                              {showRank ? (
                                <Badge
                                  inline={true}
                                  label={`#${idx + 1}`}
                                  containerColor="primaryContainer"
                                  contentColor="onPrimaryContainer"
                                />
                              ) : null}
                            </View>
                            <View
                              style={{
                                flexDirection: "row",
                                alignItems: "center",
                                justifyContent: "space-between",
                              }}
                            >
                              <Text
                                style={{
                                  fontSize: 11,
                                  color: surface().onSurfaceVariant,
                                }}
                              >
                                {item.artistName}
                              </Text>
                              {item.ratingBadge ? (
                                <Badge
                                  inline={true}
                                  label={item.ratingBadge}
                                  containerColor="tertiaryContainer"
                                  contentColor="onTertiaryContainer"
                                />
                              ) : null}
                            </View>
                          </View>
                        </View>
                      </Card>
                    );
                  })}
                </View>
              )}

              {/* Pagination + State Switchers */}
              <View
                style={{
                  flexDirection: "row",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                  paddingTop: 4,
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Button
                    testID="rule34-page-prev"
                    accessibilityLabel="上一页"
                    variant="outlined"
                    size="extraSmall"
                    label="上一页"
                    disabled={page() <= 1}
                    onPress={() => page.update((p) => Math.max(1, p - 1))}
                  />
                  <Text
                    testID="rule34-page-indicator"
                    style={{ fontSize: 12, fontWeight: "600", color: surface().onSurface }}
                  >
                    {`第 ${page()} / ${totalPages} 页`}
                  </Text>
                  <Button
                    testID="rule34-page-next"
                    accessibilityLabel="下一页"
                    variant="outlined"
                    size="extraSmall"
                    label="下一页"
                    disabled={page() >= totalPages}
                    onPress={() => page.update((p) => Math.min(totalPages, p + 1))}
                  />
                </View>

                <View style={{ flexDirection: "row", gap: 6 }}>
                  <Button
                    testID="rule34-show-empty"
                    accessibilityLabel="预览空态"
                    variant="text"
                    size="extraSmall"
                    label="空态"
                    onPress={() => viewState.set("empty")}
                  />
                  <Button
                    testID="rule34-show-error"
                    accessibilityLabel="预览错误态"
                    variant="text"
                    size="extraSmall"
                    label="错误态"
                    onPress={() => viewState.set("error")}
                  />
                </View>
              </View>
            </View>
          </Scroll>
        </View>

        {isCompact() ? (
          <NavigationBar
            testID="rule34-mobile-bar"
            accessibilityLabel="Rule34 移动端底栏"
            selectedValue={activeNavId()}
            onSelect={(val) => activeNavId.set(String(val))}
            items={dock.mobileTabs.map((t) => ({
              value: t.id,
              label: t.label,
            }))}
          />
        ) : null}
      </View>
    </VenireExpressiveThemeProvider>
  );
}

mount(Rule34RealParity);
export default Rule34RealParity;
