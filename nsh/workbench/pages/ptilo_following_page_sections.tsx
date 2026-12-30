/**
 * Interactive toolbar, artist strips, and filter sheet content for `PtiloFollowingPage`:
 * - `FollowingToolbarRow`
 * - `FollowingRecommendedStrip`
 * - `FollowingArtistRail`
 * - `FollowingFilterSheetContent`
 */

import { Image, Scroll, Text, View, type JSX } from "nsh";
import {
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Divider,
  IconButton,
  Switch,
} from "nsh-m3";
import {
  VENIRE_SHAPE_TOKENS,
  VenireSuperellipseSurface,
} from "../../packages/venire-ui/src/components/expressive/VenireSuperellipse";
import { VenireGlyph } from "../../packages/venire-ui/src/components/icons/VenireGlyph";
import { ArtistAvatarCircle } from "./ptilo_following_page_cards";
import {
  QUICK_BAR_MODE_META,
  RESTRICT_LABELS,
  hasUsableImage,
  useFollowingPalette,
  type FollowingPalette,
  type PtiloFollowingArtistSummary,
  type PtiloFollowingLayoutMode,
  type PtiloFollowingQuickBarMode,
  type PtiloFollowingRestrict,
  type PtiloFollowingSortOrder,
  type PtiloRecommendedArtistCardData,
} from "./ptilo_following_page_shared";

const DESKTOP_CONTROL_HEIGHT = 34;
const COMPACT_CONTROL_HEIGHT = 32;

function FollowingTonalPill(props: {
  readonly testID?: string;
  readonly pal: () => FollowingPalette;
  readonly height: () => number;
  readonly label: string;
  readonly accessibilityLabel: string;
  readonly selected: boolean;
  readonly selectedTone?: "primary" | "secondary";
  readonly leadingIcon?: JSX.Element;
  readonly trailingIcon?: JSX.Element;
  readonly paddingLeft?: number;
  readonly paddingRight?: number;
  readonly onPress: () => void;
}) {
  const { pal } = props;
  const bgColor = () => {
    if (!props.selected) return pal().surfaceHigh;
    return props.selectedTone === "primary"
      ? pal().primaryContainer
      : pal().secondaryContainer;
  };
  const fgColor = () => {
    if (!props.selected) return pal().onSurfaceVariant;
    return props.selectedTone === "primary"
      ? pal().onPrimaryContainer
      : pal().onSecondaryContainer;
  };

  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.accessibilityLabel}
      accessibilityState={{ selected: props.selected }}
      onPress={props.onPress}
      class="flex-row items-center rounded-full shrink-0"
      style={{
        height: props.height(),
        paddingLeft: props.paddingLeft ?? 12,
        paddingRight: props.paddingRight ?? 12,
        gap: 6,
        backgroundColor: bgColor(),
        flexShrink: 0,
      }}
    >
      {props.leadingIcon ?? null}
      <Text class="text-[12px] font-bold" style={{ color: fgColor() }}>
        {props.label}
      </Text>
      {props.trailingIcon ?? null}
    </View>
  );
}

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

