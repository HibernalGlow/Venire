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
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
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
        accessibilityLabel={props.activePageTab() === 0 ? `${tr("recommend.tab_content_a11y")}${tr("recommend.selected_suffix")}` : tr("recommend.switch_to_content_a11y")}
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
        accessibilityLabel={props.activePageTab() === 1 ? `${tr("recommend.tab_tags_a11y")}${tr("recommend.selected_suffix")}` : tr("recommend.switch_to_tags_a11y")}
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
            ? tr("recommend.collapse_density_a11y", { layout: props.layoutMode() === "stream" ? tr("recommend.layout_stream") : tr("recommend.layout_masonry") })
            : tr("recommend.toggle_density_a11y", { layout: props.layoutMode() === "stream" ? tr("recommend.layout_stream") : tr("recommend.layout_masonry") })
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
          props.r18Enabled() ? tr("recommend.r18_on_a11y") : tr("recommend.r18_off_a11y")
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
        accessibilityLabel={props.isLoading() ? tr("recommend.refreshing_a11y") : tr("recommend.action_refresh_a11y")}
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
            props.showFilterChips() ? tr("recommend.collapse_filter_a11y") : tr("recommend.action_filter_a11y")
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
        accessibilityLabel={tr("recommend.search_a11y")}
        variant="tonal"
        size={controlSize()}
        onPress={() => props.onOpenSearch?.()}
      >
        <Icon source={M3_ICONS.search} size={17} color={palette().text} />
      </IconButton>
      <IconButton
        accessibilityLabel={props.showMoreMenu() ? tr("recommend.collapse_more_a11y") : tr("recommend.action_more_a11y")}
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
    <View accessibilityLabel={tr("recommend.header_bar_a11y")} style={{ gap: 6 }}>
      <View class="flex-row items-center justify-between" style={{ gap: 8 }}>
        <View class="flex-row items-center" style={{ gap: 8, flex: 1, minWidth: 0 }}>
          <VenireEnergyOverlapBadge icon="sparkle" family="green" size={28} isDark={props.dark} />
          <Text
            accessibilityLabel={tr("recommend.pixiv_page_a11y")}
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
                accessibilityLabel={tr("recommend.data_source_a11y", { status: props.dataSourceLabel() })}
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
              props.showHistoryDrawer() ? tr("recommend.history_collapse_a11y") : tr("recommend.history_expand_a11y")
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
      accessibilityLabel={tr("recommend.header_bar_a11y")}
      class="flex-row flex-wrap items-center justify-between"
      style={{ gap: 6, paddingVertical: 0 }}
    >
      <View class="flex-row items-center" style={{ gap: 10, flexShrink: 1, minWidth: 0 }}>
        <VenireEnergyOverlapBadge icon="sparkle" family="green" size={30} isDark={props.dark} />
        <Text
          accessibilityLabel={tr("recommend.page_short_a11y")}
          style={{
            fontSize: 18,
            fontWeight: "800",
            letterSpacing: -0.2,
            color: palette().text,
            flexShrink: 0,
          }}
        >
          {tr("recommend.page_short_title")}
        </Text>
        {showStatusBadge() ? (
          <View style={{ flexShrink: 0 }}>
            <Badge
              inline={true}
              accessibilityLabel={tr("recommend.data_source_a11y", { status: props.dataSourceLabel() })}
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
                {tr("recommend.load_error", { error: props.activeError() })}
              </Text>
            </View>
            <View style={{ flexShrink: 0 }}>
              <Button
                variant="tonal"
                size="extraSmall"
                accessibilityLabel={tr("recommend.retry_load_a11y")}
                label={tr("common.retry")}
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
                  {tr("recommend.info_density_label")}
                </Text>
                {(["overlay", "below", "minimal"] as const).map((style) => (
                  <Chip
                    variant="filter"
                    accessibilityLabel={tr("recommend.info_density_a11y", { style: INFO_STYLE_LABELS[style] })}
                    accessibilityState={{ selected: props.infoStyle() === style }}
                    label={INFO_STYLE_LABELS[style]}
                    selected={props.infoStyle() === style}
                    onPress={() => props.onSetInfoStyle(style)}
                  />
                ))}
              </View>

              <View class="flex-row flex-wrap items-center" style={{ gap: 6 }}>
                <Text style={{ fontSize: 12, fontWeight: "700", color: palette().textMuted }}>
                  {tr("recommend.layout_label")}
                </Text>
                <Chip
                  variant="assist"
                  accessibilityLabel={tr("recommend.switch_layout_a11y", { layout: props.layoutMode() === "stream" ? tr("recommend.layout_stream") : tr("recommend.layout_masonry") })}
                  accessibilityState={{ selected: props.layoutMode() === "stream" }}
                  label={props.layoutMode() === "stream" ? tr("recommend.layout_stream") : tr("recommend.layout_masonry")}
                  onPress={() => props.onSetLayoutMode(nextPtiloFeedLayoutMode(props.layoutMode()))}
                />
                {([-1, 0, 1] as const).map((off) => (
                  <Chip
                    variant="filter"
                    accessibilityLabel={tr("recommend.col_density_a11y", { value: off === 0 ? tr("recommend.density_standard") : off > 0 ? tr("recommend.col_density_add", { count: off }) : tr("recommend.col_density_sub", { count: Math.abs(off) }) })}
                    accessibilityState={{ selected: props.densityOffset() === off }}
                    label={off === 0 ? tr("recommend.density_standard") : off > 0 ? tr("recommend.col_delta_pos", { count: off }) : tr("recommend.col_delta_neg", { count: off })}
                    selected={props.densityOffset() === off}
                    onPress={() => props.onSetDensityOffset(off)}
                  />
                ))}
              </View>
            </View>

            <View class="flex-row flex-wrap items-center" style={{ gap: 6 }}>
              <Text style={{ fontSize: 12, fontWeight: "700", color: palette().textMuted }}>
                {tr("recommend.aspect_label")}
              </Text>
              {(["masonry", "square", "portrait", "landscape"] as const).map((mode) => (
                <Chip
                  variant="filter"
                  accessibilityLabel={tr("recommend.aspect_a11y", { mode: ASPECT_MODE_LABELS[mode] })}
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
                accessibilityLabel={tr("recommend.lens_label", { lens: LENS_LABELS[lens] })}
                accessibilityState={{ selected: props.mediaLens() === lens }}
                label={tr("recommend.lens_label", { lens: LENS_LABELS[lens] })}
                selected={props.mediaLens() === lens}
                onPress={() => props.onSelectMediaLens(lens)}
              />
            ))}
            <Chip
              variant="assist"
              accessibilityLabel={tr("recommend.history_view_a11y")}
              accessibilityState={{ expanded: props.showHistoryDrawer() }}
              label={tr("recommend.batch_history")}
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
              {tr("recommend.stream_count", { count: props.filteredCount() })}
            </Text>
            <Badge
              inline={true}
              label={INFO_STYLE_LABELS[props.infoStyle()]}
              containerColor="primaryContainer"
              contentColor="onPrimaryContainer"
            />
            <Badge
              inline={true}
              label={tr("recommend.columns_count", { count: props.resolvedColumns() })}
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
                label={tr("recommend.auto_page")}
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
                accessibilityLabel={tr("recommend.history_section_a11y")}
                style={{
                  fontSize: 13.5,
                  fontWeight: "800",
                  color: palette().text,
                  flexShrink: 1,
                  minWidth: 0,
                }}
              >
                {tr("recommend.batch_history")}
              </Text>
              <Text style={{ fontSize: 11, color: palette().textMuted, flexShrink: 0 }}>
                {tr("recommend.batch_id", { id: props.activeBatchId().slice(0, 8) })}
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
