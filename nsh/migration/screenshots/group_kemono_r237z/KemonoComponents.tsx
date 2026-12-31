import { Canvas, Image, Scroll, Text, View } from "nsh";
import {
  Avatar,
  Badge,
  Button,
  Card,
  Chip,
  Divider,
  List,
  ListItem,
} from "nsh-m3";
import {
  aggregateKemonoAttachments,
  buildKemonoPostUrl,
  KEMONO_SERVICE_OPTIONS,
  type KemonoCreator,
  type KemonoPostItem,
  type KemonoServiceId,
  type KemonoSurfacePalette,
} from "./kemono_contract";

/**
 * 1:1 geometric fox-head + diagonal eye-mask glyph mirroring
 * `vendor/ptilo/flutter/lib/shell/ptilo_site_glyphs.dart` (`_gSiteKemono`, L328-344).
 * Uses dynamic `ColorScheme` colors without hardcoded hex or inline vector markup.
 */
export function KemonoFoxGlyph(props: {
  readonly size: number;
  readonly color: () => string;
  readonly detailColor: () => string;
}) {
  const s = props.size;
  return (
    <Canvas
      style={{ width: s, height: s }}
      accessibilityLabel="Kemono 狐耳徽标"
      draw={(ctx, size) => {
        const scale = Math.min(size.width, size.height) / 24;
        const p = (v: number) => v * scale;

        ctx.strokeStyle = props.color();
        ctx.lineWidth = Math.max(1.4, 1.85 * scale);
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(p(4.2), p(4.4));
        ctx.lineTo(p(9.6), p(7.8));
        ctx.lineTo(p(14.4), p(7.8));
        ctx.lineTo(p(19.8), p(4.4));
        ctx.lineTo(p(18.6), p(13.4));
        ctx.lineTo(p(12.0), p(20.4));
        ctx.lineTo(p(5.4), p(13.4));
        ctx.closePath();
        ctx.stroke();

        // Diagonal eye-mask band + dot
        ctx.strokeStyle = props.detailColor();
        ctx.beginPath();
        ctx.moveTo(p(7.4), p(9.6));
        ctx.lineTo(p(16.6), p(12.6));
        ctx.stroke();

        ctx.fillStyle = props.detailColor();
        ctx.beginPath();
        ctx.arc(p(13.2), p(12.6), p(1.5), 0, Math.PI * 2);
        ctx.fill();
      }}
    />
  );
}

export function KemonoServiceFilterBar(props: {
  readonly selectedService: () => KemonoServiceId;
  readonly onSelectService: (service: KemonoServiceId) => void;
  readonly isCompact: () => boolean;
}) {
  return (
    <Scroll
      horizontal
      style={{
        flex: props.isCompact() ? undefined : 1,
        width: props.isCompact() ? "100%" : undefined,
        minWidth: 0,
        paddingHorizontal: props.isCompact() ? 0 : 4,
        paddingVertical: 4,
      }}
    >
      <View
        testID="kemono-service-filter-bar"
        style={{
          flexDirection: "row",
          alignItems: "center",
          columnGap: 6,
        }}
      >
        {KEMONO_SERVICE_OPTIONS.map((opt) => (
          <Chip
            testID={`kemono-service-chip-${opt.id}`}
            variant="filter"
            label={opt.label}
            selected={props.selectedService() === opt.id}
            accessibilityLabel={`筛选平台 ${opt.label}`}
            onPress={() => props.onSelectService(opt.id)}
          />
        ))}
      </View>
    </Scroll>
  );
}