export function FollowingRecommendedStrip(props: {
  readonly pal: () => FollowingPalette;
  readonly isCompact: () => boolean;
  readonly recommended: () => readonly PtiloRecommendedArtistCardData[];
  readonly showRecommended: () => boolean;
  readonly onToggleShowRecommended: () => void;
  readonly onOpenRecommendedArtists?: () => void;
  readonly onOpenArtist?: (artistId: string, artistName: string) => void;
  readonly onToggleFollowArtist?: (artistId: string) => void;
}) {
  const { pal, isCompact } = props;
  return (
    <View class="gap-[10px]">
      <View class="flex-row items-center justify-between" style={{ gap: 8 }}>
        <View class="flex-row items-center gap-[8px]" style={{ minWidth: 0, flexShrink: 1 }}>
          <View
            class="w-[26px] h-[26px] rounded-full items-center justify-center"
            style={{ backgroundColor: pal().primaryContainer, flexShrink: 0 }}
          >
            <VenireGlyph name="person" size={14} color={() => pal().onPrimaryContainer} />
          </View>
          <Text class="text-[15px] font-extrabold" style={{ color: pal().onSurface, minWidth: 0 }}>
            推荐画师
          </Text>
        </View>

        <View class="flex-row items-center gap-[6px]" style={{ flexShrink: 0 }}>
          <View
            style={{ flexShrink: 0 }}
            accessibilityState={{ expanded: props.showRecommended() }}
          >
            <IconButton
              accessibilityLabel={props.showRecommended() ? "收起推荐画师" : "展开推荐画师"}
              variant="tonal"
              size={28}
              onPress={props.onToggleShowRecommended}
            >
              <VenireGlyph
                name={props.showRecommended() ? "chevronUp" : "chevronDown"}
                size={14}
                color={() => pal().onSurfaceVariant}
              />
            </IconButton>
          </View>
          <Button
            variant="tonal"
            size="extraSmall"
            accessibilityLabel={`查看全部 ${props.recommended().length} 位推荐画师`}
            label={`${props.recommended().length} 位 →`}
            onPress={props.onOpenRecommendedArtists}
          />
        </View>
      </View>

      {props.showRecommended() ? (
        <Scroll horizontal={true}>
          <View class="flex-row gap-[10px] pr-[12px]">
            {props.recommended().map((artist) => {
              const p0 = artist.previews[0];
              const p1 = artist.previews[1];
              return (
                <VenireSuperellipseSurface
                  radius={VENIRE_SHAPE_TOKENS.large}
                  fillColor={pal().surfaceContainer}
                  borderColor={pal().outlineHairline}
                  borderWidth={1}
                  class="p-[10px] gap-[8px] shrink-0"
                  style={{ width: isCompact() ? 196 : 272 }}
                >
                  <View class="flex-row items-center justify-between gap-[6px]">
                    <View
                      role="button"
                      accessibilityLabel={`打开画师主页：${artist.name}`}
                      onPress={() => props.onOpenArtist?.(artist.id, artist.name)}
                      class="flex-row items-center gap-[6px] shrink overflow-hidden"
                      style={{ minWidth: 0, flexShrink: 1 }}
                    >
                      <View style={{ flexShrink: 0 }}>
                        <ArtistAvatarCircle
                          source={artist.avatarUrl}
                          name={artist.name}
                          size={isCompact() ? 26 : 30}
                          tone="primary"
                        />
                      </View>
                      <Text
                        class="text-[12px] font-extrabold truncate"
                        style={{ color: pal().onSurface, minWidth: 0, flexShrink: 1 }}
                      >
                        {artist.name}
                      </Text>
                    </View>

                    <View
                      style={{ flexShrink: 0 }}
                      accessibilityState={{ selected: Boolean(artist.followed) }}
                    >
                      <Button
                        variant={artist.followed ? "tonal" : "filled"}
                        size={24}
                        accessibilityLabel={
                          artist.followed
                            ? `取消关注：${artist.name}`
                            : `关注画师：${artist.name}`
                        }
                        label={artist.followed ? "已关注" : "+ 关注"}
                        onPress={() => props.onToggleFollowArtist?.(artist.id)}
                      />
                    </View>
                  </View>

                  <View class="flex-row gap-[6px]">
                    <VenireSuperellipseSurface
                      radius={VENIRE_SHAPE_TOKENS.medium}
                      fillColor={pal().surfaceHigh}
                      class="flex-1 overflow-hidden"
                      style={{ height: isCompact() ? 124 : 96 }}
                    >
                      {hasUsableImage(p0) ? (
                        <Image
                          src={p0}
                          class="w-full h-full"
                          style={{ objectFit: "cover" }}
                        />
                      ) : null}
                    </VenireSuperellipseSurface>
                    <VenireSuperellipseSurface
                      radius={VENIRE_SHAPE_TOKENS.medium}
                      fillColor={pal().surfaceHighest}
                      class="overflow-hidden"
                      style={{
                        width: isCompact() ? 64 : 82,
                        height: isCompact() ? 124 : 96,
                      }}
                    >
                      {hasUsableImage(p1) ? (
                        <Image
                          src={p1}
                          class="w-full h-full"
                          style={{ objectFit: "cover" }}
                        />
                      ) : null}
                    </VenireSuperellipseSurface>
                  </View>
                </VenireSuperellipseSurface>
              );
            })}
          </View>
        </Scroll>
      ) : null}
    </View>
  );
}

