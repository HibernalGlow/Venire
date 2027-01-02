/**
 * Atomic 1:1 port of `PtiloLocalRankingToolbar`
 * (`ptilo_local_ranking_toolbar.dart`).
 *
 * Reuses `nsh-m3@0.3.3` `ButtonGroup`/`ButtonGroupItem` (connected sort & period
 * selectors) and `Chip` (filter badge pill), reading semantic colors from
 * `VenireExpressiveThemeProvider`.
 */

import { Text, View } from "nsh";
import { Chip, IconButton } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { PtiloRankingGlyph } from "./PtiloLocalRankingGlyph";

export interface PtiloLocalRankingToolbarProps {
  readonly keywordHint?: string;
  readonly sortLabel: () => string;
  readonly periodLabel: () => string;
  readonly filterCount?: number;
  readonly showReset?: () => boolean;
  readonly onPressSort?: () => void;
  readonly onPressPeriod?: () => void;
  readonly onPressFilter?: () => void;
  readonly onPressReset?: () => void;
  readonly isDark: () => boolean;
  readonly testID?: string;
}

export function PtiloLocalRankingToolbar(
  props: PtiloLocalRankingToolbarProps,
) {
  const theme = useVenireExpressiveTheme();
  const fieldBg = () => theme().colors.surfaceContainer;
  const borderColor = () => theme().colors.outlineVariant;
  const muted = () => theme().colors.onSurfaceVariant;
  const primary = () => theme().colors.primary;

  const filterBadge = props.filterCount ?? 0;

  return (
    <View
      testID={props.testID ?? "ptilo-local-ranking-toolbar"}
      style={{
        flexDirection: "row",
        alignItems: "center",
        columnGap: 8,
      }}
    >
      {/* Keyword Search Field */}
      <View
        style={{
          flex: 1,
          minWidth: 0,
          height: 38,
          paddingHorizontal: 12,
          borderRadius: 999,
          backgroundColor: fieldBg(),
          borderWidth: 1,
          borderColor: borderColor(),
          flexDirection: "row",
          alignItems: "center",
          columnGap: 6,
        }}
      >
        <PtiloRankingGlyph name="search" size={16} color={muted} />
        <Text
          style={{
            fontSize: 12.5,
            fontWeight: "400",
            lineHeight: 16,
            letterSpacing: 0.5,
            color: muted(),
            textOverflow: "ellipsis",
          }}
        >
          {props.keywordHint ?? "筛选标题、画师或标签…"}
        </Text>
      </View>

      {/* Options Row matching Dart SizedBox(width: (maxWidth * 0.58).clamp(340, 450)) */}
      <View
        style={{
          width: 340,
          flexShrink: 0,
          flexDirection: "row",
          alignItems: "center",
          columnGap: 4,
        }}
      >
        {/* Inline Sort & Period Dropdown Triggers matching Dart menuLabel (height: 44, icon 17, chevronDown 16, Expanded centered) */}
        <View
          role="button"
          testID="ptilo-local-ranking-sort"
          accessibilityLabel={`切换排序，当前 ${props.sortLabel()}`}
          onPress={() => props.onPressSort?.()}
          style={{
            flex: 1,
            minWidth: 0,
            height: 44,
            paddingHorizontal: 4,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            columnGap: 4,
          }}
        >
          <PtiloRankingGlyph name="sort" size={17} color={primary} />
          <Text
            style={{
              fontSize: 13,
              fontWeight: "500",
              color: primary(),
              textOverflow: "ellipsis",
            }}
          >
            {props.sortLabel()}
          </Text>
          <PtiloRankingGlyph name="chevronDown" size={16} color={primary} />
        </View>

        <View
          role="button"
          testID="ptilo-local-ranking-period"
          accessibilityLabel={`切换周期，当前 ${props.periodLabel()}`}
          onPress={() => props.onPressPeriod?.()}
          style={{
            flex: 1,
            minWidth: 0,
            height: 44,
            paddingHorizontal: 4,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            columnGap: 4,
          }}
        >
          <PtiloRankingGlyph name="calendar" size={17} color={primary} />
          <Text
            style={{
              fontSize: 13,
              fontWeight: "500",
              color: primary(),
              textOverflow: "ellipsis",
            }}
          >
            {props.periodLabel()}
          </Text>
          <PtiloRankingGlyph name="chevronDown" size={16} color={primary} />
        </View>

        {/* Filter Pill (reusing nsh-m3 filter Chip) */}
        <Chip
          testID="ptilo-local-ranking-filter-btn"
          variant="filter"
          selected={filterBadge > 0}
          label={filterBadge > 0 ? `筛选 (${filterBadge})` : "筛选"}
          accessibilityLabel={filterBadge > 0 ? `筛选条件，已启用 ${filterBadge} 项` : "打开筛选条件"}
          onPress={() => props.onPressFilter?.()}
        />

        {/* Optional One-Click Reset Button (reusing nsh-m3 IconButton, refresh glyph 18px matching Dart) */}
        {props.showReset?.() || filterBadge > 0 ? (
          <IconButton
            testID="ptilo-local-ranking-reset-btn"
            variant="tonal"
            size="small"
            accessibilityLabel={
              filterBadge > 0
                ? `已启用 ${filterBadge} 项筛选，点击重置筛选`
                : "重置筛选"
            }
            onPress={() => props.onPressReset?.()}
          >
            <PtiloRankingGlyph name="refresh" size={18} color={muted} />
          </IconButton>
        ) : null}
      </View>
    </View>
  );
}
