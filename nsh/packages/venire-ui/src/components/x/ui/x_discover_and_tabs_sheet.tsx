// Rewrite of vendor/ptilo/flutter/lib/features/x/ui/x_discover_and_tabs_sheet.dart
import { Each, Scroll, Text, View, type VNode } from "nsh";
import { Badge, Button, Card, Chip, Divider, Switch } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../expressive/expressive_theme";

export interface XTrendItem {
  readonly id?: string;
  readonly name: string;
  readonly query?: string;
  readonly domainContext?: string;
  readonly tweetVolume?: string | number;
}

export interface XRecommendedUserItem {
  readonly id: string;
  readonly name?: string;
  readonly handle?: string;
}

export interface XDiscoverPanelProps {
  readonly trends?: readonly XTrendItem[];
  readonly recommendedUsers?: readonly XRecommendedUserItem[];
  readonly loadingDiscover?: boolean;
  readonly onRefreshDiscover?: () => void;
  readonly onSelectTrend?: (query: string) => void;
  readonly onOpenUser?: (userId: string, handle?: string) => void;
}

export interface XHomeTabDescriptor {
  readonly id: string;
  readonly title: string;
  readonly kind?: "forYou" | "following" | "popular" | "bookmarks" | "likes" | "deviceFollow" | "list" | "tag";
}

export interface XPinnableTabsSheetProps {
  readonly tabs?: readonly XHomeTabDescriptor[];
  readonly availablePinnable?: readonly XHomeTabDescriptor[];
  readonly loadingPinnable?: boolean;
  readonly onTogglePinTab?: (tab: XHomeTabDescriptor) => void;
  readonly onClose?: () => void;
}

/**
 * Discover panel (Trends + Recommended Users) matching `XDiscoverPanel`.
 */
export function Tree_XDiscoverPanel_build(
  props: XDiscoverPanelProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const trends = props.trends ?? [];
  const users = props.recommendedUsers ?? [];
  const loading = props.loadingDiscover ?? false;

  if (loading && trends.length === 0 && users.length === 0) {
    return (
      <View
        testID="x_discover_loading"
        accessibilityLabel="正在加载发现与趋势"
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          padding: 24,
          rowGap: 8,
          backgroundColor: scheme().surface,
        }}
      >
        <Badge
          inline
          label="加载中"
          accessibilityLabel="趋势加载中"
          containerColor="secondaryContainer"
          contentColor="onSecondaryContainer"
        />
        <Text style={{ fontSize: 13, color: scheme().onSurfaceVariant }}>
          正在获取热门趋势与推荐用户…
        </Text>
      </View>
    );
  }

  return (
    <Scroll style={{ flex: 1, width: "100%", backgroundColor: scheme().surface }}>
      <View
        testID="x_discover_panel"
        accessibilityLabel="发现与趋势面板"
        style={{ padding: 16, rowGap: 10, paddingBottom: 24 }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Text style={{ fontSize: 16, fontWeight: "700", color: scheme().onSurface }}>
            热门趋势
          </Text>
          <Button
            testID="x_discover_refresh_btn"
            variant="tonal"
            size="extraSmall"
            label={loading ? "刷新中…" : "刷新"}
            accessibilityLabel="刷新探索与趋势"
            disabled={loading}
            onPress={() => props.onRefreshDiscover?.()}
          />
        </View>

        {trends.length === 0 ? (
          <Card
            variant="outlined"
            shape="large"
            containerColor="surfaceContainerLow"
            accessibilityLabel="暂无趋势数据"
            style={{ padding: 14 }}
          >
            <Text style={{ fontSize: 13, color: scheme().onSurfaceVariant }}>
              暂无趋势数据
            </Text>
          </Card>
        ) : (
          <View style={{ rowGap: 6 }}>
            <Each items={trends} key={(t, idx) => t.id ?? `${t.name}-${idx}`}>
              {(trend, idx) => {
                const subtitle = [
                  (trend.domainContext ?? "").trim(),
                  trend.tweetVolume !== undefined ? String(trend.tweetVolume).trim() : "",
                ]
                  .filter(Boolean)
                  .join(" · ");
                const query = (trend.query ?? trend.name).trim();
                return (
                  <Card
                    testID={`x_discover_trend_${idx}`}
                    variant="outlined"
                    shape="large"
                    containerColor="surfaceContainerLow"
                    accessibilityLabel={`趋势 ${trend.name}`}
                    style={{ padding: 12 }}
                  >
                    <View
                      role="button"
                      accessibilityLabel={`搜索趋势 ${trend.name}`}
                      onPress={() => {
                        if (query) props.onSelectTrend?.(query);
                      }}
                      style={{ rowGap: 3 }}
                    >
                      <Text style={{ fontSize: 14, fontWeight: "700", color: scheme().onSurface }}>
                        {trend.name}
                      </Text>
                      {subtitle ? (
                        <Text style={{ fontSize: 12, color: scheme().onSurfaceVariant }}>
                          {subtitle}
                        </Text>
                      ) : null}
                    </View>
                  </Card>
                );
              }}
            </Each>
          </View>
        )}

        <Divider orientation="horizontal" inset="fullWidth" color="outlineVariant" />

        <Text style={{ fontSize: 16, fontWeight: "700", color: scheme().onSurface }}>
          推荐关注
        </Text>

        {users.length === 0 ? (
          <Card
            variant="outlined"
            shape="large"
            containerColor="surfaceContainerLow"
            accessibilityLabel="暂无推荐用户"
            style={{ padding: 14 }}
          >
            <Text style={{ fontSize: 13, color: scheme().onSurfaceVariant }}>
              暂无推荐用户
            </Text>
          </Card>
        ) : (
          <View style={{ rowGap: 6 }}>
            <Each items={users} key={(u) => u.id}>
              {(user) => {
                const handle = (user.handle ?? "").trim().replace(/^@+/, "");
                const displayName = (user.name ?? "").trim() || handle || user.id;
                return (
                  <Card
                    testID={`x_discover_user_${user.id}`}
                    variant="outlined"
                    shape="large"
                    containerColor="surfaceContainerLow"
                    accessibilityLabel={`推荐用户 ${displayName}`}
                    style={{ padding: 12 }}
                  >
                    <View
                      role="button"
                      accessibilityLabel={`查看用户 ${displayName} 主页`}
                      onPress={() => {
                        if (user.id) props.onOpenUser?.(user.id, handle || undefined);
                      }}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                        columnGap: 10,
                      }}
                    >
                      <View style={{ flex: 1, minWidth: 0, rowGap: 2 }}>
                        <Text style={{ fontSize: 14, fontWeight: "700", color: scheme().onSurface }}>
                          {displayName}
                        </Text>
                        {handle ? (
                          <Text style={{ fontSize: 12, color: scheme().onSurfaceVariant }}>
                            {`@${handle}`}
                          </Text>
                        ) : null}
                      </View>
                      <Badge
                        inline
                        label="查看"
                        accessibilityLabel={`查看 @${handle || displayName}`}
                        containerColor="secondaryContainer"
                        contentColor="onSecondaryContainer"
                      />
                    </View>
                  </Card>
                );
              }}
            </Each>
          </View>
        )}
      </View>
    </Scroll>
  );
}

