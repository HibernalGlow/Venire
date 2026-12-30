/**
 * Section components for `PtiloRecommendPage`:
 * - `RecommendRankingStrip`
 * - `RecommendHeaderBar`
 * - `RecommendInlinePanels`
 * - `RecommendTrendingTagsTab`
 */

import { Canvas, Image, Scroll, Text, View } from "nsh";
import {
  Badge,
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  Chip,
  Icon,
  IconButton,
  Shape,
} from "nsh-m3";
import {
  nextPtiloFeedLayoutMode,
  type PtiloCardAspectMode,
  type PtiloCardInfoStyle,
  type PtiloFeedLayoutMode,
} from "../../packages/venire-ui/src/components/discover/PtiloMasonryGrid";
import { VenireEnergyOverlapBadge } from "../../packages/venire-ui/src/components/chrome";
import { AppGlyphs, VenireGlyph } from "../../packages/venire-ui/src/components/icons/VenireGlyph";
import { VenireCoverTintedBentoCard } from "../../packages/venire-ui/src/components/expressive/VenireCoverTintedBentoCard";
import {
  VENIRE_SHAPE_TOKENS,
  VenireSuperellipseSurface,
} from "../../packages/venire-ui/src/components/expressive/VenireSuperellipse";
import type { LivePtiloArtwork, LiveTrendingTag } from "../src/ptiloBackend";
import {
  ASPECT_MODE_LABELS,
  INFO_STYLE_LABELS,
  LENS_LABELS,
  M3_ICONS,
  resolveTagSeedColor,
  toRgba,
  type PtiloRecommendBatchInfo,
  type RecommendFeedStatus,
  type RecommendMediaLens,
  type SagePalette,
} from "./ptilo_recommend_page_shared";
import { ExpressiveRankBadge, HistoryBatchCard } from "./ptilo_recommend_page_cards";

/** Today's Ranking horizontal strip (`_RecommendRankingStrip` in Dart) on `VenireSuperellipseSurface`. */
export function RecommendRankingStrip(props: {
  items: readonly LivePtiloArtwork[];
  palette: SagePalette;
  compact: boolean;
  onOpenFullRanking?: () => void;
  onSelectArtwork?: (art: LivePtiloArtwork) => void;
}) {
  const cardW = props.compact ? 162 : 196;
  const cardH = props.compact ? 194 : 238;
  return (
    <VenireSuperellipseSurface
      testID="recommend-ranking-strip"
      radius={VENIRE_SHAPE_TOKENS.extraLarge}
      fillColor={props.palette.surfaceContainerLow}
      style={{ paddingVertical: 14 }}
    >
      <View
        class="flex-row items-center justify-between"
        style={{ paddingHorizontal: 16, marginBottom: 10, gap: 8 }}
      >
        <View class="flex-row items-center" style={{ gap: 8, flex: 1, minWidth: 0 }}>
          <Shape shape="clover4Leaf" size={14} containerColor="primary" contentColor="onPrimary" />
          <Text
            accessibilityLabel="今日排行榜分区"
            style={{
              fontSize: 16,
              fontWeight: "800",
              color: props.palette.text,
              flexShrink: 1,
              textOverflow: "ellipsis",
            }}
          >
            {"今日排行榜"}
          </Text>
        </View>
        <View style={{ flexShrink: 0 }}>
          <Button
            variant="text"
            size="extraSmall"
            accessibilityLabel="查看完整今日排行榜"
            label="查看更多 >"
            onPress={() => props.onOpenFullRanking?.()}
          />
        </View>
      </View>

      <Scroll horizontal>
        <View
          class="flex-row items-center"
          style={{ paddingHorizontal: 14, gap: props.compact ? 10 : 12 }}
        >
          {props.items.slice(0, 12).map((art, idx) => (
            <View
              role="button"
              accessibilityLabel={`今日排行榜第 ${idx + 1} 名：${art.title}，作者 ${art.artistName}`}
              onPress={() => props.onSelectArtwork?.(art)}
              style={{
                width: cardW,
                height: cardH,
                borderRadius: 20,
                borderCurve: "continuous",
                borderWidth: 1,
                borderColor: props.palette.outlineVariant,
                overflow: "hidden",
                backgroundColor: props.palette.surfaceContainerHigh,
                position: "relative",
                flexShrink: 0,
                cursor: "pointer",
              }}
            >
              <Image
                src={art.cover}
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                }}
              />
              <Canvas
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  pointerEvents: "none",
                }}
                draw={(ctx, sz) => {
                  const grad = ctx.createLinearGradient(0, 0, 0, sz.height);
                  grad.addColorStop(0.42, toRgba(props.palette.scrim, 0));
                  grad.addColorStop(1.0, toRgba(props.palette.scrim, 0.82));
                  ctx.fillStyle = grad;
                  ctx.fillRect(0, 0, sz.width, sz.height);
                }}
              />
              <View style={{ position: "absolute", top: 8, left: 8 }}>
                <ExpressiveRankBadge rank={idx + 1} palette={props.palette} />
              </View>
              <View style={{ position: "absolute", left: 10, right: 10, bottom: 9, gap: 1.5 }}>
                <Text
                  style={{
                    color: props.palette.overlayText,
                    fontSize: 12,
                    fontWeight: "700",
                    textOverflow: "ellipsis",
                  }}
                >
                  {art.title}
                </Text>
                <Text
                  style={{
                    color: props.palette.overlayTextMuted,
                    fontSize: 10.5,
                    textOverflow: "ellipsis",
                  }}
                >
                  {art.artistName}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </Scroll>
    </VenireSuperellipseSurface>
  );
}

