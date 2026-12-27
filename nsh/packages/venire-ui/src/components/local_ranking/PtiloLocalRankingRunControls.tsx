/**
 * Atomic 1:1 port of `PtiloLocalRankingRunControls`
 * (`ptilo_local_ranking_run_controls.dart`).
 *
 * - Top row: Preset selector strip (`presetName` + `total` count) + Site pill +
 *   Primary filled action button (`暂停` / `继续` / `刷新` / `开始采集`) + More menu button.
 * - Status line: `正在扫描 · 已扫描 4 页 · 新增 128 件 · 更新 16 件`.
 * - Linear progress indicator (`3px` height, rounded caps).
 */

import { Text, View } from "nsh";
import { PtiloRankingGlyph } from "./PtiloLocalRankingGlyph";
import { PTILO_LOCAL_RANKING_MOTION } from "./PtiloLocalRankingMotion";

export interface PtiloLocalRankingRunControlsProps {
  readonly presetName: string;
  readonly totalCount: number;
  readonly siteLabel?: string;
  readonly busy: () => boolean;
  readonly statusText?: () => string;
  /** Controlled linear progress `[0..1]` for deterministic filmstrip testing. */
  readonly progress?: () => number;
  readonly onToggleRun?: () => void;
  readonly onPressMore?: () => void;
  readonly isDark: () => boolean;
  readonly testID?: string;
}

export function PtiloLocalRankingRunControls(
  props: PtiloLocalRankingRunControlsProps,
) {
  const primary = () => (props.isDark() ? "#A8C7FA" : "#1A73E8");
  const onPrimary = () => (props.isDark() ? "#062E6F" : "#FFFFFF");
  const surface = () => (props.isDark() ? "#1C1F26" : "#F1F3F6");
  const onSurface = () => (props.isDark() ? "#F2F3F5" : "#181A1F");
  const onSurfaceVariant = () => (props.isDark() ? "#9A9EA6" : "#5B606B");
  const trackBg = () => (props.isDark() ? "#252932" : "#DCE3EE");
  const borderColor = () => (props.isDark() ? "#2E333D" : "#D6DAE3");

  const actionLabel = () =>
    props.busy() ? "暂停" : props.totalCount > 0 ? "刷新" : "开始采集";
  const actionIcon = () =>
    props.busy() ? "pause" : props.totalCount > 0 ? "refresh" : "download";
  const progressValue = () => Math.max(0.02, Math.min(1, props.progress?.() ?? 0.5));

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
                numberOfLines: 1,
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

        {/* Optional Site Picker Pill */}
        {props.siteLabel ? (
          <View
            role="button"
            testID="ptilo-local-ranking-site-pill"
            style={{
              height: 40,
              paddingHorizontal: 12,
              borderRadius: 999,
              backgroundColor: surface(),
              borderWidth: 1,
              borderColor: borderColor(),
              flexDirection: "row",
              alignItems: "center",
              columnGap: 4,
            }}
          >
            <Text
              style={{
                fontSize: 12.5,
                fontWeight: "600",
                lineHeight: 16,
                color: onSurface(),
              }}
            >
              {props.siteLabel}
            </Text>
            <PtiloRankingGlyph
              name="chevronDown"
              size={14}
              color={onSurfaceVariant}
            />
          </View>
        ) : null}

        {/* Primary Collect / Pause / Refresh Button */}
        <View
          role="button"
          testID="ptilo-local-ranking-primary-btn"
          onPress={() => props.onToggleRun?.()}
          style={{
            height: 40,
            paddingHorizontal: 14,
            borderRadius: 999,
            backgroundColor: primary(),
            flexDirection: "row",
            alignItems: "center",
            columnGap: 6,
            cursor: "pointer",
            transitionProperty: "background-color",
            transitionTimingFunction: PTILO_LOCAL_RANKING_MOTION.fastSpatial.curve,
          }}
        >
          <PtiloRankingGlyph name={actionIcon()} size={16} color={onPrimary} />
          <Text
            style={{
              fontSize: 13,
              fontWeight: "700",
              lineHeight: 16.5,
              color: onPrimary(),
            }}
          >
            {actionLabel()}
          </Text>
        </View>

        {/* More Menu Button (VenireMoreMenuButton size: 44) */}
        <View
          role="button"
          testID="ptilo-local-ranking-actions"
          onPress={() => props.onPressMore?.()}
          style={{
            width: 44,
            height: 44,
            borderRadius: 999,
            backgroundColor: surface(),
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
          }}
        >
          <PtiloRankingGlyph name="more" size={18} color={onSurfaceVariant} />
        </View>
      </View>

      {/* Status Detail Line (EdgeInsets.fromLTRB(6, 4, 6, 2)) */}
      {props.statusText?.() ? (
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
              numberOfLines: 1,
              textOverflow: "ellipsis",
            }}
          >
            {props.statusText()}
          </Text>
        </View>
      ) : null}

      {/* Linear Progress Bar (strokeWidth: 3 matching M3EProgressIndicator.linear) */}
      {props.busy() ? (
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
    </View>
  );
}
