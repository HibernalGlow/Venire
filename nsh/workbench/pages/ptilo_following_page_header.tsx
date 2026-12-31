/**
 * Header bar, connected media lens group, and connected header action controls
 * for `PtiloFollowingPage`.
 */

import { Text, View } from "nsh";
import { Avatar, Badge, ButtonGroup, ButtonGroupItem, IconButton } from "nsh-m3";
import { VenireGlyph } from "../../packages/venire-ui/src/components/icons/VenireGlyph";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import {
  DATA_STATUS_META,
  type FollowingPalette,
  type PtiloFollowingDataStatus,
  type PtiloFollowingMediaLens,
} from "./ptilo_following_page_shared";
import type { PtiloTopBarZoneConfig } from "../../packages/site-shell/src/shell/ptilo_top_bar_config";
import {
  resolveTabLabelForTopBarMode,
  TopBarConfiguredActions,
  TopBarInlineSearchSlot,
} from "../src/topBarZoneAdapter";
import { SiteTopBarSyncButton } from "../src/MobileSiteChrome";

const DESKTOP_CONTROL_HEIGHT = 34;
const COMPACT_CONTROL_HEIGHT = 32;
const DESKTOP_ICON_SIZE = 15;
const COMPACT_ICON_SIZE = 14;
const DESKTOP_BRAND_SIZE = 30;
const COMPACT_BRAND_SIZE = 28;
const CONNECTED_GROUP_SPACING = 2;

