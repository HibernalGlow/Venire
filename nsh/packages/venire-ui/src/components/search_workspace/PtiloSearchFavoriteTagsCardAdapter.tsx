/**
 * Search favorite tags widget card adapter:
 * - `PtiloSearchFavoriteTagsCardAdapter` (`PtiloSearchFavoriteTagsWidgetCard`, `ptilo_search_board_widgets.dart:890-979`)
 *
 * Extracted from `PtiloSearchBoardAdapters.tsx` to stay under the 700-line submodule limit.
 */

import { Canvas, signal, Text, View } from "nsh";
import { detailHexAlpha, type VenireDetailScheme } from "../detail/detail_tokens";
import { VENIRE_DESKTOP_FEEL } from "../../tokens/venire_theme";
import { BoardGlyph } from "./PtiloSearchBoardGlyph";
import { PtiloSearchCategoryGroupedWrap } from "./PtiloSearchCategoryGroupedWrap.gen";
import { PtiloSearchHeaderTogglePill } from "./PtiloSearchHeaderTogglePill.gen";
import {
  ptiloGroupSearchItemsByCategory,
  ptiloHasCategorizedSearchGroups,
} from "./PtiloSearchHistoryAdapters";
import { drawSearchGlyph } from "./search_tokens";

export interface PtiloSearchFavoriteTagsCardAdapterProps {
  readonly testID?: string;
  readonly tags: () => readonly string[];
  readonly categoriesOf?: (tag: string) => readonly string[];
  readonly displayTermOf?: (tag: string) => string;
  readonly initialGroupByCategory?: boolean;
  readonly scheme: () => VenireDetailScheme;
  readonly onSearchTag: (tag: string) => void;
}

/**
 * 1:1 port of `PtiloSearchFavoriteTagsWidgetCard` (`ptilo_search_board_widgets.dart:890-979`).
 * Reuses generated `PtiloSearchHeaderTogglePill` and `PtiloSearchCategoryGroupedWrap`.
 */
export function PtiloSearchFavoriteTagsCardAdapter(
  props: PtiloSearchFavoriteTagsCardAdapterProps,
) {
  const groupByCategory = signal(props.initialGroupByCategory ?? true);

  const groups = () =>
    groupByCategory()
      ? ptiloGroupSearchItemsByCategory(props.tags(), (tag) =>
          props.categoriesOf ? props.categoriesOf(tag) : [],
        )
      : [];

  const renderGrouped = () =>
    groupByCategory() && ptiloHasCategorizedSearchGroups(groups());

  const renderTagPill = (tag: string) => (
    <View
      role="button"
      testID={`search_favorite_tag_pill_${tag}`}
      accessibilityLabel={props.displayTermOf ? props.displayTermOf(tag) : tag}
      onPress={() => props.onSearchTag(tag)}
      style={{
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 999,
        backgroundColor: detailHexAlpha(props.scheme().tertiaryContainer, 0.78),
        flexDirection: "row",
        alignItems: "center",
        columnGap: 5,
        cursor: "pointer",
      }}
      hoverStyle={{ opacity: 1 - VENIRE_DESKTOP_FEEL.hoverAlpha }}
    >
      <Canvas
        style={{ width: 13, height: 13 }}
        draw={(cx, sz) => {
          drawSearchGlyph(
            cx,
            "tag",
            sz.width * 0.5,
            sz.height * 0.5,
            13,
            props.scheme().onTertiaryContainer,
          );
        }}
      />
      <Text
        style={{
          fontFamily: "PingFang SC",
          fontSize: 12,
          lineHeight: 16,
          fontWeight: "500",
          color: props.scheme().onTertiaryContainer,
        }}
      >
        {props.displayTermOf ? props.displayTermOf(tag) : tag}
      </Text>
    </View>
  );

  return (
    <View
      testID={props.testID ?? "search_widget_search_favorite_tags"}
      style={{
        padding: 14,
        borderRadius: 20,
        backgroundColor: props.scheme().surfaceContainerLow,
        rowGap: 8,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 8,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
          <BoardGlyph kind="heart" size={16} color={() => props.scheme().tertiary} />
          <Text
            style={{
              fontFamily: "PingFang SC",
              fontSize: 14,
              lineHeight: 20,
              fontWeight: "700",
              color: props.scheme().onSurface,
            }}
          >
            {"收藏标签"}
          </Text>
          <If when={props.tags().length > 0}>
            <View
              testID="search_favorite_tags_badge"
              style={{
                paddingHorizontal: 7,
                paddingVertical: 2,
                borderRadius: 999,
                backgroundColor: props.scheme().tertiaryContainer,
              }}
            >
              <Text
                style={{
                  fontFamily: "PingFang SC",
                  fontSize: 11,
                  lineHeight: 14,
                  fontWeight: "700",
                  color: props.scheme().onTertiaryContainer,
                }}
              >
                {String(props.tags().length)}
              </Text>
            </View>
          </If>
        </View>

        <PtiloSearchHeaderTogglePill
          testID="search_favorite_category_toggle"
          scheme={props.scheme}
          icon="category_outlined"
          label={() => (groupByCategory() ? "分类中" : "按分类")}
          active={groupByCategory}
          onTap={() => groupByCategory.set(!groupByCategory())}
        />
      </View>

      <If when={props.tags().length === 0}>
        <Text
          testID="search_favorite_tags_empty"
          style={{
            fontFamily: "PingFang SC",
            fontSize: 12,
            lineHeight: 18,
            color: props.scheme().onSurfaceVariant,
          }}
        >
          {"可从作品标签的菜单选择「收藏此标签」，加入快捷搜索。"}
        </Text>
      </If>

      <If when={props.tags().length > 0 && renderGrouped()}>
        <PtiloSearchCategoryGroupedWrap
          testID="search_favorite_tags_grouped"
          groups={groups}
          scheme={props.scheme}
          itemKey={(tag, idx) => `${tag}:${idx}`}
          itemBuilder={(tag) => renderTagPill(tag)}
        />
      </If>

      <If when={props.tags().length > 0 && !renderGrouped()}>
        <View
          testID="search_favorite_tags_flat"
          style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 8 }}
        >
          <Each of={props.tags()} key={(tag) => tag}>
            {(tag) => renderTagPill(tag())}
          </Each>
        </View>
      </If>
    </View>
  );
}
