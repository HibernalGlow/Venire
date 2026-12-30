/**
 * Header bar, media lens pills, and header action controls for `PtiloFollowingPage`.
 */

import { Text, View } from "nsh";
import { Avatar, Badge, IconButton } from "nsh-m3";
import { VenireGlyph } from "../../packages/venire-ui/src/components/icons/VenireGlyph";
import {
  DATA_STATUS_META,
  type FollowingPalette,
  type PtiloFollowingDataStatus,
  type PtiloFollowingMediaLens,
} from "./ptilo_following_page_shared";

const DESKTOP_CONTROL_HEIGHT = 34;
const COMPACT_CONTROL_HEIGHT = 32;
const DESKTOP_ICON_SIZE = 15;
const COMPACT_ICON_SIZE = 14;
const DESKTOP_BRAND_SIZE = 30;
const COMPACT_BRAND_SIZE = 28;

export function FollowingHeaderBar(props: {
  readonly pal: () => FollowingPalette;
  readonly isCompact: () => boolean;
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
  const lensGap = () => (isCompact() ? 4 : 6);
  const isRefreshing = () => props.dataStatus() === "loading";
  const canQuickReview = () => typeof props.onOpenQuickReview === "function";

  const renderLensPill = (
    lens: PtiloFollowingMediaLens,
    testID: string,
    iconName: "apps" | "sparkle" | "bookmark",
    label: string,
    count: number,
  ) => {
    const selected = () => props.mediaLens() === lens;
    const showExpandedLabel = () => isCompact() || selected();
    const displayLabel = () =>
      !isCompact() && selected() && count > 0 ? `${label} ${count}` : label;
    const a11yLabel = () =>
      count > 0 ? `筛选：${label}，${count} 项` : `筛选：${label}`;

    return (
      <View
        testID={testID}
        role="button"
        accessibilityLabel={a11yLabel()}
        accessibilityState={{ selected: selected() }}
        onPress={() => props.onSelectMediaLens(lens)}
        class="flex-row items-center justify-center rounded-full shrink-0"
        style={{
          height: controlHeight(),
          minWidth: showExpandedLabel() ? undefined : controlHeight(),
          paddingLeft: showExpandedLabel() ? (isCompact() ? 10 : 12) : 0,
          paddingRight: showExpandedLabel() ? (isCompact() ? 10 : 12) : 0,
          gap: showExpandedLabel() ? (isCompact() ? 4 : 6) : 0,
          borderWidth: 1,
          borderColor: selected() ? "transparent" : pal().outlineHairline,
          backgroundColor: selected()
            ? pal().primaryContainer
            : pal().surfaceHigh,
          flexShrink: 0,
        }}
      >
        <VenireGlyph
          name={iconName}
          size={isCompact() ? 13 : 14}
          color={() =>
            selected() ? pal().onPrimaryContainer : pal().onSurfaceVariant
          }
        />
        {showExpandedLabel() ? (
          <Text
            class="text-[12px] font-bold"
            style={{
              color: selected()
                ? pal().onPrimaryContainer
                : pal().onSurfaceVariant,
            }}
          >
            {displayLabel()}
          </Text>
        ) : null}
      </View>
    );
  };

  const renderMediaLensPills = () => (
    <View
      accessibilityLabel="媒体类型筛选"
      class="flex-row items-center shrink-0"
      style={{ gap: lensGap() }}
    >
      {renderLensPill("all", "following-lens-all", "apps", "全部", props.allCount())}
      {renderLensPill(
        "illust",
        "following-lens-illust",
        "sparkle",
        "插画",
        props.illustCount(),
      )}
      {renderLensPill(
        "novel",
        "following-lens-novel",
        "bookmark",
        "小说",
        props.novelCount(),
      )}
    </View>
  );

  const renderHeaderActions = () => (
    <View class="flex-row items-center shrink-0" style={{ gap: itemGap(), flexShrink: 0 }}>
      <View
        class="shrink-0"
        accessibilityLabel={`数据状态：${DATA_STATUS_META[props.dataStatus()].label}`}
      >
        <Badge
          testID="following-data-status-badge"
          inline={true}
          label={DATA_STATUS_META[props.dataStatus()].label}
          containerColor={DATA_STATUS_META[props.dataStatus()].container}
          contentColor={DATA_STATUS_META[props.dataStatus()].content}
        />
      </View>
      <View
        class="shrink-0"
        accessibilityState={{ disabled: !canQuickReview() }}
      >
        <IconButton
          testID="following-quick-review-btn"
          accessibilityLabel={
            canQuickReview() ? "快速回顾关注动态" : "快速回顾暂不可用"
          }
          variant="tonal"
          size={controlHeight()}
          onPress={props.onOpenQuickReview}
        >
          <VenireGlyph
            name="play"
            size={actionIconSize()}
            color={() =>
              canQuickReview() ? pal().onSurface : pal().onSurfaceVariant
            }
          />
        </IconButton>
      </View>
      <View
        class="shrink-0"
        style={{ flexShrink: 0 }}
        accessibilityState={{ busy: isRefreshing(), disabled: isRefreshing() }}
      >
        <IconButton
          testID="following-refresh-btn"
          accessibilityLabel={
            isRefreshing() ? "正在刷新关注动态" : "刷新关注动态"
          }
          variant="tonal"
          size={controlHeight()}
          onPress={props.onRefresh}
        >
          <VenireGlyph
            name="refresh"
            size={actionIconSize()}
            color={() => (isRefreshing() ? pal().primary : pal().onSurface)}
          />
        </IconButton>
      </View>
      <IconButton
        testID="following-more-btn"
        accessibilityLabel="打开筛选与更多选项"
        variant="tonal"
        size={controlHeight()}
        onPress={props.onOpenFilterSheet}
      >
        <VenireGlyph
          name="more"
          size={actionIconSize()}
          color={() => pal().onSurface}
        />
      </IconButton>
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
              accessibilityLabel="返回上一页"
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
              borderRadius: isCompact() ? 9 : 10,
              backgroundColor: pal().primary,
            }}
          >
            <VenireGlyph name="layers" size={16} color={() => pal().onPrimary} />
          </View>
          <Text
            class={
              isCompact()
                ? "text-[20px] leading-[24px] font-extrabold truncate"
                : "text-[22px] leading-[26px] font-extrabold truncate"
            }
            style={{ color: pal().onSurface, minWidth: 0, flexShrink: 1 }}
          >
            关注动态
          </Text>
          {!isCompact() ? renderMediaLensPills() : null}
        </View>

        {!isCompact() ? (
          renderHeaderActions()
        ) : (
          <View class="flex-row items-center shrink-0" style={{ gap: itemGap(), flexShrink: 0 }}>
            <View
              class="shrink-0"
              accessibilityLabel={`当前账号：${props.headerAccountInitial()}`}
            >
              <Avatar name={props.headerAccountInitial()} size={controlHeight()} tone="primary" shape="full" />
            </View>
            <IconButton
              accessibilityLabel="打开关注筛选与设置"
              variant="tonal"
              size={controlHeight()}
              onPress={props.onOpenFilterSheet}
            >
              <VenireGlyph name="settings" size={actionIconSize()} color={() => pal().onSurface} />
            </IconButton>
            {props.headerBadgeText() ? (
              <View
                style={{ flexShrink: 0 }}
                accessibilityLabel={`未读更新 ${props.headerBadgeText()} 条`}
              >
                <Badge
                  inline={true}
                  label={props.headerBadgeText()}
                  containerColor="secondaryContainer"
                  contentColor="onSecondaryContainer"
                />
              </View>
            ) : null}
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
