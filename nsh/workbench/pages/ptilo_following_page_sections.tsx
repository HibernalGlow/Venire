/**
 * Interactive toolbar, artist strips, and filter sheet content for `PtiloFollowingPage`:
 * - `FollowingToolbarRow`
 * - `FollowingRecommendedStrip` (re-exported from `ptilo_following_page_sections_parts`)
 * - `FollowingArtistRail` (re-exported from `ptilo_following_page_sections_parts`)
 * - `FollowingFilterSheetContent` (re-exported from `ptilo_following_page_sections_parts`)
 */

import { Scroll, View } from "nsh";
import { Button, IconButton } from "nsh-m3";
import { VenireGlyph } from "../../packages/venire-ui/src/components/icons/VenireGlyph";
import {
  COMPACT_CONTROL_HEIGHT,
  DESKTOP_CONTROL_HEIGHT,
  FollowingTonalPill,
} from "./ptilo_following_page_sections_parts";
import {
  RESTRICT_LABELS,
  type FollowingPalette,
  type PtiloFollowingLayoutMode,
  type PtiloFollowingQuickBarMode,
  type PtiloFollowingRestrict,
  type PtiloFollowingSortOrder,
} from "./ptilo_following_page_shared";

export {
  FollowingArtistRail,
  FollowingFilterSheetContent,
  FollowingRecommendedStrip,
} from "./ptilo_following_page_sections_parts";

