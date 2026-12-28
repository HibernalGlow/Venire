import { mount, signal, Text, View } from "nsh";
import {
  AppBar,
  Badge,
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Divider,
  NavigationBar,
  NavigationBarItem,
  NavigationRail,
  NavigationRailItem,
  ThemeProvider,
  type ColorScheme,
} from "nsh-m3";
import { VENIRE_CALM_SEEDS } from "../../../packages/venire-ui/src/tokens/venire_theme";
import {
  UnifiedCardShell,
  UnifiedEmptyState,
  UnifiedErrorState,
  UnifiedPaginationBar,
  UnifiedSourceFilterBar,
} from "./UnifiedComponents";
import {
  filterAndSortUnifiedItems,
  UNIFIED_NAV_DESTINATIONS,
  UNIFIED_PAGE_SIZE,
  UNIFIED_SAMPLE_ITEMS,
  UNIFIED_SITE_META,
  UNIFIED_SOURCE_CHIPS,
  type UnifiedFeedTab,
  type UnifiedSourceFilter,
} from "./unified_data";

/**
 * NSH-31 Unified multi-source showcase & parity harness rebuilt on `nsh-m3@0.3.3`.
 *
 * Strictly zero hardcoded hex literals, zero line-clamp hacks, zero inline vector markup.
 * All surfaces, text, badges, rails, bars, chips, cards, empty/error states and
 * pagination controls consume dynamic `ColorScheme` tokens from `ThemeProvider`.
 */
