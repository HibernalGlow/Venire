// Rewrite of vendor/ptilo/flutter/lib/features/x/ptilo_x_sections.dart
import { Each, Input, Scroll, signal, Text, View, type VNode } from "nsh";
import { Badge, Button, Card, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  Tree__PtiloXFeedViews__buildEmbeddedPostsCollection,
  Tree__PtiloXFeedViews__buildViewModeBar,
  type XFeedLayoutMode,
  type XFeedPostItem,
} from "./ptilo_x_feed.gen";

export type XSearchMode = "posts" | "users" | "timeline";
export type XSearchProduct = "Top" | "Latest" | "Media";

export interface XAccountSlotItem {
  readonly id: string;
  readonly handle: string;
  readonly active?: boolean;
}

export interface XCapabilityItem {
  readonly label: string;
  readonly available: boolean;
}

export interface XUserResultItem {
  readonly id: string;
  readonly name?: string;
  readonly handle?: string;
  readonly followed?: boolean;
}

export interface XOverviewTabProps {
  readonly available?: boolean;
  readonly authenticated?: boolean;
  readonly hasSession?: boolean;
  readonly transport?: string;
  readonly busy?: boolean;
  readonly errorCode?: string | null;
  readonly notice?: string | null;
  readonly accountName?: string;
  readonly accountHandle?: string;
  readonly accountDescription?: string;
  readonly accountSlots?: readonly XAccountSlotItem[];
  readonly capabilities?: readonly XCapabilityItem[];
  readonly profileItems?: readonly XFeedPostItem[];
  readonly profileLoaded?: boolean;
  readonly profileHasMore?: boolean;
  readonly layoutMode?: XFeedLayoutMode;
  readonly cookieInput?: string;
  readonly onCookieInputChange?: (next: string) => void;
  readonly onImportSession?: () => void;
  readonly onOpenBrowser?: () => void;
  readonly onImportFromBrowser?: () => void;
  readonly onPushSession?: () => void;
  readonly onPullSession?: () => void;
  readonly onRevokeSession?: () => void;
  readonly onRefreshProfile?: () => void;
  readonly onLoadMoreProfile?: () => void;
  readonly onSelectAccountSlot?: (slot: XAccountSlotItem) => void;
  readonly onRemoveAccountSlot?: (slot: XAccountSlotItem) => void;
  readonly onChangeMode?: (mode: XFeedLayoutMode) => void;
}

export interface XSearchTabProps {
  readonly available?: boolean;
  readonly authenticated?: boolean;
  readonly hasSession?: boolean;
  readonly busy?: boolean;
  readonly errorCode?: string | null;
  readonly notice?: string | null;
  readonly mode?: XSearchMode;
  readonly product?: XSearchProduct;
  readonly query?: string;
  readonly queryCompleted?: boolean;
  readonly history?: readonly string[];
  readonly postResults?: readonly XFeedPostItem[];
  readonly userResults?: readonly XUserResultItem[];
  readonly hasMore?: boolean;
  readonly layoutMode?: XFeedLayoutMode;
  readonly onModeChange?: (mode: XSearchMode) => void;
  readonly onProductChange?: (product: XSearchProduct) => void;
  readonly onQueryChange?: (next: string) => void;
  readonly onSubmit?: () => void;
  readonly onLoadMore?: () => void;
  readonly onSelectHistory?: (term: string) => void;
  readonly onRemoveHistory?: (term: string) => void;
  readonly onClearHistory?: () => void;
  readonly onChangeLayoutMode?: (mode: XFeedLayoutMode) => void;
  readonly onOpenUser?: (user: XUserResultItem) => void;
  readonly onViewUserTimeline?: (user: XUserResultItem) => void;
  readonly onToggleFollowUser?: (user: XUserResultItem) => void;
}

/**
 * Reusable M3 surface card container matching `_PtiloXSections._buildSurfaceCard`.
 */
