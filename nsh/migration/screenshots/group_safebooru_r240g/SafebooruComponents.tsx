/**
 * Safebooru domain UI compositions built strictly on `nsh-m3@0.3.3` controls
 * and dynamic `ColorScheme` tokens.
 *
 * Rules enforced:
 * - Zero hardcoded hex colors
 * - No legacy line-clamp prop
 * - No inline vector markup (Canvas glyph mark only)
 * - Complete `accessibilityLabel` on interactive controls, glyph mark, and badges
 */

import { Canvas, Image, Scroll, Text, View } from "nsh";
import {
  Badge,
  Button,
  Card,
  Chip,
  SearchBar,
  type ColorScheme,
} from "nsh-m3";
import {
  resolveBooruCardTitle,
  type SiteFeedWorkItem,
} from "../../../packages/venire-ui/src/components/sites";
import {
  resolveSafebooruRatingBadge,
  SAFEBOORU_FILTER_OPTIONS,
  type SafebooruTagCategoryFilter,
} from "./safebooru_contract";

/**
 * 1:1 port of `_gSiteSafebooru` from `vendor/ptilo/flutter/lib/shell/ptilo_site_glyphs.dart:177-195`:
 * Soft shield outline + centered `S` safety mark.
 */
export function SafebooruGlyphMark(props: {
  readonly size: number;
  readonly color: string;
  readonly accessibilityLabel?: string;
}) {
  const s = props.size;
  return (
    <Canvas
      role="image"
      accessibilityLabel={props.accessibilityLabel ?? "Safebooru 盾徽图标"}
      style={{ width: s, height: s }}
      draw={(ctx, dim) => {
        const u = Math.min(dim.width, dim.height) / 24;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.lineWidth = Math.max(1.5, 2.0 * u);
        ctx.strokeStyle = props.color;

        // Outer shield contour (closed)
        ctx.beginPath();
        ctx.moveTo(12.0 * u, 3.6 * u);
        ctx.lineTo(19.6 * u, 6.6 * u);
        ctx.lineTo(18.6 * u, 15.2 * u);
        ctx.lineTo(12.0 * u, 20.6 * u);
        ctx.lineTo(5.4 * u, 15.2 * u);
        ctx.lineTo(4.4 * u, 6.6 * u);
        ctx.closePath();
        ctx.stroke();

        // Inner S safety mark
        ctx.beginPath();
        ctx.moveTo(14.6 * u, 9.0 * u);
        ctx.lineTo(9.8 * u, 9.0 * u);
        ctx.lineTo(9.8 * u, 12.0 * u);
        ctx.lineTo(14.2 * u, 12.0 * u);
        ctx.lineTo(14.2 * u, 15.2 * u);
        ctx.lineTo(9.4 * u, 15.2 * u);
        ctx.stroke();
      }}
    />
  );
}

/**
 * Tag SearchBar + General-only category filter chip strip powered by `nsh-m3@0.3.3`.
 */
export function SafebooruSearchAndFilterBar(props: {
  readonly query: string;
  readonly category: SafebooruTagCategoryFilter;
  readonly isCompact: boolean;
  readonly onQueryChange: (value: string) => void;
  readonly onSubmit: (value: string) => void;
  readonly onClearQuery: () => void;
  readonly onSelectCategory: (category: SafebooruTagCategoryFilter) => void;
}) {
  return (
    <View
      testID="safebooru-search-filter-bar"
      style={{
        paddingHorizontal: props.isCompact ? 12 : 16,
        paddingBottom: 8,
        rowGap: 8,
      }}
    >
      <SearchBar
        testID="safebooru-search-bar"
        size="compact"
        value={props.query}
        placeholder="搜索标签、角色或画师（仅限全年龄 General）"
        clearable
        accessibilityLabel="Safebooru 标签搜索框"
        onChange={(e) => props.onQueryChange(e.value)}
        onSubmit={(e) => props.onSubmit(e.value)}
        onClear={props.onClearQuery}
      />
      <Scroll horizontal style={{ width: "100%" }}>
        <View
          testID="safebooru-filter-chips"
          style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}
        >
          {SAFEBOORU_FILTER_OPTIONS.map((opt) => (
            <Chip
              variant="filter"
              testID={`safebooru-filter-chip-${opt.id}`}
              label={opt.label}
              selected={props.category === opt.id}
              accessibilityLabel={opt.accessibilityLabel}
              onPress={() => props.onSelectCategory(opt.id)}
            />
          ))}
        </View>
      </Scroll>
    </View>
  );
}

