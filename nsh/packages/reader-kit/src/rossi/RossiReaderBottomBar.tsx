// Rossi-aligned fused bottom control panel (`BottomWidget` + `bottom_controls_layout_part.dart`
// + `reader_bottom_toolbar.dart` + `bottom_thumbnail_strip.dart`).
// Reuses `nsh-m3 0.3.3` `Slider`, `ButtonGroup`, `IconButton`, `Card`.

import { Each, Image, Scroll, Text, View } from "nsh";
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
  BOOKMARK_BORDER,
  CHEVRON_LEFT,
  CHEVRON_RIGHT,
  DASHBOARD,
  OPEN_IN_NEW,
  SETTINGS,
  SWAP_HORIZ,
} from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";
import {
  ROSSI_BOTTOM_BAR_OUTER_MARGIN,
  resolveRossiBottomBarLayout,
  type RossiReaderPageMeta,
} from "./rossi_reader_contract";

const sliderNumber = (value: SliderValue): number =>
  Array.isArray(value) ? value[0] : value;

export interface RossiReaderBottomBarProps {
  readonly pages: readonly RossiReaderPageMeta[];
  readonly currentPage: number;
  readonly viewportWidth: number;
  readonly rtl: boolean;
  readonly showThumbnailStrip?: boolean;
  readonly hasExternalActions?: boolean;
  readonly bookmarked?: boolean;
  readonly safeAreaBottom?: number;
  readonly onPageChange: (index: number) => void;
  readonly onToggleRtl?: () => void;
  readonly onToggleThumbnailStrip?: () => void;
  readonly onToggleBookmark?: () => void;
  readonly onOpenOverview?: () => void;
  readonly onOpenDetail?: () => void;
  readonly onOpenSettings?: () => void;
}

/**
 * Fused progress slider + filmstrip thumbnail bar + connected action toolbar,
 * aligned with Rossi's width curve `clamp(580 + (w - 600) * 0.45, 580, 880)`.
 */