export function Tree__PtiloXSections__buildSurfaceCard(
  props: {
    readonly child?: VNode;
    readonly containerColor?: "surfaceContainerLow" | "secondaryContainer" | "errorContainer" | "primaryContainer";
    readonly accessibilityLabel?: string;
    readonly testID?: string;
  } = {},
): VNode {
  return (
    <Card
      testID={props.testID}
      variant={props.containerColor && props.containerColor !== "surfaceContainerLow" ? "filled" : "outlined"}
      shape="large"
      containerColor={props.containerColor ?? "surfaceContainerLow"}
      accessibilityLabel={props.accessibilityLabel ?? "X 信息卡片"}
      style={{ padding: 14, rowGap: 10 }}
    >
      {props.child ?? null}
    </Card>
  );
}

/**
 * Degraded service status banner matching `_PtiloXSections._buildDegradedBanner`.
 */
export function Tree__PtiloXSections__buildDegradedBanner(
  props: { readonly title?: string; readonly body?: string } = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  return (
    <Tree__PtiloXSections__buildSurfaceCard
      testID="x_degraded_banner"
      containerColor="secondaryContainer"
      accessibilityLabel={props.title ?? "X 服务降级提示"}
      child={
        <View style={{ rowGap: 4 }}>
          <Text style={{ fontSize: 13.5, fontWeight: "700", color: scheme().onSecondaryContainer }}>
            {props.title ?? "当前处于降级模式"}
          </Text>
          <Text style={{ fontSize: 12.5, color: scheme().onSecondaryContainer }}>
            {props.body ?? "X 在线服务暂不可用，当前仅支持查看本地缓存内容。"}
          </Text>
        </View>
      }
    />
  );
}

/**
 * Live feedback banner for errors or notices matching `_PtiloXSections._buildFeedbackBanner`.
 */
export function Tree__PtiloXSections__buildFeedbackBanner(
  props: { readonly errorCode?: string | null; readonly notice?: string | null } = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  if (props.errorCode) {
    return (
      <Tree__PtiloXSections__buildSurfaceCard
        testID="x_error_message"
        containerColor="errorContainer"
        accessibilityLabel={`错误：${props.errorCode}`}
        child={
          <Text style={{ fontSize: 12.5, color: scheme().onErrorContainer }}>
            {`错误代码：${props.errorCode}`}
          </Text>
        }
      />
    );
  }
  if (props.notice) {
    return (
      <Tree__PtiloXSections__buildSurfaceCard
        testID="x_notice_message"
        containerColor="primaryContainer"
        accessibilityLabel={`提示：${props.notice}`}
        child={
          <Text style={{ fontSize: 12.5, color: scheme().onPrimaryContainer }}>
            {props.notice}
          </Text>
        }
      />
    );
  }
  return <View style={{ display: "none" }} />;
}

/**
 * Account overview & session management tab matching `_PtiloXSections._buildOverviewTab`.
 */