export function KemonoCreatorList(props: {
  readonly creators: () => readonly KemonoCreator[];
  readonly selectedCreatorId: () => string | null;
  readonly followedIds: () => ReadonlySet<string>;
  readonly onSelectCreator: (creatorId: string | null) => void;
  readonly onToggleFollow: (creatorId: string) => void;
  readonly palette: () => KemonoSurfacePalette;
}) {
  return (
    <Card
      testID="kemono-creator-panel"
      variant="outlined"
      shape="large"
      accessibilityLabel="Kemono 创作者列表"
      style={{
        padding: 12,
        rowGap: 8,
        backgroundColor: props.palette().surfaceContainer,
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
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}>
          <Text
            style={{
              fontSize: 13,
              fontWeight: 600,
              color: props.palette().onSurface,
            }}
          >
            创作者归档列表
          </Text>
          <Badge
            inline
            count={props.creators().length}
            containerColor="secondaryContainer"
            contentColor="onSecondaryContainer"
            accessibilityLabel={`创作者数量 ${props.creators().length}`}
          />
        </View>
        {props.selectedCreatorId() ? (
          <Button
            testID="kemono-creator-clear-btn"
            variant="text"
            size="extraSmall"
            label="查看全部"
            accessibilityLabel="清除创作者筛选并查看全部"
            onPress={() => props.onSelectCreator(null)}
          />
        ) : null}
      </View>

      <List variant="segmented" accessibilityLabel="创作者分段列表">
        {props.creators().map((creator) => {
          const isSelected = props.selectedCreatorId() === creator.id;
          const isFollowed = props.followedIds().has(creator.id);
          return (
            <ListItem
              testID={`kemono-creator-item-${creator.id}`}
              headline={creator.name}
              overline={creator.service.toUpperCase()}
              supportingText={`${creator.handle} · ${creator.postCount} 篇 · 更新 ${creator.updatedAt}`}
              selected={isSelected}
              accessibilityLabel={`创作者 ${creator.name}，平台 ${creator.service}，${creator.postCount} 篇作品`}
              leading={
                <Avatar
                  name={creator.name}
                  size="small"
                  tone={isSelected ? "primary" : "secondary"}
                  accessibilityLabel={`${creator.name} 头像`}
                />
              }
              trailing={
                <Button
                  testID={`kemono-follow-btn-${creator.id}`}
                  variant={isFollowed ? "filled" : "tonal"}
                  size="extraSmall"
                  label={isFollowed ? "已关注" : "关注"}
                  accessibilityLabel={
                    isFollowed ? `取消关注 ${creator.name}` : `关注 ${creator.name}`
                  }
                  onPress={() => props.onToggleFollow(creator.id)}
                />
              }
              onPress={() =>
                props.onSelectCreator(isSelected ? null : creator.id)
              }
            />
          );
        })}
      </List>
    </Card>
  );
}

export function KemonoPostCard(props: {
  readonly item: KemonoPostItem;
  readonly rankBadge?: number;
  readonly width: number;
  readonly height: number;
  readonly bookmarked: () => boolean;
  readonly onToggleBookmark: () => void;
  readonly onOpenDetail: (url: string) => void;
  readonly palette: () => KemonoSurfacePalette;
}) {
  const item = props.item;
  const attachmentSummary = aggregateKemonoAttachments(item.attachments);
  const detailUrl = buildKemonoPostUrl(item.id);

  return (
    <Card
      testID={`site-card-${item.id}`}
      variant="elevated"
      shape="large"
      accessibilityLabel={`帖子 ${item.title}，作者 ${item.artistName}，${attachmentSummary.badgeLabel}`}
      style={{
        width: props.width,
        overflow: "hidden",
        backgroundColor: props.palette().surfaceContainer,
      }}
    >
      <View
        style={{
          width: props.width,
          height: props.height,
          position: "relative",
          overflow: "hidden",
        }}
      >
        <Image
          src={item.cover}
          accessibilityLabel={`${item.title} 封面图`}
          style={{ width: props.width, height: props.height }}
        />

        <View
          style={{
            position: "absolute",
            top: 8,
            left: 8,
            right: 8,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 4 }}>
            {props.rankBadge !== undefined ? (
              <Badge
                testID={`kemono-rank-badge-${item.id}`}
                inline
                label={`#${props.rankBadge}`}
                containerColor="primary"
                contentColor="onPrimary"
                accessibilityLabel={`排名第 ${props.rankBadge}`}
              />
            ) : null}
            <Badge
              inline
              label={item.serviceBadge}
              containerColor="tertiaryContainer"
              contentColor="onTertiaryContainer"
              accessibilityLabel={`来源平台 ${item.serviceBadge}`}
            />
          </View>

          <Badge
            testID={`kemono-attachment-badge-${item.id}`}
            inline
            count={attachmentSummary.total}
            containerColor="secondaryContainer"
            contentColor="onSecondaryContainer"
            accessibilityLabel={attachmentSummary.badgeLabel}
          />
        </View>
      </View>

      <View style={{ padding: 10, rowGap: 6 }}>
        <Text
          class="line-clamp-2"
          style={{
            fontSize: 13,
            fontWeight: 600,
            color: props.palette().onSurface,
          }}
        >
          {item.title}
        </Text>
        <Text
          class="line-clamp-1"
          style={{
            fontSize: 11,
            color: props.palette().onSurfaceVariant,
          }}
        >
          {`${item.artistName} · ${item.publishedAt}`}
        </Text>
        <Text
          style={{
            fontSize: 11,
            color: props.palette().tertiary,
          }}
        >
          {attachmentSummary.badgeLabel}
        </Text>

        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            columnGap: 4,
            rowGap: 4,
          }}
        >
          {item.tags.slice(0, 2).map((tag) => (
            <Chip
              variant="assist"
              label={tag.name}
              accessibilityLabel={`标签 ${tag.name}`}
            />
          ))}
        </View>

        <Divider orientation="horizontal" />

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
              fontSize: 11,
              color: props.palette().onSurfaceVariant,
            }}
          >
            {`赞 ${item.bookmarkCount} · 评 ${item.commentCount}`}
          </Text>
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 4 }}>
            <Button
              testID={`kemono-bookmark-btn-${item.id}`}
              variant={props.bookmarked() ? "filled" : "tonal"}
              size="extraSmall"
              label={props.bookmarked() ? "已收藏" : "收藏"}
              accessibilityLabel={
                props.bookmarked() ? `取消收藏 ${item.title}` : `收藏 ${item.title}`
              }
              onPress={props.onToggleBookmark}
            />
            <Button
              testID={`kemono-detail-btn-${item.id}`}
              variant="outlined"
              size="extraSmall"
              label="详情"
              accessibilityLabel={`打开详情 ${detailUrl}`}
              onPress={() => props.onOpenDetail(detailUrl)}
            />
          </View>
        </View>
      </View>
    </Card>
  );
}

