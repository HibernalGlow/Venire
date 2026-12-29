/**
 * Atomic 1:1 adapters for `_QuickReviewExpressiveHeader`, `_QuickReviewStartCard`,
 * and `PtiloQuickReviewControlDial`:
 * - `vendor/ptilo/flutter/lib/features/quick_review/ptilo_quick_review_chrome.dart`
 * - `vendor/ptilo/flutter/lib/features/quick_review/ptilo_quick_review_control_dial.dart`
 */

import { Text, View } from "nsh";
import { DownloadGlyph } from "../downloads/DownloadGlyph";
import {
  clampDownloadProgress,
  getDownloadScheme,
} from "../downloads/ptilo_download_models";
import {
  DEFAULT_QUICK_REVIEW_CONTROL_CONFIG,
  isQuickReviewDialActionAvailable,
  quickReviewDialActionLabel,
  resolveQuickReviewDialLayout,
  type PtiloQuickReviewControlConfig,
  type QuickReviewDialActionId,
  type QuickReviewDialVisibleSlot,
  type QuickReviewHeaderState,
  type QuickReviewStartCardState,
} from "./ptilo_quick_review_models";

export interface PtiloQuickReviewHeaderProps {
  readonly state: () => QuickReviewHeaderState;
  readonly isDark: () => boolean;
  readonly showBackButton?: boolean;
  readonly onBack?: () => void;
  readonly onOpenSettings?: () => void;
  readonly testID?: string;
}

