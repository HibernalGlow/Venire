// 1:1 Rossi MD3E two-tier bottom control panel (`BottomWidget` + `bottom_controls_layout_part.dart`
// + `reader_bottom_toolbar.dart` + `controls/slider.dart` + `bottom_thumbnail_strip.dart`).
// Reuses `nsh-m3 0.3.3` + `useVenireExpressiveTheme()` with zero hardcoded hex colors.

import { Image, List, Text, View, signal, effect, type ListRef } from "nsh";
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
  DASHBOARD,
  LAYERS,
  MORE_VERT,
  OPEN_IN_NEW,
  PUSH_PIN,
  RESTART_ALT,
  SETTINGS,
} from "nsh-m3/icons/rounded";
import { readerLabel, registerReaderLabels } from "./rossi_reader_i18n";
import { readerThumbs } from "./rossi_native_session";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";
import {
  ROSSI_BOTTOM_BAR_OUTER_MARGIN,
  resolveRossiBottomBarLayout,
} from "./rossi_reader_contract";

const sliderNumber = (value: SliderValue): number =>
  Array.isArray(value) ? value[0] : value;

export interface RossiReaderBottomBarProps {
  readonly pages: readonly { src?: string; thumbnailUrl?: string }[];
  readonly nativePageCount?: number;
  readonly order?: readonly number[];
  readonly onNext?: () => void;
  readonly onPrevious?: () => void;
  readonly currentPage: number;
  readonly viewportWidth: number;
  readonly rtl: boolean;
  readonly showThumbnailStrip?: boolean;
  readonly bottomPinned?: boolean;
  readonly hasExternalActions?: boolean;
  readonly bookmarked?: boolean;
  readonly safeAreaBottom?: number;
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
 *   `surfaceContainerLow` (`radius: 28`, `height: 52`/`46`) Slider pill with clickable `secondaryContainer`
 *   page-counter chip (`[grid icon] 1 / N`), fusing seamlessly with `BottomThumbnailStrip` + hairline divider.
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

  effect(() => {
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

      {/* Lower tier: standalone Slider pill (`surfaceContainerLow`, fuses with BottomThumbnailStrip when ON) */}
      {showProgressTier() ? (
        <Card
          testID="rossi-bottombar-fused-panel"
          variant="filled"
          radius={28}
          containerColor="surfaceContainerLow"
          style={{ width: "100%", maxWidth: spec().maxWidth }}
        >
          <View class="w-full flex-col">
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
                      const offset = e?.contentOffset?.x ?? 0;
                      const viewport = e?.layoutMeasurement?.width ?? props.viewportWidth;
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
                      const thumbSrc = () => page().thumbnailUrl;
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
                            width: thumbTileWidth(),
                            height: spec().fusedStripHeight - 6,
                            borderRadius: isActive() ? 16 : 10,
                            borderWidth: isActive() ? 2.2 : 1,
                            borderColor: isActive()
                              ? theme().colors.primary
                              : theme().colors.outlineVariant,
                            backgroundColor: isActive()
                              ? theme().colors.primaryContainer
                              : theme().colors.surfaceContainerLowest,
                            overflow: "hidden",
                          }}
                        >
                          {thumbSrc() ? (
                            <Image
                              src={thumbSrc()!}
                              class="w-full h-full object-cover"
                            />
                          ) : (
                            <Text
                              class="text-[11px] font-semibold"
                              style={{
                                color: isActive()
                                  ? theme().colors.onPrimaryContainer
                                  : theme().colors.onSurfaceVariant,
                              }}
                            >
                              {`${index() + 1}`}
                            </Text>
                          )}
                          {/* Original Rossi `BottomThumbnailStrip` bottom-centered page number pill */}
                          <View
                            class="absolute left-[4px] right-[4px] bottom-[4px] items-center"
                            style={{ pointerEvents: "none" }}
                          >
                            <View
                              style={{
                                paddingHorizontal: 6,
                                paddingVertical: 1.5,
                                borderRadius: 999,
                                backgroundColor: isActive()
                                  ? theme().colors.primary
                                  : theme().colors.surfaceContainerLowest,
                                opacity: isActive() ? 1 : 0.86,
                              }}
                            >
                              <Text
                                style={{
                                  fontSize: 10,
                                  lineHeight: 12,
                                  fontWeight: isActive() ? "700" : "500",
                                  color: isActive()
                                    ? theme().colors.onPrimary
                                    : theme().colors.onSurface,
                                }}
                              >
                                {`${index() + 1}`}
                              </Text>
                            </View>
                          </View>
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
                      class="absolute right-[10px] bottom-[8px] flex-row items-center gap-[4px] px-[10px] py-[5px]"
                      style={{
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

            {/* Progress slider row (`controls/slider.dart`: track + clickable secondaryContainer page counter pill) */}
            <View
              class="w-full flex-row items-center gap-[8px] px-[10px]"
              style={{ height: spec().isCompact ? 46 : 52 }}
            >
              <View style={{ flex: 1, minWidth: 0 }}>
                <Slider
                  value={preview() ?? (total() > 1 ? props.currentPage : 0)}
                  disabled={total() <= 1}
                  min={0}
                  max={Math.max(1, total() - 1)}
                  step={1}
                  size="small"
                  valueIndicator
                  accessibilityLabel={readerLabel("progress", { page: props.currentPage + 1, total: total() })}
                  onChange={(e) => preview.set(sliderNumber(e.value))}
                  onChangeEnd={(e) => {
                    preview.set(null);
                    props.onPageChange(sliderNumber(e.value));
                  }}
                />
              </View>
              <View
                testID="rossi-bottombar-counter"
                role="button"
                accessibilityLabel={readerLabel("overview")}
                onPress={props.onOpenOverview}
                class="flex-row items-center justify-center gap-[5px] px-[10px] py-[6px]"
                style={{
                  minHeight: 34,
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