export function FollowingArtistRail(props: {
  readonly isCompact: () => boolean;
  readonly activeArtists: () => readonly PtiloFollowingArtistSummary[];
  readonly selectedArtistId: () => string | null;
  readonly onSelectArtistId: (id: string | null) => void;
}) {
  const pal = useFollowingPalette();
  const { isCompact } = props;
  const controlHeight = () =>
    isCompact() ? COMPACT_CONTROL_HEIGHT : DESKTOP_CONTROL_HEIGHT;
  const itemGap = () => (isCompact() ? 6 : 8);

  return (
    <Scroll horizontal={true}>
      <View
        testID="ptilo-following-user-rail"
        class="flex-row items-center pr-[12px]"
        style={{ gap: itemGap() }}
      >
        <FollowingTonalPill
          testID="following-rail-all"
          pal={pal}
          height={controlHeight}
          accessibilityLabel={`查看全部 ${props.activeArtists().length} 位关注画师`}
          label={isCompact() ? "全部" : `全部 (${props.activeArtists().length})`}
          selected={props.selectedArtistId() === null}
          selectedTone="primary"
          onPress={() => props.onSelectArtistId(null)}
        />

        {props.activeArtists().map((artist) => {
          const selected = props.selectedArtistId() === artist.id;
          return (
            <FollowingTonalPill
              testID={`following-rail-artist-${artist.id}`}
              pal={pal}
              height={controlHeight}
              paddingLeft={6}
              paddingRight={12}
              accessibilityLabel={`筛选画师：${artist.name}（${artist.count} 件作品）`}
              label={`${artist.name} ${artist.count}`}
              selected={selected}
              selectedTone="primary"
              leadingIcon={
                <ArtistAvatarCircle
                  source={artist.avatarUrl}
                  name={artist.name}
                  size={22}
                  tone={selected ? "primary" : "secondary"}
                />
              }
              onPress={() => props.onSelectArtistId(selected ? null : artist.id)}
            />
          );
        })}
      </View>
    </Scroll>
  );
}

