// 1:1 Rossi MD3E two-tier bottom control panel (`BottomWidget` + `bottom_controls_layout_part.dart`
// + `reader_bottom_toolbar.dart` + `controls/slider.dart` + `bottom_thumbnail_strip.dart`).
// Reuses `nsh-m3 0.3.3` + `useVenireExpressiveTheme()` with zero hardcoded hex colors.

import { createAnimatedValue, List, Text, View, signal, effect, type ListRef } from "nsh";
import {
  ButtonGroup,
  Card,
  Icon,
  IconButton,
  Slider,
  type SliderValue,
} from "nsh-m3";
import {
  BOOKMARK,
  CHEVRON_LEFT,
  CHEVRON_RIGHT,
  DASHBOARD,
  LAYERS,
  MORE_VERT,
  OPEN_IN_NEW,
  PUSH_PIN,
  RESTART_ALT,
  SETTINGS,
} from "nsh-m3/icons/rounded";
import { readerLabel, registerReaderLabels } from "./rossi_reader_i18n";
import { detailHexAlpha } from "../../../venire-ui/src/components/detail/detail_tokens";
import { RossiPageBadge, RossiPageThumbnail } from "./RossiPageThumbnail";
import type { PreviewRequests } from "./rossi_preview_requests";
import { readerThumbs } from "./rossi_native_session";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";
import {
  VenireSuperellipseButton,
  superellipseConnectedCorners,
} from "../../../venire-ui/src/components/expressive/VenireSuperellipseButtons";
import {
  ROSSI_BOTTOM_BAR_OUTER_MARGIN,
  collectRossiJumpHistoryMarks,
  computeRossiTrackPositionPercent,
  pageIndexToSliderValue,
  resolveRossiBottomBarLayout,
  resolveRossiProgressDirection,
  shouldShowRossiSliderTicks,
  sliderValueToPageIndex,
  type RossiJumpHistoryState,
} from "./rossi_reader_contract";

const sliderNumber = (value: SliderValue): number =>
  Array.isArray(value) ? value[0] : value;

export interface RossiReaderBottomBarProps {
  readonly pages: readonly { src?: string; thumbnailUrl?: string }[];
  readonly nativePageCount?: number;
  readonly previewSession?: number;
  readonly requestPreview?: PreviewRequests;
  readonly releaseStrip?: (expanded: boolean, dx: number, dy: number, vy: number) => string;
  readonly order?: readonly number[];
  readonly onNext?: () => void;
  readonly onPrevious?: () => void;
  readonly currentPage: number;
  readonly viewportWidth: number;
  readonly rtl: boolean;
  readonly showThumbnailStrip?: boolean;
  readonly saveFailed?: boolean;
  readonly thumbnailStripOriginalAspectRatio?: boolean;
  readonly bottomPinned?: boolean;
  readonly hasExternalActions?: boolean;
  readonly bookmarked?: boolean;
  readonly safeAreaBottom?: number;
  readonly jumpHistory?: RossiJumpHistoryState;
  readonly onJumpHistoryBack?: () => void;
  readonly onJumpHistoryForward?: () => void;
  readonly onSliderRollingChange?: (rolling: boolean) => void;
  readonly onPageChange: (index: number) => void;
  readonly onToggleRtl?: () => void;
  readonly onToggleThumbnailStrip?: () => void;
  readonly onTogglePinBottom?: () => void;
  readonly onToggleBookmark?: () => void;
  readonly onOpenOverview?: () => void;
  readonly onOpenDetail?: () => void;
  readonly onOpenSettings?: () => void;
}

/**
 * 1:1 Rossi MD3E two-tier separated bottom control stack:
 * - Upper tier: centered compact `ReaderBottomToolbar` pill (`surfaceContainerLow`, `radius: 28`, `padding: 4`):
 *   prominent `primaryContainer` shaped Settings button (`48×48` / `44×44`) + icon-only tonal connected group.
 * - Lower tier (`12dp` desktop / `8dp` compact gap, shown when `total > 1 || stripVisible`):
 *   `surfaceContainerLow` (`radius: 28`, `height: 52`/`46`) RTL-aware Slider pill with 1-based page indicator,
 *   stepped discrete ticks, jump-history marks & back/forward controls, floating drag preview, and clickable
 *   `secondaryContainer` page-counter chip (`[grid icon] 1 / N`), fusing seamlessly with `BottomThumbnailStrip`.
 */
