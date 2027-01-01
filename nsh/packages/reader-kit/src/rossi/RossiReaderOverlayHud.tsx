// 1:1 Rossi persistent reader overlay HUD components:
// - `RossiReaderEdgeProgressBar` (`overlay/reader_progress_bar.dart`): 3px bottom edge
//   progress bar whose fill direction mirrors reading direction (`rtl` = right-to-left).
// - `RossiReaderPageInfoBadge` (`overlay/page_count.dart`): subtle floating corner page
//   counter capsule shown when top/bottom chrome bars are hidden.
// - `RossiReaderSlideshowProgress` (`overlay/reader_slideshow_progress.dart`): bottom-center
//   non-interactive slideshow status capsule above the edge progress bar.
// - `RossiReaderPreTranslateProgress` (`overlay/reader_pre_translate_progress.dart`): top-center
//   chapter pre-translation progress capsule when top chrome is hidden.
// Uses 100% reactive `useVenireExpressiveTheme()` semantic roles (zero hardcoded colors).

import { Text, View } from "nsh";
import type { ChapterPreTranslatePhase } from "./rossi_native_session";
import { Icon } from "nsh-m3";
import { CLOSE, PAUSE, PLAY_ARROW, TRANSLATE } from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";
import { readerLabel, registerReaderLabels } from "./rossi_reader_i18n";
import {
  ROSSI_EDGE_PROGRESS_BAR_DURATION_MS,
  ROSSI_EDGE_PROGRESS_BAR_HEIGHT,
  clampRossiPageIndex,
  computeRossiEdgeProgressRatio,
} from "./rossi_reader_contract";

export const ROSSI_SLIDESHOW_PROGRESS_GAP = 6;

export interface RossiReaderEdgeProgressBarProps {
  readonly currentPage: number;
  readonly totalPages: number;
  readonly rtl: boolean;
  readonly visible?: boolean;
  readonly glow?: boolean;
  readonly noAnimation?: boolean;
}

/**
 * Persistent 3px edge progress bar pinned to the very bottom of the reader viewport
 * (`overlay/reader_progress_bar.dart`).
 *
 * - Keeps physical `direction: "ltr"` and aligns fill via `justifyContent` (`flex-end`
 *   in RTL / 左开, `flex-start` in LTR / 右开) so RTL never double-inverts.
 * - Uses reactive `<If>` instead of a top-level early return so async local book
 *   page counts, chrome hide/reveal, and settings toggles update live in NSH.
 * - Matches original 1-based progress (`displayPage / totalPages`), 300ms ease-out
 *   width transition, and optional primary glow shadow.
 */
export function RossiReaderEdgeProgressBar(props: RossiReaderEdgeProgressBarProps) {
  const theme = useVenireExpressiveTheme();
  const show = () => props.visible !== false && props.totalPages > 0;
  const ratio = () => computeRossiEdgeProgressRatio(props.currentPage, props.totalPages);
  const widthPercent = (): `${number}%` => `${Math.round(ratio() * 10000) / 100}%`;
  const glowEnabled = () => props.glow !== false;

  return (
    <If when={show()}>
      <View
        testID="rossi-edge-progress-bar"
        class="absolute bottom-0 inset-x-0 flex-row"
        style={{
          height: ROSSI_EDGE_PROGRESS_BAR_HEIGHT,
          direction: "ltr",
          justifyContent: props.rtl ? "flex-end" : "flex-start",
          pointerEvents: "none",
        }}
      >
        {/* Subtle neutral full-width rail (15% alpha over manga content) */}
        <View
          class="absolute inset-0"
          style={{
            backgroundColor: theme().colors.onSurface,
            opacity: 0.15,
          }}
        />
        {/* Active progress fill aligned with reading direction */}
        <View
          testID="rossi-edge-progress-fill"
          style={{
            width: widthPercent(),
            height: ROSSI_EDGE_PROGRESS_BAR_HEIGHT,
            backgroundColor: theme().colors.primary,
            boxShadow: glowEnabled()
              ? [{ x: 0, y: 0, blur: 8, color: theme().colors.primary }]
              : "none",
            transitionProperty: "width",
            transitionDuration: props.noAnimation ? 0 : ROSSI_EDGE_PROGRESS_BAR_DURATION_MS,
            transitionTimingFunction: "ease-out",
          }}
        />
      </View>
    </If>
  );
}

