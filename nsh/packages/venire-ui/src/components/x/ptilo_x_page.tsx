// Rewrite of vendor/ptilo/flutter/lib/features/x/ptilo_x_page.dart
import { Each, Scroll, signal, Text, View, type VNode } from "nsh";
import { Badge, Button, Card, Chip, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export type PtiloXSectionId =
  | "home"
  | "following"
  | "search"
  | "notifications"
  | "lists"
  | "dm"
  | "account"
  | "settings";

export interface PtiloXPageSectionItem {
  readonly id: PtiloXSectionId;
  readonly label: string;
  readonly unreadCount?: number;
}

export interface PtiloXPageProps {
  readonly activeSection?: PtiloXSectionId;
  readonly busy?: boolean;
  readonly loading?: boolean;
  readonly compact?: boolean;
  readonly topChromeCollapsed?: boolean;
  readonly showTopBar?: boolean;
  readonly showMobileSectionSwitch?: boolean;
  readonly showSidebar?: boolean;
  readonly errorCode?: string | null;
  readonly errorMessage?: string | null;
  readonly dataSourceReady?: boolean;
  readonly emptyTitle?: string;
  readonly emptyDescription?: string;
  readonly notice?: string | null;
  readonly sectionTitle?: string;
  readonly accountHandle?: string | null;
  readonly authenticated?: boolean;
  readonly available?: boolean;
  readonly notificationsUnread?: number;
  readonly dmUnread?: number;
  readonly topBarSlot?: VNode;
  readonly sidebarSlot?: VNode;
  readonly mobileSwitchSlot?: VNode;
  readonly bodySlot?: VNode;
  readonly detailSlot?: VNode;
  readonly onSelectSection?: (section: PtiloXSectionId) => void;
  readonly onRefresh?: () => void;
  readonly onRetry?: () => void;
  readonly onOpenCompose?: () => void;
  readonly onOpenDiscover?: () => void;
  readonly onOpenHistory?: () => void;
  readonly onDismissFeedback?: () => void;
}

const DEFAULT_SECTION_ITEMS: readonly PtiloXPageSectionItem[] = [
  { id: "home", label: "主页" },
  { id: "following", label: "正在关注" },
  { id: "search", label: "搜索" },
  { id: "notifications", label: "通知" },
  { id: "lists", label: "列表" },
  { id: "dm", label: "私信" },
  { id: "account", label: "账号" },
  { id: "settings", label: "设置" },
];

function sectionDisplayTitle(section: PtiloXSectionId): string {
  switch (section) {
    case "home":
      return "主页";
    case "following":
      return "正在关注";
    case "search":
      return "搜索";
    case "notifications":
      return "通知";
    case "lists":
      return "列表";
    case "dm":
      return "私信";
    case "account":
      return "账号概览";
    case "settings":
      return "设置";
  }
}

/**
 * Top-level X workspace page shell matching `_PtiloXPageState.build`.
 */
export function Tree__PtiloXPageState_build(
  props: PtiloXPageProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const localSection = signal<PtiloXSectionId>(props.activeSection ?? "home");

  const activeSection = () => props.activeSection ?? localSection();
  const busy = props.busy ?? false;
  const loading = props.loading ?? false;
  const compact = props.compact ?? false;
  const retryHandler = props.onRetry ?? props.onRefresh;
  const currentTitle = () => props.sectionTitle ?? sectionDisplayTitle(activeSection());
  const isUnwired = props.dataSourceReady !== true;
  const collapsed = compact && (props.topChromeCollapsed ?? false) && activeSection() !== "dm";
  const showTopBar = props.showTopBar ?? true;
  const showMobileSwitch = props.showMobileSectionSwitch ?? !props.showSidebar;

  const selectSection = (next: PtiloXSectionId) => {
    localSection.set(next);
    props.onSelectSection?.(next);
  };

  const navItems: readonly PtiloXPageSectionItem[] = DEFAULT_SECTION_ITEMS.filter(
    (item) => item.id !== "settings" || props.showSidebar,
  ).map((item) => {
    if (item.id === "notifications" && (props.notificationsUnread ?? 0) > 0) {
      return { ...item, unreadCount: props.notificationsUnread };
    }
    if (item.id === "dm" && (props.dmUnread ?? 0) > 0) {
      return { ...item, unreadCount: props.dmUnread };
    }
    return item;
  });

  const mainPane = (
    <View
      testID="x-content"
      style={{
        flex: 1,
        minWidth: 0,
        backgroundColor: scheme().surface,
      }}
    >
      {showTopBar && !collapsed ? (
        <View
          testID="x_page_top_chrome"
          style={{
            paddingHorizontal: compact ? 12 : 16,
            paddingTop: 10,
            paddingBottom: 8,
            rowGap: 8,
          }}
        >
          {props.topBarSlot ? (
            props.topBarSlot
          ) : (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                columnGap: 8,
                rowGap: 6,
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
                <Text
                  style={{
                    fontSize: 18,
                    fontWeight: "800",
                    color: scheme().onSurface,
                  }}
                >
                  {props.sectionTitle ?? sectionDisplayTitle(activeSection())}
                </Text>
                {props.accountHandle ? (
                  <Badge
                    inline
                    label={`@${props.accountHandle.replace(/^@+/, "")}`}
                    accessibilityLabel={`当前账号 @${props.accountHandle.replace(/^@+/, "")}`}
                    containerColor="secondaryContainer"
                    contentColor="onSecondaryContainer"
                  />
                ) : null}
                {props.available === false ? (
                  <Badge
                    inline
                    label="降级模式"
                    accessibilityLabel="X 当前处于降级模式"
                    containerColor="errorContainer"
                    contentColor="onErrorContainer"
                  />
                ) : null}
              </View>

              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  flexWrap: "wrap",
                  columnGap: 6,
                  rowGap: 6,
                }}
              >
                {props.onOpenHistory ? (
                  <Button
                    testID="x_recommend_history_btn"
                    variant="tonal"
                    size="extraSmall"
                    label="历史"
                    accessibilityLabel="打开推荐历史"
                    onPress={props.onOpenHistory}
                  />
                ) : null}
                {props.onOpenDiscover ? (
                  <Button
                    testID="x_discover_btn"
                    variant="tonal"
                    size="extraSmall"
                    label="发现"
                    accessibilityLabel="打开发现与趋势"
                    onPress={props.onOpenDiscover}
                  />
                ) : null}
                {props.onOpenCompose ? (
                  <Button
                    testID="x_compose_btn"
                    variant="filled"
                    size="extraSmall"
                    label="发帖"
                    accessibilityLabel="发布新帖子"
                    disabled={props.authenticated === false || props.available === false}
                    onPress={props.onOpenCompose}
                  />
                ) : null}
                <Button
                  testID="x_refresh_capabilities_btn"
                  variant="outlined"
                  size="extraSmall"
                  label={busy ? "刷新中…" : "刷新"}
                  accessibilityLabel="刷新当前 X 页面"
                  disabled={busy}
                  onPress={() => props.onRefresh?.()}
                />
              </View>
            </View>
          )}

          {showMobileSwitch ? (
            props.mobileSwitchSlot ? (
              props.mobileSwitchSlot
            ) : (
              <Scroll horizontal style={{ width: "100%" }}>
                <View
                  testID="x_mobile_section_switch"
                  style={{ flexDirection: "row", columnGap: 6, paddingBottom: 2 }}
                >
                  <Each items={navItems} key={(item) => item.id}>
                    {(item) => {
                      const label =
                        item.unreadCount && item.unreadCount > 0
                          ? `${item.label} (${item.unreadCount})`
                          : item.label;
                      return (
                        <Chip
                          testID={`x_section_chip_${item.id}`}
                          variant="filter"
                          label={label}
                          selected={activeSection() === item.id}
                          accessibilityLabel={`切换到${label}`}
                          onPress={() => selectSection(item.id)}
                        />
                      );
                    }}
                  </Each>
                </View>
              </Scroll>
            )
          ) : null}
        </View>
      ) : null}

      {busy ? (
        <View
          testID="x_page_busy_bar"
          accessibilityLabel="正在加载"
          style={{
            height: 2,
            width: "100%",
            backgroundColor: scheme().primary,
          }}
        />
      ) : null}

      {props.errorCode || props.notice ? (
        <View style={{ paddingHorizontal: compact ? 12 : 16, paddingTop: 8 }}>
          <Card
            testID={props.errorCode ? "x_page_error_banner" : "x_page_notice_banner"}
            variant="filled"
            shape="large"
            containerColor={props.errorCode ? "errorContainer" : "primaryContainer"}
            accessibilityLabel={props.errorCode ? `错误 ${props.errorCode}` : `提示 ${props.notice ?? ""}`}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 8,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              columnGap: 8,
            }}
          >
            <Text
              style={{
                flex: 1,
                fontSize: 12.5,
                color: props.errorCode ? scheme().onErrorContainer : scheme().onPrimaryContainer,
              }}
            >
              {props.errorCode ? `错误代码：${props.errorCode}` : props.notice ?? ""}
            </Text>
            {props.onDismissFeedback ? (
              <Button
                variant="text"
                size="extraSmall"
                label="关闭"
                accessibilityLabel="关闭提示横幅"
                onPress={props.onDismissFeedback}
              />
            ) : null}
          </Card>
        </View>
      ) : null}

      <Divider orientation="horizontal" inset="fullWidth" color="outlineVariant" />

      <View style={{ flex: 1, minHeight: 0, width: "100%" }}>
        {props.bodySlot ? (
          props.bodySlot
        ) : (
          <View
            style={{
              flex: 1,
              alignItems: "center",
              justifyContent: "center",
              padding: compact ? 16 : 24,
            }}
          >
            {loading || busy ? (
              <Card
                testID="x_page_loading_state"
                variant="filled"
                shape="large"
                containerColor="surfaceContainerLow"
                accessibilityLabel={`${currentTitle()}正在加载`}
                style={{
                  width: "100%",
                  maxWidth: 420,
                  padding: 20,
                  alignItems: "center",
                  rowGap: 10,
                }}
              >
                <Text style={{ fontSize: 15, fontWeight: "700", color: scheme().onSurface }}>
                  {`${currentTitle()}正在加载`}
                </Text>
                <Text style={{ fontSize: 12.5, color: scheme().onSurfaceVariant, textAlign: "center" }}>
                  正在同步当前分区内容，请稍候。
                </Text>
                <Button
                  testID="x_page_loading_btn"
                  variant="tonal"
                  size="small"
                  label="加载中…"
                  accessibilityLabel="正在加载当前 X 分区"
                  disabled
                />
              </Card>
            ) : props.errorCode || props.errorMessage ? (
              <Card
                testID="x_page_error_state"
                variant="filled"
                shape="large"
                containerColor="errorContainer"
                accessibilityLabel={`${currentTitle()}加载失败`}
                style={{
                  width: "100%",
                  maxWidth: 420,
                  padding: 20,
                  alignItems: "center",
                  rowGap: 10,
                }}
              >
                <Text style={{ fontSize: 15, fontWeight: "700", color: scheme().onErrorContainer }}>
                  {`${currentTitle()}加载失败`}
                </Text>
                <Text style={{ fontSize: 12.5, color: scheme().onErrorContainer, textAlign: "center" }}>
                  {props.errorMessage || `错误代码：${props.errorCode}`}
                </Text>
                <Button
                  testID="x_page_retry_btn"
                  variant="filled"
                  size="small"
                  label="重试"
                  accessibilityLabel="重试加载当前 X 分区"
                  disabled={!retryHandler}
                  onPress={() => retryHandler?.()}
                />
              </Card>
            ) : (
              <Card
                testID="x_page_empty_state"
                variant="outlined"
                shape="large"
                containerColor="surfaceContainerLow"
                accessibilityLabel={
                  props.emptyTitle ?? (isUnwired ? `${currentTitle()}未接入数据源` : `${currentTitle()}暂无内容`)
                }
                style={{
                  width: "100%",
                  maxWidth: 420,
                  padding: 20,
                  alignItems: "center",
                  rowGap: 10,
                }}
              >
                <Badge
                  inline
                  testID="x_page_empty_badge"
                  label={isUnwired ? "待接入数据源" : "空列表"}
                  accessibilityLabel={isUnwired ? "当前分区尚未接入数据源" : "当前分区为空列表"}
                  containerColor={isUnwired ? "secondaryContainer" : "surfaceContainerHigh"}
                  contentColor={isUnwired ? "onSecondaryContainer" : "onSurfaceVariant"}
                />
                <Text style={{ fontSize: 15, fontWeight: "700", color: scheme().onSurface }}>
                  {props.emptyTitle ?? (isUnwired ? `${currentTitle()}未接入数据源` : `${currentTitle()}暂无内容`)}
                </Text>
                <Text style={{ fontSize: 12.5, color: scheme().onSurfaceVariant, textAlign: "center" }}>
                  {props.emptyDescription ??
                    (isUnwired
                      ? "当前分区尚未接入数据源，请通过 bodySlot 传入视图内容或接入后端数据源后刷新。"
                      : "当前分区暂时没有可展示的数据，你可以稍后刷新重试。")}
                </Text>
                <Button
                  testID="x_page_empty_retry_btn"
                  variant="tonal"
                  size="small"
                  label={isUnwired ? "刷新检查" : "重新加载"}
                  accessibilityLabel={isUnwired ? "刷新检查当前分区数据源" : "重新加载当前分区"}
                  disabled={!retryHandler}
                  onPress={() => retryHandler?.()}
                />
              </Card>
            )}
          </View>
        )}
      </View>
    </View>
  );

  return (
    <View
      testID="x_page_root"
      accessibilityLabel="X 工作区页面"
      style={{
        flex: 1,
        width: "100%",
        flexDirection: "row",
        backgroundColor: scheme().surface,
      }}
    >
      {props.showSidebar ? (
        props.sidebarSlot ? (
          props.sidebarSlot
        ) : (
          <View
            testID="x_page_sidebar"
            style={{
              width: 184,
              padding: 12,
              rowGap: 6,
              backgroundColor: scheme().surfaceContainerLow,
            }}
          >
            <Each items={navItems} key={(item) => item.id}>
              {(item) => {
                const label =
                  item.unreadCount && item.unreadCount > 0
                    ? `${item.label} (${item.unreadCount})`
                    : item.label;
                return (
                  <Button
                    testID={`x_sidebar_nav_${item.id}`}
                    variant={activeSection() === item.id ? "tonal" : "text"}
                    size="small"
                    label={label}
                    accessibilityLabel={`导航至${label}`}
                    onPress={() => selectSection(item.id)}
                  />
                );
              }}
            </Each>
          </View>
        )
      ) : null}

      {mainPane}

      {props.detailSlot ? (
        <View
          testID="x_page_detail_slot"
          style={{
            width: compact ? "100%" : 420,
            backgroundColor: scheme().surfaceContainerLow,
          }}
        >
          {props.detailSlot}
        </View>
      ) : null}
    </View>
  );
}
