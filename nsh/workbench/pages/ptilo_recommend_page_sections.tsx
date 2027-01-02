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

import { Text, View, type JSX } from "nsh";
import {
  Badge,
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  Chip,
  Icon,
  Shape,
} from "nsh-m3";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  type PtiloCardAspectMode,
  type PtiloCardInfoStyle,
  type PtiloFeedLayoutMode,
} from "../../packages/venire-ui/src/components/discover/PtiloMasonryGrid";
import { type FeedDensityCruxController } from "../src/feedDensityCruxBridge";
import { VenireEnergyOverlapBadge } from "../../packages/venire-ui/src/components/chrome";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import { AppGlyphs, VenireGlyph } from "../../packages/venire-ui/src/components/icons/VenireGlyph";
import {
  INFO_STYLE_LABELS,
  LENS_LABELS,
  M3_ICONS,
  type PtiloRecommendBatchInfo,
  type RecommendFeedStatus,
  type RecommendMediaLens,
  type SagePalette,
} from "./ptilo_recommend_page_shared";
import { HistoryBatchCard } from "./ptilo_recommend_page_cards";
import type { PtiloTopBarZoneConfig } from "../../packages/site-shell/src/shell/ptilo_top_bar_config";
import {
  resolveTabLabelForTopBarMode,
  TopBarConfiguredActions,
  TopBarInlineSearchSlot,
  type TopBarConfiguredActionSpec,
} from "../src/topBarZoneAdapter";
import {
  SiteChrome,
  SiteTitleWorkspaceAnchor,
  createSiteTopBarSyncActionSpec,
} from "../src/MobileSiteChrome";

export {
  RecommendEmptyOrLoadingFeed,
  RecommendPagingFooter,
  RecommendRankingStrip,
  RecommendTrendingTagsTab,
} from "./ptilo_recommend_page_sections_parts";