export function Tree__PtiloXSections__buildOverviewTab(
  props: XOverviewTabProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const localCookie = signal(props.cookieInput ?? "");
  const cookieVal = () => (props.cookieInput !== undefined ? props.cookieInput : localCookie());

  const busy = props.busy ?? false;
  const authenticated = props.authenticated ?? false;
  const hasSession = props.hasSession ?? authenticated;
  const available = props.available ?? true;
  const handle = (props.accountHandle ?? "").trim().replace(/^@+/, "");
  const slots = props.accountSlots ?? [];
  const caps = props.capabilities ?? [];
  const profileItems = props.profileItems ?? [];

  return (
    <Scroll style={{ flex: 1, width: "100%", backgroundColor: scheme().surface }}>
      <View style={{ padding: 16, rowGap: 12, paddingBottom: 28 }}>
        {!available ? <Tree__PtiloXSections__buildDegradedBanner /> : null}
        {props.errorCode || props.notice ? (
          <Tree__PtiloXSections__buildFeedbackBanner errorCode={props.errorCode} notice={props.notice} />
        ) : null}

        {authenticated ? (
          <View style={{ rowGap: 10 }}>
            <Tree__PtiloXSections__buildSurfaceCard
              testID="x_profile_title"
              accessibilityLabel="当前登录账号资料"
              child={
                <View style={{ rowGap: 4 }}>
                  <Text style={{ fontSize: 16, fontWeight: "700", color: scheme().onSurface }}>
                    {props.accountName || (handle ? `@${handle}` : "我的 X 账号")}
                  </Text>
                  {handle ? (
                    <Text testID="x_profile_identity" style={{ fontSize: 13, color: scheme().onSurfaceVariant }}>
                      {`@${handle}`}
                    </Text>
                  ) : null}
                  {props.accountDescription ? (
                    <Text style={{ fontSize: 12.5, color: scheme().onSurface }}>
                      {props.accountDescription}
                    </Text>
                  ) : null}
                </View>
              }
            />

            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", rowGap: 6 }}>
              <Text style={{ fontSize: 15, fontWeight: "700", color: scheme().onSurface }}>
                我的动态
              </Text>
              <Tree__PtiloXFeedViews__buildViewModeBar
                layoutMode={props.layoutMode}
                busy={busy}
                onChangeMode={props.onChangeMode}
                onRefresh={props.onRefreshProfile}
              />
            </View>

            {profileItems.length > 0 ? (
              <Tree__PtiloXFeedViews__buildEmbeddedPostsCollection
                items={profileItems}
                layoutMode={props.layoutMode}
                sourcePrefix="x_profile"
              />
            ) : props.profileLoaded && !busy && !props.errorCode ? (
              <Tree__PtiloXSections__buildSurfaceCard
                child={<Text style={{ fontSize: 13, color: scheme().onSurfaceVariant }}>暂无动态记录</Text>}
              />
            ) : null}

            {props.profileHasMore ? (
              <Button
                testID="x_profile_load_more"
                variant="outlined"
                size="small"
                label="加载更多"
                accessibilityLabel="加载更多个人动态"
                disabled={busy}
                onPress={() => props.onLoadMoreProfile?.()}
              />
            ) : null}
          </View>
        ) : null}

        <Tree__PtiloXSections__buildSurfaceCard
          accessibilityLabel="会话状态与能力"
          child={
            <View style={{ rowGap: 10 }}>
              <Text style={{ fontSize: 15, fontWeight: "700", color: scheme().onSurface }}>
                会话状态
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 6 }}>
                <Badge
                  inline
                  testID="x_auth_status_chip"
                  label={authenticated ? "已验证登录" : hasSession ? "待验证会话" : "未登录"}
                  accessibilityLabel={authenticated ? "已验证登录" : hasSession ? "待验证会话" : "未登录"}
                  containerColor={authenticated ? "primaryContainer" : "secondaryContainer"}
                  contentColor={authenticated ? "onPrimaryContainer" : "onSecondaryContainer"}
                />
                <Badge
                  inline
                  testID="x_transport_chip"
                  label={`通道: ${props.transport ?? "none"}`}
                  accessibilityLabel={`当前传输通道 ${props.transport ?? "none"}`}
                  containerColor="surfaceContainerHigh"
                  contentColor="onSurfaceVariant"
                />
              </View>

              {slots.length > 0 ? (
                <View style={{ rowGap: 6 }}>
                  <Text style={{ fontSize: 12.5, fontWeight: "600", color: scheme().onSurfaceVariant }}>
                    {`已记录账号 (${slots.length})`}
                  </Text>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
                    <Each items={slots} key={(s) => `${s.id}-${s.handle}`}>
                      {(slot) => (
                        <Chip
                          testID={`x_account_slot_${slot.handle}`}
                          variant="filter"
                          selected={slot.active ?? false}
                          label={`@${slot.handle}`}
                          accessibilityLabel={`切换账号 @${slot.handle}`}
                          onPress={() => props.onSelectAccountSlot?.(slot)}
                        />
                      )}
                    </Each>
                  </View>
                </View>
              ) : null}

              {caps.length > 0 ? (
                <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
                  <Each items={caps} key={(c) => c.label}>
                    {(cap) => (
                      <Badge
                        inline
                        label={`${cap.label} · ${cap.available ? "可用" : "受限"}`}
                        accessibilityLabel={`${cap.label}${cap.available ? "可用" : "受限"}`}
                        containerColor={cap.available ? "secondaryContainer" : "surfaceContainerHigh"}
                        contentColor={cap.available ? "onSecondaryContainer" : "onSurfaceVariant"}
                      />
                    )}
                  </Each>
                </View>
              ) : null}
            </View>
          }
        />

        <Tree__PtiloXSections__buildSurfaceCard
          accessibilityLabel="导入与同步会话"
          child={
            <View style={{ rowGap: 10 }}>
              <Text style={{ fontSize: 15, fontWeight: "700", color: scheme().onSurface }}>
                会话导入与同步
              </Text>
              <Input
                testID="x_cookie_json_input"
                value={cookieVal()}
                placeholder="粘贴浏览器导出的 Cookie JSON"
                accessibilityLabel="输入 Cookie JSON"
                onChange={(v) => {
                  localCookie.set(v);
                  props.onCookieInputChange?.(v);
                }}
                style={{
                  minHeight: 72,
                  borderRadius: 10,
                  paddingHorizontal: 10,
                  paddingVertical: 8,
                  backgroundColor: scheme().surfaceContainerHigh,
                  color: scheme().onSurface,
                }}
              />
              <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 6 }}>
                <Button
                  testID="x_import_session_btn"
                  variant="filled"
                  size="small"
                  label="导入会话"
                  accessibilityLabel="导入 Cookie JSON 会话"
                  disabled={busy || cookieVal().trim().length === 0}
                  onPress={() => props.onImportSession?.()}
                />
                <Button
                  testID="x_open_browser_btn"
                  variant="outlined"
                  size="small"
                  label="打开浏览器登录"
                  accessibilityLabel="打开浏览器登录 X"
                  disabled={busy}
                  onPress={() => props.onOpenBrowser?.()}
                />
                <Button
                  testID="x_import_from_browser_btn"
                  variant="tonal"
                  size="small"
                  label="从浏览器导入"
                  accessibilityLabel="从浏览器自动导入 X 会话"
                  disabled={busy}
                  onPress={() => props.onImportFromBrowser?.()}
                />
              </View>
              <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 6 }}>
                <Button
                  testID="x_push_session_btn"
                  variant="tonal"
                  size="extraSmall"
                  label="推送同步"
                  accessibilityLabel="推送 X 会话到云端"
                  disabled={busy || !hasSession}
                  onPress={() => props.onPushSession?.()}
                />
                <Button
                  testID="x_pull_session_btn"
                  variant="tonal"
                  size="extraSmall"
                  label="拉取同步"
                  accessibilityLabel="从云端拉取 X 会话"
                  disabled={busy}
                  onPress={() => props.onPullSession?.()}
                />
                <Button
                  testID="x_revoke_session_btn"
                  variant="outlined"
                  size="extraSmall"
                  label="注销会话"
                  accessibilityLabel="注销当前 X 会话"
                  disabled={busy || !hasSession}
                  onPress={() => props.onRevokeSession?.()}
                />
              </View>
            </View>
          }
        />
      </View>
    </Scroll>
  );
}

