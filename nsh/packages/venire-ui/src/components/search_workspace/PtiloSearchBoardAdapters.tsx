/**
 * Independent Lane D Wave 2 adapters for search board widgets:
 * - `PtiloActiveFilterChipsBar` (`ptilo_search_board_widgets.dart:183-246`)
 * - `PtiloSearchBarWidgetCardAdapter` (`ptilo_search_board_widgets.dart:84-180`)
 * - Re-exports split submodules (all original export names & signatures preserved):
 *   - `PtiloSearchPresetChip` / `PtiloSearchPresetCardAdapter` (`./PtiloSearchPresetAdapters`)
 *   - `PtiloSearchFavoriteTagsCardAdapter` (`./PtiloSearchFavoriteTagsCardAdapter`)
 *
 * Reuses generated `.gen.tsx` components directly without editing them.
 */

import { Canvas, Text, View } from "nsh";
import { detailHexAlpha, type VenireDetailScheme } from "../detail/detail_tokens";
import { PtiloSearchBar, type PtiloSearchBarProps } from "./PtiloSearchBar";
import { PtiloSearchModeTabs } from "./PtiloSearchControlsAdapters";
import type { PtiloSearchModeIndex } from "./PtiloSearchSmartRouter";
import { drawSearchGlyph } from "./search_tokens";

export interface PtiloActiveFilterChipItem {
  readonly dimKey: string;
  readonly label: string;
}

export interface PtiloActiveFilterChipsBarProps {
  readonly testID?: string;
  readonly items: () => readonly PtiloActiveFilterChipItem[];
  readonly scheme: () => VenireDetailScheme;
  readonly onOpenFilter: () => void;
  readonly onClearDimension: (dimKey: string) => void;
  readonly inlineRow?: boolean;
}

/** 1:1 port of `PtiloActiveFilterChipsBar` (`ptilo_search_board_widgets.dart:183-246`). */
export function PtiloActiveFilterChipsBar(props: PtiloActiveFilterChipsBarProps) {
  return (
    <If when={props.items().length > 0}>
      <View
        testID={props.testID ?? "ptilo_active_filter_chips_bar"}
        style={{
          flexDirection: "row",
          flexWrap: props.inlineRow ? "nowrap" : "wrap",
          alignItems: "center",
          columnGap: 6,
          rowGap: 6,
        }}
      >
        <Each of={props.items()} key={(it) => it.dimKey}>
          {(item) => (
            <View
              testID={`ptilo_active_filter_chip_${item().dimKey}`}
              style={{
                minHeight: props.inlineRow ? 32 : 30,
                paddingLeft: 10,
                paddingRight: 8,
                paddingVertical: 4,
                borderRadius: 999,
                backgroundColor: props.scheme().tertiaryContainer,
                flexDirection: "row",
                alignItems: "center",
                columnGap: 6,
              }}
            >
              <View
                role="button"
                testID={`ptilo_active_filter_open_${item().dimKey}`}
                accessibilityLabel={item().label}
                onPress={props.onOpenFilter}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  columnGap: 5,
                  cursor: "pointer",
                }}
              >
                <Canvas
                  style={{ width: 14, height: 14 }}
                  draw={(cx, sz) => {
                    drawSearchGlyph(
                      cx,
                      "tune",
                      sz.width * 0.5,
                      sz.height * 0.5,
                      14,
                      props.scheme().onTertiaryContainer,
                    );
                  }}
                />
                <Text
                  style={{
                    fontFamily: "PingFang SC",
                    fontSize: 12,
                    lineHeight: 16,
                    fontWeight: "600",
                    color: props.scheme().onTertiaryContainer,
                  }}
                >
                  {item().label}
                </Text>
              </View>
              <View
                role="button"
                testID={`ptilo_active_filter_clear_${item().dimKey}`}
                accessibilityLabel={`清除筛选 ${item().label}`}
                onPress={() => props.onClearDimension(item().dimKey)}
                style={{ alignItems: "center", justifyContent: "center", cursor: "pointer" }}
              >
                <Canvas
                  style={{ width: 14, height: 14 }}
                  draw={(cx, sz) => {
                    drawSearchGlyph(
                      cx,
                      "close",
                      sz.width * 0.5,
                      sz.height * 0.5,
                      14,
                      props.scheme().onTertiaryContainer,
                    );
                  }}
                />
              </View>
            </View>
          )}
        </Each>
      </View>
    </If>
  );
}

export interface PtiloSearchBarWidgetCardAdapterProps {
  readonly testID?: string;
  readonly scheme: () => VenireDetailScheme;
  readonly isCompact?: () => boolean;
  readonly searchBarProps: PtiloSearchBarProps;
  readonly searchMode: () => PtiloSearchModeIndex;
  readonly onSearchModeChange: (mode: PtiloSearchModeIndex) => void;
  readonly activeFilterChips: () => readonly PtiloActiveFilterChipItem[];
  readonly onOpenFilter: () => void;
  readonly onClearFilterDimension: (dimKey: string) => void;
}

/** 1:1 port of `PtiloSearchBarWidgetCard` (`ptilo_search_board_widgets.dart:84-180`). */
export function PtiloSearchBarWidgetCardAdapter(
  props: PtiloSearchBarWidgetCardAdapterProps,
) {
  const compact = () => (props.isCompact ? props.isCompact() : false);
  const showFilters = () =>
    props.searchMode() === 0 && props.activeFilterChips().length > 0;

  return (
    <View
      testID={props.testID ?? "search_widget_search_bar"}
      style={{
        padding: 14,
        borderRadius: 24,
        backgroundColor: props.scheme().primaryContainer,
        rowGap: 10,
      }}
    >
      <View style={{ flexDirection: "column" }}>
        <Text
          style={{
            fontFamily: "PingFang SC",
            fontSize: 14,
            lineHeight: 20,
            fontWeight: "700",
            color: props.scheme().onPrimaryContainer,
          }}
        >
          {"搜索与筛选"}
        </Text>
        <If when={!compact()}>
          <Text
            style={{
              fontFamily: "PingFang SC",
              fontSize: 11,
              lineHeight: 16,
              color: detailHexAlpha(props.scheme().onPrimaryContainer, 0.78),
            }}
          >
            {"关键词、分类与筛选条件"}
          </Text>
        </If>
      </View>

      <PtiloSearchBar {...props.searchBarProps} />

      <PtiloSearchModeTabs
        selectedMode={props.searchMode}
        onSelectMode={props.onSearchModeChange}
        scheme={props.scheme}
        compact={compact()}
      />

      <If when={showFilters()}>
        <PtiloActiveFilterChipsBar
          items={props.activeFilterChips}
          scheme={props.scheme}
          onOpenFilter={props.onOpenFilter}
          onClearDimension={props.onClearFilterDimension}
        />
      </If>
    </View>
  );
}

export {
  PtiloSearchPresetCardAdapter,
  PtiloSearchPresetChip,
  type PtiloSearchPresetCardAdapterProps,
  type PtiloSearchPresetChipProps,
  type PtiloSearchPresetItem,
} from "./PtiloSearchPresetAdapters";

export {
  PtiloSearchFavoriteTagsCardAdapter,
  type PtiloSearchFavoriteTagsCardAdapterProps,
} from "./PtiloSearchFavoriteTagsCardAdapter";