export function KemonoPaginationBar(props: {
  readonly page: () => number;
  readonly totalPages: () => number;
  readonly totalItems: () => number;
  readonly pageSize: number;
  readonly onPrev: () => void;
  readonly onNext: () => void;
  readonly palette: () => KemonoSurfacePalette;
}) {
  return (
    <View
      testID="kemono-pagination-bar"
      accessibilityLabel={`分页第 ${props.page()} 页，共 ${props.totalPages()} 页`}
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: 14,
        paddingVertical: 10,
        rowGap: 6,
        columnGap: 8,
      }}
    >
      <Button
        testID="kemono-page-prev"
        variant="outlined"
        size="extraSmall"
        label="上一页"
        disabled={props.page() <= 1}
        accessibilityLabel="前往上一页"
        onPress={() => {
          if (props.page() > 1) props.onPrev();
        }}
      />
      <Badge
        inline
        label={`第 ${props.page()} / ${props.totalPages()} 页 · ${props.totalItems()} 条 · 每页 ${props.pageSize}`}
        containerColor="surfaceContainerHigh"
        contentColor="onSurface"
        accessibilityLabel={`当前第 ${props.page()} 页，共 ${props.totalPages()} 页，总计 ${props.totalItems()} 条`}
      />
      <Button
        testID="kemono-page-next"
        variant="tonal"
        size="extraSmall"
        label="下一页"
        disabled={props.page() >= props.totalPages()}
        accessibilityLabel="前往下一页"
        onPress={() => {
          if (props.page() < props.totalPages()) props.onNext();
        }}
      />
    </View>
  );
}

export function KemonoEmptyState(props: {
  readonly onReset: () => void;
  readonly palette: () => KemonoSurfacePalette;
}) {
  return (
    <Card
      testID="kemono-empty-state"
      variant="outlined"
      shape="large"
      accessibilityLabel="空状态：未找到匹配的归档帖子"
      style={{
        padding: 20,
        alignItems: "center",
        rowGap: 10,
        backgroundColor: props.palette().surfaceContainer,
      }}
    >
      <Text
        style={{
          fontSize: 15,
          fontWeight: 600,
          color: props.palette().onSurface,
        }}
      >
        没有匹配的归档内容
      </Text>
      <Text
        style={{
          fontSize: 12,
          color: props.palette().onSurfaceVariant,
        }}
      >
        尝试清空搜索关键词、切换平台筛选，或取消仅看已关注创作者。
      </Text>
      <Button
        testID="kemono-empty-reset-btn"
        variant="tonal"
        size="small"
        label="重置全部筛选"
        accessibilityLabel="重置 Kemono 筛选条件"
        onPress={props.onReset}
      />
    </Card>
  );
}

export function KemonoErrorState(props: {
  readonly message: string;
  readonly onRetry: () => void;
  readonly onDismiss: () => void;
  readonly palette: () => KemonoSurfacePalette;
}) {
  return (
    <Card
      testID="kemono-error-state"
      variant="outlined"
      shape="large"
      containerColor="surfaceContainerLow"
      accessibilityLabel={`加载失败：${props.message}`}
      style={{
        padding: 20,
        rowGap: 10,
        borderColor: props.palette().error,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
        <Badge
          inline
          label="加载失败"
          containerColor="error"
          contentColor="onError"
          accessibilityLabel="错误提示"
        />
        <Text
          style={{
            fontSize: 14,
            fontWeight: 600,
            color: props.palette().error,
          }}
        >
          归档接口暂不可用
        </Text>
      </View>
      <Text
        style={{
          fontSize: 12,
          color: props.palette().onSurfaceVariant,
        }}
      >
        {props.message}
      </Text>
      <View style={{ flexDirection: "row", columnGap: 8 }}>
        <Button
          testID="kemono-error-retry-btn"
          variant="filled"
          size="small"
          label="重试"
          accessibilityLabel="重试加载 Kemono 归档"
          onPress={props.onRetry}
        />
        <Button
          testID="kemono-error-dismiss-btn"
          variant="text"
          size="small"
          label="返回列表"
          accessibilityLabel="忽略错误并返回列表"
          onPress={props.onDismiss}
        />
      </View>
    </Card>
  );
}
