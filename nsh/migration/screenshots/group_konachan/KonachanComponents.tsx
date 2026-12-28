/**
 * Konachan domain UI compositions built strictly on `nsh-m3@0.3.3` controls
 * and dynamic `ColorScheme` tokens.
 *
 * Rules enforced:
 * - Zero hardcoded hex colors (every color comes from `ColorScheme` / semantic roles)
 * - Zero `numberOfLines`
 * - Zero inline `<svg>`
 * - Complete `accessibilityLabel` on interactive controls and semantic badges
 */

import { Canvas, Scroll, Text, View } from "nsh";
import {
  Badge,
  Button,
  Card,
  Chip,
  SearchBar,
  type ColorScheme,
} from "nsh-m3";
import {
  KONACHAN_QUICK_TAGS,
  type KonachanDetailRouteParams,
} from "./konachan_contract";

/**
 * 1:1 port of `_gSiteKonachan` from `vendor/ptilo/flutter/lib/shell/ptilo_site_glyphs.dart:163-174`:
 * Geometric K letterform + ribbon accent dot (detail role), painted with live `ColorScheme`.
 */
export function KonachanGlyphMark(props: {
  readonly size: number;
  readonly strokeColor: string;
  readonly detailColor: string;
  readonly accessibilityLabel?: string;
}) {
  const s = props.size;
  return (
    <Canvas
      role="image"
      accessibilityLabel={props.accessibilityLabel ?? "Konachan 图标"}
      style={{ width: s, height: s }}
      draw={(ctx, dim) => {
        const u = Math.min(dim.width, dim.height) / 24;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.lineWidth = Math.max(1.3, 1.8 * u);
        ctx.strokeStyle = props.strokeColor;

        // Vertical stem: (6.2, 4.6) -> (6.2, 19.4)
        ctx.beginPath();
        ctx.moveTo(6.2 * u, 4.6 * u);
        ctx.lineTo(6.2 * u, 19.4 * u);
        ctx.stroke();

        // Diagonal chevron: (17.6, 4.8) -> (7.4, 12.2, r=0.8) -> (17.8, 19.4)
        ctx.beginPath();
        ctx.moveTo(17.6 * u, 4.8 * u);
        ctx.arcTo(7.4 * u, 12.2 * u, 17.8 * u, 19.4 * u, 0.8 * u);
        ctx.lineTo(17.8 * u, 19.4 * u);
        ctx.stroke();

        // Ribbon accent dot (detail role): (17.8, 12.0, r=1.3)
        ctx.fillStyle = props.detailColor;
        ctx.beginPath();
        ctx.arc(17.8 * u, 12.0 * u, 1.3 * u, 0, Math.PI * 2);
        ctx.fill();
      }}
    />
  );
}

/**
 * Search bar + quick tag filter strip powered by `nsh-m3` `SearchBar` and `Chip`.
 */
export function KonachanSearchTagBar(props: {
  readonly query: string;
  readonly activeTag: string | null;
  readonly isCompact: boolean;
  readonly onQueryChange: (value: string) => void;
  readonly onSubmit: (value: string) => void;
  readonly onClearQuery: () => void;
  readonly onToggleTag: (tag: string) => void;
}) {
  return (
    <View
      testID="konachan-search-tag-bar"
      style={{
        paddingHorizontal: props.isCompact ? 12 : 16,
        paddingBottom: 8,
        rowGap: 8,
      }}
    >
      <SearchBar
        testID="konachan-search-bar"
        size="compact"
        value={props.query}
        placeholder="搜索标签、角色或画师（如 wallpaper）"
        clearable
        accessibilityLabel="Konachan 标签搜索框"
        onChange={(e) => props.onQueryChange(e.value)}
        onSubmit={(e) => props.onSubmit(e.value)}
        onClear={props.onClearQuery}
      />
      <Scroll
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ width: "100%" }}
      >
        <View
          testID="konachan-quick-tags"
          style={{
            flexDirection: "row",
            alignItems: "center",
            columnGap: 6,
          }}
        >
          {KONACHAN_QUICK_TAGS.map((tag) => {
            const selected = props.activeTag === tag;
            return (
              <Chip
                variant="filter"
                testID={`konachan-tag-chip-${tag}`}
                label={tag}
                selected={selected}
                accessibilityLabel={`筛选标签 ${tag}`}
                onPress={() => props.onToggleTag(tag)}
              />
            );
          })}
        </View>
      </Scroll>
    </View>
  );
}

