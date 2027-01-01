import { VenireWindowChromeContext } from "../chrome/venire_window_chrome_parity";
import { SystemMaterial } from "../chrome/system_material";
// Full NSH TSX replica of vendor/ptilo/flutter/lib/features/x/ptilo_x_page.dart
// Uses shared VenireSidebar (matching PtiloStandaloneSiteShell in ptilo_workspace_sites.dart),
// connected ButtonGroup section switch, embedded zero-top-inset mode,
// bubble stage overlay host, and theme-safe error banners.

import { Scroll, signal, Text, View, type JSX } from "nsh";
import { Badge, Button, ButtonGroup, ButtonGroupItem, Card, Divider } from "nsh-m3";
import type { VenireThemeMode } from "../../tokens/venire_theme";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import type { VenireGlyphName } from "../icons/VenireGlyph";
import {
  VenireSidebar,
  type VenireSidebarDestinationSpec,
} from "../sidebar/VenireSidebar";
import type { VenireSidebarWorkspaceSpec } from "../sidebar/VenireSidebarWorkspaceHeader";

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
  readonly embedded?: boolean;
  readonly topChromeCollapsed?: boolean;
  readonly showTopBar?: boolean;
  readonly showMobileSectionSwitch?: boolean;
  readonly showSidebar?: boolean;
  readonly sidebarExpanded?: boolean;
  readonly workspaces?: readonly VenireSidebarWorkspaceSpec[];
  readonly activeWorkspaceId?: string;
  readonly themeMode?: VenireThemeMode;
  readonly backgroundShapes?: boolean;
  readonly overlapShapes?: boolean;
  readonly layeredIcon?: boolean;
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
  readonly bubbleFocused?: boolean;
  readonly topBarSlot?: JSX.Element;
  readonly sidebarSlot?: JSX.Element;
  readonly mobileSwitchSlot?: JSX.Element;
  readonly bodySlot?: JSX.Element;
  readonly detailSlot?: JSX.Element;
  readonly bubbleStageSlot?: JSX.Element;
  readonly onSelectSection?: (section: PtiloXSectionId) => void;
  readonly onToggleSidebarExpand?: () => void;
  readonly onSelectWorkspace?: (workspaceId: string) => void;
  readonly onManageWorkspaces?: () => void;
  readonly onCustomizeSidebar?: () => void;
  readonly onRefresh?: () => void;
  readonly onRetry?: () => void;
  readonly onSync?: () => void;
  readonly onOpenCompose?: () => void;
  readonly onOpenDiscover?: () => void;
  readonly onOpenHistory?: () => void;
  readonly onOpenLayoutPopover?: () => void;
  readonly onOpenSettings?: () => void;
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

const X_SIDEBAR_META: Record<
  PtiloXSectionId,
  {
    readonly glyph: VenireGlyphName;
    readonly group: string;
    readonly family: VenireSidebarDestinationSpec["family"];
  }
> = {
  home: { glyph: "home", group: "浏览", family: "blue" },
  following: { glyph: "heart", group: "浏览", family: "red" },
  search: { glyph: "search", group: "浏览", family: "cyan" },
  notifications: { glyph: "bell", group: "互动", family: "amber" },
  lists: { glyph: "menu", group: "互动", family: "violet" },
  dm: { glyph: "comment", group: "互动", family: "green" },
  account: { glyph: "account", group: "账户", family: "blue" },
  settings: { glyph: "settings", group: "账户", family: "teal" },
};

/**
 * Builds `VenireSidebar` destination specs for the standalone X site
 * (`PtiloStandaloneSiteShell` parity in `ptilo_workspace_sites.dart`).
 */