/**
 * User search result row card matching `_PtiloXSections._buildUserResultCard`.
 */
export function Tree__PtiloXSections__buildUserResultCard(
  props: {
    readonly user?: XUserResultItem;
    readonly canInteract?: boolean;
    readonly onOpenUser?: (user: XUserResultItem) => void;
    readonly onViewTimeline?: (user: XUserResultItem) => void;
    readonly onToggleFollow?: (user: XUserResultItem) => void;
  } = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const user = props.user;
  if (!user) {
    return (
      <Tree__PtiloXSections__buildSurfaceCard
        child={<Text style={{ fontSize: 12.5, color: scheme().onSurfaceVariant }}>无用户数据</Text>}
      />
    );
  }
  const handle = (user.handle ?? "").trim().replace(/^@+/, "");
  const name = (user.name ?? "").trim() || handle || user.id;
  const enabled = props.canInteract ?? true;

  return (
    <Tree__PtiloXSections__buildSurfaceCard
      testID={`x_user_result_${user.id}`}
      accessibilityLabel={`用户 ${name}`}
      child={
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 10 }}>
          <View
            role="button"
            accessibilityLabel={`查看用户 ${name} 主页`}
            onPress={() => props.onOpenUser?.(user)}
            style={{ flex: 1, minWidth: 0, rowGap: 2 }}
          >
            <Text style={{ fontSize: 14, fontWeight: "700", color: scheme().onSurface }}>
              {name}
            </Text>
            {handle ? (
              <Text style={{ fontSize: 12, color: scheme().onSurfaceVariant }}>
                {`@${handle}`}
              </Text>
            ) : null}
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}>
            <Button
              testID={`x_view_timeline_btn_${user.id}`}
              variant="text"
              size="extraSmall"
              label="动态"
              accessibilityLabel={`查看 ${name} 的动态`}
              disabled={!enabled || !user.id}
              onPress={() => props.onViewTimeline?.(user)}
            />
            <Button
              testID={`x_follow_btn_${user.id}`}
              variant={user.followed ? "outlined" : "tonal"}
              size="extraSmall"
              label={user.followed ? "已关注" : "关注"}
              accessibilityLabel={user.followed ? `取消关注 ${name}` : `关注 ${name}`}
              disabled={!enabled || !user.id}
              onPress={() => props.onToggleFollow?.(user)}
            />
          </View>
        </View>
      }
    />
  );
}