/** Top header bar with tab switcher, data-source status badge, and connected action buttons. */
export function RecommendHeaderBar(props: {
  readonly palette: () => SagePalette;
  readonly dark: () => boolean;
  readonly isCompact: () => boolean;
  readonly activePageTab: () => 0 | 1;
  readonly layoutMode: () => PtiloFeedLayoutMode;
  readonly showDensityPopover: () => boolean;
  readonly showHistoryDrawer: () => boolean;
  readonly showFilterChips: () => boolean;
  readonly showMoreMenu: () => boolean;
  readonly r18Enabled: () => boolean;
  readonly isLoading: () => boolean;
  readonly effectiveStatus: () => RecommendFeedStatus;
  readonly dataSourceLabel: () => string;
  readonly onSelectTab: (tab: 0 | 1) => void;
  readonly onToggleDensityPopover: () => void;
  readonly onToggleR18: () => void;
  readonly onRefresh: () => void;
  readonly onToggleFilterChips: () => void;
  readonly onOpenSearch?: () => void;
  readonly onToggleMoreMenu: () => void;
  readonly onToggleHistoryDrawer: () => void;
}) {
  const { palette, isCompact } = props;

  const tabOptions = () => (
    <ButtonGroup testID="recommend-tab-group" variant="connected" size={36} spacing={2}>
      <ButtonGroupItem
        label={isCompact() ? "" : "推荐"}
        accessibilityLabel={props.activePageTab() === 0 ? "推荐内容（已选中）" : "切换到推荐内容"}
        accessibilityState={{ selected: props.activePageTab() === 0 }}
        selected={props.activePageTab() === 0}
        leadingIcon={
          <Icon
            source={M3_ICONS.sparkle}
            size={16}
            color={props.activePageTab() === 0 ? palette().onPrimaryContainer : palette().textMuted}
          />
        }
        onPress={() => props.onSelectTab(0)}
      />
      <ButtonGroupItem
        label={isCompact() ? "" : "标签"}
        accessibilityLabel={props.activePageTab() === 1 ? "热门标签（已选中）" : "切换到热门标签"}
        accessibilityState={{ selected: props.activePageTab() === 1 }}
        selected={props.activePageTab() === 1}
        leadingIcon={
          <Icon
            source={M3_ICONS.tag}
            size={16}
            color={props.activePageTab() === 1 ? palette().onPrimaryContainer : palette().textMuted}
          />
        }
        onPress={() => props.onSelectTab(1)}
      />
    </ButtonGroup>
  );

  const actionGroup = () => (
    <ButtonGroup testID="recommend-action-group" variant="connected" size={36} spacing={2}>
      <IconButton
        accessibilityLabel={
          props.showDensityPopover()
            ? `收起布局与密度设置（当前${props.layoutMode() === "stream" ? "单列信息流" : "多列瀑布流"}）`
            : `切换布局与密度（当前${props.layoutMode() === "stream" ? "单列信息流" : "多列瀑布流"}）`
        }
        accessibilityState={{
          expanded: props.showDensityPopover(),
          selected: props.showDensityPopover(),
        }}
        variant={props.showDensityPopover() ? "filled" : "tonal"}
        size={36}
        selected={props.showDensityPopover()}
        onPress={props.onToggleDensityPopover}
      >
        <VenireGlyph
          name={props.layoutMode() === "stream" ? AppGlyphs.gridView : AppGlyphs.layoutList}
          size={16}
          color={() => (props.showDensityPopover() ? palette().onPrimary : palette().text)}
        />
      </IconButton>
      <IconButton
        accessibilityLabel={props.r18Enabled() ? "R-18 频道（已开启）" : "R-18 频道（已关闭）"}
        accessibilityState={{ selected: props.r18Enabled() }}
        variant={props.r18Enabled() ? "filled" : "tonal"}
        size={36}
        selected={props.r18Enabled()}
        onPress={props.onToggleR18}
      >
        <Text
          style={{
            fontSize: 10,
            fontWeight: "800",
            color: props.r18Enabled() ? palette().onPrimary : palette().text,
          }}
        >
          {"18+"}
        </Text>
      </IconButton>
      <IconButton
        accessibilityLabel={props.isLoading() ? "正在刷新推荐" : "刷新推荐"}
        accessibilityState={{ busy: props.isLoading(), disabled: props.isLoading() }}
        variant="tonal"
        size={36}
        loading={props.isLoading()}
        onPress={props.onRefresh}
      >
        <Icon
          source={M3_ICONS.refresh}
          size={16}
          color={props.isLoading() ? palette().textMuted : palette().text}
        />
      </IconButton>
      <IconButton
        accessibilityLabel={props.showFilterChips() ? "收起推荐流筛选" : "筛选推荐流"}
        accessibilityState={{
          expanded: props.showFilterChips(),
          selected: props.showFilterChips(),
        }}
        variant={props.showFilterChips() ? "filled" : "tonal"}
        size={36}
        selected={props.showFilterChips()}
        onPress={props.onToggleFilterChips}
      >
        <VenireGlyph
          name={AppGlyphs.filter}
          size={16}
          color={() => (props.showFilterChips() ? palette().onPrimary : palette().text)}
        />
      </IconButton>
      <IconButton
        accessibilityLabel="搜索作品或标签"
        variant="tonal"
        size={36}
        onPress={() => props.onOpenSearch?.()}
      >
        <Icon source={M3_ICONS.search} size={16} color={palette().text} />
      </IconButton>
      <IconButton
        accessibilityLabel={props.showMoreMenu() ? "收起更多操作" : "更多操作"}
        accessibilityState={{
          expanded: props.showMoreMenu(),
          selected: props.showMoreMenu(),
        }}
        variant={props.showMoreMenu() ? "filled" : "tonal"}
        size={36}
        selected={props.showMoreMenu()}
        onPress={props.onToggleMoreMenu}
      >
        <VenireGlyph
          name={AppGlyphs.more}
          size={16}
          color={() => (props.showMoreMenu() ? palette().onPrimary : palette().text)}
        />
      </IconButton>
    </ButtonGroup>
  );

  return isCompact() ? (
    <View accessibilityLabel="推荐主页顶部控制条" style={{ gap: 12 }}>
      <View class="flex-row items-center justify-between" style={{ gap: 8 }}>
        <View class="flex-row items-center" style={{ gap: 8, flex: 1, minWidth: 0 }}>
          <VenireEnergyOverlapBadge icon="sparkle" family="green" size={28} isDark={props.dark} />
          <Text
            accessibilityLabel="Pixiv 推荐页"
            style={{
              fontSize: 18,
              fontWeight: "800",
              color: palette().text,
              flexShrink: 1,
              textOverflow: "ellipsis",
            }}
          >
            {"Pixiv"}
          </Text>
          <View style={{ flexShrink: 0 }}>
            <Badge
              inline={true}
              accessibilityLabel={`数据源状态：${props.dataSourceLabel()}`}
              label={props.dataSourceLabel()}
              containerColor={
                props.effectiveStatus() === "error"
                  ? "errorContainer"
                  : props.effectiveStatus() === "loading"
                    ? "primaryContainer"
                    : "surfaceContainerHigh"
              }
              contentColor={
                props.effectiveStatus() === "error"
                  ? "onErrorContainer"
                  : props.effectiveStatus() === "loading"
                    ? "onPrimaryContainer"
                    : "onSurfaceVariant"
              }
            />
          </View>
        </View>
        <View style={{ flexShrink: 0 }}>
          <IconButton
            accessibilityLabel={props.showHistoryDrawer() ? "收起推荐历史" : "展开推荐历史"}
            accessibilityState={{
              expanded: props.showHistoryDrawer(),
              selected: props.showHistoryDrawer(),
            }}
            variant={props.showHistoryDrawer() ? "filled" : "tonal"}
            size={36}
            selected={props.showHistoryDrawer()}
            onPress={props.onToggleHistoryDrawer}
          >
            <VenireGlyph
              name={AppGlyphs.history}
              size={16}
              color={() => (props.showHistoryDrawer() ? palette().onPrimary : palette().text)}
            />
          </IconButton>
        </View>
      </View>
      <View class="flex-row flex-wrap items-center justify-between" style={{ gap: 8 }}>
        {tabOptions()}
        {actionGroup()}
      </View>
    </View>
  ) : (
    <View
      accessibilityLabel="推荐主页顶部控制条"
      class="flex-row flex-wrap items-center justify-between"
      style={{ gap: 8 }}
    >
      <View class="flex-row items-center" style={{ gap: 10, flexShrink: 1, minWidth: 0 }}>
        <VenireEnergyOverlapBadge icon="sparkle" family="green" size={32} isDark={props.dark} />
        <Text
          accessibilityLabel="推荐页"
          style={{ fontSize: 18, fontWeight: "800", color: palette().text, flexShrink: 0 }}
        >
          {"推荐"}
        </Text>
        <View style={{ flexShrink: 0 }}>
          <Badge
            inline={true}
            accessibilityLabel={`数据源状态：${props.dataSourceLabel()}`}
            label={props.dataSourceLabel()}
            containerColor={
              props.effectiveStatus() === "error"
                ? "errorContainer"
                : props.effectiveStatus() === "loading"
                  ? "primaryContainer"
                  : "surfaceContainerHigh"
            }
            contentColor={
              props.effectiveStatus() === "error"
                ? "onErrorContainer"
                : props.effectiveStatus() === "loading"
                  ? "onPrimaryContainer"
                  : "onSurfaceVariant"
            }
          />
        </View>
        <View style={{ width: 2 }} />
        {tabOptions()}
      </View>
      <View class="flex-row items-center" style={{ gap: 6, flexShrink: 0 }}>
        {actionGroup()}
      </View>
    </View>
  );
}

