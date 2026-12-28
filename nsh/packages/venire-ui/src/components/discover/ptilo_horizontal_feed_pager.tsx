// Rewrite of vendor/ptilo/flutter/lib/features/discover/ptilo_horizontal_feed_pager.dart
import { Each, Scroll, signal, Text, View, type VNode } from "nsh";
import { Badge, Button, Card, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloFeedPagerScopeProps {
  readonly currentPage?: number;
  readonly pageCount?: number;
  readonly onSelectPage?: (page: number) => void;
  readonly children?: VNode;
}

export interface PtiloHorizontalFeedPagerProps {
  readonly pages?: readonly VNode[];
  readonly currentPage?: number;
  readonly totalPages?: number;
  readonly wheelPagingEnabled?: boolean;
  readonly hasMore?: boolean;
  readonly onPageChange?: (page: number) => void;
  readonly onToggleWheelPaging?: (enabled: boolean) => void;
  readonly onEndReached?: () => void;
  readonly onFirstPage?: () => void;
}

export interface PtiloPageDotStripProps {
  readonly currentPage?: number;
  readonly pageCount?: number;
  readonly maxVisibleDots?: number;
  readonly onSelectPage?: (page: number) => void;
}

export interface PtiloHorizontalMasonrySliverProps<T = unknown> {
  readonly items?: readonly T[];
  readonly pageSize?: number;
  readonly currentPage?: number;
  readonly renderItem?: (item: T, index: number) => VNode;
  readonly onPageChange?: (page: number) => void;
}

/**
 * Lightweight scope container for horizontal feed pager state.
 */
export function Tree_PtiloFeedPagerScope_maybeOf(
  props: PtiloFeedPagerScopeProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const current = props.currentPage ?? 0;
  const count = props.pageCount ?? 1;

  return (
    <View
      testID="ptilo_feed_pager_scope"
      accessibilityLabel={`分页作用域：第 ${current + 1} / ${Math.max(1, count)} 页`}
      style={{ flex: 1, width: "100%", backgroundColor: scheme().surface }}
    >
      {props.children ?? null}
    </View>
  );
}

/**
 * Compact page indicator dot strip matching `_PageDotStrip`.
 */
export function Tree__PageDotStrip_build(
  props: PtiloPageDotStripProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const count = Math.max(1, props.pageCount ?? 1);
  const current = Math.max(0, Math.min(props.currentPage ?? 0, count - 1));
  const maxDots = Math.max(3, props.maxVisibleDots ?? 9);
  const indices = Array.from({ length: Math.min(count, maxDots) }, (_, i) => i);

  return (
    <View
      testID="ptilo_page_dot_strip"
      accessibilityLabel={`页码指示器：第 ${current + 1} 页，共 ${count} 页`}
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        columnGap: 6,
      }}
    >
      <Each items={indices} key={(idx) => `dot-${idx}`}>
        {(idx) => {
          const active = idx === current;
          return (
            <View
              role="button"
              testID={`ptilo_page_dot_${idx}`}
              accessibilityLabel={`跳转到第 ${idx + 1} 页`}
              onPress={() => props.onSelectPage?.(idx)}
              style={{
                width: active ? 18 : 7,
                height: 7,
                borderRadius: 99,
                backgroundColor: active ? scheme().primary : scheme().outlineVariant,
              }}
            />
          );
        }}
      </Each>
      {count > maxDots ? (
        <Text style={{ fontSize: 11, color: scheme().onSurfaceVariant }}>
          {`${current + 1}/${count}`}
        </Text>
      ) : null}
    </View>
  );
}

/**
 * Wrapper around a single horizontal feed page slot.
 */
export function Tree__HorizontalFeedPageWrapperState_build(
  props: {
    readonly pageIndex?: number;
    readonly active?: boolean;
    readonly child?: VNode;
  } = {},
): VNode {
  const pageIndex = props.pageIndex ?? 0;
  return (
    <View
      testID={`ptilo_horizontal_page_${pageIndex}`}
      accessibilityLabel={`第 ${pageIndex + 1} 页内容`}
      style={{ flex: 1, width: "100%", minWidth: 0 }}
    >
      {props.child ?? null}
    </View>
  );
}

/**
 * Horizontal feed pager with previous/next controls, jump-to-first, and wheel toggle.
 */