/**
 * Search & user timeline tab matching `_PtiloXSections._buildSearchTab`.
 */
export function Tree__PtiloXSections__buildSearchTab(
  props: XSearchTabProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const localMode = signal<XSearchMode>(props.mode ?? "posts");
  const localProduct = signal<XSearchProduct>(props.product ?? "Top");
  const localQuery = signal(props.query ?? "");

  const mode = () => props.mode ?? localMode();
  const product = () => props.product ?? localProduct();
  const query = () => (props.query !== undefined ? props.query : localQuery());
  const available = props.available ?? true;
  const authenticated = props.authenticated ?? true;
  const busy = props.busy ?? false;
  const onlineReady = available && authenticated;
  const history = props.history ?? [];
  const posts = props.postResults ?? [];
  const users = props.userResults ?? [];

  const modes: readonly { readonly id: XSearchMode; readonly label: string }[] = [
    { id: "posts", label: "帖子" },
    { id: "users", label: "用户" },
    { id: "timeline", label: "用户时间线" },
  ];
  const products: readonly { readonly id: XSearchProduct; readonly label: string }[] = [
    { id: "Top", label: "热门" },
    { id: "Latest", label: "最新" },
    { id: "Media", label: "媒体" },
  ];

  return (
    <Scroll style={{ flex: 1, width: "100%", backgroundColor: scheme().surface }}>
      <View style={{ padding: 16, rowGap: 12, paddingBottom: 28 }}>
        {!available ? (
          <Tree__PtiloXSections__buildDegradedBanner />
        ) : !authenticated ? (
          <Tree__PtiloXSections__buildSurfaceCard
            containerColor="secondaryContainer"
            child={
              <Text style={{ fontSize: 12.5, color: scheme().onSecondaryContainer }}>
                {props.hasSession ? "请先验证当前 X 会话后再进行检索。" : "请先登录 X 账号后再进行检索。"}
              </Text>
            }
          />
        ) : null}

        {props.errorCode || props.notice ? (
          <Tree__PtiloXSections__buildFeedbackBanner errorCode={props.errorCode} notice={props.notice} />
        ) : null}

        <Tree__PtiloXSections__buildSurfaceCard
          accessibilityLabel="X 搜索条件"
          child={
            <View style={{ rowGap: 10 }}>
              <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", rowGap: 6 }}>
                <View testID="x_search_mode_switch" style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
                  <Each items={modes} key={(m) => m.id}>
                    {(m) => (
                      <Chip
                        variant="filter"
                        label={m.label}
                        selected={mode() === m.id}
                        accessibilityLabel={`切换搜索模式：${m.label}`}
                        onPress={() => {
                          localMode.set(m.id);
                          props.onModeChange?.(m.id);
                        }}
                      />
                    )}
                  </Each>
                </View>
                {mode() !== "users" ? (
                  <Tree__PtiloXFeedViews__buildViewModeBar
                    layoutMode={props.layoutMode}
                    onChangeMode={props.onChangeLayoutMode}
                  />
                ) : null}
              </View>

              {mode() === "posts" ? (
                <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
                  <Each items={products} key={(p) => p.id}>
                    {(p) => (
                      <Chip
                        testID={`x_search_product_${p.id}`}
                        variant="filter"
                        label={p.label}
                        selected={product() === p.id}
                        accessibilityLabel={`排序方式：${p.label}`}
                        onPress={() => {
                          localProduct.set(p.id);
                          props.onProductChange?.(p.id);
                        }}
                      />
                    )}
                  </Each>
                </View>
              ) : null}

              {history.length > 0 ? (
                <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 6, rowGap: 6 }}>
                  <Each items={history} key={(term, idx) => `${term}-${idx}`}>
                    {(term) => (
                      <Chip
                        variant="assist"
                        label={term}
                        accessibilityLabel={`使用历史关键词 ${term}`}
                        onPress={() => {
                          localQuery.set(term);
                          props.onSelectHistory?.(term);
                        }}
                      />
                    )}
                  </Each>
                  <Button
                    variant="text"
                    size="extraSmall"
                    label="清空历史"
                    accessibilityLabel="清空搜索历史"
                    onPress={() => props.onClearHistory?.()}
                  />
                </View>
              ) : null}

              <Input
                testID="x_search_query_input"
                value={query()}
                placeholder={mode() === "timeline" ? "输入用户 ID" : "输入搜索关键词"}
                accessibilityLabel="搜索输入框"
                onChange={(v) => {
                  localQuery.set(v);
                  props.onQueryChange?.(v);
                }}
                style={{
                  borderRadius: 10,
                  paddingHorizontal: 12,
                  paddingVertical: 9,
                  backgroundColor: scheme().surfaceContainerHigh,
                  color: scheme().onSurface,
                }}
              />

              <Button
                testID="x_search_submit_btn"
                variant="filled"
                size="small"
                label={busy ? "搜索中…" : "搜索"}
                accessibilityLabel="执行 X 搜索"
                disabled={!onlineReady || busy || query().trim().length === 0}
                onPress={() => props.onSubmit?.()}
              />
            </View>
          }
        />

        {mode() === "users" ? (
          users.length > 0 ? (
            <View style={{ rowGap: 8 }}>
              <Each items={users} key={(u) => u.id}>
                {(user) => (
                  <Tree__PtiloXSections__buildUserResultCard
                    user={user}
                    canInteract={onlineReady && !busy}
                    onOpenUser={props.onOpenUser}
                    onViewTimeline={props.onViewUserTimeline}
                    onToggleFollow={props.onToggleFollowUser}
                  />
                )}
              </Each>
            </View>
          ) : props.queryCompleted && onlineReady && !busy ? (
            <Text style={{ fontSize: 13, color: scheme().onSurfaceVariant, textAlign: "center" }}>
              未找到匹配用户
            </Text>
          ) : null
        ) : posts.length > 0 ? (
          <Tree__PtiloXFeedViews__buildEmbeddedPostsCollection
            items={posts}
            layoutMode={props.layoutMode}
            sourcePrefix="x_search"
          />
        ) : props.queryCompleted && onlineReady && !busy ? (
          <Text style={{ fontSize: 13, color: scheme().onSurfaceVariant, textAlign: "center" }}>
            未找到匹配帖子
          </Text>
        ) : null}

        {props.hasMore && onlineReady ? (
          <Button
            testID="x_load_more_btn"
            variant="outlined"
            size="small"
            label="加载更多"
            accessibilityLabel="加载更多搜索结果"
            disabled={busy}
            onPress={() => props.onLoadMore?.()}
          />
        ) : null}
      </View>
    </Scroll>
  );
}