export function FollowingHeaderBar(props: {
  readonly pal: () => FollowingPalette;
  readonly isCompact: () => boolean;
  readonly zoneConfig?: () => PtiloTopBarZoneConfig | null | undefined;
  readonly mediaLens: () => PtiloFollowingMediaLens;
  readonly allCount: () => number;
  readonly illustCount: () => number;
  readonly novelCount: () => number;
  readonly dataStatus: () => PtiloFollowingDataStatus;
  readonly headerAccountInitial: () => string;
  readonly headerBadgeText: () => string | null;
  readonly onBack?: () => void;
  readonly onSelectMediaLens: (lens: PtiloFollowingMediaLens) => void;
  readonly onOpenQuickReview?: () => void;
  readonly onOpenSearch?: () => void;
  readonly onOpenTopBarCustomizer?: () => void;
  readonly onRefresh: () => void;
  readonly onOpenFilterSheet: () => void;
}) {
  const { pal, isCompact } = props;
  const controlHeight = () =>
    isCompact() ? COMPACT_CONTROL_HEIGHT : DESKTOP_CONTROL_HEIGHT;
  const actionIconSize = () =>
    isCompact() ? COMPACT_ICON_SIZE : DESKTOP_ICON_SIZE;
  const brandSize = () => (isCompact() ? COMPACT_BRAND_SIZE : DESKTOP_BRAND_SIZE);
  const itemGap = () => (isCompact() ? 6 : 8);
  const isRefreshing = () => props.dataStatus() === "loading";
  const canQuickReview = () => typeof props.onOpenQuickReview === "function";

  const renderLensItem = (
    lens: PtiloFollowingMediaLens,
    testID: string,
    iconName: "apps" | "sparkle" | "bookmark",
    label: string,
    count: number,
  ) => {
    const selected = () => props.mediaLens() === lens;
    const tabMode = () => props.zoneConfig?.()?.tabDisplayMode ?? "selectedOnly";
    const fullText = count > 0 ? `${label} ${count}` : label;
    const displayLabel = () =>
      resolveTabLabelForTopBarMode(fullText, selected(), tabMode(), true);
    const a11yLabel = () =>
      count > 0
        ? tr("following.lens_filter_count_a11y", { label, count })
        : tr("following.lens_filter_a11y", { label });

    return (
      <ButtonGroupItem
        testID={testID}
        label={displayLabel()}
        accessibilityLabel={a11yLabel()}
        accessibilityState={{ selected: selected() }}
        selected={selected()}
        leadingIcon={
          <VenireGlyph
            name={iconName}
            size={isCompact() ? 13 : 14}
            color={() =>
              selected() ? pal().onPrimaryContainer : pal().onSurfaceVariant
            }
          />
        }
        onPress={() => props.onSelectMediaLens(lens)}
      />
    );
  };

  const renderMediaLensPills = () => (
    <View
      accessibilityLabel={tr("following.media_lens_a11y")}
      class="flex-row items-center shrink-0"
    >
      <ButtonGroup
        testID="following-lens-group"
        variant="connected"
        size={controlHeight()}
        spacing={CONNECTED_GROUP_SPACING}
      >
        {renderLensItem("all", "following-lens-all", "apps", tr("common.all"), props.allCount())}
        {renderLensItem(
          "illust",
          "following-lens-illust",
          "sparkle",
          tr("following.lens_illust"),
          props.illustCount(),
        )}
        {renderLensItem(
          "novel",
          "following-lens-novel",
          "bookmark",
          tr("following.lens_novel"),
          props.novelCount(),
        )}
      </ButtonGroup>
    </View>
  );

  const renderHeaderActions = () => (
    <View class="flex-row items-center shrink-0" style={{ gap: itemGap(), flexShrink: 0 }}>
      <View
        class="shrink-0"
        accessibilityLabel={tr("following.data_status_a11y", {
          status: DATA_STATUS_META[props.dataStatus()].label,
        })}
      >
        <Badge
          testID="following-data-status-badge"
          inline={true}
          label={DATA_STATUS_META[props.dataStatus()].label}
          containerColor={DATA_STATUS_META[props.dataStatus()].container}
          contentColor={DATA_STATUS_META[props.dataStatus()].content}
        />
      </View>
      <TopBarInlineSearchSlot zoneConfig={props.zoneConfig} onOpenSearch={props.onOpenSearch} />
      <TopBarConfiguredActions
        testID="following-action-group"
        zoneConfig={props.zoneConfig}
        ruleSource="pageActions"
        size={controlHeight}
        spacing={CONNECTED_GROUP_SPACING}
        onOpenCustomize={props.onOpenTopBarCustomizer}
        actions={[
          ...(canQuickReview()
            ? [
                {
                  id: "quickReview",
                  testID: "following-quick-review-btn",
                  label: tr("following.quick_review_a11y"),
                  onPress: props.onOpenQuickReview,
                  renderIcon: () => (
                    <VenireGlyph
                      name="play"
                      size={actionIconSize()}
                      color={() => pal().onSurface}
                    />
                  ),
                },
              ]
            : []),
          {
            id: "refresh",
            testID: "following-refresh-btn",
            label: isRefreshing() ? tr("following.refreshing_a11y") : tr("following.refresh_a11y"),
            loading: isRefreshing(),
            onPress: props.onRefresh,
            renderIcon: () => (
              <VenireGlyph
                name="refresh"
                size={actionIconSize()}
                color={() => (isRefreshing() ? pal().primary : pal().onSurface)}
              />
            ),
          },
          {
            id: "filter",
            testID: "following-more-btn",
            label: tr("following.open_filter_more_a11y"),
            onPress: props.onOpenFilterSheet,
            renderIcon: () => (
              <VenireGlyph
                name="more"
                size={actionIconSize()}
                color={() => pal().onSurface}
              />
            ),
          },
        ]}
      />
    </View>
  );

  return (
    <View class="flex-col" style={{ gap: itemGap() }}>
      <View class="flex-row items-center justify-between" style={{ gap: itemGap() }}>
        <View
          class="flex-row items-center shrink"
          style={{ gap: itemGap(), minWidth: 0, flexShrink: 1 }}
        >
          {props.onBack ? (
            <IconButton
              accessibilityLabel={tr("following.back_a11y")}
              variant="tonal"
              size={controlHeight()}
              onPress={props.onBack}
            >
              <VenireGlyph name="back" size={actionIconSize() + 1} color={() => pal().onSurface} />
            </IconButton>
          ) : null}
          <View
            class="items-center justify-center shrink-0"
            style={{
              width: brandSize(),
              height: brandSize(),
              borderRadius: isCompact() ? 10 : 11,
              backgroundColor: pal().primary,
            }}
          >
            <VenireGlyph name="layers" size={isCompact() ? 15 : 16} color={() => pal().onPrimary} />
          </View>
          <Text
            class={
              isCompact()
                ? "text-[20px] leading-[24px] font-extrabold truncate"
                : "text-[22px] leading-[26px] font-extrabold truncate"
            }
            style={{ color: pal().onSurface, minWidth: 0, flexShrink: 1 }}
          >
            {tr("following.title")}
          </Text>
          {!isCompact() ? renderMediaLensPills() : null}
        </View>

        {!isCompact() ? (
          renderHeaderActions()
        ) : (
          <View class="flex-row items-center shrink-0" style={{ gap: itemGap(), flexShrink: 0 }}>
            <SiteTopBarSyncButton size={controlHeight()} />
            <View
              class="shrink-0"
              accessibilityLabel={tr("following.current_account_a11y", {
                account: props.headerAccountInitial(),
              })}
            >
              <Avatar name={props.headerAccountInitial()} size={controlHeight()} tone="primary" shape="full" />
            </View>
            {props.headerBadgeText() ? (
              <ButtonGroup
                testID="following-compact-action-group"
                variant="connected"
                size={controlHeight()}
                spacing={CONNECTED_GROUP_SPACING}
              >
                <IconButton
                  accessibilityLabel={tr("following.open_filter_settings_a11y")}
                  variant="tonal"
                  size={controlHeight()}
                  onPress={props.onOpenFilterSheet}
                >
                  <VenireGlyph name="settings" size={actionIconSize()} color={() => pal().onSurface} />
                </IconButton>
                <View
                  style={{ flexShrink: 0 }}
                  accessibilityLabel={tr("following.unread_updates_a11y", {
                    count: props.headerBadgeText(),
                  })}
                >
                  <Badge
                    inline={true}
                    label={props.headerBadgeText()}
                    containerColor="secondaryContainer"
                    contentColor="onSecondaryContainer"
                  />
                </View>
              </ButtonGroup>
            ) : (
              <IconButton
                accessibilityLabel={tr("following.open_filter_settings_a11y")}
                variant="tonal"
                size={controlHeight()}
                onPress={props.onOpenFilterSheet}
              >
                <VenireGlyph name="settings" size={actionIconSize()} color={() => pal().onSurface} />
              </IconButton>
            )}
          </View>
        )}
      </View>

      {isCompact() ? (
        <View
          class="flex-row items-center justify-between flex-wrap"
          style={{ gap: itemGap(), rowGap: itemGap(), minWidth: 0 }}
        >
          {renderMediaLensPills()}
          {renderHeaderActions()}
        </View>
      ) : null}
    </View>
  );
}
