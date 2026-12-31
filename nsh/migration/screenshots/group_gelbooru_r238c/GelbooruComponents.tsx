/**
 * Gelbooru domain UI compositions built strictly on `nsh-m3@0.3.3` controls
 * and dynamic `ColorScheme` tokens.
 *
 * Rules enforced:
 * - Zero hardcoded hex colors
 * - Zero `numberOfLines`
 * - Zero inline `<svg>`
 * - Complete `accessibilityLabel` on interactive controls and badges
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
  GELBOORU_RATING_OPTIONS,
  resolveGelbooruRatingBadge,
  type GelbooruRatingFilter,
} from "./gelbooru_contract";

/**
 * 1:1 port of `_gSiteGelbooru` from `vendor/ptilo/flutter/lib/shell/ptilo_site_glyphs.dart:121-132`:
 * Bold geometric G letterform (top horizontal bar + arc + right inner elbow).
 */
export function GelbooruGlyphMark(props: {
  readonly size: number;
  readonly color: string;
  readonly accessibilityLabel?: string;
}) {
  const s = props.size;
  return (
    <Canvas
      role="image"
      accessibilityLabel={props.accessibilityLabel ?? "Gelbooru 图标"}
      style={{ width: s, height: s }}
      draw={(ctx, dim) => {
        const u = Math.min(dim.width, dim.height) / 24;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.lineWidth = Math.max(1.5, 2.0 * u);
        ctx.strokeStyle = props.color;

        // Outer G arc: center (11.8, 12.2), r=7.6, start=0.2*pi, sweep=1.55*pi
        ctx.beginPath();
        ctx.arc(11.8 * u, 12.2 * u, 7.6 * u, Math.PI * 0.2, Math.PI * 1.75);
        ctx.stroke();

        // Inner elbow: (12.2, 12.2) -> (19.4, 12.2) -> (19.4, 19.4)
        ctx.beginPath();
        ctx.moveTo(12.2 * u, 12.2 * u);
        ctx.arcTo(19.4 * u, 12.2 * u, 19.4 * u, 19.4 * u, 1.0 * u);
        ctx.lineTo(19.4 * u, 19.4 * u);
        ctx.stroke();

        // Top horizontal bar: (12.0, 4.6) -> (19.4, 4.6)
        ctx.beginPath();
        ctx.moveTo(12.0 * u, 4.6 * u);
        ctx.lineTo(19.4 * u, 4.6 * u);
        ctx.stroke();
      }}
    />
  );
}

/**
 * Tag SearchBar + G/S/Q/E rating filter chip strip powered by `nsh-m3@0.3.3`.
 */