/** Collapsible inline panels: error banner, density switcher, more menu, active filter chips, and history drawer. */
export function RecommendInlinePanels(props: {
  readonly palette: () => SagePalette;
  readonly errorColor: () => string;
  readonly isCompact: () => boolean;
  readonly activeError: () => string | null;
  readonly showDensityPopover: () => boolean;
  readonly showMoreMenu: () => boolean;
  readonly showFilterChips: () => boolean;
  readonly showHistoryDrawer: () => boolean;
  readonly infoStyle: () => PtiloCardInfoStyle;
  readonly layoutMode: () => PtiloFeedLayoutMode;
  readonly densityOffset: () => number;
  readonly aspectMode: () => PtiloCardAspectMode;
  readonly mediaLens: () => RecommendMediaLens;
  readonly filteredCount: () => number;
  readonly resolvedColumns: () => number;
  readonly dataSourceLabel: () => string;
  readonly autoLoadMore: () => boolean;
  readonly activeBatchId: () => string;
  readonly batches: () => readonly PtiloRecommendBatchInfo[];
  readonly onRefresh: () => void;
  readonly onSetInfoStyle: (style: PtiloCardInfoStyle) => void;
  readonly onSetLayoutMode: (mode: PtiloFeedLayoutMode) => void;
  readonly onSetDensityOffset: (off: number) => void;
  readonly onSetAspectMode: (mode: PtiloCardAspectMode) => void;
  readonly onSelectMediaLens: (lens: RecommendMediaLens) => void;
  readonly onOpenHistoryFromMenu: () => void;
  readonly onSelectBatch: (id: string) => void;
}) {
  const { palette } = props;
  return (
    <View style={{ gap: props.isCompact() ? 14 : 16 }}>
      {props.activeError() ? (
        <Card
          testID="recommend-error-banner"
          variant="outlined"
          shape="large"
          containerColor="surfaceContainer"
        >
          <View
            class="flex-row items-center justify-between"
            style={{ paddingHorizontal: 14, paddingVertical: 10, gap: 10 }}
          >
            <View class="flex-row items-center" style={{ gap: 8, flex: 1, minWidth: 0 }}>
              <VenireGlyph name={AppGlyphs.warning} size={18} color={props.errorColor} />
              <Text style={{ fontSize: 12.5, color: palette().text, flexShrink: 1 }}>
                {`加载异常：${props.activeError()}`}
              </Text>
            </View>
            <View style={{ flexShrink: 0 }}>
              <Button
                variant="tonal"
                size="extraSmall"
                accessibilityLabel="重试加载推荐"
                label="重试"
                onPress={props.onRefresh}
              />
            </View>
          </View>
        </Card>
      ) : null}

      {props.showDensityPopover() ? (
        <Card
          testID="recommend-density-popover"
          variant="outlined"
          shape="extraLarge"
          containerColor="surfaceContainer"
        >
          <View style={{ padding: 12, gap: 10 }}>
            <View class="flex-row flex-wrap items-center justify-between" style={{ gap: 8 }}>
              <View class="flex-row flex-wrap items-center" style={{ gap: 6 }}>
                <Text style={{ fontSize: 12, fontWeight: "700", color: palette().textMuted }}>
                  {"画框信息密度："}
                </Text>
                {(["overlay", "below", "minimal"] as const).map((style) => (
                  <Chip
                    variant="filter"
                    accessibilityLabel={`画框信息密度：${INFO_STYLE_LABELS[style]}`}
                    accessibilityState={{ selected: props.infoStyle() === style }}
                    label={INFO_STYLE_LABELS[style]}
                    selected={props.infoStyle() === style}
                    onPress={() => props.onSetInfoStyle(style)}
                  />
                ))}
              </View>

              <View class="flex-row flex-wrap items-center" style={{ gap: 6 }}>
                <Text style={{ fontSize: 12, fontWeight: "700", color: palette().textMuted }}>
                  {"布局："}
                </Text>
                <Chip
                  variant="assist"
                  accessibilityLabel={`切换布局，当前为${props.layoutMode() === "stream" ? "单列信息流" : "多列瀑布流"}`}
                  accessibilityState={{ selected: props.layoutMode() === "stream" }}
                  label={props.layoutMode() === "stream" ? "单列信息流" : "多列瀑布流"}
                  onPress={() => props.onSetLayoutMode(nextPtiloFeedLayoutMode(props.layoutMode()))}
                />
                {([-1, 0, 1] as const).map((off) => (
                  <Chip
                    variant="filter"
                    accessibilityLabel={`列数密度：${off === 0 ? "标准" : off > 0 ? `增加 ${off} 列` : `减少 ${Math.abs(off)} 列`}`}
                    accessibilityState={{ selected: props.densityOffset() === off }}
                    label={off === 0 ? "标准" : off > 0 ? `+${off}列` : `${off}列`}
                    selected={props.densityOffset() === off}
                    onPress={() => props.onSetDensityOffset(off)}
                  />
                ))}
              </View>
            </View>

            <View class="flex-row flex-wrap items-center" style={{ gap: 6 }}>
              <Text style={{ fontSize: 12, fontWeight: "700", color: palette().textMuted }}>
                {"画幅比例："}
              </Text>
              {(["masonry", "square", "portrait", "landscape"] as const).map((mode) => (
                <Chip
                  variant="filter"
                  accessibilityLabel={`画幅比例：${ASPECT_MODE_LABELS[mode]}`}
                  accessibilityState={{ selected: props.aspectMode() === mode }}
                  label={ASPECT_MODE_LABELS[mode]}
                  selected={props.aspectMode() === mode}
                  onPress={() => props.onSetAspectMode(mode)}
                />
              ))}
            </View>
          </View>
        </Card>
      ) : null}

      {props.showMoreMenu() ? (
        <Card variant="outlined" shape="large" containerColor="surfaceContainer">
          <View
            style={{
              padding: 10,
              flexDirection: "row",
              flexWrap: "wrap",
              alignItems: "center",
              gap: 6,
            }}
          >
            {(["all", "illust", "novel"] as const).map((lens) => (
              <Chip
                variant="filter"
                accessibilityLabel={`媒体透镜：${LENS_LABELS[lens]}`}
                accessibilityState={{ selected: props.mediaLens() === lens }}
                label={`媒体透镜：${LENS_LABELS[lens]}`}
                selected={props.mediaLens() === lens}
                onPress={() => props.onSelectMediaLens(lens)}
              />
            ))}
            <Chip
              variant="assist"
              accessibilityLabel="查看推荐批次历史"
              accessibilityState={{ expanded: props.showHistoryDrawer() }}
              label="推荐批次历史"
              onPress={props.onOpenHistoryFromMenu}
            />
          </View>
        </Card>
      ) : null}

      {props.showFilterChips() ? (
        <Card variant="filled" shape="large" containerColor="surfaceContainerLow">
          <View
            class="flex-row flex-wrap items-center"
            style={{ paddingHorizontal: 12, paddingVertical: 8, gap: 6 }}
          >
            <Text style={{ fontSize: 11.5, fontWeight: "700", color: palette().textMuted }}>
              {`当前推荐流 · ${props.filteredCount()} 件`}
            </Text>
            <Badge
              inline={true}
              label={INFO_STYLE_LABELS[props.infoStyle()]}
              containerColor="primaryContainer"
              contentColor="onPrimaryContainer"
            />
            <Badge
              inline={true}
              label={`${props.resolvedColumns()} 列`}
              containerColor="surfaceContainerHigh"
              contentColor="onSurface"
            />
            <Badge
              inline={true}
              label={props.dataSourceLabel()}
              containerColor="surfaceContainerHigh"
              contentColor="onSurfaceVariant"
            />
            {props.autoLoadMore() ? (
              <Badge
                inline={true}
                label="自动翻页"
                containerColor="surfaceContainerHigh"
                contentColor="primary"
              />
            ) : null}
          </View>
        </Card>
      ) : null}

      {props.showHistoryDrawer() ? (
        <Card
          testID="recommend-history-drawer"
          variant="filled"
          shape="extraLarge"
          containerColor="surfaceContainerLow"
        >
          <View style={{ paddingVertical: 12, gap: 8 }}>
            <View
              class="flex-row items-center justify-between"
              style={{ paddingHorizontal: 14, gap: 8 }}
            >
              <Text
                accessibilityLabel="推荐批次历史分区"
                style={{
                  fontSize: 13.5,
                  fontWeight: "800",
                  color: palette().text,
                  flexShrink: 1,
                  minWidth: 0,
                }}
              >
                {"推荐批次历史"}
              </Text>
              <Text style={{ fontSize: 11, color: palette().textMuted, flexShrink: 0 }}>
                {`当前批次 #${props.activeBatchId().slice(0, 8)}`}
              </Text>
            </View>
            <Scroll horizontal>
              <View class="flex-row" style={{ paddingHorizontal: 12, gap: 10 }}>
                {props.batches().map((b) => (
                  <HistoryBatchCard
                    batch={b}
                    palette={palette()}
                    compact={props.isCompact()}
                    selected={props.activeBatchId() === b.id}
                    onSelect={() => props.onSelectBatch(b.id)}
                  />
                ))}
              </View>
            </Scroll>
          </View>
        </Card>
      ) : null}
    </View>
  );
}

