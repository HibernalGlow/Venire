import { Image, Text, View } from "nsh";
import {
  Badge,
  Button,
  Card,
  Chip,
  Shape,
  type ColorScheme,
} from "nsh-m3";
import {
  UNIFIED_SOURCE_CHIPS,
  type UnifiedArtworkItem,
  type UnifiedSourceFilter,
} from "./unified_data";

export interface UnifiedSourceFilterBarProps {
  readonly colors: () => ColorScheme;
  readonly activeSource: () => UnifiedSourceFilter;
  readonly md5Dedupe: () => boolean;
  readonly resultCount: () => number;
  readonly onSelectSource: (source: UnifiedSourceFilter) => void;
  readonly onToggleMd5: () => void;
  readonly compact: () => boolean;
}

export function UnifiedSourceFilterBar(props: UnifiedSourceFilterBarProps) {
  return (
    <View
      testID="unified-source-filter-bar"
      accessibilityLabel="跨站点数据源切换与去重筛选栏"
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        columnGap: props.compact() ? 6 : 8,
        rowGap: 6,
        paddingHorizontal: props.compact() ? 12 : 16,
        paddingTop: 4,
        paddingBottom: 8,
      }}
    >
      {UNIFIED_SOURCE_CHIPS.map((chip) => (
        <Chip
          testID={`unified-source-chip-${chip.id}`}
          variant="filter"
          label={chip.label}
          selected={props.activeSource() === chip.id}
          accessibilityLabel={chip.accessibilityLabel}
          onPress={() => props.onSelectSource(chip.id)}
        />
      ))}

      <Chip
        testID="unified-md5-dedupe-chip"
        variant="filter"
        label={props.md5Dedupe() ? "MD5 去重: 开" : "MD5 去重: 关"}
        selected={props.md5Dedupe()}
        accessibilityLabel="切换跨源 MD5 重复作品去重"
        onPress={props.onToggleMd5}
      />

      <Badge
        testID="unified-result-count-badge"
        inline
        containerColor="secondaryContainer"
        contentColor="onSecondaryContainer"
        label={`${props.resultCount()} 项`}
        accessibilityLabel={`当前筛选共有 ${props.resultCount()} 项作品`}
      />
    </View>
  );
}

export interface UnifiedCardShellProps {
  readonly colors: () => ColorScheme;
  readonly item: UnifiedArtworkItem;
  readonly rank?: number;
  readonly bookmarked: () => boolean;
  readonly onToggleBookmark: () => void;
  readonly cardWidth: number;
  readonly imageHeight: number;
}

export function UnifiedCardShell(props: UnifiedCardShellProps) {
  const c = props.colors;
  return (
    <Card
      testID={`unified-card-${props.item.id}`}
      variant="filled"
      shape="large"
      containerColor="surfaceContainerHigh"
      accessibilityLabel={`${props.item.title}，来源 ${props.item.sourceBadge}，作者 ${props.item.artistName}`}
      style={{
        width: props.cardWidth,
        overflow: "hidden",
      }}
    >
      <View style={{ position: "relative", width: props.cardWidth, height: props.imageHeight }}>
        <Image
          src={props.item.cover}
          accessibilityLabel={`${props.item.title} 封面`}
          style={{
            width: props.cardWidth,
            height: props.imageHeight,
          }}
        />
        <View
          style={{
            position: "absolute",
            top: 8,
            left: 8,
            flexDirection: "row",
            alignItems: "center",
            columnGap: 6,
          }}
        >
          {props.rank !== undefined ? (
            <Badge
              testID={`unified-rank-badge-${props.rank}`}
              inline
              containerColor="primaryContainer"
              contentColor="onPrimaryContainer"
              label={`#${props.rank}`}
              accessibilityLabel={`第 ${props.rank} 名`}
            />
          ) : null}
          <Badge
            inline
            containerColor="inverseSurface"
            contentColor="inverseOnSurface"
            label={props.item.sourceBadge}
            accessibilityLabel={`来源站点 ${props.item.sourceId}`}
          />
        </View>
      </View>

      <View
        style={{
          paddingHorizontal: 10,
          paddingVertical: 10,
          rowGap: 4,
        }}
      >
        <Text
          style={{
            fontSize: 13,
            fontWeight: "700",
            color: c().onSurface,
          }}
        >
          {props.item.title}
        </Text>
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
              fontSize: 11.5,
              color: c().onSurfaceVariant,
              flexShrink: 1,
            }}
          >
            {props.item.artistName}
          </Text>
          <Text
            style={{
              fontSize: 11.5,
              fontWeight: "600",
              color: c().primary,
            }}
          >
            {`♥ ${props.item.bookmarkCount}`}
          </Text>
        </View>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingTop: 4,
            columnGap: 6,
          }}
        >
          <Text
            style={{
              fontSize: 10.5,
              color: c().onSurfaceVariant,
            }}
          >
            {`评分 ${props.item.score}`}
          </Text>
          <Button
            testID={`unified-bookmark-${props.item.id}`}
            variant={props.bookmarked() ? "tonal" : "text"}
            size="extraSmall"
            label={props.bookmarked() ? "已收藏" : "收藏"}
            accessibilityLabel={
              props.bookmarked()
                ? `取消收藏 ${props.item.title}`
                : `收藏 ${props.item.title}`
            }
            onPress={props.onToggleBookmark}
          />
        </View>
      </View>
    </Card>
  );
}

