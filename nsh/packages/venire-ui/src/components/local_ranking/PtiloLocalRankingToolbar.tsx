/**
 * Atomic 1:1 port of `PtiloLocalRankingToolbar`
 * (`ptilo_local_ranking_toolbar.dart`).
 *
 * Wide desktop row: keyword search field + sort dropdown + period dropdown +
 * filter button + optional reset button.
 */

import { Text, View } from "nsh";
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
  const primary = () => (props.isDark() ? "#A8C7FA" : "#1A73E8");
  const fieldBg = () => (props.isDark() ? "#1C1F26" : "#F1F3F6");
  const borderColor = () => (props.isDark() ? "#2E333D" : "#D6DAE3");
  const onSurface = () => (props.isDark() ? "#F2F3F5" : "#181A1F");
  const muted = () => (props.isDark() ? "#9A9EA6" : "#5B606B");
  const activeBg = () => (props.isDark() ? "#1E3A5F" : "#D3E3FD");
  const activeFg = () => (props.isDark() ? "#D3E3FD" : "#041E49");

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
            numberOfLines: 1,
            textOverflow: "ellipsis",
          }}
        >
          {props.keywordHint ?? "筛选标题、画师或标签…"}
        </Text>
      </View>

      {/* Sort Dropdown (height: 44, icon: 17, chevron: 16 matching ptilo_local_ranking_toolbar.dart) */}
      <View
        role="button"
        testID="ptilo-local-ranking-sort"
        onPress={() => props.onPressSort?.()}
        style={{
          height: 44,
          paddingHorizontal: 10,
          borderRadius: 999,
          flexDirection: "row",
          alignItems: "center",
          columnGap: 4,
          cursor: "pointer",
        }}
      >
        <PtiloRankingGlyph name="sort" size={17} color={primary} />
        <Text
          style={{
            fontSize: 12.5,
            fontWeight: "600",
            lineHeight: 16,
            color: primary(),
          }}
        >
          {props.sortLabel()}
        </Text>
        <PtiloRankingGlyph name="chevronDown" size={16} color={primary} />
      </View>

      {/* Period Dropdown (height: 44, icon: 17, chevron: 16 matching ptilo_local_ranking_toolbar.dart) */}
      <View
        role="button"
        testID="ptilo-local-ranking-period"
        onPress={() => props.onPressPeriod?.()}
        style={{
          height: 44,
          paddingHorizontal: 10,
          borderRadius: 999,
          flexDirection: "row",
          alignItems: "center",
          columnGap: 4,
          cursor: "pointer",
        }}
      >
        <PtiloRankingGlyph name="calendar" size={17} color={primary} />
        <Text
          style={{
            fontSize: 12.5,
            fontWeight: "600",
            lineHeight: 16,
            color: primary(),
          }}
        >
          {props.periodLabel()}
        </Text>
        <PtiloRankingGlyph name="chevronDown" size={16} color={primary} />
      </View>

      {/* Filter Button */}
      <View
        role="button"
        testID="ptilo-local-ranking-filter-btn"
        onPress={() => props.onPressFilter?.()}
        style={{
          height: 38,
          paddingHorizontal: 11,
          borderRadius: 999,
          backgroundColor: filterBadge > 0 ? activeBg() : fieldBg(),
          flexDirection: "row",
          alignItems: "center",
          columnGap: 5,
          cursor: "pointer",
        }}
      >
        <PtiloRankingGlyph
          name="filter"
          size={15}
          color={() => (filterBadge > 0 ? activeFg() : onSurface())}
        />
        <Text
          style={{
            fontSize: 12.5,
            fontWeight: "600",
            lineHeight: 16,
            color: filterBadge > 0 ? activeFg() : onSurface(),
          }}
        >
          {filterBadge > 0 ? `筛选 (${filterBadge})` : "筛选"}
        </Text>
      </View>

      {/* Optional Reset Button */}
      {props.showReset?.() ? (
        <View
          role="button"
          testID="ptilo-local-ranking-reset-btn"
          onPress={() => props.onPressReset?.()}
          style={{
            width: 36,
            height: 36,
            borderRadius: 999,
            backgroundColor: fieldBg(),
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
          }}
        >
          <PtiloRankingGlyph name="refresh" size={16} color={muted} />
        </View>
      ) : null}
    </View>
  );
}