/** 1:1 port of `_QuickReviewExpressiveHeader` (`ptilo_quick_review_chrome.dart` L3-229). */
export function PtiloQuickReviewHeaderAdapter(props: PtiloQuickReviewHeaderProps) {
  const scheme = () => getDownloadScheme(props.isDark());

  const progress = () => {
    const s = props.state();
    if (s.totalItemCount <= 0) return 0;
    return clampDownloadProgress(s.reviewedCount / s.totalItemCount);
  };

  const subtitle = () => {
    const s = props.state();
    if (s.sourceLabel && s.sourceLabel.trim().length > 0) return s.sourceLabel.trim();
    if (s.hasActiveBatch) {
      const parts: string[] = [];
      if (s.batchHistoryCount > 1 && s.batchIndex > 0) {
        parts.push(`第 ${s.batchIndex}/${s.batchHistoryCount} 批`);
      }
      if (s.preferenceSourceLabel) parts.push(s.preferenceSourceLabel);
      return parts.join(" · ") || s.mediaLabel;
    }
    return `${s.mediaLabel} · ${s.hasAccount ? s.preferenceSourceLabel : "浏览历史"}`;
  };

  return (
    <View
      testID={props.testID ?? "quick_review_header"}
      style={{
        paddingTop: 6,
        paddingBottom: 8,
        flexDirection: "column",
        rowGap: 6,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", columnGap: 10 }}>
        {props.showBackButton && props.onBack ? (
          <View
            testID="ptilo_top_bar_back_button"
            role="button"
            onPress={props.onBack}
            style={{
              width: 36,
              height: 36,
              borderRadius: 999,
              backgroundColor: scheme().secondaryContainer,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <DownloadGlyph name="close" size={16} color={() => scheme().onSecondaryContainer} />
          </View>
        ) : (
          <View
            style={{
              width: 36,
              height: 36,
              borderRadius: 12,
              backgroundColor: scheme().primaryContainer,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <DownloadGlyph name="layers" size={18} color={() => scheme().onPrimaryContainer} />
          </View>
        )}

        <View style={{ flex: 1, flexDirection: "column", rowGap: 2 }}>
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}>
            <Text style={{ fontSize: 16, lineHeight: 21, fontWeight: "900", color: scheme().onSurface }}>
              快速回顾
            </Text>
            {props.state().hasActiveBatch ? (
              <View
                testID="quick_review_count_badge"
                style={{
                  paddingHorizontal: 8,
                  paddingVertical: 2,
                  borderRadius: 999,
                  backgroundColor: scheme().secondaryContainer,
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onSecondaryContainer }}>
                  {`${props.state().reviewedCount}/${props.state().totalItemCount}`}
                </Text>
              </View>
            ) : null}
          </View>
          <Text style={{ fontSize: 11, lineHeight: 15, fontWeight: "600", color: scheme().onSurfaceVariant }}>
            {subtitle()}
          </Text>
        </View>

        {props.state().busy ? (
          <View
            testID="quick_review_busy_indicator"
            style={{
              paddingHorizontal: 8,
              paddingVertical: 3,
              borderRadius: 999,
              backgroundColor: scheme().tertiaryContainer,
            }}
          >
            <Text style={{ fontSize: 10, fontWeight: "700", color: scheme().onTertiaryContainer }}>
              加载中
            </Text>
          </View>
        ) : null}

        {props.onOpenSettings ? (
          <View
            testID="quick_review_settings"
            role="button"
            onPress={props.onOpenSettings}
            style={{
              width: 36,
              height: 36,
              borderRadius: 999,
              backgroundColor: scheme().surfaceContainerHigh,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <DownloadGlyph name="sliders" size={16} color={() => scheme().onSurface} />
          </View>
        ) : null}
      </View>

      {props.state().hasActiveBatch ? (
        <View
          testID="quick_review_progress_bar"
          style={{
            height: 4,
            borderRadius: 999,
            overflow: "hidden",
            backgroundColor: scheme().surfaceContainerHigh,
          }}
        >
          <View
            style={{
              height: 4,
              width: `${Math.round(progress() * 100)}%`,
              borderRadius: 999,
              backgroundColor: scheme().primary,
            }}
          />
        </View>
      ) : null}
    </View>
  );
}

export interface PtiloQuickReviewStartCardProps {
  readonly state: () => QuickReviewStartCardState;
  readonly isDark: () => boolean;
  readonly compact?: boolean;
  readonly onStart: () => void;
  readonly onPreviousBatch: () => void;
  readonly onSettings: () => void;
  readonly testID?: string;
}

/** 1:1 port of `_QuickReviewStartCard` (`ptilo_quick_review_chrome.dart` L231-530). */
export function PtiloQuickReviewStartCardAdapter(props: PtiloQuickReviewStartCardProps) {
  const scheme = () => getDownloadScheme(props.isDark());

  const limitLabel = () => {
    const size = props.state().batchSize;
    return size > 0 ? `每批最多 ${size} 项` : "不限数量";
  };

  const filterLabel = () => {
    const s = props.state();
    if (!s.filterRead) return "包含已读";
    return s.includePartialImages ? "过滤已读 · 保留未看完图组" : "过滤已读";
  };

  const sourceChipLabel = () => {
    const s = props.state();
    if (s.sourceLabel && s.sourceLabel.trim().length > 0) return s.sourceLabel.trim();
    return s.hasAccount ? s.preferenceSourceLabel : "浏览历史";
  };

  const hasError = () => {
    const err = props.state().error;
    return typeof err === "string" && err.trim().length > 0;
  };

  const metricPill = (label: string, value: () => string, testID: string) => (
    <View
      testID={testID}
      role="button"
      onPress={() => {
        if (props.state().enabled) props.onSettings();
      }}
      style={{
        flexDirection: "row",
        alignItems: "center",
        columnGap: 4,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 16,
        backgroundColor: scheme().surfaceContainer,
      }}
    >
      <Text style={{ fontSize: 11, fontWeight: "600", color: scheme().onSurfaceVariant }}>
        {`${label} · `}
      </Text>
      <Text style={{ fontSize: 12, fontWeight: "700", color: scheme().onSurface }}>
        {value()}
      </Text>
    </View>
  );

  return (
    <View
      testID={props.testID ?? "quick_review_start_card"}
      style={{
        padding: props.compact ? 18 : 24,
        borderRadius: 24,
        backgroundColor: scheme().surfaceContainerLow,
        borderWidth: 1,
        borderColor: scheme().outlineVariant,
        flexDirection: "column",
        rowGap: 14,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", columnGap: 12 }}>
        <View
          style={{
            width: 48,
            height: 48,
            borderRadius: 16,
            backgroundColor: scheme().primaryContainer,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <DownloadGlyph name="layers" size={22} color={() => scheme().onPrimaryContainer} />
        </View>
        <View style={{ flex: 1, flexDirection: "column", alignItems: "flex-start", rowGap: 4 }}>
          <View
            style={{
              paddingHorizontal: 10,
              paddingVertical: 3,
              borderRadius: 999,
              backgroundColor: scheme().secondaryContainer,
            }}
          >
            <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onSecondaryContainer }}>
              {sourceChipLabel()}
            </Text>
          </View>
          <Text style={{ fontSize: 18, lineHeight: 24, fontWeight: "900", color: scheme().onSurface }}>
            开始一次快速回顾
          </Text>
        </View>
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 8 }}>
        {metricPill("类型", () => props.state().mediaLabel, "qr-metric-media")}
        {metricPill("批次", limitLabel, "qr-metric-batch")}
        {metricPill("已读", filterLabel, "qr-metric-read")}
      </View>

      <Text style={{ fontSize: 12, lineHeight: 18, color: scheme().onSurfaceVariant }}>
        {props.state().sourceLabel
          ? "当前回顾跟随所在浏览来源，可在回顾设置中调整每批数量与已读过滤。"
          : "点击回顾设置可调整内容类型、来源与每批作品数量。"}
      </Text>

      {hasError() ? (
        <View
          testID="quick_review_error_banner"
          style={{
            flexDirection: "row",
            alignItems: "center",
            columnGap: 8,
            paddingHorizontal: 14,
            paddingVertical: 10,
            borderRadius: 12,
            backgroundColor: scheme().errorContainer,
          }}
        >
          <DownloadGlyph name="error" size={16} color={() => scheme().onErrorContainer} />
          <Text style={{ flex: 1, fontSize: 12, fontWeight: "600", color: scheme().onErrorContainer }}>
            {props.state().error!.trim()}
          </Text>
        </View>
      ) : null}

      {props.state().enabled ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 10, rowGap: 10 }}>
          <View
            testID="quick_review_start_btn"
            role="button"
            onPress={props.onStart}
            style={{
              flexDirection: "row",
              alignItems: "center",
              columnGap: 6,
              paddingHorizontal: 20,
              paddingVertical: 11,
              borderRadius: 999,
              backgroundColor: scheme().primary,
            }}
          >
            <DownloadGlyph
              name={() => (hasError() ? "retry" : "play")}
              size={16}
              color={() => scheme().onPrimary}
            />
            <Text style={{ fontSize: 13, fontWeight: "800", color: scheme().onPrimary }}>
              {hasError() ? "重试" : "开始回顾"}
            </Text>
          </View>

          <View
            testID="quick_review_open_settings_btn"
            role="button"
            onPress={props.onSettings}
            style={{
              flexDirection: "row",
              alignItems: "center",
              columnGap: 6,
              paddingHorizontal: 16,
              paddingVertical: 11,
              borderRadius: 999,
              backgroundColor: scheme().secondaryContainer,
            }}
          >
            <DownloadGlyph name="sliders" size={16} color={() => scheme().onSecondaryContainer} />
            <Text style={{ fontSize: 13, fontWeight: "700", color: scheme().onSecondaryContainer }}>
              回顾设置
            </Text>
          </View>

          {props.state().canGoPreviousBatch ? (
            <View
              testID="quick_review_prev_batch_btn"
              role="button"
              onPress={props.onPreviousBatch}
              style={{
                flexDirection: "row",
                alignItems: "center",
                columnGap: 6,
                paddingHorizontal: 16,
                paddingVertical: 11,
                borderRadius: 999,
                borderWidth: 1,
                borderColor: scheme().outlineVariant,
              }}
            >
              <DownloadGlyph name="history" size={16} color={() => scheme().onSurface} />
              <Text style={{ fontSize: 13, fontWeight: "700", color: scheme().onSurface }}>
                返回上一批
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

export interface PtiloQuickReviewControlDialProps {
  readonly config?: () => PtiloQuickReviewControlConfig | undefined;
  readonly isPhone: () => boolean;
  readonly enabled: () => boolean;
  readonly hasActiveBatch: () => boolean;
  readonly canGoPreviousBatch: () => boolean;
  readonly bubbleCount: () => number;
  readonly isDark: () => boolean;
  readonly onDispatchAction: (action: QuickReviewDialActionId) => void;
  readonly testID?: string;
}

const LEGACY_RADIAL_SLOT_NAMES: readonly string[] = [
  "horizontal",
  "diagonal",
  "up",
  "extra",
];

function dialAdapterTestSlotName(entry: QuickReviewDialVisibleSlot): string {
  if (entry.originalIndex < 0) return "tap";
  return LEGACY_RADIAL_SLOT_NAMES[entry.originalIndex] ?? `radial-${entry.originalIndex}`;
}

/** 1:1 behavioral port of `PtiloQuickReviewControlDial` (`ptilo_quick_review_control_dial.dart` L371-440). */
export function PtiloQuickReviewControlDialAdapter(props: PtiloQuickReviewControlDialProps) {
  const scheme = () => getDownloadScheme(props.isDark());
  const cfg = () => props.config?.() ?? DEFAULT_QUICK_REVIEW_CONTROL_CONFIG;
  const layout = () => resolveQuickReviewDialLayout(cfg(), props.isPhone());

  return (
    <View
      testID={props.testID ?? "quick_review_control_dial"}
      style={{
        padding: 10,
        borderRadius: 18,
        backgroundColor: scheme().surfaceContainer,
        borderWidth: 1,
        borderColor: scheme().outlineVariant,
        flexDirection: "column",
        rowGap: 6,
      }}
    >
      <Text style={{ fontSize: 10, fontWeight: "700", color: scheme().onSurfaceVariant }}>
        {layout().placement.startsWith("bar_")
          ? "底部操控栏"
          : layout().placement === "dial_bottom_left"
            ? "左侧悬浮轮盘"
            : "右侧悬浮轮盘"}
      </Text>
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          justifyContent: layout().justifyContent,
          columnGap: 6,
          rowGap: 6,
        }}
      >
        <Each of={layout().slots} key={(entry) => entry.slot}>
          {(entry) => {
            const available = () =>
              isQuickReviewDialActionAvailable(entry().action, {
                enabled: props.enabled(),
                hasActiveBatch: props.hasActiveBatch(),
                canGoPreviousBatch: props.canGoPreviousBatch(),
              });
            const fullLabel = () => quickReviewDialActionLabel(entry().action);
            const displayLabel = () =>
              layout().showIconOnly ? fullLabel().slice(0, 1) : fullLabel();
            const badge = () =>
              entry().action === "open_bubbles" && props.bubbleCount() > 0
                ? ` (${props.bubbleCount()})`
                : "";
            return (
              <View
                testID={`qr-dial-${dialAdapterTestSlotName(entry())}`}
                role="button"
                accessibilityLabel={`${fullLabel()}${available() ? "" : "（当前不可用）"}`}
                onPress={() => {
                  if (available()) props.onDispatchAction(entry().action);
                }}
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderRadius: 999,
                  backgroundColor: available()
                    ? scheme().secondaryContainer
                    : scheme().surfaceContainerHigh,
                  opacity: available() ? 1 : 0.42,
                }}
              >
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: "700",
                    color: available()
                      ? scheme().onSecondaryContainer
                      : scheme().onSurfaceVariant,
                  }}
                >
                  {`${displayLabel()}${badge()}`}
                </Text>
              </View>
            );
          }}
        </Each>
      </View>
    </View>
  );
}
