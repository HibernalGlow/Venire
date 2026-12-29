/**
 * Header bar, media lens pills, and header action controls for `PtiloFollowingPage`.
 */

import { Text, View } from "nsh";
import { Avatar, Badge, ButtonGroup, ButtonGroupItem, IconButton } from "nsh-m3";
import { VenireGlyph } from "../../packages/venire-ui/src/components/icons/VenireGlyph";
import {
  DATA_STATUS_META,
  type FollowingPalette,
  type PtiloFollowingDataStatus,
  type PtiloFollowingMediaLens,
} from "./ptilo_following_page_shared";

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

  const renderMediaLensPills = () => (
    <ButtonGroup variant="connected" size="extraSmall">
      <ButtonGroupItem
        testID="following-lens-all"
        label={isCompact() ? "全部" : `全部 ${props.allCount()}`}
        selected={props.mediaLens() === "all"}
        leadingIcon={
          <VenireGlyph
            name="apps"
            size={isCompact() ? 13 : 14}
            color={() =>
              props.mediaLens() === "all" ? pal().onPrimaryContainer : pal().onSurfaceVariant
            }
          />
        }
        onPress={() => props.onSelectMediaLens("all")}
      />
      <ButtonGroupItem
        testID="following-lens-illust"
        label={props.illustCount() > 0 && !isCompact() ? `插画 ${props.illustCount()}` : "插画"}
        selected={props.mediaLens() === "illust"}
        leadingIcon={
          <VenireGlyph
            name="sparkle"
            size={isCompact() ? 13 : 14}
            color={() =>
              props.mediaLens() === "illust"
                ? pal().onPrimaryContainer
                : pal().onSurfaceVariant
            }
          />
        }
        onPress={() => props.onSelectMediaLens("illust")}
      />
      <ButtonGroupItem
        testID="following-lens-novel"
        label={props.novelCount() > 0 && !isCompact() ? `小说 ${props.novelCount()}` : "小说"}
        selected={props.mediaLens() === "novel"}
        leadingIcon={
          <VenireGlyph
            name="bookmark"
            size={isCompact() ? 13 : 14}
            color={() =>
              props.mediaLens() === "novel"
                ? pal().onPrimaryContainer
                : pal().onSurfaceVariant
            }
          />
        }
        onPress={() => props.onSelectMediaLens("novel")}
      />
    </ButtonGroup>
  );

  const renderHeaderActions = () => (
    <View class="flex-row items-center shrink-0" style={{ gap: isCompact() ? 4 : 6 }}>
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
        size={isCompact() ? 30 : 34}
        onPress={props.onOpenQuickReview}
      >
        <VenireGlyph name="play" size={isCompact() ? 13 : 15} color={() => pal().onSurface} />
      </IconButton>
      <IconButton
        testID="following-refresh-btn"
        accessibilityLabel="刷新关注动态"
        variant="tonal"
        size={isCompact() ? 30 : 34}
        onPress={props.onRefresh}
      >
        <VenireGlyph name="refresh" size={isCompact() ? 13 : 15} color={() => pal().onSurface} />
      </IconButton>
      <IconButton
        testID="following-more-btn"
        accessibilityLabel="更多选项"
        variant="tonal"
        size={isCompact() ? 30 : 34}
        onPress={props.onOpenFilterSheet}
      >
        <VenireGlyph name="more" size={isCompact() ? 13 : 15} color={() => pal().onSurface} />
      </IconButton>
    </View>
  );

  return (
    <View class="flex-col gap-[8px]">
      <View class="flex-row items-center justify-between gap-[8px]">
        <View class="flex-row items-center gap-[8px] shrink">
          {props.onBack ? (
            <IconButton
              accessibilityLabel="返回"
              variant="tonal"
              size={32}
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
          <View class="flex-row items-center gap-[5px] shrink-0">
            <Avatar name={props.headerAccountInitial()} size={30} tone="primary" shape="full" />
            <IconButton
              accessibilityLabel="关注设置"
              variant="tonal"
              size={30}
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
        <View class="flex-row items-center justify-between gap-[6px]">
          {renderMediaLensPills()}
          {renderHeaderActions()}
        </View>
      ) : null}
    </View>
  );
}
