// Rossi-aligned two-tier bottom control panel (`BottomWidget` + `bottom_controls_layout_part.dart`
// + `reader_bottom_toolbar.dart` + `bottom_thumbnail_strip.dart`).
// Reuses `nsh-m3 0.3.3` `Slider`, `ButtonGroup`, `IconButton`, `Card`.

import { Image, List, Text, View, signal, effect, type ListRef } from "nsh";
import {
  ButtonGroup,
  ButtonGroupItem,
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
  OPEN_IN_NEW,
  PUSH_PIN,
  SETTINGS,
  SWAP_HORIZ,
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
 * Two-tier separated bottom control stack matching original Rossi:
 * - Upper tier: centered floating `ReaderBottomToolbar` pill (`Settings` shaped button + connected actions)
 * - Lower tier (`12dp` desktop / `8dp` compact gap, hidden when `total <= 1` and strip closed):
 *   standalone `Slider` pill that fuses with `BottomThumbnailStrip` + hairline divider when strip is open.
 */
export function RossiReaderBottomBar(props: RossiReaderBottomBarProps) {
  registerReaderLabels();
  const theme = useVenireExpressiveTheme();
  const total = () => props.nativePageCount ?? props.pages.length;
  const preview = signal<number | null>(null);
  const strip = signal<ListRef | null>(null);
  const spec = () =>
    resolveRossiBottomBarLayout(props.viewportWidth, props.hasExternalActions ?? false);
  const stripVisible = () => props.showThumbnailStrip === true;
  const showProgressTier = () => total() > 1 || stripVisible();

  effect(() => {
    if (stripVisible() && props.currentPage >= 0 && props.currentPage < total()) {
      strip()?.scrollToIndex({ index: props.currentPage, animated: false, viewPosition: 0.5 });
    }
  });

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
      {/* Upper tier: centered floating ReaderBottomToolbar pill */}
      <Card
        testID="rossi-bottombar-toolbar-pill"
        variant="filled"
        radius={28}
        containerColor="surfaceContainerLow"
        style={{ maxWidth: spec().maxWidth }}
      >
        <View class="flex-row items-center gap-[8px] px-[10px] py-[6px]">
          {!spec().moveSettingsToMoreMenu ? (
            <IconButton
              testID="rossi-bottombar-settings-btn"
              size="small"
              variant="tonal"
              accessibilityLabel={readerLabel("readerSettings")}
              onPress={props.onOpenSettings}
            >
              <Icon source={SETTINGS} size={18} color="onSecondaryContainer" />
            </IconButton>
          ) : null}

          <ButtonGroup variant="connected" size="extraSmall">
            <ButtonGroupItem
              label={readerLabel(props.nativePageCount != null ? "jump" : "overview")}
              leadingIcon={<Icon source={DASHBOARD} size={16} color="onSurface" />}
              onPress={props.onOpenOverview}
            />
            {total() > 0 ? (
              <ButtonGroupItem
                label={stripVisible() ? readerLabel("hideThumbs") : readerLabel("thumbs")}
                selected={stripVisible()}
                onPress={props.onToggleThumbnailStrip}
              />
            ) : null}
            <ButtonGroupItem
              label={props.rtl ? "RTL" : "LTR"}
              selected={props.rtl}
              leadingIcon={<Icon source={SWAP_HORIZ} size={16} color="onSurface" />}
              onPress={props.onToggleRtl}
            />
          </ButtonGroup>

          <View class="flex-row items-center gap-[4px]">
            {props.onTogglePinBottom ? (
              <IconButton
                testID="rossi-bottombar-pin-btn"
                size="small"
                accessibilityLabel={readerLabel("pinBottom")}
                selected={props.bottomPinned}
                onPress={props.onTogglePinBottom}
              >
                <Icon
                  source={PUSH_PIN}
                  size={17}
                  color={props.bottomPinned ? "primary" : "onSurfaceVariant"}
                />
              </IconButton>
            ) : null}
            {props.onToggleBookmark ? (
              <IconButton
                testID="rossi-bottombar-bookmark-btn"
                size="small"
                accessibilityLabel={props.bookmarked ? readerLabel("removeMark") : readerLabel("mark")}
                selected={props.bookmarked}
                onPress={props.onToggleBookmark}
              >
                <Icon
                  source={BOOKMARK}
                  size={18}
                  color={props.bookmarked ? "primary" : "onSurfaceVariant"}
                />
              </IconButton>
            ) : null}
            {props.onOpenDetail ? (
              <IconButton
                testID="rossi-bottombar-detail-btn"
                size="small"
                accessibilityLabel={readerLabel("detail")}
                onPress={props.onOpenDetail}
              >
                <Icon source={OPEN_IN_NEW} size={18} color="onSurface" />
              </IconButton>
            ) : null}
          </View>
        </View>
      </Card>

      {/* Lower tier: standalone Slider pill (fuses with BottomThumbnailStrip when toggled ON) */}
      {showProgressTier() ? (
        <Card
          testID="rossi-bottombar-fused-panel"
          variant="filled"
          radius={28}
          containerColor="surfaceContainerHigh"
          style={{ width: "100%", maxWidth: spec().maxWidth }}
        >
          <View class="w-full flex-col">
            {/* Filmstrip thumbnail bar (92dp desktop / 84dp compact, RTL mirrored) */}
            {stripVisible() && total() > 0 ? (
              <View class="w-full flex-col">
                <View class="px-[12px] pt-[10px] pb-[6px]">
                  <List
                    each={readerThumbs(total(), props.order ?? [], props.pages, props.nativePageCount != null)}
                    keyExtractor={(item) => String(item.sourcePage)}
                    inverted={props.rtl}
                    ref={(node) => strip.set(node)}
                    contentClass="items-center gap-[6px]"
                    estimatedItemSize={spec().isCompact ? 54 : 60}
                    testID="rossi-bottombar-thumbnail-strip"
                    horizontal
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
                          onPress={() => props.onPageChange(index())}
                          class="items-center justify-center"
                          style={{
                            width: spec().isCompact ? 48 : 54,
                            height: spec().fusedStripHeight - 10,
                            borderRadius: 10,
                            borderWidth: isActive() ? 2 : 1,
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
                              style={{ width: "100%", height: "100%" }}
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
                        </View>
                      );
                    }}
                  </List>
                </View>
                {/* 1px hairline divider separating strip and embedded slider */}
                <View
                  style={{
                    height: 1,
                    width: "100%",
                    backgroundColor: theme().colors.outlineVariant,
                  }}
                />
              </View>
            ) : null}

            {/* Progress slider row */}
            <View class="w-full flex-row items-center gap-[8px] px-[14px] py-[8px]">
              <IconButton
                testID="rossi-bottombar-prev-btn"
                size="small"
                accessibilityLabel={readerLabel("prev")}
                disabled={total() <= 0 || props.currentPage <= 0}
                onPress={props.onPrevious ?? (() => props.onPageChange(props.currentPage - 1))}
              >
                <Icon source={CHEVRON_LEFT} size={20} color="onSurface" />
              </IconButton>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Slider
                  value={preview() ?? (total() > 1 ? props.currentPage : 0)}
                  disabled={total() <= 1}
                  min={0}
                  max={Math.max(1, total() - 1)}
                  step={1}
                  size="extraSmall"
                  valueIndicator
                  accessibilityLabel={readerLabel("progress", { page: props.currentPage + 1, total: total() })}
                  onChange={(e) => preview.set(sliderNumber(e.value))}
                  onChangeEnd={(e) => {
                    preview.set(null);
                    props.onPageChange(sliderNumber(e.value));
                  }}
                />
              </View>
              <Text
                testID="rossi-bottombar-counter"
                class="text-[12px] font-semibold"
                style={{ color: theme().colors.onSurface, minWidth: 48, textAlign: "center" }}
              >
                {total() > 0 ? `${(preview() ?? props.currentPage) + 1} / ${total()}` : "0 / 0"}
              </Text>
              <IconButton
                testID="rossi-bottombar-next-btn"
                size="small"
                accessibilityLabel={readerLabel("next")}
                disabled={total() <= 0 || props.currentPage >= total() - 1}
                onPress={props.onNext ?? (() => props.onPageChange(props.currentPage + 1))}
              >
                <Icon source={CHEVRON_RIGHT} size={20} color="onSurface" />
              </IconButton>
            </View>
          </View>
        </Card>
      ) : null}
    </View>
  );
}