/** Trending Tags tab body (empty fallback + 2/4-col `VenireCoverTintedBentoCard` grid). */
export function RecommendTrendingTagsTab(props: {
  readonly palette: () => SagePalette;
  readonly isCompact: () => boolean;
  readonly contentWidth: () => number;
  readonly isLoading: () => boolean;
  readonly activeTrendingTags: () => readonly LiveTrendingTag[];
  readonly onRefresh: () => void;
  readonly onOpenTagSearch?: (tag: string) => void;
}) {
  const { palette } = props;
  return props.activeTrendingTags().length === 0 ? (
    <Card
      testID="recommend-tags-empty"
      variant="filled"
      shape="extraLarge"
      containerColor="surfaceContainerLow"
    >
      <View
        accessibilityLabel="暂无热门标签数据"
        accessibilityState={{ busy: props.isLoading() }}
        style={{
          paddingVertical: 32,
          paddingHorizontal: 16,
          alignItems: "center",
          gap: 10,
        }}
      >
        <Shape
          shape="cookie7Sided"
          size={44}
          containerColor="surfaceContainerHigh"
          contentColor="primary"
        >
          <Icon source={M3_ICONS.tag} size={20} color={palette().primary} />
        </Shape>
        <Text style={{ fontSize: 14, fontWeight: "700", color: palette().text }}>
          {"暂无热门标签数据"}
        </Text>
        <Text style={{ fontSize: 12, color: palette().textMuted, textAlign: "center" }}>
          {"点击刷新从 Ptilo 后端获取实时热门标签"}
        </Text>
        <Button
          variant="tonal"
          size="small"
          loading={props.isLoading()}
          accessibilityLabel={props.isLoading() ? "正在刷新热门标签" : "刷新热门标签"}
          accessibilityState={{ busy: props.isLoading(), disabled: props.isLoading() }}
          label={props.isLoading() ? "正在加载…" : "刷新标签"}
          onPress={props.onRefresh}
        />
      </View>
    </Card>
  ) : (
    <View testID="recommend-trending-tags-grid" class="flex-row flex-wrap" style={{ gap: 12 }}>
      {props.activeTrendingTags().map((tag, idx) => (
        <View
          style={{
            width: props.isCompact()
              ? Math.floor((props.contentWidth() - 12) / 2)
              : Math.floor((props.contentWidth() - 36) / 4),
          }}
        >
          <VenireCoverTintedBentoCard
            variant="rankSubCard"
            title={tag.jp}
            subtitle={tag.zh}
            coverSeedColor={resolveTagSeedColor(tag.family, palette())}
            rankBadgeText={`#${idx + 1}`}
            coverHeight={116}
            cover={
              tag.previews[0] ? (
                <Image
                  src={tag.previews[0]}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              ) : (
                <View
                  style={{
                    width: "100%",
                    height: "100%",
                    backgroundColor: palette().surfaceContainerHigh,
                    overflow: "hidden",
                  }}
                >
                  <Canvas
                    style={{ width: "100%", height: "100%" }}
                    draw={(ctx, sz) => {
                      const seed = resolveTagSeedColor(tag.family, palette());
                      const grad = ctx.createLinearGradient(0, 0, sz.width, sz.height);
                      grad.addColorStop(0, seed);
                      grad.addColorStop(1, palette().surfaceContainerLow);
                      ctx.fillStyle = grad;
                      ctx.fillRect(0, 0, sz.width, sz.height);
                    }}
                  />
                </View>
              )
            }
            onPress={() => props.onOpenTagSearch?.(tag.jp.replace(/^#/, ""))}
          />
        </View>
      ))}
    </View>
  );
}

/** Waterfall loading skeleton and empty-state recovery card for the main recommend feed. */
export function RecommendEmptyOrLoadingFeed(props: {
  readonly palette: () => SagePalette;
  readonly isLoading: () => boolean;
  readonly activeError: () => string | null;
  readonly emptyHint: () => string;
  readonly gridSpacing: () => number;
  readonly cornerRadius: () => number;
  readonly onRefresh: () => void;
  readonly onOpenSearch?: () => void;
}) {
  const { palette } = props;
  return props.isLoading() ? (
    <View
      testID="recommend-waterfall-skeleton"
      accessibilityLabel="正在加载推荐作品"
      accessibilityState={{ busy: true }}
      class="flex-row"
      style={{ gap: props.gridSpacing() }}
    >
      {[0, 1].map((col) => (
        <View class="flex-col" style={{ flex: 1, gap: props.gridSpacing() }}>
          <VenireSuperellipseSurface
            radius={props.cornerRadius()}
            fillColor={palette().surfaceContainerHigh}
            style={{ height: col === 0 ? 220 : 170 }}
          />
          <VenireSuperellipseSurface
            radius={props.cornerRadius()}
            fillColor={palette().surfaceContainer}
            style={{ height: col === 0 ? 160 : 210 }}
          />
        </View>
      ))}
    </View>
  ) : (
    <Card
      testID="recommend-empty-state"
      variant="filled"
      shape="extraLarge"
      containerColor="surfaceContainerLow"
    >
      <View
        accessibilityLabel={props.activeError() ? "推荐作品加载失败" : "当前没有可展示的推荐作品"}
        accessibilityState={{ busy: props.isLoading() }}
        style={{
          paddingVertical: 36,
          paddingHorizontal: 16,
          alignItems: "center",
          gap: 10,
        }}
      >
        <Shape
          shape="clover4Leaf"
          size={48}
          containerColor={props.activeError() ? "errorContainer" : "surfaceContainerHigh"}
          contentColor={props.activeError() ? "onErrorContainer" : "primary"}
        >
          <Icon
            source={M3_ICONS.sparkle}
            size={22}
            color={props.activeError() ? palette().heartCoral : palette().primary}
          />
        </Shape>
        <Text
          style={{
            fontSize: 14.5,
            fontWeight: "700",
            color: props.activeError() ? palette().heartCoral : palette().text,
            textAlign: "center",
          }}
        >
          {props.isLoading()
            ? "正在同步推荐作品…"
            : props.activeError()
              ? "推荐作品加载失败"
              : "当前没有可展示的推荐作品"}
        </Text>
        <Text style={{ fontSize: 12, color: palette().textMuted, textAlign: "center" }}>
          {props.emptyHint()}
        </Text>
        <View class="flex-row flex-wrap items-center justify-center" style={{ gap: 8 }}>
          <Button
            variant="tonal"
            size="small"
            loading={props.isLoading()}
            accessibilityLabel={
              props.isLoading()
                ? "正在刷新推荐作品"
                : props.activeError()
                  ? "重试加载推荐作品"
                  : "刷新推荐作品"
            }
            accessibilityState={{ busy: props.isLoading(), disabled: props.isLoading() }}
            label={
              props.isLoading() ? "正在加载…" : props.activeError() ? "重试加载" : "刷新推荐"
            }
            onPress={props.onRefresh}
          />
          {props.onOpenSearch ? (
            <Button
              variant="outlined"
              size="small"
              accessibilityLabel="前往搜索探索作品"
              label="前往搜索"
              onPress={() => props.onOpenSearch?.()}
            />
          ) : null}
        </View>
      </View>
    </Card>
  );
}

/** Bottom paging & batch-history action footer. */
export function RecommendPagingFooter(props: {
  readonly nextCursor: () => string | null;
  readonly isLoading: () => boolean;
  readonly activeBatchId: () => string;
  readonly onLoadMore: () => void;
  readonly onToggleHistoryDrawer: () => void;
}) {
  return (
    <View
      testID="recommend-paging-footer"
      class="flex-row flex-wrap items-center justify-center"
      style={{ paddingTop: 8, gap: 10 }}
    >
      {props.nextCursor() !== null ? (
        <Button
          variant="tonal"
          size="small"
          shape="round"
          loading={props.isLoading()}
          accessibilityLabel={props.isLoading() ? "正在加载更多推荐作品" : "加载更多推荐作品"}
          accessibilityState={{ busy: props.isLoading(), disabled: props.isLoading() }}
          label={props.isLoading() ? "正在加载…" : "加载更多推荐作品"}
          onPress={props.onLoadMore}
        />
      ) : null}

      <Button
        variant="outlined"
        size="small"
        shape="round"
        accessibilityLabel={`查看推荐批次历史，当前批次 #${props.activeBatchId().slice(0, 8)}`}
        label={`批次 #${props.activeBatchId().slice(0, 8)}`}
        onPress={props.onToggleHistoryDrawer}
      />
    </View>
  );
}