export function RossiReaderBottomBar(props: RossiReaderBottomBarProps) {
  const theme = useVenireExpressiveTheme();
  const total = () => props.pages.length;
  const spec = () =>
    resolveRossiBottomBarLayout(props.viewportWidth, props.hasExternalActions ?? false);
  const stripVisible = () => props.showThumbnailStrip !== false;

  const displayPages = () => {
    const base = props.pages.map((page, index) => ({ page, index }));
    return props.rtl ? base.reverse() : base;
  };

  const goTo = (index: number) => {
    if (total() <= 0) return;
    const clamped = Math.max(0, Math.min(total() - 1, Math.round(index)));
    props.onPageChange(clamped);
  };

  return (
    <View
      testID="rossi-reader-bottombar"
      class="w-full items-center"
      style={{
        paddingHorizontal: ROSSI_BOTTOM_BAR_OUTER_MARGIN,
        paddingTop: 4,
        paddingBottom: Math.max(10, props.safeAreaBottom ?? 0),
      }}
    >
      <Card
        testID="rossi-bottombar-fused-panel"
        variant="filled"
        radius={28}
        containerColor="surfaceContainerHigh"
        style={{ width: "100%", maxWidth: spec().maxWidth }}
      >
        <View class="w-full flex-col gap-[8px] px-[14px] py-[10px]">
          {/* Filmstrip thumbnail bar (92dp desktop / 84dp compact, RTL mirrored) */}
          {stripVisible() && total() > 0 ? (
            <Scroll
              testID="rossi-bottombar-thumbnail-strip"
              horizontal
              style={{ width: "100%", height: spec().fusedStripHeight }}
            >
              <View class="flex-row items-center gap-[6px]">
                <Each
                  items={displayPages()}
                  key={(entry) => `${entry.page.id}_${entry.index}`}
                >
                  {(entry) => {
                    const isActive = () => entry().index === props.currentPage;
                    const thumbSrc = () => entry().page.thumbnailUrl ?? entry().page.src;
                    return (
                      <View
                        testID={`rossi-thumb-${entry().index}`}
                        role="button"
                        onPress={() => goTo(entry().index)}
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
                            {`${entry().index + 1}`}
                          </Text>
                        )}
                      </View>
                    );
                  }}
                </Each>
              </View>
            </Scroll>
          ) : null}

          {/* Progress slider row */}
          <View class="w-full flex-row items-center gap-[8px]">
            <IconButton
              testID="rossi-bottombar-prev-btn"
              size="small"
              tooltip="上一页"
              disabled={total() <= 0 || props.currentPage <= 0}
              icon={<Icon source={CHEVRON_LEFT} size={20} color="onSurface" />}
              onPress={() => goTo(props.currentPage - 1)}
            />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Slider
                value={total() > 1 ? props.currentPage : 0}
                min={0}
                max={Math.max(1, total() - 1)}
                step={1}
                size="extraSmall"
                valueIndicator
                accessibilityLabel={`阅读进度，第 ${props.currentPage + 1} 页，共 ${total()} 页`}
                onChange={(e) => goTo(sliderNumber(e.value))}
              />
            </View>
            <Text
              testID="rossi-bottombar-counter"
              class="text-[12px] font-semibold"
              style={{ color: theme().colors.onSurface, minWidth: 48, textAlign: "center" }}
            >
              {total() > 0 ? `${props.currentPage + 1} / ${total()}` : "0 / 0"}
            </Text>
            <IconButton
              testID="rossi-bottombar-next-btn"
              size="small"
              tooltip="下一页"
              disabled={total() <= 0 || props.currentPage >= total() - 1}
              icon={<Icon source={CHEVRON_RIGHT} size={20} color="onSurface" />}
              onPress={() => goTo(props.currentPage + 1)}
            />
          </View>

          {/* Connected toolbar + highlighted settings button */}
          <View class="w-full flex-row items-center justify-between gap-[8px]">
            <ButtonGroup variant="connected" size="extraSmall">
              <ButtonGroupItem
                label="总览"
                leadingIcon={<Icon source={DASHBOARD} size={16} color="onSurface" />}
                onPress={props.onOpenOverview}
              />
              <ButtonGroupItem
                label={stripVisible() ? "隐藏缩略图" : "缩略图"}
                selected={stripVisible()}
                onPress={props.onToggleThumbnailStrip}
              />
              <ButtonGroupItem
                label={props.rtl ? "RTL" : "LTR"}
                selected={props.rtl}
                leadingIcon={<Icon source={SWAP_HORIZ} size={16} color="onSurface" />}
                onPress={props.onToggleRtl}
              />
            </ButtonGroup>

            <View class="flex-row items-center gap-[4px]">
              {props.onToggleBookmark ? (
                <IconButton
                  testID="rossi-bottombar-bookmark-btn"
                  size="small"
                  tooltip={props.bookmarked ? "取消书签" : "添加书签"}
                  selected={props.bookmarked}
                  icon={
                    <Icon
                      source={props.bookmarked ? BOOKMARK : BOOKMARK_BORDER}
                      size={18}
                      color={props.bookmarked ? "primary" : "onSurface"}
                    />
                  }
                  onPress={props.onToggleBookmark}
                />
              ) : null}
              {props.onOpenDetail ? (
                <IconButton
                  testID="rossi-bottombar-detail-btn"
                  size="small"
                  tooltip="查看当前图片详情"
                  icon={<Icon source={OPEN_IN_NEW} size={18} color="onSurface" />}
                  onPress={props.onOpenDetail}
                />
              ) : null}
              {!spec().moveSettingsToMoreMenu ? (
                <IconButton
                  testID="rossi-bottombar-settings-btn"
                  size="small"
                  variant="tonal"
                  tooltip="阅读器设置"
                  icon={<Icon source={SETTINGS} size={18} color="onSecondaryContainer" />}
                  onPress={props.onOpenSettings}
                />
              ) : null}
            </View>
          </View>
        </View>
      </Card>
    </View>
  );
}
