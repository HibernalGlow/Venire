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
  const itemGap = () => (isCompact() ? 6 : 8);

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

    return (
      <View
        testID={testID}
        role="button"
        accessibilityLabel={count > 0 ? `${label} ${count}` : label}
        onPress={() => props.onSelectMediaLens(lens)}
        class="flex-row items-center justify-center rounded-full shrink-0"
        style={{
          height: controlHeight(),
          minWidth: showExpandedLabel() ? undefined : controlHeight(),
          paddingLeft: showExpandedLabel() ? (isCompact() ? 10 : 12) : 0,
          paddingRight: showExpandedLabel() ? (isCompact() ? 10 : 12) : 0,
          gap: 5,
          backgroundColor: selected()
            ? pal().primaryContainer
            : pal().surfaceHigh,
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
    <View class="flex-row items-center shrink-0" style={{ gap: isCompact() ? 4 : 6 }}>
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
    <View class="flex-row items-center shrink-0" style={{ gap: itemGap() }}>
      <Badge
        testID="following-data-status-badge"
        inline={true}
        label={DATA_STATUS_META[props.dataStatus()].label}
        containerColor={DATA_STATUS_META[props.dataStatus()].container}
        contentColor={DATA_STATUS_META[props.dataStatus()].content}
      />
      <IconButton
        testID="following-quick-review-btn"
        accessibilityLabel="快速回顾"
        variant="tonal"
        size={controlHeight()}
        onPress={props.onOpenQuickReview}
      >
        <VenireGlyph name="play" size={isCompact() ? 13 : 15} color={() => pal().onSurface} />
      </IconButton>
      <IconButton
        testID="following-refresh-btn"
        accessibilityLabel="刷新关注动态"
        variant="tonal"
        size={controlHeight()}
        onPress={props.onRefresh}
      >
        <VenireGlyph name="refresh" size={isCompact() ? 13 : 15} color={() => pal().onSurface} />
      </IconButton>
      <IconButton
        testID="following-more-btn"
        accessibilityLabel="更多选项"
        variant="tonal"
        size={controlHeight()}
        onPress={props.onOpenFilterSheet}
      >
        <VenireGlyph name="more" size={isCompact() ? 13 : 15} color={() => pal().onSurface} />
      </IconButton>
    </View>
  );

  return (
    <View class="flex-col" style={{ gap: itemGap() }}>
      <View class="flex-row items-center justify-between" style={{ gap: itemGap() }}>
        <View class="flex-row items-center shrink" style={{ gap: itemGap() }}>
          {props.onBack ? (
            <IconButton
              accessibilityLabel="返回"
              variant="tonal"
              size={controlHeight()}
              onPress={props.onBack}
            >
              <VenireGlyph name="back" size={16} color={() => pal().onSurface} />
            </IconButton>
          ) : null}
          <View
            class="w-[30px] h-[30px] rounded-[10px] items-center justify-center shrink-0"
            style={{ backgroundColor: pal().primary }}
          >
            <VenireGlyph name="layers" size={16} color={() => pal().onPrimary} />
          </View>
          <Text
            class={
              isCompact()
                ? "text-[20px] leading-[24px] font-extrabold"
                : "text-[22px] leading-[26px] font-extrabold"
            }
            style={{ color: pal().onSurface }}
          >
            关注动态
          </Text>
          {!isCompact() ? renderMediaLensPills() : null}
        </View>

        {!isCompact() ? (
          renderHeaderActions()
        ) : (
          <View class="flex-row items-center shrink-0" style={{ gap: itemGap() }}>
            <Avatar name={props.headerAccountInitial()} size={controlHeight()} tone="primary" shape="full" />
            <IconButton
              accessibilityLabel="关注设置"
              variant="tonal"
              size={controlHeight()}
              onPress={props.onOpenFilterSheet}
            >
              <VenireGlyph name="settings" size={14} color={() => pal().onSurface} />
            </IconButton>
            {props.headerBadgeText() ? (
              <Badge
                inline={true}
                label={props.headerBadgeText()}
                containerColor="secondaryContainer"
                contentColor="onSecondaryContainer"
              />
            ) : null}
          </View>
        )}
      </View>

      {isCompact() ? (
        <View class="flex-row items-center justify-between" style={{ gap: itemGap() }}>
          {renderMediaLensPills()}
          {renderHeaderActions()}
        </View>
      ) : null}
    </View>
  );
}