/**
 * Gallery card built on `nsh-m3@0.3.3` `Card` and semantic `Badge` color roles.
 */
export function SafebooruGalleryCard(props: {
  readonly scheme: ColorScheme;
  readonly item: SiteFeedWorkItem;
  readonly width: number;
  readonly rankIndex?: number;
  readonly layoutMode: "masonry" | "stream";
}) {
  const title =
    resolveBooruCardTitle(
      props.item.characters,
      props.item.copyrights,
      "SEMANTIC",
    ) || `#${props.item.id}`;
  const ratingMeta = resolveSafebooruRatingBadge();
  const ratio = props.item.aspectRatio ?? 0.8;
  const imageHeight =
    props.layoutMode === "stream"
      ? 148
      : Math.max(120, Math.round(props.width / Math.max(0.65, ratio)));

  return (
    <Card
      testID={`safebooru-card-${props.item.id}`}
      variant="filled"
      shape="medium"
      containerColor="surfaceContainer"
      accessibilityLabel={`作品 ${title}，${ratingMeta.accessibilityLabel}，画师 ${props.item.artistName}`}
      style={{
        width: props.layoutMode === "stream" ? "100%" : props.width,
        overflow: "hidden",
      }}
    >
      <View
        style={{
          flexDirection: props.layoutMode === "stream" ? "row" : "column",
          width: "100%",
        }}
      >
        <View
          style={{
            width: props.layoutMode === "stream" ? 132 : "100%",
            height: imageHeight,
            overflow: "hidden",
          }}
        >
          <Image
            src={props.item.cover}
            style={{
              width: props.layoutMode === "stream" ? 132 : "100%",
              height: imageHeight,
            }}
          />
          <View
            style={{
              position: "absolute",
              top: 6,
              left: 6,
              flexDirection: "row",
              columnGap: 4,
            }}
          >
            {props.rankIndex != null ? (
              <Badge
                inline
                accessibilityLabel={`排名第 ${props.rankIndex + 1}`}
                label={`#${props.rankIndex + 1}`}
                containerColor="primaryContainer"
                contentColor="onPrimaryContainer"
              />
            ) : null}
            <Badge
              inline
              testID={`safebooru-rating-badge-${props.item.id}`}
              accessibilityLabel={ratingMeta.accessibilityLabel}
              label={ratingMeta.label}
              containerColor={ratingMeta.containerColor}
              contentColor={ratingMeta.contentColor}
            />
          </View>
        </View>
        <View style={{ flex: 1, padding: 8, rowGap: 4, justifyContent: "space-between" }}>
          <Text
            style={{
              fontSize: 12.5,
              fontWeight: "700",
              color: props.scheme.onSurface,
            }}
          >
            {title}
          </Text>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              columnGap: 6,
            }}
          >
            <Text style={{ fontSize: 11, color: props.scheme.onSurfaceVariant }}>
              {props.item.artistName}
            </Text>
            <Badge
              inline
              accessibilityLabel={`收藏数 ${props.item.bookmarkCount}`}
              label={String(props.item.bookmarkCount)}
              containerColor="secondaryContainer"
              contentColor="onSecondaryContainer"
            />
          </View>
        </View>
      </View>
    </Card>
  );
}

/**
 * Pagination bar powered by `nsh-m3@0.3.3` `Button` and `Badge`.
 */