/**
 * Empty state card powered by `nsh-m3` `Card`, `Badge`, and `Button`.
 */
export function KonachanEmptyState(props: {
  readonly scheme: ColorScheme;
  readonly query: string;
  readonly activeTag: string | null;
  readonly onReset: () => void;
}) {
  const hint = props.activeTag
    ? `当前标签「${props.activeTag}」无匹配壁纸`
    : `未找到与「${props.query || "当前条件"}」匹配的壁纸`;
  return (
    <Card
      testID="konachan-empty-state"
      variant="outlined"
      shape="large"
      containerColor="surfaceContainerLow"
      accessibilityLabel="Konachan 空状态提示"
      style={{ padding: 24, alignItems: "center", rowGap: 10, width: "100%" }}
    >
      <Badge
        inline
        accessibilityLabel="搜索结果为空"
        label="0 结果"
        containerColor="secondaryContainer"
        contentColor="onSecondaryContainer"
      />
      <Text
        style={{
          fontSize: 16,
          fontWeight: "700",
          color: props.scheme.onSurface,
        }}
      >
        暂无匹配壁纸
      </Text>
      <Text
        style={{
          fontSize: 13,
          color: props.scheme.onSurfaceVariant,
        }}
      >
        {hint}
      </Text>
      <Button
        testID="konachan-empty-reset"
        variant="tonal"
        size="small"
        label="清空筛选"
        accessibilityLabel="清空搜索与标签筛选"
        onPress={props.onReset}
      />
    </Card>
  );
}

/**
 * Error state card powered by `nsh-m3` `Card`, `Badge`, and `Button`.
 */
export function KonachanErrorState(props: {
  readonly scheme: ColorScheme;
  readonly message: string;
  readonly onRetry: () => void;
  readonly onDismiss: () => void;
}) {
  return (
    <Card
      testID="konachan-error-state"
      variant="filled"
      shape="large"
      containerColor="errorContainer"
      accessibilityLabel="Konachan 错误状态提示"
      style={{ padding: 24, alignItems: "center", rowGap: 10, width: "100%" }}
    >
      <Badge
        inline
        accessibilityLabel="请求失败状态"
        label="请求失败"
        containerColor="error"
        contentColor="onError"
      />
      <Text
        style={{
          fontSize: 16,
          fontWeight: "700",
          color: props.scheme.onErrorContainer,
        }}
      >
        加载 Konachan 列表失败
      </Text>
      <Text
        style={{
          fontSize: 13,
          color: props.scheme.onErrorContainer,
        }}
      >
        {props.message}
      </Text>
      <View style={{ flexDirection: "row", columnGap: 8 }}>
        <Button
          testID="konachan-error-retry"
          variant="filled"
          size="small"
          label="重试"
          accessibilityLabel="重试加载 Konachan 列表"
          onPress={props.onRetry}
        />
        <Button
          testID="konachan-error-dismiss"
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

/**
 * Detail navigation contract banner verifying exact Moebooru route payload.
 */
export function KonachanDetailPreviewBar(props: {
  readonly scheme: ColorScheme;
  readonly route: KonachanDetailRouteParams;
  readonly onClose: () => void;
}) {
  return (
    <Card
      testID="konachan-detail-contract-bar"
      variant="outlined"
      shape="medium"
      containerColor="surfaceContainer"
      accessibilityLabel={`作品详情路由预览 ${props.route.postId}`}
      style={{
        paddingHorizontal: 12,
        paddingVertical: 8,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        flexWrap: "wrap",
        columnGap: 8,
        rowGap: 6,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
        <Badge
          inline
          accessibilityLabel={`作品编号 ${props.route.postId}`}
          label={`#${props.route.postId}`}
          containerColor="primaryContainer"
          contentColor="onPrimaryContainer"
        />
        <Badge
          inline
          accessibilityLabel={`评级 ${props.route.rating}`}
          label={props.route.rating}
          containerColor="secondaryContainer"
          contentColor="onSecondaryContainer"
        />
        <Text
          style={{
            fontSize: 12,
            fontWeight: "600",
            color: props.scheme.onSurface,
          }}
        >
          {`画师: ${props.route.artistName || "unknown"} · ${props.route.sourceUrl}`}
        </Text>
      </View>
      <Chip
        variant="input"
        testID="konachan-detail-contract-close"
        label="关闭预览"
        closeable
        accessibilityLabel="关闭详情路由预览"
        onClose={props.onClose}
        onPress={props.onClose}
      />
    </Card>
  );
}
