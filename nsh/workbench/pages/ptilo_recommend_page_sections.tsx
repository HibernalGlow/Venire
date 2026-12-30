/**
 * Section components for `PtiloRecommendPage`:
 * - `RecommendHeaderBar`
 * - `RecommendInlinePanels`
 * - Re-exported sub-sections from `./ptilo_recommend_page_sections_parts`:
 *   - `RecommendRankingStrip`
 *   - `RecommendTrendingTagsTab`
 *   - `RecommendEmptyOrLoadingFeed`
 *   - `RecommendPagingFooter`
 */

import { Scroll, Text, View } from "nsh";
import {
  Badge,
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  Chip,
  Icon,
  IconButton,
} from "nsh-m3";
import {
  nextPtiloFeedLayoutMode,
  type PtiloCardAspectMode,
  type PtiloCardInfoStyle,
  type PtiloFeedLayoutMode,
} from "../../packages/venire-ui/src/components/discover/PtiloMasonryGrid";
import { VenireEnergyOverlapBadge } from "../../packages/venire-ui/src/components/chrome";
import { AppGlyphs, VenireGlyph } from "../../packages/venire-ui/src/components/icons/VenireGlyph";
import {
  ASPECT_MODE_LABELS,
  INFO_STYLE_LABELS,
  LENS_LABELS,
  M3_ICONS,
  type PtiloRecommendBatchInfo,
  type RecommendFeedStatus,
  type RecommendMediaLens,
  type SagePalette,
} from "./ptilo_recommend_page_shared";
import { HistoryBatchCard } from "./ptilo_recommend_page_cards";