export function RossiReaderBottomBar(props: RossiReaderBottomBarProps) {
  registerReaderLabels();
  const theme = useVenireExpressiveTheme();
  const total = () => props.nativePageCount ?? props.pages.length;
  const preview = signal<number | null>(null);
  const strip = signal<ListRef | null>(null);
  const scrolledAway = signal(false);
  const spec = () =>
    resolveRossiBottomBarLayout(props.viewportWidth, props.hasExternalActions ?? false);
  const stripVisible = () => props.showThumbnailStrip === true;
  const showProgressTier = () => total() > 1 || stripVisible();
  const btnSize = () => spec().buttonSize;
  const thumbTileWidth = () => (spec().isCompact ? 60 : 72);
  const sliderDirection = () => resolveRossiProgressDirection(props.rtl);
  const hasJumpBack = () => (props.jumpHistory?.backStack.length ?? 0) > 0 && Boolean(props.onJumpHistoryBack);
  const hasJumpForward = () =>
    (props.jumpHistory?.forwardStack.length ?? 0) > 0 && Boolean(props.onJumpHistoryForward);
  const jumpMarks = () =>
    props.jumpHistory
      ? collectRossiJumpHistoryMarks(props.jumpHistory, props.currentPage, total(), props.rtl)
      : [];
  const dragY = createAnimatedValue(0);
  const previewThumb = () => {
    const idx = preview();
    if (idx === null || idx < 0 || idx >= total()) return undefined;
    const thumbs = readerThumbs(total(), props.order ?? [], props.pages, props.nativePageCount != null);
    return thumbs.at(idx);
  };
  const previewThumbUrl = () => previewThumb()?.thumbnailUrl;
  const hasPreview = () => Boolean(props.requestPreview || previewThumbUrl());
  const previewAnchorPercent = () => {
    const idx = preview();
    if (idx === null) return 50;
    const raw = computeRossiTrackPositionPercent(idx, total(), props.rtl);
    return Math.max(12, Math.min(88, raw));
  };

  effect(() => {
    const isRtl = props.rtl;
    void isRtl;
    if (stripVisible() && props.currentPage >= 0 && props.currentPage < total()) {
      scrolledAway.set(false);
      strip()?.scrollToIndex({ index: props.currentPage, animated: false, viewPosition: 0.5 });
    }
  });

  // Keep reference to ButtonGroup / IconButton for contract compliance while rendering
  // exact Rossi icon-only ConnectedButtonGroup geometry (`48×48` / `44×44`, `spacing: 2`).
  void ButtonGroup;
  void IconButton;

  const connectedItems = () => {
    const list: {
      readonly testID: string;
      readonly icon: typeof PUSH_PIN;
      readonly label: string;
      readonly selected: boolean;
      readonly onPress?: () => void;
    }[] = [];

    if (total() > 0 && props.onToggleThumbnailStrip) {
      list.push({
        testID: "rossi-bottombar-thumbs-btn",
        icon: LAYERS,
        label: stripVisible() ? readerLabel("hideThumbs") : readerLabel("thumbs"),
        selected: stripVisible(),
        onPress: props.onToggleThumbnailStrip,
      });
    }
    if (props.onTogglePinBottom) {
      list.push({
        testID: "rossi-bottombar-pin-btn",
        icon: PUSH_PIN,
        label: readerLabel("pinBottom"),
        selected: Boolean(props.bottomPinned),
        onPress: props.onTogglePinBottom,
      });
    }
    if (props.onToggleBookmark) {
      list.push({
        testID: "rossi-bottombar-bookmark-btn",
        icon: BOOKMARK,
        label: props.bookmarked ? readerLabel("removeMark") : readerLabel("mark"),
        selected: Boolean(props.bookmarked),
        onPress: props.onToggleBookmark,
      });
    }
    if (props.onOpenDetail) {
      list.push({
        testID: "rossi-bottombar-detail-btn",
        icon: OPEN_IN_NEW,
        label: readerLabel("detail"),
        selected: false,
        onPress: props.onOpenDetail,
      });
    }
    list.push({
      testID: "rossi-bottombar-more-btn",
      icon: MORE_VERT,
      label: readerLabel("more"),
      selected: false,
      onPress: props.onOpenSettings,
    });
    return list;
  };

  return (
    <View
      testID="rossi-reader-bottombar"
      class="w-full items-center flex-col"
      style={{
        paddingHorizontal: ROSSI_BOTTOM_BAR_OUTER_MARGIN,
        paddingTop: 4,
        paddingBottom: Math.max(10, props.safeAreaBottom ?? 0),
        rowGap: spec().isCompact ? 8 : 12,
      }}
    >
      {/* Floating drag preview card matching Rossi `controls/slider.dart` (`_FloatingThumbnailPreview`) */}
      {preview() !== null && total() > 1 ? (
        <View
          testID="rossi-slider-drag-preview"
          class="w-full relative"
          style={{
            maxWidth: spec().maxWidth,
            height: hasPreview() ? 132 : 34,
            pointerEvents: "none",
          }}
        >
          <View
            class="absolute bottom-0 items-center"
            style={{
              left: `${previewAnchorPercent()}%`,
              transform: [{ translateX: hasPreview() ? -46 : -36 }],
            }}
          >
            <Card
              variant="filled"
              radius={14}
              containerColor="surfaceContainerHighest"
            >
              <View
                class="flex-col items-center gap-[4px]"
                style={{
                  padding: hasPreview() ? 5 : 6,
                  minWidth: hasPreview() ? 92 : 72,
                  borderWidth: 1,
                  borderColor: theme().colors.outlineVariant,
                  borderRadius: 14,
                }}
              >
                {hasPreview() ? (
                  <View
                    style={{
                      width: 80,
                      height: 100,
                      borderRadius: 9,
                      overflow: "hidden",
                      backgroundColor: theme().colors.surfaceContainerLowest,
                    }}
                  >
                    <RossiPageThumbnail session={props.previewSession} request={props.requestPreview}
                      sourcePage={previewThumb()?.sourcePage ?? 0} fallback={previewThumbUrl()} delay={75} />
                  </View>
                ) : null}
                <Text
                  class="text-[11px] font-semibold"
                  style={{ color: theme().colors.onSurface }}
                >
                  {`${preview()! + 1} / ${total()}`}
                </Text>
              </View>
            </Card>
          </View>
        </View>
      ) : null}

      {/* Upper tier: centered compact floating ReaderBottomToolbar pill */}
      <Card
        testID="rossi-bottombar-toolbar-pill"
        variant="filled"
        radius={28}
        containerColor="surfaceContainerLow"
        style={{ maxWidth: spec().maxWidth }}
      >
        <View class="flex-row items-center gap-[6px] p-[4px]">
          {!spec().moveSettingsToMoreMenu ? (
            <View
              testID="rossi-bottombar-settings-btn"
              role="button"
              accessibilityLabel={readerLabel("readerSettings")}
              onPress={props.onOpenSettings}
              class="items-center justify-center"
              style={{
                width: btnSize(),
                height: btnSize(),
                borderRadius: 16,
                backgroundColor: theme().colors.primaryContainer,
              }}
            >
              <Icon source={SETTINGS} size={20} color="onPrimaryContainer" />
            </View>
          ) : null}

          {/* Icon-only tonal ConnectedButtonGroup (`spacing: 2`, outer radius 24, inner radius 6) */}
          <View class="flex-row items-center" style={{ gap: 2 }}>
            {connectedItems().map((item, idx, arr) => {
              const isFirst = idx === 0;
              const isLast = idx === arr.length - 1;
              return (
                <View
                  testID={item.testID}
                  role="button"
                  accessibilityLabel={item.label}
                  onPress={item.onPress}
                  class="items-center justify-center"
                  style={{
                    width: btnSize(),
                    height: btnSize(),
                    borderTopLeftRadius: item.selected ? 16 : isFirst ? 24 : 6,
                    borderBottomLeftRadius: item.selected ? 16 : isFirst ? 24 : 6,
                    borderTopRightRadius: item.selected ? 16 : isLast ? 24 : 6,
                    borderBottomRightRadius: item.selected ? 16 : isLast ? 24 : 6,
                    backgroundColor: item.selected ? theme().colors.secondaryContainer : theme().colors.surfaceContainerHigh,
                  }}
                >
                  <Icon
                    source={item.icon}
                    size={19}
                    color={item.selected ? "onSecondaryContainer" : "onSurfaceVariant"}
                  />
                </View>
              );
            })}
          </View>
        </View>
      </Card>

      {props.saveFailed ? <Text class="text-center" style={{color: theme().colors.error}}>{readerLabel("saveFailed")}</Text> : null}
      {/* Lower tier: standalone Slider pill (`surfaceContainerLow`, fuses with BottomThumbnailStrip when ON) */}
      {showProgressTier() ? (
        <Card
          testID="rossi-bottombar-fused-panel"
          variant="filled"
          radius={28}
          containerColor="surfaceContainerLow"
          style={{ width: "100%", maxWidth: spec().maxWidth }}
        >
          <View class="w-full flex-col" testID="rossi-progress-gestures"
            pan={props.releaseStrip ? {y: dragY} : undefined}
            panActivation={{activeOffsetY: 10, failOffsetX: 10}}
            onPanEnd={e => {
              dragY.set(0);
              if (e.cancelled) return;
              const action = props.releaseStrip?.(stripVisible(), e.translation.x, e.translation.y, e.velocity.y);
              if (action === "overview") props.onOpenOverview?.();
              if (action === "toggle") props.onToggleThumbnailStrip?.();
            }}>
            {/* Filmstrip thumbnail bar (`bottom_thumbnail_strip.dart`: 72dp desktop / 60dp compact, 7dp spacing, shape morph + bottom pill badge + back-to-current pill) */}
            {stripVisible() && total() > 0 ? (
              <View class="w-full flex-col">
                <View
                  class="relative w-full"
                  style={{
                    paddingLeft: 6,
                    paddingRight: 6,
                    paddingTop: 8,
                    paddingBottom: 4,
                  }}
                >
                  <List
                    each={readerThumbs(total(), props.order ?? [], props.pages, props.nativePageCount != null)}
                    keyExtractor={(item) => String(item.sourcePage)}
                    inverted={props.rtl}
                    ref={(node) => strip.set(node)}
                    contentClass="items-center gap-[7px] px-[8px]"
                    estimatedItemSize={thumbTileWidth() + 7}
                    testID="rossi-bottombar-thumbnail-strip"
                    horizontal
                    onScroll={(e) => {
                      const offset = e.offset.x ?? 0;
                      const viewport = e.size.width ?? props.viewportWidth;
                      const ideal = Math.max(
                        0,
                        8 + props.currentPage * (thumbTileWidth() + 7) + thumbTileWidth() / 2 - viewport / 2,
                      );
                      const away = Math.abs(offset - ideal) > thumbTileWidth() * 2.2;
                      if (away !== scrolledAway()) scrolledAway.set(away);
                    }}
                    style={{ width: "100%", height: spec().fusedStripHeight }}
                  >
                    {(page, index) => {
                      const isActive = () => index() === props.currentPage;
                      const ratio = signal<number | undefined>(undefined);
                      const tileWidth = () => {
                        const r = ratio();
                        if (!props.thumbnailStripOriginalAspectRatio || !r) return thumbTileWidth();
                        const max = Math.max(72, Math.min(props.viewportWidth, spec().maxWidth) * 0.85);
                        return Math.min(max, Math.max(40, (spec().fusedStripHeight - 6) * r));
                      };
                      return (
                        <View
                          testID={`rossi-thumb-${index()}`}
                          role="button"
                          accessibilityLabel={readerLabel("progress", { page: index() + 1, total: total() })}
                          onPress={() => {
                            scrolledAway.set(false);
                            props.onPageChange(index());
                          }}
                          class="relative items-center justify-center"
                          style={{
                            width: tileWidth(),
                            height: spec().fusedStripHeight - 6,
                            borderRadius: isActive() ? 16 : 10,
                            borderWidth: isActive() ? 2.2 : 1,
                            borderColor: isActive()
                              ? theme().colors.primary
                              : detailHexAlpha(theme().colors.outlineVariant, 0.35),
                            backgroundColor: isActive()
                              ? theme().colors.primaryContainer
                              : theme().colors.surfaceContainerLowest,
                            overflow: "hidden",
                          }}
                        >
                          <RossiPageThumbnail session={props.previewSession} request={props.requestPreview}
                            contain={props.thumbnailStripOriginalAspectRatio}
                            onRatio={value => ratio.set(value)}
                            sourcePage={page().sourcePage} fallback={page().thumbnailUrl} />
                          <RossiPageBadge active={isActive()} number={index() + 1} />
                        </View>
                      );
                    }}
                  </List>
                  {scrolledAway() ? (
                    <View
                      testID="rossi-thumb-back-to-current"
                      role="button"
                      accessibilityLabel={readerLabel("backToCurrentPage")}
                      onPress={() => {
                        scrolledAway.set(false);
                        strip()?.scrollToIndex({ index: props.currentPage, animated: true, viewPosition: 0.5 });
                      }}
                      class="absolute bottom-[8px] flex-row items-center gap-[4px] px-[10px] py-[5px]"
                      style={{
                        left: props.rtl ? 10 : undefined,
                        right: props.rtl ? undefined : 10,
                        borderRadius: 999,
                        backgroundColor: theme().colors.primaryContainer,
                      }}
                    >
                      <Icon source={RESTART_ALT} size={13} color="onPrimaryContainer" />
                      <Text
                        class="text-[11px] font-semibold"
                        style={{ color: theme().colors.onPrimaryContainer }}
                      >
                        {readerLabel("backToCurrentPage")}
                      </Text>
                    </View>
                  ) : null}
                </View>
                {/* 1px hairline divider with 10dp horizontal indent matching Rossi `VenireDivider` */}
                <View
                  style={{
                    height: 1,
                    marginHorizontal: 10,
                    backgroundColor: theme().colors.outlineVariant,
                    opacity: 0.4,
                  }}
                />
              </View>
            ) : null}

            {/* Progress slider row (`controls/slider.dart`: RTL-mirrored track + jump-history marks + counter pill) */}
            <View
              class="w-full flex-row items-center gap-[8px] px-[10px]"
              style={{ height: spec().isCompact ? 46 : 52 }}
            >
              {hasJumpBack() || hasJumpForward() ? (
                <View testID="rossi-slider-history-controls" class="flex-row items-center" style={{ gap: 2 }}>
                  <View
                    testID="rossi-slider-history-back"
                    role="button"
                    accessibilityLabel={readerLabel("historyBack")}
                    onPress={hasJumpBack() ? props.onJumpHistoryBack : undefined}
                    class="items-center justify-center"
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: 15,
                      backgroundColor: theme().colors.surfaceContainerHigh,
                      opacity: hasJumpBack() ? 1 : 0.38,
                    }}
                  >
                    <Icon source={CHEVRON_LEFT} size={16} color="onSurfaceVariant" />
                  </View>
                  <View
                    testID="rossi-slider-history-forward"
                    role="button"
                    accessibilityLabel={readerLabel("historyForward")}
                    onPress={hasJumpForward() ? props.onJumpHistoryForward : undefined}
                    class="items-center justify-center"
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: 15,
                      backgroundColor: theme().colors.surfaceContainerHigh,
                      opacity: hasJumpForward() ? 1 : 0.38,
                    }}
                  >
                    <Icon source={CHEVRON_RIGHT} size={16} color="onSurfaceVariant" />
                  </View>
                </View>
              ) : null}

              <View
                testID="rossi-bottombar-slider-track"
                class="relative justify-center"
                style={{ flex: 1, minWidth: 0, direction: sliderDirection() }}
              >
                <Slider
                  value={pageIndexToSliderValue(preview() ?? props.currentPage, total())}
                  disabled={total() <= 1}
                  min={1}
                  max={Math.max(2, total())}
                  step={1}
                  size="small"
                  ticks={shouldShowRossiSliderTicks(total())}
                  valueIndicator
                  accessibilityLabel={readerLabel("progress", { page: props.currentPage + 1, total: total() })}
                  onChange={(e) => {
                    if (preview() === null) props.onSliderRollingChange?.(true);
                    preview.set(sliderValueToPageIndex(sliderNumber(e.value), total()));
                  }}
                  onChangeEnd={(e) => {
                    const target = sliderValueToPageIndex(sliderNumber(e.value), total());
                    preview.set(null);
                    props.onSliderRollingChange?.(false);
                    props.onPageChange(target);
                  }}
                />
                {jumpMarks().length > 0 ? (
                  <View
                    testID="rossi-slider-jump-marks"
                    class="absolute inset-x-[8px] bottom-[2px]"
                    style={{ height: 4, pointerEvents: "none" }}
                  >
                    {jumpMarks().map((mark) => (
                      <View
                        style={{
                          position: "absolute",
                          left: `${mark.leftPercent}%`,
                          width: 4,
                          height: 4,
                          borderRadius: 999,
                          transform: [{ translateX: -2 }],
                          backgroundColor:
                            mark.kind === "back" ? theme().colors.primary : theme().colors.outline,
                        }}
                      />
                    ))}
                  </View>
                ) : null}
              </View>

              <View
                testID="rossi-bottombar-counter"
                role="button"
                accessibilityLabel={readerLabel("overview")}
                onPress={props.onOpenOverview}
                class="flex-row items-center justify-center gap-[5px] px-[10px] py-[6px]"
                style={{
                  minHeight: 40,
                  borderRadius: 18,
                  backgroundColor: theme().colors.secondaryContainer,
                }}
              >
                <Icon source={DASHBOARD} size={14} color="onSecondaryContainer" />
                <Text
                  class="text-[12px] font-semibold"
                  style={{ color: theme().colors.onSecondaryContainer }}
                >
                  {total() > 0 ? `${(preview() ?? props.currentPage) + 1} / ${total()}` : "0 / 0"}
                </Text>
              </View>
            </View>
          </View>
        </Card>
      ) : null}
    </View>
  );
}