export interface RossiReaderPageInfoBadgeProps {
  readonly currentPage: number;
  readonly totalPages: number;
  readonly rtl: boolean;
  readonly vertical?: boolean;
  readonly visible: boolean;
  readonly safeAreaBottom?: number;
}

/**
 * Persistent corner page info capsule (`overlay/page_count.dart`), displayed when
 * reading chrome is hidden so page progress & reading direction stay glanceable.
 */
export function RossiReaderPageInfoBadge(props: RossiReaderPageInfoBadgeProps) {
  registerReaderLabels();
  const theme = useVenireExpressiveTheme();

  const show = () => props.visible && props.totalPages > 0;
  const pageNumber = () => clampRossiPageIndex(props.currentPage, props.totalPages) + 1;
  const directionTag = () =>
    props.vertical ? null : props.rtl ? readerLabel("rtlDir") : readerLabel("ltrDir");

  return (
    <If when={show()}>
      <View
        testID="rossi-page-info-badge"
        class="absolute flex-row items-center gap-[5px] px-[10px] py-[4px]"
        style={{
          bottom: Math.max(10, (props.safeAreaBottom ?? 0) + 6),
          left: props.rtl ? 12 : undefined,
          right: props.rtl ? undefined : 12,
          borderRadius: 999,
          borderWidth: 1,
          borderColor: theme().colors.outlineVariant,
          backgroundColor: theme().colors.surfaceContainerHighest,
          opacity: 0.88,
          pointerEvents: "none",
        }}
      >
        <Text
          class="text-[11px] font-semibold"
          style={{ color: theme().colors.onSurface }}
        >
          {`${pageNumber()} / ${props.totalPages}`}
        </Text>
        {directionTag() ? (
          <Text
            class="text-[10px] font-medium"
            style={{ color: theme().colors.onSurfaceVariant }}
          >
            {directionTag()}
          </Text>
        ) : null}
      </View>
    </If>
  );
}

export interface RossiReaderSlideshowProgressProps {
  readonly currentPage: number;
  readonly totalPages: number;
  readonly isRunning: boolean;
  readonly isPaused: boolean;
  readonly showLabel?: boolean;
  readonly safeAreaBottom?: number;
}

/**
 * Bottom-center slideshow playback indicator (`overlay/reader_slideshow_progress.dart`).
 * Always non-interactive (`pointerEvents: "none"`) so taps pass through to page turning.
 */