export function FollowingFilterSheetContent(props: {
  readonly pal: () => FollowingPalette;
  readonly hasActiveFilters: () => boolean;
  readonly restrict: () => PtiloFollowingRestrict;
  readonly groupByArtist: () => boolean;
  readonly hideBookmarked: () => boolean;
  readonly hideAi: () => boolean;
  readonly quickBarMode: () => PtiloFollowingQuickBarMode;
  readonly onResetAllFilters: () => void;
  readonly onClose: () => void;
  readonly onSelectRestrict: (next: PtiloFollowingRestrict) => void;
  readonly onSetGroupByArtist: (next: boolean) => void;
  readonly onSetHideBookmarked: (next: boolean) => void;
  readonly onSetHideAi: (next: boolean) => void;
  readonly onSelectQuickBarMode: (mode: PtiloFollowingQuickBarMode) => void;
}) {
  const { pal } = props;
  return (
    <View class="gap-[14px]">
      <View class="flex-row items-center justify-between" style={{ gap: 8 }}>
        <Text
          class="text-[17px] font-extrabold"
          style={{ color: pal().onSurface, minWidth: 0, flexShrink: 1 }}
        >
          筛选关注动态
        </Text>
        <View class="flex-row items-center gap-[8px]" style={{ flexShrink: 0 }}>
          {props.hasActiveFilters() ? (
            <Button
              testID="following-filter-reset-btn"
              variant="text"
              size="extraSmall"
              accessibilityLabel="重置全部筛选条件"
              label="重置"
              onPress={props.onResetAllFilters}
            />
          ) : null}
          <IconButton
            testID="following-filter-close-btn"
            accessibilityLabel="关闭筛选面板"
            variant="tonal"
            size={30}
            onPress={props.onClose}
          >
            <VenireGlyph name="close" size={14} color={() => pal().onSurface} />
          </IconButton>
        </View>
      </View>

      <Divider />

      <View class="gap-[8px]">
        <Text class="text-[12px] font-bold" style={{ color: pal().onSurfaceVariant }}>
          关注范围
        </Text>
        <ButtonGroup variant="connected" size="extraSmall">
          <ButtonGroupItem
            testID="following-restrict-all"
            label={RESTRICT_LABELS.all}
            selected={props.restrict() === "all"}
            onPress={() => props.onSelectRestrict("all")}
          />
          <ButtonGroupItem
            testID="following-restrict-public"
            label={RESTRICT_LABELS.public}
            selected={props.restrict() === "public"}
            onPress={() => props.onSelectRestrict("public")}
          />
          <ButtonGroupItem
            testID="following-restrict-private"
            label={RESTRICT_LABELS.private}
            selected={props.restrict() === "private"}
            onPress={() => props.onSelectRestrict("private")}
          />
        </ButtonGroup>
      </View>

      <Divider />

      <View class="gap-[8px]">
        <Text class="text-[12px] font-bold" style={{ color: pal().onSurfaceVariant }}>
          筛选与展示
        </Text>
        {(
          [
            {
              id: "group",
              label: "按画师分组",
              desc: "聚合同一画师的近期投稿",
              checked: props.groupByArtist,
              set: props.onSetGroupByArtist,
            },
            {
              id: "unbookmarked",
              label: "仅看未收藏",
              desc: "隐藏已收藏作品，专注浏览新图",
              checked: props.hideBookmarked,
              set: props.onSetHideBookmarked,
            },
            {
              id: "hideAi",
              label: "隐藏 AI 作品",
              desc: "自动过滤标记为 AI 生成的投稿",
              checked: props.hideAi,
              set: props.onSetHideAi,
            },
          ] as const
        ).map((item) => (
          <View
            class="rounded-[14px] px-[12px] py-[8px] flex-row items-center justify-between gap-[10px]"
            style={{ backgroundColor: pal().surfaceHigh }}
          >
            <View class="gap-[2px] flex-1" style={{ minWidth: 0, flex: 1 }}>
              <Text class="text-[13px] font-bold" style={{ color: pal().onSurface, minWidth: 0 }}>
                {item.label}
              </Text>
              <Text class="text-[11px]" style={{ color: pal().onSurfaceVariant, minWidth: 0 }}>
                {item.desc}
              </Text>
            </View>
            <View
              style={{ flexShrink: 0 }}
              accessibilityState={{ checked: item.checked() }}
            >
              <Switch
                checked={item.checked()}
                icons={true}
                accessibilityLabel={item.label}
                onChange={(event) => item.set(event.checked)}
              />
            </View>
          </View>
        ))}
      </View>

      <Divider />

      <View class="gap-[8px]">
        <Text class="text-[12px] font-bold" style={{ color: pal().onSurfaceVariant }}>
          快捷栏内容
        </Text>
        <View class="flex-row flex-wrap gap-[8px]">
          {QUICK_BAR_MODE_META.map((mode) => (
            <FollowingTonalPill
              pal={pal}
              height={() => COMPACT_CONTROL_HEIGHT}
              accessibilityLabel={`快捷栏内容：${mode.label}`}
              label={mode.label}
              selected={props.quickBarMode() === mode.id}
              selectedTone="primary"
              onPress={() => props.onSelectQuickBarMode(mode.id)}
            />
          ))}
        </View>
      </View>
    </View>
  );
}