export interface UnifiedEmptyStateProps {
  readonly colors: () => ColorScheme;
  readonly sourceLabel: string;
  readonly onResetFilters: () => void;
}

export function UnifiedEmptyState(props: UnifiedEmptyStateProps) {
  const c = props.colors;
  return (
    <Card
      testID="unified-empty-state"
      variant="outlined"
      shape="extraLarge"
      containerColor="surfaceContainerLow"
      accessibilityLabel="当前筛选无匹配作品"
      style={{
        marginHorizontal: 16,
        marginTop: 16,
        paddingVertical: 36,
        paddingHorizontal: 24,
        alignItems: "center",
        rowGap: 12,
      }}
    >
      <Shape
        shape="cookie6Sided"
        size={56}
        containerColor="secondaryContainer"
        contentColor="onSecondaryContainer"
      >
        <Text style={{ fontSize: 18, fontWeight: "700" }}>0</Text>
      </Shape>
      <Text
        style={{
          fontSize: 16,
          fontWeight: "700",
          color: c().onSurface,
        }}
      >
        暂无匹配作品
      </Text>
      <Text
        style={{
          fontSize: 13,
          color: c().onSurfaceVariant,
          textAlign: "center",
        }}
      >
        {`「${props.sourceLabel}」当前没有可展示的多源聚合结果，可重置筛选回到全部启用来源。`}
      </Text>
      <Button
        testID="unified-empty-reset-btn"
        variant="tonal"
        size="small"
        label="重置筛选"
        accessibilityLabel="重置跨源筛选条件"
        onPress={props.onResetFilters}
      />
    </Card>
  );
}

export interface UnifiedErrorStateProps {
  readonly colors: () => ColorScheme;
  readonly message: string;
  readonly onRetry: () => void;
}

export function UnifiedErrorState(props: UnifiedErrorStateProps) {
  const c = props.colors;
  return (
    <Card
      testID="unified-error-state"
      variant="filled"
      shape="extraLarge"
      containerColor="errorContainer"
      accessibilityLabel="跨源数据加载失败"
      style={{
        marginHorizontal: 16,
        marginTop: 16,
        paddingVertical: 32,
        paddingHorizontal: 24,
        alignItems: "center",
        rowGap: 12,
      }}
    >
      <Badge
        inline
        containerColor="error"
        contentColor="onError"
        label="ERR"
        accessibilityLabel="错误提示"
      />
      <Text
        style={{
          fontSize: 16,
          fontWeight: "700",
          color: c().onErrorContainer,
        }}
      >
        多源聚合拉取失败
      </Text>
      <Text
        style={{
          fontSize: 13,
          color: c().onErrorContainer,
          textAlign: "center",
        }}
      >
        {props.message}
      </Text>
      <Button
        testID="unified-error-retry-btn"
        variant="filled"
        size="small"
        label="重试加载"
        accessibilityLabel="重新拉取多源聚合数据"
        onPress={props.onRetry}
      />
    </Card>
  );
}

export interface UnifiedPaginationBarProps {
  readonly colors: () => ColorScheme;
  readonly page: () => number;
  readonly totalPages: () => number;
  readonly onPrev: () => void;
  readonly onNext: () => void;
  readonly compact: () => boolean;
}

export function UnifiedPaginationBar(props: UnifiedPaginationBarProps) {
  return (
    <View
      testID="unified-pagination-bar"
      accessibilityLabel="多源聚合结果分页控制栏"
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        columnGap: props.compact() ? 8 : 12,
        paddingVertical: 14,
        paddingHorizontal: 16,
      }}
    >
      <Button
        testID="unified-page-prev"
        variant="tonal"
        size="extraSmall"
        label="上一页"
        disabled={props.page() <= 1}
        accessibilityLabel="切换到上一页"
        onPress={props.onPrev}
      />
      <Badge
        testID="unified-page-indicator"
        inline
        containerColor="surfaceContainerHighest"
        contentColor="onSurface"
        label={`第 ${props.page()} / ${props.totalPages()} 页`}
        accessibilityLabel={`当前为第 ${props.page()} 页，共 ${props.totalPages()} 页`}
      />
      <Button
        testID="unified-page-next"
        variant="tonal"
        size="extraSmall"
        label="下一页"
        disabled={props.page() >= props.totalPages()}
        accessibilityLabel="切换到下一页"
        onPress={props.onNext}
      />
    </View>
  );
}