/** Top header bar with tab switcher, data-source status badge, and connected action buttons. */
export function RecommendHeaderBar(props: {
  readonly embeddedFeed?: boolean;
  readonly palette: () => SagePalette;
  readonly dark: () => boolean;
  readonly isCompact: () => boolean;
  readonly zoneConfig?: () => PtiloTopBarZoneConfig | null | undefined;
  readonly topBarBubble?: () => JSX.Element | null;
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
  readonly onOpenSettings?: () => void;
  readonly onOpenTopBarCustomizer?: () => void;
  readonly onToggleMoreMenu: () => void;
  readonly onToggleHistoryDrawer: () => void;
}) {
  const { palette, isCompact } = props;
  const chrome = SiteChrome();
  const theme = useVenireExpressiveTheme();
  const renderBrandBadge = (size: number) =>
    theme().isEnergy ? (
      <VenireEnergyOverlapBadge icon="sparkle" family="green" size={size} isDark={props.dark} />
    ) : (
      <Shape shape="cookie7Sided" size={size} containerColor="primary" contentColor="onPrimary">
        <Icon source={M3_ICONS.sparkle} size={Math.round(size * 0.56)} color="onPrimary" />
      </Shape>
    );
  const showStatusBadge = () =>
    props.effectiveStatus() === "error" || props.effectiveStatus() === "loading";

  const controlSize = () => (isCompact() ? 32 : 34);

  const tabMode = () => props.zoneConfig?.()?.tabDisplayMode ?? "compact";

  const tabOptions = () => (
    <ButtonGroup testID="recommend-tab-group" variant="connected" size={controlSize()} spacing={2}>
      <ButtonGroupItem
        label={resolveTabLabelForTopBarMode(tr("recommend.page_short_title"), props.activePageTab() === 0, tabMode(), true)}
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
        label={resolveTabLabelForTopBarMode(tr("recommend.tab_tags_a11y"), props.activePageTab() === 1, tabMode(), true)}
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

  const renderCompactBrandTopBarActions = () => {
    const actions: TopBarConfiguredActionSpec[] = [];
    if (props.topBarBubble) {
      actions.push({
        id: "bubble",
        label: "工作区气泡",
        defaultPlacement: "visible",
        renderIcon: () => null,
        renderSlot: () => props.topBarBubble?.() ?? null,
      });
    }
    const syncAct = chrome?.syncAction();
    if (syncAct) {
      actions.push(createSiteTopBarSyncActionSpec(syncAct, { iconSize: 17 }));
    }
    actions.push({
      id: "settings",
      testID: "recommend-top-settings-btn",
      label: tr("me.open_settings_a11y"),
      defaultPlacement: "visible",
      onPress: props.onOpenSettings,
      renderIcon: () => (
        <VenireGlyph name="settings" size={17} color={() => palette().text} />
      ),
    });
    if (props.onOpenSearch) {
      actions.push({
        id: "search",
        label: tr("common.search"),
        defaultPlacement: "hidden",
        onPress: props.onOpenSearch,
        renderIcon: () => <Icon source={M3_ICONS.search} size={17} color={palette().text} />,
      });
    }
    actions.push({
      id: "refresh",
      label: tr("recommend.action_refresh_a11y"),
      loading: props.isLoading(),
      defaultPlacement: "hidden",
      onPress: props.onRefresh,
      renderIcon: () => (
        <Icon
          source={M3_ICONS.refresh}
          size={17}
          color={props.isLoading() ? palette().textMuted : palette().text}
        />
      ),
    });
    return (
      <TopBarConfiguredActions
        testID="recommend-compact-action-group"
        zoneConfig={props.zoneConfig}
        ruleSource="topBarActions"
        size={controlSize}
        spacing={2}
        showCustomizeInOverflow={false}
        actions={actions}
      />
    );
  };

  const actionGroup = () => (
    <View class="flex-row items-center" style={{ gap: 6, flexShrink: 0 }}>
      {props.embeddedFeed || isCompact() ? null : <TopBarInlineSearchSlot zoneConfig={props.zoneConfig} onOpenSearch={props.onOpenSearch} />}
      <TopBarConfiguredActions
        testID="recommend-action-group"
        zoneConfig={props.zoneConfig}
        ruleSource="pageActions"
        size={controlSize}
        onOpenCustomize={props.onOpenTopBarCustomizer}
        actions={[
          {
            id: "layout",
            label: props.layoutMode() === "stream" ? tr("recommend.layout_stream") : tr("recommend.layout_masonry"),
            accessibilityLabel: props.showDensityPopover()
              ? tr("recommend.collapse_density_a11y", { layout: props.layoutMode() === "stream" ? tr("recommend.layout_stream") : tr("recommend.layout_masonry") })
              : tr("recommend.toggle_density_a11y", { layout: props.layoutMode() === "stream" ? tr("recommend.layout_stream") : tr("recommend.layout_masonry") }),
            selected: props.showDensityPopover(),
            onPress: props.onToggleDensityPopover,
            renderIcon: (sel: boolean) => (
              <VenireGlyph
                name={props.layoutMode() === "stream" ? AppGlyphs.gridView : AppGlyphs.layoutList}
                size={17}
                color={() => (sel ? palette().onPrimary : palette().text)}
              />
            ),
          },
          {
            id: "r18",
            label: "18+",
            accessibilityLabel: props.r18Enabled() ? tr("recommend.r18_on_a11y") : tr("recommend.r18_off_a11y"),
            selected: props.r18Enabled(),
            onPress: props.onToggleR18,
            renderIcon: (sel: boolean) => (
              <Text style={{ fontSize: 10, fontWeight: "800", color: sel ? palette().onPrimary : palette().text }}>
                {"18+"}
              </Text>
            ),
          },
          {
            id: "refresh",
            label: tr("recommend.action_refresh_a11y"),
            accessibilityLabel: props.isLoading() ? tr("recommend.refreshing_a11y") : tr("recommend.action_refresh_a11y"),
            loading: props.isLoading(),
            onPress: props.onRefresh,
            renderIcon: () => (
              <Icon
                source={M3_ICONS.refresh}
                size={17}
                color={props.isLoading() ? palette().textMuted : palette().text}
              />
            ),
          },
          ...(!isCompact()
            ? [
                {
                  id: "filter",
                  label: tr("recommend.action_filter_a11y"),
                  accessibilityLabel: props.showFilterChips()
                    ? tr("recommend.collapse_filter_a11y")
                    : tr("recommend.action_filter_a11y"),
                  selected: props.showFilterChips(),
                  onPress: props.onToggleFilterChips,
                  renderIcon: (sel: boolean) => (
                    <VenireGlyph
                      name={AppGlyphs.filter}
                      size={17}
                      color={() => (sel ? palette().onPrimary : palette().text)}
                    />
                  ),
                },
              ]
            : []),
          {
            id: "search",
            label: tr("recommend.search_a11y"),
            accessibilityLabel: tr("recommend.search_a11y"),
            onPress: () => props.onOpenSearch?.(),
            renderIcon: () => <Icon source={M3_ICONS.search} size={17} color={palette().text} />,
          },
          {
            id: "history",
            label: tr("recommend.batch_history"),
            accessibilityLabel: props.showMoreMenu() ? tr("recommend.collapse_more_a11y") : tr("recommend.action_more_a11y"),
            defaultPlacement: "overflow",
            selected: props.showMoreMenu(),
            onPress: props.onToggleMoreMenu,
            renderIcon: (sel: boolean) => (
              <VenireGlyph
                name={AppGlyphs.history}
                size={17}
                color={() => (sel ? palette().onPrimary : palette().text)}
              />
            ),
          },
        ].filter(action => !props.embeddedFeed || action.id === "layout")}
      />
    </View>
  );

  if (props.embeddedFeed) return actionGroup();
  return isCompact() ? (
    <View accessibilityLabel={tr("recommend.header_bar_a11y")} style={{ gap: 6 }}>
      <View class="flex-row items-center justify-between" style={{ gap: 8 }}>
        <View class="flex-row items-center" style={{ gap: 8, flex: 1, minWidth: 0 }}>
          <SiteTitleWorkspaceAnchor class="flex-row items-center" style={{ gap: 8, flexShrink: 1, minWidth: 0 }}>
            {renderBrandBadge(28)}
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
          </SiteTitleWorkspaceAnchor>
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
        <View class="flex-row items-center" style={{ gap: 6, flexShrink: 0 }}>
          {renderCompactBrandTopBarActions()}
        </View>
      </View>
      <View class="flex-row items-center justify-between" style={{ gap: 6 }}>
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
        {renderBrandBadge(32)}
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
  readonly onSetShowDensityPopover?: (open: boolean) => void;
  readonly densityController: FeedDensityCruxController;
  readonly showMoreMenu: () => boolean;
  readonly showFilterChips: () => boolean;
  readonly showHistoryDrawer: () => boolean;
  readonly infoStyle: () => PtiloCardInfoStyle;
  readonly layoutMode: () => PtiloFeedLayoutMode;
  readonly densityOffset: () => number;
  readonly aspectMode: () => PtiloCardAspectMode;
  readonly weightedWall?: () => boolean;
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
  readonly onToggleWeightedWall?: () => void;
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
            <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
              {(["all", "illust", "novel"] as const).map((lens) => (
                <ButtonGroupItem
                  accessibilityLabel={tr("recommend.lens_label", { lens: LENS_LABELS[lens] })}
                  accessibilityState={{ selected: props.mediaLens() === lens }}
                  label={tr("recommend.lens_label", { lens: LENS_LABELS[lens] })}
                  selected={props.mediaLens() === lens}
                  onPress={() => props.onSelectMediaLens(lens)}
                />
              ))}
            </ButtonGroup>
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
            <View style={{ paddingHorizontal: 14, gap: 10 }}>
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
          </View>
        </Card>
      ) : null}
    </View>
  );
}
