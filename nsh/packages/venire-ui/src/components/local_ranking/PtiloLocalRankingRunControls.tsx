/**
 * Atomic 1:1 port of `PtiloLocalRankingRunControls`
 * (`ptilo_local_ranking_run_controls.dart`).
 *
 * Reuses `nsh-m3@0.3.3` `Chip` (site pill), `Button` (primary filled action &
 * error retry), and `IconButton` (more actions), reading semantic colors from
 * `VenireExpressiveThemeProvider`, and preserves Venire's 44px preset strip,
 * status line, error retry row, and 3px progress bar.
 */

import { Text, View } from "nsh";
import { Button, Chip, IconButton } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { PtiloRankingGlyph } from "./PtiloLocalRankingGlyph";
import {
  createLoadMoreThrottleGuard,
  formatPaginationEndLabel,
  resolvePaginationFooterMode,
} from "./PtiloLocalRankingPagination";
import { deriveLocalRankingRunControlsState } from "./PtiloLocalRankingRunControlView";
import type { CollectionRunRecord } from "./PtiloLocalRankingSettingsModel";

export interface PtiloLocalRankingRunControlsProps {
  readonly presetName: string;
  readonly totalCount: number;
  readonly rawCount?: number | null;
  readonly filteredCount?: number | null;
  readonly siteLabel?: string;
  readonly busy: () => boolean;
  readonly otherPresetBusy?: () => boolean;
  readonly mixedSite?: () => boolean;
  readonly run?: () => CollectionRunRecord | null;
  readonly statusText?: () => string;
  /** Optional error message; renders an inline error banner with retry action when non-empty. */
  readonly errorText?: () => string | null;
  /** Controlled linear progress `[0..1]` for deterministic filmstrip testing. */
  readonly progress?: () => number;
  readonly onToggleRun?: () => void;
  /** Optional dedicated callback when `totalCount === 0` and idle (`开始采集`). */
  readonly onEmptyStart?: () => void;
  /** Optional cancel/stop callback when a run is busy or resumable. */
  readonly onCancel?: () => void;
  /** Optional retry callback triggered by the inline error retry button. */
  readonly onRetry?: () => void;
  readonly onPressMore?: () => void;
  /** Optional pagination controls for loading more ranking entries with throttle protection. */
  readonly hasMore?: () => boolean;
  readonly loadingMore?: () => boolean;
  readonly onLoadMore?: () => void;
  readonly loadMoreThrottleMs?: number;
  readonly isDark: () => boolean;
  readonly testID?: string;
}