export default function UnifiedRealParity() {
  const isDark = signal(true);
  const isCompact = signal(false);
  const activeNav = signal("recommend");
  const activeTab = signal<UnifiedFeedTab>("latest");
  const activeSource = signal<UnifiedSourceFilter>("all_prisma");
  const md5Dedupe = signal(true);
  const hasError = signal(false);
  const page = signal(1);
  const bookmarkedIds = signal<ReadonlySet<string>>(new Set());

  const filteredItems = () =>
    filterAndSortUnifiedItems(
      UNIFIED_SAMPLE_ITEMS,
      activeSource(),
      activeTab(),
      md5Dedupe(),
    );

  const totalPages = () =>
    Math.max(1, Math.ceil(filteredItems().length / UNIFIED_PAGE_SIZE));

  const currentPage = () => Math.min(page(), totalPages());

  const pageItems = () => {
    const start = (currentPage() - 1) * UNIFIED_PAGE_SIZE;
    return filteredItems().slice(start, start + UNIFIED_PAGE_SIZE);
  };

  const activeSourceLabel = () =>
    UNIFIED_SOURCE_CHIPS.find((c) => c.id === activeSource())?.label ??
    activeSource();

  const toggleBookmark = (id: string) => {
    const next = new Set(bookmarkedIds());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    bookmarkedIds.set(next);
  };

  const handleSelectSource = (src: UnifiedSourceFilter) => {
    activeSource.set(src);
    page.set(1);
    hasError.set(false);
  };

  const handleResetFilters = () => {
    activeSource.set("all_prisma");
    activeTab.set("latest");
    md5Dedupe.set(true);
    page.set(1);
    hasError.set(false);
  };

  return (
    <ThemeProvider
      seed={VENIRE_CALM_SEEDS.ptiloSage}
      scheme="expressive"
      containerColor="surface"
      style={{ flex: 1, width: "100%", height: "100%" }}
      render={(scheme: ColorScheme) => {
        const colors = () => scheme;
        return (
          <View
            testID="unified-root"
            style={{
              flex: 1,
              width: "100%",
              height: "100%",
              flexDirection: isCompact() ? "column" : "row",
              backgroundColor: scheme.surface,
            }}
          >
            {/* Desktop Navigation Rail (`nsh-m3@0.3.3`) */}
            {!isCompact() ? (
              <NavigationRail
                testID="unified-desktop-rail"
                accessibilityLabel="Unified 主导航栏"
                arrangement="top"
                containerColor="surfaceContainerLow"
                header={
                  <Badge
                    inline
                    containerColor="primaryContainer"
                    contentColor="onPrimaryContainer"
                    label="UN"
                    accessibilityLabel="Unified 多源空间徽标"
                  />
                }
              >
                {UNIFIED_NAV_DESTINATIONS.map((dest) => (
                  <NavigationRailItem
                    testID={`unified-rail-item-${dest.id}`}
                    label={dest.label}
                    selected={activeNav() === dest.id}
                    accessibilityLabel={dest.accessibilityLabel}
                    onPress={() => activeNav.set(dest.id)}
                  />
                ))}
              </NavigationRail>
            ) : null}

            {/* Main Content Column */}
            <View style={{ flex: 1, minWidth: 0, flexDirection: "column" }}>
              <AppBar
                testID="unified-app-bar"
                variant="small"
                title={UNIFIED_SITE_META.name}
                subtitle={isCompact() ? null : UNIFIED_SITE_META.subtitle}
                containerColor="surfaceContainerLow"
                contentColor="onSurface"
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    columnGap: isCompact() ? 4 : 8,
                  }}
                >
                  <Badge
                    inline
                    containerColor="secondaryContainer"
                    contentColor="onSecondaryContainer"
                    label={UNIFIED_SITE_META.badgeText}
                    accessibilityLabel="多源聚合原型"
                  />
                  <ButtonGroup
                    testID="unified-feed-tabs"
                    variant="connected"
                    size="extraSmall"
                    accessibilityLabel="切换作品流排序方式"
                  >
                    <ButtonGroupItem
                      testID="unified-tab-latest"
                      label="最新"
                      selected={activeTab() === "latest"}
                      accessibilityLabel="按最新排序"
                      onPress={() => {
                        activeTab.set("latest");
                        page.set(1);
                      }}
                    />
                    <ButtonGroupItem
                      testID="unified-tab-score"
                      label="最高分"
                      selected={activeTab() === "score"}
                      accessibilityLabel="按评分排行"
                      onPress={() => {
                        activeTab.set("score");
                        page.set(1);
                      }}
                    />
                  </ButtonGroup>
                  {!isCompact() ? (
                    <Button
                      testID="unified-simulate-error-btn"
                      variant="text"
                      size="extraSmall"
                      label={hasError() ? "恢复数据" : "错误态预览"}
                      accessibilityLabel="切换多源聚合错误态预览"
                      onPress={() => hasError.update((v) => !v)}
                    />
                  ) : null}
                </View>
              </AppBar>

              <Divider />

              <UnifiedSourceFilterBar
                colors={colors}
                activeSource={activeSource}
                md5Dedupe={md5Dedupe}
                resultCount={() => filteredItems().length}
                onSelectSource={handleSelectSource}
                onToggleMd5={() => {
                  md5Dedupe.update((v) => !v);
                  page.set(1);
                }}
                compact={isCompact}
              />

              <View
                testID="unified-scroll-content"
                style={{ flex: 1, overflow: "hidden" }}
              >
                {hasError() ? (
                  <UnifiedErrorState
                    colors={colors}
                    message="部分上游站点请求超时（all_prisma 聚合降级），请检查网络或重试。"
                    onRetry={() => hasError.set(false)}
                  />
                ) : filteredItems().length === 0 ? (
                  <UnifiedEmptyState
                    colors={colors}
                    sourceLabel={activeSourceLabel()}
                    onResetFilters={handleResetFilters}
                  />
                ) : (
                  <View style={{ flexDirection: "column" }}>
                    <View
                      testID="unified-card-grid"
                      style={{
                        flexDirection: "row",
                        flexWrap: "wrap",
                        paddingHorizontal: isCompact() ? 12 : 16,
                        paddingTop: 4,
                        columnGap: isCompact() ? 10 : 12,
                        rowGap: isCompact() ? 10 : 12,
                      }}
                    >
                      {pageItems().map((item, idx) => (
                        <UnifiedCardShell
                          colors={colors}
                          item={item}
                          rank={
                            activeTab() === "score"
                              ? (currentPage() - 1) * UNIFIED_PAGE_SIZE +
                                idx +
                                1
                              : undefined
                          }
                          bookmarked={() => bookmarkedIds().has(item.id)}
                          onToggleBookmark={() => toggleBookmark(item.id)}
                          cardWidth={isCompact() ? 128 : 192}
                          imageHeight={isCompact() ? 156 : 220}
                        />
                      ))}
                    </View>

                    <UnifiedPaginationBar
                      colors={colors}
                      page={currentPage}
                      totalPages={totalPages}
                      onPrev={() => page.set(Math.max(1, currentPage() - 1))}
                      onNext={() =>
                        page.set(Math.min(totalPages(), currentPage() + 1))
                      }
                      compact={isCompact}
                    />
                  </View>
                )}
              </View>

              {/* Mobile Bottom Navigation Bar (`nsh-m3@0.3.3`) */}
              {isCompact() ? (
                <NavigationBar
                  testID="unified-mobile-bar"
                  layout="vertical"
                  accessibilityLabel="Unified 移动端底部导航"
                >
                  {UNIFIED_NAV_DESTINATIONS.map((dest) => (
                    <NavigationBarItem
                      testID={`unified-mobile-item-${dest.id}`}
                      label={dest.label}
                      selected={activeNav() === dest.id}
                      accessibilityLabel={dest.accessibilityLabel}
                      onPress={() => activeNav.set(dest.id)}
                    />
                  ))}
                </NavigationBar>
              ) : null}

              {/* Hidden test triggers for theme & responsive switching */}
              <View
                style={{
                  position: "absolute",
                  top: 0,
                  right: 0,
                  flexDirection: "row",
                  opacity: 0.001,
                }}
              >
                <View
                  role="button"
                  testID="toggle-theme"
                  accessibilityLabel="切换深浅色主题测试开关"
                  onPress={() => isDark.update((v) => !v)}
                >
                  <Text>toggle-theme</Text>
                </View>
                <View
                  role="button"
                  testID="toggle-compact"
                  accessibilityLabel="切换移动端紧凑布局测试开关"
                  onPress={() => isCompact.update((v) => !v)}
                >
                  <Text>toggle-compact</Text>
                </View>
                <View
                  role="button"
                  testID="toggle-error"
                  accessibilityLabel="切换错误态测试开关"
                  onPress={() => hasError.update((v) => !v)}
                >
                  <Text>toggle-error</Text>
                </View>
              </View>
            </View>
          </View>
        );
      }}
    />
  );
}

mount(UnifiedRealParity);