export {
  RecommendEmptyOrLoadingFeed,
  RecommendPagingFooter,
  RecommendRankingStrip,
  RecommendTrendingTagsTab,
} from "./ptilo_recommend_page_sections_parts";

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
  const showStatusBadge = () =>
    props.effectiveStatus() === "error" || props.effectiveStatus() === "loading";

  const controlSize = () => (isCompact() ? 34 : 36);

  const tabOptions = () => (
    <ButtonGroup testID="recommend-tab-group" variant="connected" size={controlSize()} spacing={2}>
      <ButtonGroupItem
        label=""
        accessibilityLabel={props.activePageTab() === 0 ? "推荐内容（已选中）" : "切换到推荐内容"}
        accessibilityState={{ selected: props.activePageTab() === 0 }}
        selected={props.activePageTab() === 0}
        leadingIcon={
          <Icon
            source={M3_ICONS.sparkle}
            size={18}
            color={props.activePageTab() === 0 ? palette().onPrimaryContainer : palette().textMuted}
          />
        }
        onPress={() => props.onSelectTab(0)}
      />
      <ButtonGroupItem
        label=""
        accessibilityLabel={props.activePageTab() === 1 ? "热门标签（已选中）" : "切换到热门标签"}
        accessibilityState={{ selected: props.activePageTab() === 1 }}
        selected={props.activePageTab() === 1}
        leadingIcon={
          <Icon
            source={M3_ICONS.tag}
            size={18}
            color={props.activePageTab() === 1 ? palette().onPrimaryContainer : palette().textMuted}
          />
        }
        onPress={() => props.onSelectTab(1)}
      />
    </ButtonGroup>
  );

  const actionGroup = () => (
    <ButtonGroup testID="recommend-action-group" variant="connected" size={controlSize()} spacing={2}>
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
        size={controlSize()}
        selected={props.showDensityPopover()}
        onPress={props.onToggleDensityPopover}
      >
        <VenireGlyph
          name={props.layoutMode() === "stream" ? AppGlyphs.gridView : AppGlyphs.layoutList}
          size={17}
          color={() => (props.showDensityPopover() ? palette().onPrimary : palette().text)}
        />
      </IconButton>
      <IconButton
        accessibilityLabel={
          props.r18Enabled() ? "R-18 频道（已开启）" : "R-18 频道（已关闭）"
        }
        accessibilityState={{ selected: props.r18Enabled() }}
        variant={props.r18Enabled() ? "filled" : "tonal"}
        size={controlSize()}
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
        size={controlSize()}
        loading={props.isLoading()}
        onPress={props.onRefresh}
      >
        <Icon
          source={M3_ICONS.refresh}
          size={17}
          color={props.isLoading() ? palette().textMuted : palette().text}
        />
      </IconButton>
      {!isCompact() ? (
        <IconButton
          accessibilityLabel={
            props.showFilterChips() ? "收起推荐流筛选" : "筛选推荐流"
          }
          accessibilityState={{
            expanded: props.showFilterChips(),
            selected: props.showFilterChips(),
          }}
          variant={props.showFilterChips() ? "filled" : "tonal"}
          size={controlSize()}
          selected={props.showFilterChips()}
          onPress={props.onToggleFilterChips}
        >
          <VenireGlyph
            name={AppGlyphs.filter}
            size={17}
            color={() => (props.showFilterChips() ? palette().onPrimary : palette().text)}
          />
        </IconButton>
      ) : null}
      <IconButton
        accessibilityLabel="搜索作品或标签"
        variant="tonal"
        size={controlSize()}
        onPress={() => props.onOpenSearch?.()}
      >
        <Icon source={M3_ICONS.search} size={17} color={palette().text} />
      </IconButton>
      <IconButton
        accessibilityLabel={props.showMoreMenu() ? "收起更多操作" : "更多操作"}
        accessibilityState={{
          expanded: props.showMoreMenu(),
          selected: props.showMoreMenu(),
        }}
        variant={props.showMoreMenu() ? "filled" : "tonal"}
        size={controlSize()}
        selected={props.showMoreMenu()}
        onPress={props.onToggleMoreMenu}
      >
        <VenireGlyph
          name={AppGlyphs.more}
          size={17}
          color={() => (props.showMoreMenu() ? palette().onPrimary : palette().text)}
        />
      </IconButton>
    </ButtonGroup>
  );

  return isCompact() ? (
    <View accessibilityLabel="推荐主页顶部控制条" style={{ gap: 6 }}>
      <View class="flex-row items-center justify-between" style={{ gap: 8 }}>
        <View class="flex-row items-center" style={{ gap: 8, flex: 1, minWidth: 0 }}>
          <VenireEnergyOverlapBadge icon="sparkle" family="green" size={28} isDark={props.dark} />
          <Text
            accessibilityLabel="Pixiv 推荐页"
            style={{
              fontSize: 20,
              fontWeight: "800",
              letterSpacing: -0.3,
              color: palette().text,
              flexShrink: 1,
              textOverflow: "ellipsis",
            }}
          >
            {"Pixiv"}
          </Text>
          {showStatusBadge() ? (
            <View style={{ flexShrink: 0 }}>
              <Badge
                inline={true}
                accessibilityLabel={`数据源状态：${props.dataSourceLabel()}`}
                label={props.dataSourceLabel()}
                containerColor={
                  props.effectiveStatus() === "error"
                    ? "surfaceContainerHighest"
                    : "primaryContainer"
                }
                contentColor={
                  props.effectiveStatus() === "error" ? "error" : "onPrimaryContainer"
                }
              />
            </View>
          ) : null}
        </View>
        <View style={{ flexShrink: 0 }}>
          <IconButton
            accessibilityLabel={
              props.showHistoryDrawer() ? "收起推荐历史" : "展开推荐历史"
            }
            accessibilityState={{
              expanded: props.showHistoryDrawer(),
              selected: props.showHistoryDrawer(),
            }}
            variant={props.showHistoryDrawer() ? "filled" : "tonal"}
            size={controlSize()}
            selected={props.showHistoryDrawer()}
            onPress={props.onToggleHistoryDrawer}
          >
            <VenireGlyph
              name={AppGlyphs.history}
              size={17}
              color={() => (props.showHistoryDrawer() ? palette().onPrimary : palette().text)}
            />
          </IconButton>
        </View>
      </View>
      <View class="flex-row flex-wrap items-center justify-between" style={{ gap: 6 }}>
        {tabOptions()}
        {actionGroup()}
      </View>
    </View>
  ) : (
    <View
      accessibilityLabel="推荐主页顶部控制条"
      class="flex-row flex-wrap items-center justify-between"
      style={{ gap: 6, paddingVertical: 0 }}
    >
      <View class="flex-row items-center" style={{ gap: 10, flexShrink: 1, minWidth: 0 }}>
        <VenireEnergyOverlapBadge icon="sparkle" family="green" size={30} isDark={props.dark} />
        <Text
          accessibilityLabel="推荐页"
          style={{
            fontSize: 18,
            fontWeight: "800",
            letterSpacing: -0.2,
            color: palette().text,
            flexShrink: 0,
          }}
        >
          {"推荐"}
        </Text>
        {showStatusBadge() ? (
          <View style={{ flexShrink: 0 }}>
            <Badge
              inline={true}
              accessibilityLabel={`数据源状态：${props.dataSourceLabel()}`}
              label={props.dataSourceLabel()}
              containerColor={
                props.effectiveStatus() === "error"
                  ? "surfaceContainerHighest"
                  : "primaryContainer"
              }
              contentColor={
                props.effectiveStatus() === "error" ? "error" : "onPrimaryContainer"
              }
            />
          </View>
        ) : null}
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
    <View style={{ gap: props.isCompact() ? 8 : 10 }}>
      {props.activeError() ? (
        <Card
          testID="recommend-error-banner"
          variant="outlined"
          shape="large"
          containerColor="surfaceContainer"
        >
          <View
            class="flex-row items-center justify-between"
            style={{ paddingHorizontal: 12, paddingVertical: 8, gap: 8 }}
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
          <View style={{ padding: 10, gap: 8 }}>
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