export function FollowingToolbarRow(props: {
  readonly pal: () => FollowingPalette;
  readonly isCompact: () => boolean;
  readonly filterSummary: () => string;
  readonly hasActiveFilters: () => boolean;
  readonly quickBarMode: () => PtiloFollowingQuickBarMode;
  readonly groupByArtist: () => boolean;
  readonly hideBookmarked: () => boolean;
  readonly hideAi: () => boolean;
  readonly restrict: () => PtiloFollowingRestrict;
  readonly sortOrder: () => PtiloFollowingSortOrder;
  readonly layoutMode: () => PtiloFollowingLayoutMode;
  readonly onToggleFilterSheet: () => void;
  readonly onOpenFilterSheet: () => void;
  readonly onToggleGroupByArtist: () => void;
  readonly onToggleHideBookmarked: () => void;
  readonly onToggleHideAi: () => void;
  readonly onSelectRestrict: (next: PtiloFollowingRestrict) => void;
  readonly onToggleQuickBarSheet: () => void;
  readonly onToggleSortOrder: () => void;
  readonly onToggleLayoutMode: () => void;
}) {
  const { pal, isCompact } = props;
  const controlHeight = () =>
    isCompact() ? COMPACT_CONTROL_HEIGHT : DESKTOP_CONTROL_HEIGHT;
  const itemGap = () => (isCompact() ? 6 : 8);

  return (
    <View class="flex-row items-center justify-between" style={{ gap: itemGap() }}>
      <View
        class="flex-row items-center flex-1 overflow-hidden"
        style={{ gap: itemGap(), minWidth: 0 }}
      >
        {/* Single unified filter sheet entry (replaces duplicate right-side button) */}
        <FollowingTonalPill
          testID="following-filter-button"
          pal={pal}
          height={controlHeight}
          accessibilityLabel={`打开筛选面板：${props.filterSummary()}`}
          label={props.filterSummary()}
          selected={props.hasActiveFilters()}
          selectedTone="primary"
          leadingIcon={
            <VenireGlyph
              name="sliders"
              size={isCompact() ? 13 : 14}
              color={() =>
                props.hasActiveFilters() ? pal().onPrimaryContainer : pal().onSurface
              }
            />
          }
          trailingIcon={
            <VenireGlyph
              name="chevronDown"
              size={12}
              color={() =>
                props.hasActiveFilters() ? pal().onPrimaryContainer : pal().onSurfaceVariant
              }
            />
          }
          onPress={props.onToggleFilterSheet}
        />

        {props.quickBarMode() !== "none" ? (
          <Scroll horizontal={true} class="flex-1">
            <View class="flex-row items-center pr-[6px]" style={{ gap: itemGap() }}>
              {props.quickBarMode() === "groupAndArtists" ||
              props.quickBarMode() === "quickToggles" ? (
                <FollowingTonalPill
                  testID="following-quick-group-btn"
                  pal={pal}
                  height={controlHeight}
                  accessibilityLabel="切换按画师分组"
                  label="按画师分组"
                  selected={props.groupByArtist()}
                  selectedTone="primary"
                  leadingIcon={
                    <VenireGlyph
                      name="layers"
                      size={13}
                      color={() =>
                        props.groupByArtist()
                          ? pal().onPrimaryContainer
                          : pal().onSurfaceVariant
                      }
                    />
                  }
                  onPress={props.onToggleGroupByArtist}
                />
              ) : null}

              {props.quickBarMode() === "quickToggles" ||
              (!isCompact() && props.quickBarMode() === "groupAndArtists") ? (
                <>
                  <FollowingTonalPill
                    testID="following-quick-hide-bookmarked-btn"
                    pal={pal}
                    height={controlHeight}
                    accessibilityLabel="筛选仅看未收藏"
                    label="仅看未收藏"
                    selected={props.hideBookmarked()}
                    selectedTone="primary"
                    leadingIcon={
                      <VenireGlyph
                        name="bookmark"
                        size={13}
                        color={() =>
                          props.hideBookmarked()
                            ? pal().onPrimaryContainer
                            : pal().onSurfaceVariant
                        }
                      />
                    }
                    onPress={props.onToggleHideBookmarked}
                  />
                  <FollowingTonalPill
                    testID="following-quick-hide-ai-btn"
                    pal={pal}
                    height={controlHeight}
                    accessibilityLabel="切换隐藏 AI 作品"
                    label="隐藏 AI"
                    selected={props.hideAi()}
                    selectedTone="primary"
                    leadingIcon={
                      <VenireGlyph
                        name="sparkle"
                        size={13}
                        color={() =>
                          props.hideAi() ? pal().onPrimaryContainer : pal().onSurfaceVariant
                        }
                      />
                    }
                    onPress={props.onToggleHideAi}
                  />
                </>
              ) : null}

              {props.quickBarMode() === "restrictTabs"
                ? (["all", "public", "private"] as const).map((r) => (
                    <FollowingTonalPill
                      pal={pal}
                      height={controlHeight}
                      accessibilityLabel={`公开范围：${RESTRICT_LABELS[r]}`}
                      label={RESTRICT_LABELS[r]}
                      selected={props.restrict() === r}
                      selectedTone="primary"
                      onPress={() => props.onSelectRestrict(r)}
                    />
                  ))
                : null}

              <IconButton
                testID="following-quick-customize-btn"
                accessibilityLabel="自定义快捷栏"
                variant="tonal"
                size={controlHeight()}
                onPress={props.onToggleQuickBarSheet}
              >
                <VenireGlyph name="sliders" size={14} color={() => pal().onSurfaceVariant} />
              </IconButton>
            </View>
          </Scroll>
        ) : null}
      </View>

      <View class="flex-row items-center shrink-0" style={{ gap: itemGap(), flexShrink: 0 }}>
        {isCompact() ? (
          <IconButton
            testID="following-sort-toggle"
            accessibilityLabel={
              props.sortOrder() === "newest" ? "切换热度排序" : "切换最新排序"
            }
            variant="tonal"
            size={controlHeight()}
            onPress={props.onToggleSortOrder}
          >
            <VenireGlyph name="leaderboard" size={14} color={() => pal().onSurface} />
          </IconButton>
        ) : (
          <Button
            testID="following-sort-toggle"
            variant="tonal"
            size={controlHeight()}
            accessibilityLabel={
              props.sortOrder() === "newest" ? "切换为按热度排序" : "切换为按最新排序"
            }
            label={props.sortOrder() === "newest" ? "排序" : "热度"}
            leadingIcon={
              <VenireGlyph name="leaderboard" size={14} color={() => pal().onSurface} />
            }
            onPress={props.onToggleSortOrder}
          />
        )}

        {isCompact() ? (
          <View
            style={{ flexShrink: 0 }}
            accessibilityState={{ selected: props.layoutMode() === "stream" }}
          >
            <IconButton
              testID="following-layout-mode-toggle"
              accessibilityLabel={
                props.layoutMode() === "masonry" ? "切换到信息流" : "切换到瀑布流"
              }
              variant="tonal"
              size={controlHeight()}
              selected={props.layoutMode() === "stream"}
              onPress={props.onToggleLayoutMode}
            >
              <VenireGlyph
                name={props.layoutMode() === "masonry" ? "layers" : "apps"}
                size={15}
                color={() =>
                  props.layoutMode() === "stream"
                    ? pal().onSecondaryContainer
                    : pal().onSurface
                }
              />
            </IconButton>
          </View>
        ) : (
          <Button
            testID="following-layout-mode-toggle"
            variant="tonal"
            size={controlHeight()}
            accessibilityLabel={
              props.layoutMode() === "masonry" ? "切换到社交信息流" : "切换到瀑布流"
            }
            label={props.layoutMode() === "masonry" ? "信息流" : "瀑布流"}
            leadingIcon={
              <VenireGlyph
                name={props.layoutMode() === "masonry" ? "layers" : "apps"}
                size={15}
                color={() =>
                  props.layoutMode() === "stream"
                    ? pal().onSecondaryContainer
                    : pal().onSurface
                }
              />
            }
            onPress={props.onToggleLayoutMode}
          />
        )}
      </View>
    </View>
  );
}