/**
 * Modal sheet to manage pinned home timeline tabs, matching `XPinnableTabsSheet`.
 */
export function Tree_XPinnableTabsSheet_build(
  props: XPinnableTabsSheetProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const tabs = props.tabs ?? [];
  const available = props.availablePinnable ?? [];
  const pinnedIds = new Set(tabs.map((t) => t.id));
  const loading = props.loadingPinnable ?? false;

  return (
    <View
      testID="x_pinnable_tabs_sheet"
      accessibilityLabel="管理主页时间线标签"
      style={{
        width: "100%",
        padding: 16,
        rowGap: 12,
        backgroundColor: scheme().surface,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 8,
        }}
      >
        <Text style={{ fontSize: 16, fontWeight: "700", color: scheme().onSurface }}>
          管理主页时间线标签
        </Text>
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
          {loading ? (
            <Badge
              inline
              label="加载中"
              accessibilityLabel="正在加载可固定标签"
              containerColor="secondaryContainer"
              contentColor="onSecondaryContainer"
            />
          ) : null}
          {props.onClose ? (
            <Button
              testID="x_pinnable_tabs_close_btn"
              variant="text"
              size="extraSmall"
              label="完成"
              accessibilityLabel="关闭标签管理面板"
              onPress={props.onClose}
            />
          ) : null}
        </View>
      </View>

      <Text style={{ fontSize: 13, fontWeight: "600", color: scheme().onSurfaceVariant }}>
        已固定标签
      </Text>

      {tabs.length === 0 ? (
        <Text style={{ fontSize: 12.5, color: scheme().onSurfaceVariant }}>
          暂无已固定标签。
        </Text>
      ) : (
        <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 6 }}>
          <Each items={tabs} key={(t) => t.id}>
            {(tab) => (
              <Chip
                testID={`x_pinned_tab_${tab.id}`}
                variant="input"
                selected
                label={tab.title}
                accessibilityLabel={
                  tabs.length > 1 ? `取消固定 ${tab.title}` : `已固定 ${tab.title}`
                }
                disabled={tabs.length <= 1}
                onPress={() => {
                  if (tabs.length > 1) props.onTogglePinTab?.(tab);
                }}
              />
            )}
          </Each>
        </View>
      )}

      {available.length > 0 ? (
        <View style={{ rowGap: 8, marginTop: 4 }}>
          <Divider orientation="horizontal" inset="fullWidth" color="outlineVariant" />
          <Text style={{ fontSize: 13, fontWeight: "600", color: scheme().onSurfaceVariant }}>
            可固定列表 / 话题
          </Text>
          <Scroll style={{ maxHeight: 320, width: "100%" }}>
            <View style={{ rowGap: 6 }}>
              <Each items={available} key={(t) => t.id}>
                {(tab) => {
                  const isPinned = pinnedIds.has(tab.id);
                  const kindLabel = tab.kind === "list" ? "列表" : "话题";
                  return (
                    <Card
                      testID={`x_available_tab_${tab.id}`}
                      variant="outlined"
                      shape="large"
                      containerColor="surfaceContainerLow"
                      accessibilityLabel={`${tab.title}（${kindLabel}）`}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 10,
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                        columnGap: 10,
                      }}
                    >
                      <View style={{ flex: 1, minWidth: 0, rowGap: 2 }}>
                        <Text style={{ fontSize: 14, fontWeight: "600", color: scheme().onSurface }}>
                          {tab.title}
                        </Text>
                        <Text style={{ fontSize: 12, color: scheme().onSurfaceVariant }}>
                          {kindLabel}
                        </Text>
                      </View>
                      <Switch
                        checked={isPinned}
                        accessibilityLabel={`切换固定 ${tab.title}`}
                        onChange={() => props.onTogglePinTab?.(tab)}
                      />
                    </Card>
                  );
                }}
              </Each>
            </View>
          </Scroll>
        </View>
      ) : null}
    </View>
  );
}

/**
 * Presentation wrapper matching `XPinnableTabsSheet.show`.
 */
export function Tree_XPinnableTabsSheet_show(
  props: XPinnableTabsSheetProps = {},
): VNode {
  return <Tree_XPinnableTabsSheet_build {...props} />;
}
