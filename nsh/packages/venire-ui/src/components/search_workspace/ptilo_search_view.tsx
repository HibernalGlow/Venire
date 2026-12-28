/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/search/ptilo_search_view.dart`.
 *
 * Top-level search workspace view combining translation host, source scope strip,
 * search bar, active query tray chips, result toolbar, widget super board, and
 * load-more footer control.
 */

import { Each, Scroll, Text, View, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { Tree_PtiloSearchTagMetaIcons_build } from "./ptilo_search_translation_scope";
import { Tree__PtiloSearchTranslationHostState_build } from "./ptilo_search_translation_scope";

export interface PtiloSearchTrayChipItem {
  readonly id: string;
  readonly label: string;
  readonly categoryLabel?: string | null;
  readonly originLabel?: string | null;
  readonly onRemove?: () => void;
}

export interface PtiloSearchViewProps {
  readonly showBackButton?: boolean;
  readonly trayChips?: readonly PtiloSearchTrayChipItem[];
  readonly hasMoreResults?: boolean;
  readonly loadingMore?: boolean;
  readonly headerSlot?: JSX.Element;
  readonly sourceScopeStripSlot?: JSX.Element;
  readonly searchBarSlot?: JSX.Element;
  readonly resultToolbarSlot?: JSX.Element;
  readonly topPromptBannerSlot?: JSX.Element;
  readonly localTabSlot?: JSX.Element;
  readonly superBoardSlot?: JSX.Element;
  readonly resultsSlot?: JSX.Element;
  readonly scopeSheetSlot?: JSX.Element;
  readonly onBack?: () => void;
  readonly onLoadMore?: () => void;
  readonly testID?: string;
}

/** Search bar wrapper slot matching `_PtiloSearchViewState._buildContent.buildSearchBarWidget`. */
export function Tree__PtiloSearchViewState__buildContent_buildSearchBarWidget(
  props: Pick<PtiloSearchViewProps, "searchBarSlot">,
): JSX.Element {
  return <View>{props.searchBarSlot ?? null}</View>;
}

/** Main scrollable search view layout matching `_PtiloSearchViewState._buildContent`. */
export function Tree__PtiloSearchViewState__buildContent(
  props: PtiloSearchViewProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const chips = () => props.trayChips ?? [];

  return (
    <Scroll>
      <View
        testID={props.testID ?? "ptilo_search_view"}
        style={{
          paddingHorizontal: 16,
          paddingTop: 10,
          paddingBottom: 28,
          rowGap: 10,
        }}
      >
        {props.headerSlot ?? null}

        {props.sourceScopeStripSlot ?? null}

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            columnGap: 8,
          }}
        >
          {props.showBackButton && props.onBack ? (
            <Button
              variant="tonal"
              size="extraSmall"
              shape="round"
              accessibilityLabel="返回"
              onPress={() => props.onBack?.()}
            >
              ‹
            </Button>
          ) : null}
          <View style={{ flexGrow: 1, flexShrink: 1 }}>
            <Tree__PtiloSearchViewState__buildContent_buildSearchBarWidget
              searchBarSlot={props.searchBarSlot}
            />
          </View>
        </View>

        {chips().length > 0 ? (
          <Scroll horizontal={true}>
            <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}>
              <Each
                items={chips()}
                key={(chip, idx) => `tray_chip_${chip.id}_${idx}`}
              >
                {(chip) => (
                  <View
                    role="button"
                    onPress={() => chip.onRemove?.()}
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 5,
                      borderRadius: 999,
                      backgroundColor: theme().colors.secondaryContainer,
                      flexDirection: "row",
                      alignItems: "center",
                      columnGap: 5,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: "600",
                        color: theme().colors.onSecondaryContainer,
                      }}
                    >
                      {chip.label}
                    </Text>
                    <Tree_PtiloSearchTagMetaIcons_build
                      categoryLabel={chip.categoryLabel}
                      originLabel={chip.originLabel}
                    />
                    {chip.onRemove ? (
                      <Text
                        style={{
                          fontSize: 11,
                          color: theme().colors.onSecondaryContainer,
                        }}
                      >
                        ×
                      </Text>
                    ) : null}
                  </View>
                )}
              </Each>
            </View>
          </Scroll>
        ) : null}

        {props.resultToolbarSlot ?? null}
        {props.topPromptBannerSlot ?? null}
        {props.localTabSlot ?? null}
        {props.superBoardSlot ?? null}
        {props.resultsSlot ?? null}
        {props.scopeSheetSlot ?? null}

        {props.hasMoreResults && props.onLoadMore ? (
          <View style={{ paddingTop: 6, alignItems: "center" }}>
            <Button
              variant="tonal"
              size="small"
              shape="round"
              disabled={Boolean(props.loadingMore)}
              onPress={() => props.onLoadMore?.()}
            >
              {props.loadingMore ? "加载中…" : "加载更多搜索结果"}
            </Button>
          </View>
        ) : null}
      </View>
    </Scroll>
  );
}

/** Translation-host-wrapped content entry matching `_PtiloSearchViewState.build.content`. */
export function Tree__PtiloSearchViewState_build_content(
  props: PtiloSearchViewProps,
): JSX.Element {
  return (
    <Tree__PtiloSearchTranslationHostState_build>
      <Tree__PtiloSearchViewState__buildContent {...props} />
    </Tree__PtiloSearchTranslationHostState_build>
  );
}

/** Top-level search view entry matching `_PtiloSearchViewState.build`. */
export function Tree__PtiloSearchViewState_build(
  props: PtiloSearchViewProps,
): JSX.Element {
  return <Tree__PtiloSearchViewState_build_content {...props} />;
}