export function RossiReaderSlideshowProgress(props: RossiReaderSlideshowProgressProps) {
  registerReaderLabels();
  const theme = useVenireExpressiveTheme();

  if ((!props.isRunning && !props.isPaused) || props.totalPages <= 0) return null;

  const pageNumber = () => clampRossiPageIndex(props.currentPage, props.totalPages) + 1;
  const fgColor = () =>
    props.isPaused ? theme().colors.onSurfaceVariant : theme().colors.onSurface;
  const iconRole = () => (props.isPaused ? "onSurfaceVariant" : "onSurface");

  return (
    <View
      testID="rossi-slideshow-progress"
      class="absolute inset-x-0 items-center"
      style={{
        bottom: (props.safeAreaBottom ?? 0) + ROSSI_EDGE_PROGRESS_BAR_HEIGHT + ROSSI_SLIDESHOW_PROGRESS_GAP,
        pointerEvents: "none",
      }}
    >
      <View
        class="flex-row items-center gap-[6px] px-[10px] py-[5px]"
        style={{
          borderRadius: 10,
          backgroundColor: theme().colors.surfaceContainerHigh,
        }}
      >
        <Icon
          source={props.isPaused ? PAUSE : PLAY_ARROW}
          size={16}
          color={iconRole()}
        />
        <Text
          class="text-[12px] font-semibold"
          style={{ color: fgColor() }}
        >
          {`${pageNumber()}/${props.totalPages}`}
        </Text>
        {props.showLabel !== false ? (
          <Text
            class="text-[11px] font-medium"
            style={{ color: fgColor() }}
          >
            {props.isPaused ? readerLabel("slideshowPaused") : readerLabel("slideshowPlaying")}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

export interface RossiReaderPreTranslateProgressProps {
  readonly phase: ChapterPreTranslatePhase;
  readonly doneCount: number;
  readonly totalCount: number;
  readonly visible: boolean;
  readonly safeAreaTop?: number;
  readonly onPause?: () => void;
  readonly onResume?: () => void;
  readonly onStop?: () => void;
}

/**
 * Top-center floating chapter pre-translation progress capsule
 * (`overlay/reader_pre_translate_progress.dart`), shown only when top chrome is hidden.
 */
export function RossiReaderPreTranslateProgress(props: RossiReaderPreTranslateProgressProps) {
  registerReaderLabels();
  const theme = useVenireExpressiveTheme();

  const active = () =>
    props.visible &&
    props.totalCount > 0 &&
    (props.phase === "running" || props.phase === "paused");

  if (!active()) return null;

  const isPaused = () => props.phase === "paused";
  const clampedDone = () => Math.max(0, Math.min(props.totalCount, props.doneCount));
  const percent = () => Math.round((clampedDone() / Math.max(1, props.totalCount)) * 100);

  return (
    <View
      testID="rossi-pre-translate-progress"
      class="absolute inset-x-[16px] items-center"
      style={{
        top: (props.safeAreaTop ?? 0) + 10,
        pointerEvents: "box-none",
      }}
    >
      <View
        class="flex-col overflow-hidden"
        style={{
          maxWidth: 360,
          borderRadius: 14,
          borderWidth: 1,
          borderColor: theme().colors.outlineVariant,
          backgroundColor: theme().colors.surfaceContainerHigh,
          opacity: 0.94,
        }}
      >
        <View class="flex-row items-center gap-[7px] px-[10px] py-[6px]">
          <Icon
            source={isPaused() ? PAUSE : TRANSLATE}
            size={15}
            color="primary"
          />
          <View class="flex-col">
            <Text
              class="text-[12px] font-bold"
              style={{ color: theme().colors.onSurface }}
            >
              {isPaused() ? readerLabel("preTranslatePaused") : readerLabel("preTranslateRunning")}
            </Text>
            <Text
              class="text-[10px]"
              style={{ color: theme().colors.onSurfaceVariant }}
            >
              {`${clampedDone()}/${props.totalCount} (${percent()}%)`}
            </Text>
          </View>
          <View class="flex-row items-center gap-[2px]">
            {isPaused() && props.onResume ? (
              <View
                testID="rossi-pre-translate-resume"
                role="button"
                accessibilityLabel={readerLabel("resume")}
                onPress={props.onResume}
                class="items-center justify-center p-[5px]"
                style={{ borderRadius: 999 }}
              >
                <Icon source={PLAY_ARROW} size={14} color="onSurfaceVariant" />
              </View>
            ) : !isPaused() && props.onPause ? (
              <View
                testID="rossi-pre-translate-pause"
                role="button"
                accessibilityLabel={readerLabel("pause")}
                onPress={props.onPause}
                class="items-center justify-center p-[5px]"
                style={{ borderRadius: 999 }}
              >
                <Icon source={PAUSE} size={14} color="onSurfaceVariant" />
              </View>
            ) : null}
            {props.onStop ? (
              <View
                testID="rossi-pre-translate-stop"
                role="button"
                accessibilityLabel={readerLabel("stop")}
                onPress={props.onStop}
                class="items-center justify-center p-[5px]"
                style={{ borderRadius: 999 }}
              >
                <Icon source={CLOSE} size={14} color="onSurfaceVariant" />
              </View>
            ) : null}
          </View>
        </View>
        {/* Bottom 2.5px linear progress bar */}
        <View
          style={{
            width: "100%",
            height: 2.5,
            backgroundColor: theme().colors.surfaceContainerHighest,
          }}
        >
          <View
            testID="rossi-pre-translate-fill"
            style={{
              width: `${percent()}%`,
              height: 2.5,
              backgroundColor: theme().colors.primary,
            }}
          />
        </View>
      </View>
    </View>
  );
}