export function buildXSidebarDestinations(
  options: {
    readonly notificationsUnread?: number;
    readonly dmUnread?: number;
    readonly includeSettings?: boolean;
  } = {},
): readonly VenireSidebarDestinationSpec[] {
  const includeSettings = options.includeSettings ?? true;
  return DEFAULT_SECTION_ITEMS.filter(
    (item) => item.id !== "settings" || includeSettings,
  ).map((item) => {
    const meta = X_SIDEBAR_META[item.id];
    const unread =
      item.id === "notifications"
        ? (options.notificationsUnread ?? 0)
        : item.id === "dm"
          ? (options.dmUnread ?? 0)
          : 0;
    return {
      testID: `x_sidebar_nav_${item.id}`,
      id: item.id,
      label: unread > 0 ? `${item.label} (${unread})` : item.label,
      glyph: meta.glyph,
      group: meta.group,
      family: meta.family,
    };
  });
}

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
 * Top-level X workspace page shell matching `_PtiloXPageState.build`
 * and `PtiloStandaloneSiteShell` (`VenireSidebar`).
 */
export function Tree__PtiloXPageState_build(
  props: PtiloXPageProps = {},
): JSX.Element {
  const material = SystemMaterial();
  const chrome = VenireWindowChromeContext();
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const localSection = signal<PtiloXSectionId>(props.activeSection ?? "home");
  const localSidebarExpanded = signal<boolean>(props.sidebarExpanded ?? true);

  const activeSection = () => props.activeSection ?? localSection();
  const sidebarExpanded = () => props.sidebarExpanded ?? localSidebarExpanded();
  const busy = props.busy ?? false;
  const loading = props.loading ?? false;
  const compact = props.compact ?? false;
  const embedded = props.embedded ?? false;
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

  const sidebarDestinations = () =>
    buildXSidebarDestinations({
      notificationsUnread: props.notificationsUnread,
      dmUnread: props.dmUnread,
      includeSettings: true,
    });

  const mainPane = (
    <View
      testID="x-content"
      style={{
        flex: 1,
        minWidth: 0,
        backgroundColor: material.content(scheme().surface),
      }}
    >
      {showTopBar && !collapsed ? (
        <View
          testID="x_page_top_chrome"
          desktop={!embedded && chrome().contentUnderTitleBar ? { windowDrag: true } : undefined}
          style={{
            paddingHorizontal: compact ? 12 : 16,
            paddingTop: embedded ? 0 : 10,
            paddingBottom: embedded ? 4 : 8,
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
                    containerColor="surfaceContainerHigh"
                    contentColor="onSurfaceVariant"
                  />
                ) : null}
              </View>

              <ButtonGroup variant="connected" size="extraSmall" spacing={2} accessibilityLabel="X 顶部操作">
                {props.onOpenHistory ? (
                  <ButtonGroupItem
                    testID="x_recommend_history_btn"
                    label="历史"
                    accessibilityLabel="打开推荐历史"
                    onPress={props.onOpenHistory}
                  />
                ) : null}
                {props.onOpenDiscover ? (
                  <ButtonGroupItem
                    testID="x_discover_btn"
                    label="发现"
                    accessibilityLabel="打开发现与趋势"
                    onPress={props.onOpenDiscover}
                  />
                ) : null}
                {props.onOpenLayoutPopover ? (
                  <ButtonGroupItem
                    testID="x_layout_popover_btn"
                    label="布局"
                    accessibilityLabel="打开布局与样式设置"
                    onPress={props.onOpenLayoutPopover}
                  />
                ) : null}
                {props.onSync ? (
                  <ButtonGroupItem
                    testID="x_sync_btn"
                    label="同步"
                    accessibilityLabel="同步 X 数据"
                    onPress={props.onSync}
                  />
                ) : null}
                {props.onOpenCompose ? (
                  <ButtonGroupItem
                    testID="x_compose_btn"
                    selected={true}
                    label="发帖"
                    accessibilityLabel="发布新帖子"
                    disabled={props.authenticated === false || props.available === false}
                    onPress={props.onOpenCompose}
                  />
                ) : null}
                {props.onOpenSettings ? (
                  <ButtonGroupItem
                    testID="x_settings_btn"
                    label="设置"
                    accessibilityLabel="打开 X 设置"
                    onPress={props.onOpenSettings}
                  />
                ) : null}
                <ButtonGroupItem
                  testID="x_refresh_capabilities_btn"
                  label={busy ? "刷新中…" : "刷新"}
                  accessibilityLabel="刷新当前 X 页面"
                  disabled={busy}
                  onPress={() => props.onRefresh?.()}
                />
              </ButtonGroup>
            </View>
          )}

          {showMobileSwitch ? (
            props.mobileSwitchSlot ? (
              props.mobileSwitchSlot
            ) : (
              <Scroll horizontal scrollbar={false} style={{ width: "100%" }}>
                <View testID="x_mobile_section_switch" style={{ paddingBottom: 2 }}>
                  <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
                    {navItems.map((item) => {
                      const label =
                        item.unreadCount && item.unreadCount > 0
                          ? `${item.label} (${item.unreadCount})`
                          : item.label;
                      return (
                        <ButtonGroupItem
                          testID={`x_section_chip_${item.id}`}
                          selected={activeSection() === item.id}
                          accessibilityLabel={`切换到${label}`}
                          onPress={() => selectSection(item.id)}
                        >
                          {label}
                        </ButtonGroupItem>
                      );
                    })}
                  </ButtonGroup>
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
            containerColor={props.errorCode ? "surfaceContainer" : "primaryContainer"}
            accessibilityLabel={props.errorCode ? `错误 ${props.errorCode}` : `提示 ${props.notice ?? ""}`}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 8,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              columnGap: 8,
              borderWidth: props.errorCode ? 1 : 0,
              borderColor: props.errorCode ? scheme().error : "transparent",
            }}
          >
            <Text
              style={{
                flex: 1,
                fontSize: 12.5,
                color: props.errorCode ? scheme().error : scheme().onPrimaryContainer,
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



      <View style={{ flex: 1, minHeight: 0, width: "100%" }}>
        {props.bubbleStageSlot && props.bubbleFocused ? (
          props.bubbleStageSlot
        ) : props.bodySlot ? (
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
                containerColor="surfaceContainer"
                accessibilityLabel={`${currentTitle()}加载失败`}
                style={{
                  width: "100%",
                  maxWidth: 420,
                  padding: 20,
                  alignItems: "center",
                  rowGap: 10,
                  borderWidth: 1,
                  borderColor: scheme().error,
                }}
              >
                <Text style={{ fontSize: 15, fontWeight: "700", color: scheme().error }}>
                  {`${currentTitle()}加载失败`}
                </Text>
                <Text style={{ fontSize: 12.5, color: scheme().error, textAlign: "center" }}>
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
                      ? "当前分区尚未接入数据源，接入后端数据源后可刷新查看内容。"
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
        backgroundColor: material.content(scheme().surface),
      }}
    >
      {props.showSidebar ? (
        props.sidebarSlot ? (
          props.sidebarSlot
        ) : (
          <View testID="x_page_sidebar" style={{ height: "100%", flexShrink: 0 }}>
            <VenireSidebar
              destinations={sidebarDestinations()}
              selectedId={activeSection}
              onSelect={(id) => selectSection(id as PtiloXSectionId)}
              workspaces={props.workspaces ?? []}
              activeWorkspaceId={() => props.activeWorkspaceId ?? props.workspaces?.[0]?.id ?? ""}
              onSelectWorkspace={(id) => props.onSelectWorkspace?.(id)}
              onManageWorkspaces={props.onManageWorkspaces}
              expanded={sidebarExpanded}
              onToggleExpand={() => {
                localSidebarExpanded.set(!sidebarExpanded());
                props.onToggleSidebarExpand?.();
              }}
              onCustomize={props.onCustomizeSidebar}
              isDark={() => theme().isDark}
              themeMode={props.themeMode ? () => props.themeMode! : undefined}
              backgroundShapes={
                props.backgroundShapes !== undefined ? () => props.backgroundShapes! : undefined
              }
              overlapShapes={
                props.overlapShapes !== undefined ? () => props.overlapShapes! : undefined
              }
              layeredIcon={props.layeredIcon !== undefined ? () => props.layeredIcon! : undefined}
            />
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