export function Tree__PtiloHorizontalFeedPagerState_build(
  props: PtiloHorizontalFeedPagerProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const pages = props.pages ?? [];
  const total = Math.max(1, props.totalPages ?? (pages.length || 1));
  const localPage = signal(Math.max(0, Math.min(props.currentPage ?? 0, total - 1)));
  const localWheel = signal(props.wheelPagingEnabled ?? true);

  const page = () =>
    Math.max(0, Math.min(props.currentPage ?? localPage(), total - 1));
  const wheelEnabled = () => props.wheelPagingEnabled ?? localWheel();

  const goTo = (next: number) => {
    const clamped = Math.max(0, Math.min(next, total - 1));
    localPage.set(clamped);
    props.onPageChange?.(clamped);
    if (clamped === total - 1 && props.hasMore) {
      props.onEndReached?.();
    }
  };

  return (
    <View
      testID="ptilo_horizontal_feed_pager"
      accessibilityLabel={`横向分页容器：第 ${page() + 1} / ${total} 页`}
      style={{ flex: 1, width: "100%", rowGap: 10, backgroundColor: scheme().surface }}
    >
      <View style={{ flex: 1, width: "100%", minHeight: 0 }}>
        {pages.length > 0 ? (
          <Tree__HorizontalFeedPageWrapperState_build
            pageIndex={page()}
            active
            child={pages[page()] ?? pages[0]}
          />
        ) : (
          <Card
            variant="outlined"
            shape="large"
            containerColor="surfaceContainerLow"
            accessibilityLabel="当前分页暂无内容"
            style={{ padding: 20, alignItems: "center" }}
          >
            <Text style={{ fontSize: 13, color: scheme().onSurfaceVariant }}>
              暂无分页内容
            </Text>
          </Card>
        )}
      </View>

      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 8,
          rowGap: 6,
          paddingHorizontal: 12,
          paddingBottom: 8,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}>
          <Button
            testID="ptilo_pager_prev_btn"
            variant="outlined"
            size="extraSmall"
            label="上一页"
            accessibilityLabel={page() <= 0 ? "上一页（已到首页）" : "切换到上一页"}
            disabled={page() <= 0}
            onPress={() => goTo(page() - 1)}
          />
          <Button
            testID="ptilo_pager_first_btn"
            variant="text"
            size="extraSmall"
            label="回到第 1 页"
            accessibilityLabel="回到第 1 页"
            disabled={page() <= 0}
            onPress={() => {
              goTo(0);
              props.onFirstPage?.();
            }}
          />
          <Button
            testID="ptilo_pager_next_btn"
            variant="tonal"
            size="extraSmall"
            label="下一页"
            accessibilityLabel={page() >= total - 1 ? "下一页（已到末页）" : "切换到下一页"}
            disabled={page() >= total - 1}
            onPress={() => goTo(page() + 1)}
          />
        </View>

        <Tree__PageDotStrip_build
          currentPage={page()}
          pageCount={total}
          onSelectPage={goTo}
        />

        <Chip
          testID="ptilo_pager_wheel_chip"
          variant="filter"
          selected={wheelEnabled()}
          label="滚轮切页"
          accessibilityLabel={wheelEnabled() ? "关闭滚轮切页" : "开启滚轮切页"}
          onPress={() => {
            const next = !wheelEnabled();
            localWheel.set(next);
            props.onToggleWheelPaging?.(next);
          }}
        />
      </View>
    </View>
  );
}

/**
 * Sliced horizontal masonry view matching `PtiloHorizontalMasonrySliver`.
 */
export function Tree_PtiloHorizontalMasonrySliver_build<T = unknown>(
  props: PtiloHorizontalMasonrySliverProps<T> = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const items = props.items ?? [];
  const pageSize = Math.max(1, props.pageSize ?? 12);
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const current = Math.max(0, Math.min(props.currentPage ?? 0, totalPages - 1));
  const slice = items.slice(current * pageSize, (current + 1) * pageSize);

  return (
    <View
      testID="ptilo_horizontal_masonry_sliver"
      style={{ flex: 1, width: "100%", rowGap: 10 }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Badge
          inline
          label={`第 ${current + 1} / ${totalPages} 页`}
          accessibilityLabel={`当前第 ${current + 1} 页，共 ${totalPages} 页`}
          containerColor="secondaryContainer"
          contentColor="onSecondaryContainer"
        />
        <Text style={{ fontSize: 12, color: scheme().onSurfaceVariant }}>
          {`本页 ${slice.length} 项 · 共 ${items.length} 项`}
        </Text>
      </View>
      <Scroll style={{ flex: 1, width: "100%" }}>
        <View style={{ rowGap: 8 }}>
          <Each items={slice} key={(_, idx) => `hm-${current}-${idx}`}>
            {(item, idx) =>
              props.renderItem ? (
                props.renderItem(item, current * pageSize + idx)
              ) : (
                <Card
                  variant="outlined"
                  shape="large"
                  containerColor="surfaceContainerLow"
                  accessibilityLabel={`第 ${current * pageSize + idx + 1} 项`}
                  style={{ padding: 12 }}
                >
                  <Text style={{ fontSize: 12.5, color: scheme().onSurface }}>
                    {`#${current * pageSize + idx + 1}`}
                  </Text>
                </Card>
              )
            }
          </Each>
        </View>
      </Scroll>
    </View>
  );
}