export function PtiloLocalRankingRunControls(
  props: PtiloLocalRankingRunControlsProps,
) {
  const theme = useVenireExpressiveTheme();
  const primary = () => theme().colors.primary;
  const surface = () => theme().colors.surfaceContainer;
  const onSurface = () => theme().colors.onSurface;
  const onSurfaceVariant = () => theme().colors.onSurfaceVariant;
  const trackBg = () => theme().colors.surfaceContainerHighest;
  const borderColor = () => theme().colors.outlineVariant;
  const errorColor = () => theme().colors.error;

  const viewState = () =>
    deriveLocalRankingRunControlsState({
      busy: props.busy(),
      otherPresetBusy: props.otherPresetBusy?.(),
      mixedSite: props.mixedSite?.(),
      totalCount: props.totalCount,
      rawCount: props.rawCount,
      filteredCount: props.filteredCount,
      run: props.run?.() ?? null,
      errorText: props.errorText?.() ?? null,
      statusTextOverride: props.statusText?.() ?? null,
    });
  const isEmptyIdle = () => viewState().isEmptyIdle;
  const currentError = () => viewState().errorText;
  const actionLabel = () => viewState().primaryLabel;
  const progressValue = () => Math.max(0.02, Math.min(1, props.progress?.() ?? 0.5));

  const loadMoreGuard = createLoadMoreThrottleGuard(props.loadMoreThrottleMs);
  const showPagingFooter = () =>
    props.onLoadMore !== undefined || props.hasMore !== undefined;
  const pagingMode = () =>
    resolvePaginationFooterMode({
      searching: props.busy(),
      hasError: currentError() !== null,
      loadingMore: props.loadingMore?.() ?? false,
      hasMore: props.hasMore?.() ?? false,
      itemCount: props.totalCount,
    });

  const handlePrimaryPress = () => {
    if (isEmptyIdle() && props.onEmptyStart) {
      props.onEmptyStart();
      return;
    }
    props.onToggleRun?.();
  };

  const handleLoadMorePress = () => {
    if (props.busy() || props.loadingMore?.() || !props.hasMore?.()) return;
    if (!loadMoreGuard.tryAcquire()) return;
    props.onLoadMore?.();
  };

  return (
    <View
      testID={props.testID ?? "ptilo-local-ranking-run-controls"}
      style={{
        flexDirection: "column",
        rowGap: 6,
      }}
    >
      {/* Top Action Row */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          columnGap: 8,
        }}
      >
        {/* Preset Selector Strip (44px min height, filled bookmark icon matching ptilo_local_ranking_preset_strip.dart) */}
        <View
          role="button"
          testID="ptilo-local-ranking-preset-strip"
          accessibilityLabel={`选择榜单预设 ${props.presetName}`}
          style={{
            flex: 1,
            minWidth: 0,
            height: 44,
            paddingHorizontal: 12,
            borderRadius: 14,
            borderCurve: "continuous",
            backgroundColor: surface(),
            borderWidth: 1,
            borderColor: borderColor(),
            flexDirection: "row",
            alignItems: "center",
          }}
        >
          <PtiloRankingGlyph name="bookmark" size={16} color={primary} />
          <View style={{ flex: 3, minWidth: 0, marginLeft: 8 }}>
            <Text
              style={{
                fontSize: 13,
                fontWeight: "700",
                lineHeight: 16.5,
                letterSpacing: 0.4,
                color: onSurface(),
                textOverflow: "ellipsis",
              }}
            >
              {props.presetName}
            </Text>
          </View>
          <View style={{ marginLeft: 6 }}>
            <Text
              style={{
                fontSize: 11.5,
                fontWeight: "600",
                lineHeight: 14.5,
                color: onSurfaceVariant(),
              }}
            >
              {`${props.totalCount.toLocaleString()} 件`}
            </Text>
          </View>
          <View style={{ marginLeft: 4 }}>
            <PtiloRankingGlyph
              name="chevronDown"
              size={18}
              color={onSurfaceVariant}
            />
          </View>
        </View>

        {/* Optional Site Picker Pill (reusing nsh-m3 Chip) */}
        {props.siteLabel ? (
          <Chip
            testID="ptilo-local-ranking-site-pill"
            variant="assist"
            label={props.siteLabel}
            accessibilityLabel={`当前站点 ${props.siteLabel}`}
          />
        ) : null}

        {/* Primary Collect / Pause / Resume / Refresh Button (reusing nsh-m3 Button with Dart-matched leading icon) */}
        {viewState().showPrimaryButton ? (
          <Button
            testID="ptilo-local-ranking-primary-btn"
            variant="filled"
            size="small"
            accessibilityLabel={actionLabel()}
            onPress={handlePrimaryPress}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                columnGap: 6,
              }}
            >
              <PtiloRankingGlyph
                name={
                  props.busy()
                    ? "pause"
                    : viewState().isEmptyIdle
                      ? "download"
                      : actionLabel() === "继续采集"
                        ? "play"
                        : "refresh"
                }
                size={16}
                color={() => theme().colors.onPrimary}
              />
              <Text
                style={{
                  fontSize: 12.5,
                  fontWeight: "700",
                  color: theme().colors.onPrimary,
                }}
              >
                {actionLabel()}
              </Text>
            </View>
          </Button>
        ) : null}

        {/* Optional Cancel / Stop Button when busy or resumable (reusing nsh-m3 IconButton) */}
        {viewState().showCancelAction && props.onCancel ? (
          <IconButton
            testID="ptilo-local-ranking-cancel-btn"
            variant="tonal"
            size="small"
            accessibilityLabel="停止采集"
            onPress={() => props.onCancel?.()}
          >
            <PtiloRankingGlyph name="close" size={16} color={errorColor} />
          </IconButton>
        ) : null}

        {/* More Menu Button (reusing nsh-m3 IconButton) */}
        <IconButton
          testID="ptilo-local-ranking-actions"
          variant="tonal"
          size="small"
          accessibilityLabel="更多榜单操作"
          onPress={() => props.onPressMore?.()}
        >
          <PtiloRankingGlyph name="more" size={18} color={onSurfaceVariant} />
        </IconButton>
      </View>

      {/* Inline Error Banner with Retry Callback (reusing nsh-m3 Button) */}
      {currentError() ? (
        <View
          testID="ptilo-local-ranking-error-banner"
          style={{
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: 12,
            borderCurve: "continuous",
            backgroundColor: surface(),
            borderWidth: 1,
            borderColor: errorColor(),
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            columnGap: 8,
          }}
        >
          <Text
            testID="ptilo-local-ranking-error-text"
            style={{
              flex: 1,
              minWidth: 0,
              fontSize: 11.5,
              fontWeight: "500",
              lineHeight: 15,
              color: errorColor(),
              textOverflow: "ellipsis",
            }}
          >
            {currentError()}
          </Text>
          {props.onRetry ? (
            <Button
              testID="ptilo-local-ranking-retry-btn"
              variant="tonal"
              size="extraSmall"
              label="重试"
              accessibilityLabel="重试加载本地榜单"
              onPress={() => props.onRetry?.()}
            />
          ) : null}
        </View>
      ) : null}

      {/* Status Detail Line (EdgeInsets.fromLTRB(6, 4, 6, 2)) */}
      {viewState().statusText && !currentError() ? (
        <View
          style={{
            paddingHorizontal: 6,
            paddingTop: 4,
            paddingBottom: 2,
          }}
        >
          <Text
            testID="ptilo-local-ranking-status"
            style={{
              fontSize: 11.5,
              fontWeight: "500",
              lineHeight: 15,
              letterSpacing: 0.5,
              color: props.busy() ? primary() : onSurfaceVariant(),
              textOverflow: "ellipsis",
            }}
          >
            {viewState().statusText}
          </Text>
        </View>
      ) : null}

      {/* Linear Progress Bar (strokeWidth: 3 matching M3EProgressIndicator.linear; hidden while retrying) */}
      {viewState().showProgressBar ? (
        <View
          testID="ptilo-local-ranking-progress-track"
          style={{
            marginTop: 4,
            height: 3,
            borderRadius: 999,
            backgroundColor: trackBg(),
            overflow: "hidden",
            flexDirection: "row",
          }}
        >
          <View
            style={{
              width: `${Math.round(progressValue() * 100)}%`,
              height: 3,
              borderRadius: 999,
              backgroundColor: primary(),
            }}
          />
        </View>
      ) : null}

      {/* Optional Pagination Footer (throttled load more & end-of-list hint) */}
      {showPagingFooter() && pagingMode() !== "hidden" ? (
        <View
          testID="ptilo-local-ranking-paging-footer"
          style={{
            alignItems: "center",
            paddingTop: 6,
            paddingBottom: 2,
          }}
        >
          {pagingMode() === "end" ? (
            <Text
              testID="ptilo-local-ranking-end-hint"
              style={{
                fontSize: 11.5,
                fontWeight: "500",
                lineHeight: 15,
                color: onSurfaceVariant(),
              }}
            >
              {formatPaginationEndLabel(props.totalCount, "件")}
            </Text>
          ) : (
            <Button
              testID="ptilo-local-ranking-load-more-btn"
              variant="tonal"
              size="extraSmall"
              label={pagingMode() === "loading_more" ? "加载中..." : "加载更多"}
              accessibilityLabel="加载更多本地榜单作品"
              disabled={pagingMode() === "loading_more"}
              onPress={handleLoadMorePress}
            />
          )}
        </View>
      ) : null}
    </View>
  );
}