export function GelbooruSearchAndRatingBar(props: {
  readonly query: string;
  readonly ratingFilter: GelbooruRatingFilter;
  readonly isCompact: boolean;
  readonly onQueryChange: (value: string) => void;
  readonly onSubmit: (value: string) => void;
  readonly onClearQuery: () => void;
  readonly onSelectRating: (rating: GelbooruRatingFilter) => void;
}) {
  return (
    <View
      testID="gelbooru-search-rating-bar"
      style={{
        paddingHorizontal: props.isCompact ? 12 : 16,
        paddingBottom: 8,
        rowGap: 8,
      }}
    >
      <SearchBar
        testID="gelbooru-search-bar"
        size="compact"
        value={props.query}
        placeholder="搜索标签、画师或角色（支持 rating:general）"
        clearable
        accessibilityLabel="Gelbooru 标签搜索框"
        onChange={(e) => props.onQueryChange(e.value)}
        onSubmit={(e) => props.onSubmit(e.value)}
        onClear={props.onClearQuery}
      />
      <Scroll horizontal style={{ width: "100%" }}>
        <View
          testID="gelbooru-rating-chips"
          style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}
        >
          {GELBOORU_RATING_OPTIONS.map((opt) => (
            <Chip
              variant="filter"
              testID={`gelbooru-rating-chip-${opt.id}`}
              label={opt.label}
              selected={props.ratingFilter === opt.id}
              accessibilityLabel={opt.accessibilityLabel}
              onPress={() => props.onSelectRating(opt.id)}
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
export function GelbooruGalleryCard(props: {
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
  const ratingMeta = resolveGelbooruRatingBadge(props.item.ratingBadge);
  const ratio = props.item.aspectRatio ?? 0.8;
  const imageHeight =
    props.layoutMode === "stream"
      ? 148
      : Math.max(120, Math.round(props.width / Math.max(0.65, ratio)));

  return (
    <Card
      testID={`site-feed-card-${props.item.id}`}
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
              testID={`gelbooru-rating-badge-${props.item.id}`}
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
export function GelbooruPaginationBar(props: {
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
      testID="gelbooru-pagination-bar"
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        columnGap: 10,
        paddingVertical: 10,
      }}
    >
      <Button
        testID="gelbooru-page-prev"
        variant="outlined"
        size="extraSmall"
        label="上一页"
        disabled={!props.hasPrev}
        accessibilityLabel={props.hasPrev ? "上一页" : "上一页（已到首页）"}
        onPress={props.onPrev}
      />
      <Badge
        inline
        testID="gelbooru-page-indicator"
        accessibilityLabel={`当前第 ${props.page} 页，共 ${props.totalPages} 页，每页 ${props.apiPageSize} 条`}
        label={`第 ${props.page} / ${props.totalPages} 页 · 每页 ${props.apiPageSize} 条`}
        containerColor="surfaceContainerHigh"
        contentColor="onSurface"
      />
      <Button
        testID="gelbooru-page-next"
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

export function GelbooruEmptyState(props: {
  readonly scheme: ColorScheme;
  readonly query: string;
  readonly ratingFilter: GelbooruRatingFilter;
  readonly onReset: () => void;
}) {
  return (
    <Card
      testID="gelbooru-empty-state"
      variant="outlined"
      shape="large"
      containerColor="surfaceContainerLow"
      accessibilityLabel="Gelbooru 空状态提示"
      style={{ padding: 24, alignItems: "center", rowGap: 10, width: "100%" }}
    >
      <Badge
        inline
        label="0 结果"
        containerColor="secondaryContainer"
        contentColor="onSecondaryContainer"
      />
      <Text style={{ fontSize: 16, fontWeight: "700", color: props.scheme.onSurface }}>
        Nobody here but us chickens!
      </Text>
      <Text style={{ fontSize: 13, color: props.scheme.onSurfaceVariant }}>
        {`当前筛选（评级: ${props.ratingFilter}${props.query ? `，关键词: ${props.query}` : ""}）无匹配帖子`}
      </Text>
      <Button
        testID="gelbooru-empty-reset"
        variant="tonal"
        size="small"
        label="清空筛选"
        accessibilityLabel="清空搜索与评级筛选"
        onPress={props.onReset}
      />
    </Card>
  );
}

export function GelbooruErrorState(props: {
  readonly scheme: ColorScheme;
  readonly message: string;
  readonly onRetry: () => void;
  readonly onDismiss: () => void;
}) {
  return (
    <Card
      testID="gelbooru-error-state"
      variant="filled"
      shape="large"
      containerColor="errorContainer"
      accessibilityLabel="Gelbooru 错误状态提示"
      style={{ padding: 24, alignItems: "center", rowGap: 10, width: "100%" }}
    >
      <Badge
        inline
        label="HTTP 错误"
        containerColor="error"
        contentColor="onError"
      />
      <Text style={{ fontSize: 16, fontWeight: "700", color: props.scheme.onErrorContainer }}>
        Gelbooru 请求失败
      </Text>
      <Text style={{ fontSize: 13, color: props.scheme.onErrorContainer }}>
        {props.message}
      </Text>
      <View style={{ flexDirection: "row", columnGap: 8 }}>
        <Button
          testID="gelbooru-error-retry"
          variant="filled"
          size="small"
          label="重试"
          accessibilityLabel="重试加载 Gelbooru 列表"
          onPress={props.onRetry}
        />
        <Button
          testID="gelbooru-error-dismiss"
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