export function SafebooruPaginationBar(props: {
  readonly page: number;
  readonly totalPages: number;
  readonly hasPrev: boolean;
  readonly hasNext: boolean;
  readonly apiPageSize: number;
  readonly onPrev: () => void;
  readonly onNext: () => void;
}) {
  return (
    <View
      testID="safebooru-pagination-bar"
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        columnGap: 10,
        paddingVertical: 10,
      }}
    >
      <Button
        testID="safebooru-page-prev"
        variant="outlined"
        size="extraSmall"
        label="上一页"
        disabled={!props.hasPrev}
        accessibilityLabel={props.hasPrev ? "上一页" : "上一页（已到首页）"}
        onPress={props.onPrev}
      />
      <Badge
        inline
        testID="safebooru-page-indicator"
        accessibilityLabel={`当前第 ${props.page} 页，共 ${props.totalPages} 页，每页 ${props.apiPageSize} 条`}
        label={`第 ${props.page} / ${props.totalPages} 页 · 每页 ${props.apiPageSize} 条`}
        containerColor="surfaceContainerHigh"
        contentColor="onSurface"
      />
      <Button
        testID="safebooru-page-next"
        variant="outlined"
        size="extraSmall"
        label="下一页"
        disabled={!props.hasNext}
        accessibilityLabel={props.hasNext ? "下一页" : "下一页（已到末页）"}
        onPress={props.onNext}
      />
    </View>
  );
}

export function SafebooruEmptyState(props: {
  readonly scheme: ColorScheme;
  readonly query: string;
  readonly category: SafebooruTagCategoryFilter;
  readonly onReset: () => void;
}) {
  return (
    <Card
      testID="safebooru-empty-state"
      variant="outlined"
      shape="large"
      containerColor="surfaceContainerLow"
      accessibilityLabel="Safebooru 空状态提示"
      style={{ padding: 24, alignItems: "center", rowGap: 10, width: "100%" }}
    >
      <Badge
        inline
        accessibilityLabel="搜索结果为空"
        label="0 结果"
        containerColor="secondaryContainer"
        contentColor="onSecondaryContainer"
      />
      <Text style={{ fontSize: 16, fontWeight: "700", color: props.scheme.onSurface }}>
        暂无匹配的全年龄作品
      </Text>
      <Text style={{ fontSize: 13, color: props.scheme.onSurfaceVariant }}>
        {`当前筛选（分类: ${props.category}${props.query ? `，关键词: ${props.query}` : ""}）没有返回结果`}
      </Text>
      <Button
        testID="safebooru-empty-reset"
        variant="tonal"
        size="small"
        label="清空筛选"
        accessibilityLabel="清空搜索与分类筛选"
        onPress={props.onReset}
      />
    </Card>
  );
}

export function SafebooruErrorState(props: {
  readonly scheme: ColorScheme;
  readonly message: string;
  readonly onRetry: () => void;
  readonly onDismiss: () => void;
}) {
  return (
    <Card
      testID="safebooru-error-state"
      variant="filled"
      shape="large"
      containerColor="errorContainer"
      accessibilityLabel="Safebooru 错误状态提示"
      style={{ padding: 24, alignItems: "center", rowGap: 10, width: "100%" }}
    >
      <Badge
        inline
        accessibilityLabel="HTTP 请求错误状态"
        label="HTTP 错误"
        containerColor="error"
        contentColor="onError"
      />
      <Text style={{ fontSize: 16, fontWeight: "700", color: props.scheme.onErrorContainer }}>
        Safebooru 请求失败
      </Text>
      <Text style={{ fontSize: 13, color: props.scheme.onErrorContainer }}>
        {props.message}
      </Text>
      <View style={{ flexDirection: "row", columnGap: 8 }}>
        <Button
          testID="safebooru-error-retry"
          variant="filled"
          size="small"
          label="重试"
          accessibilityLabel="重试加载 Safebooru 列表"
          onPress={props.onRetry}
        />
        <Button
          testID="safebooru-error-dismiss"
          variant="text"
          size="small"
          label="返回列表"
          accessibilityLabel="返回正常列表视图"
          onPress={props.onDismiss}
        />
      </View>
    </Card>
  );
}
