/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/search/ptilo_search_pixiv_toolbar.dart`.
 *
 * Compact Pixiv search result toolbar with ribbon pills for filters and sort,
 * mode tabs, active filter chips, result count, translate toggle, and layout switcher.
 */

import { Scroll, Text, View, type JSX } from "nsh";
import { Button, Icon, type IconSource } from "nsh-m3";
import { CLOSE, FILTER_ALT, KEYBOARD_ARROW_DOWN, SORT } from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloRibbonPillProps {
  readonly label: string;
  readonly tooltip?: string;
  readonly highlighted?: boolean;
  readonly showChevron?: boolean;
  readonly icon?: IconSource;
  readonly iconGlyph?: string;
  readonly onPress?: () => void;
  readonly testID?: string;
}

export interface PtiloPixivActiveChipItem {
  readonly id: string;
  readonly label: string;
  readonly onRemove?: () => void;
}

export interface PtiloPixivResultToolbarProps {
  readonly searchMode?: 0 | 1 | 2;
  readonly resultCount?: number;
  readonly compact?: boolean;
  readonly activeFilterCount?: number;
  readonly activeSortLabel?: string | null;
  readonly activeMediaLabel?: string | null;
  readonly activeSourceLabel?: string;
  readonly activeChips?: readonly PtiloPixivActiveChipItem[];
  readonly artistScopeBar?: JSX.Element;
  readonly showTranslateToggle?: boolean;
  readonly layoutLabel?: string;
  readonly moreMenu?: JSX.Element;
  readonly onSelectMode?: (mode: 0 | 1 | 2) => void;
  readonly onOpenFilter?: () => void;
  readonly onOpenSort?: () => void;
  readonly onOpenSourceMenu?: () => void;
  readonly onClearMedia?: () => void;
  readonly onToggleTranslate?: () => void;
  readonly onCycleLayout?: () => void;
  readonly testID?: string;
}

/** Pill trigger used for the Filters and Sort dropdown menus. */
export function Tree__PixivResultToolbar__ribbonPill(
  props: PtiloRibbonPillProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const bg = () =>
    props.highlighted
      ? theme().colors.primaryContainer
      : theme().colors.surfaceContainerHigh;
  const fg = () =>
    props.highlighted
      ? theme().colors.onPrimaryContainer
      : theme().colors.onSurfaceVariant;

  return (
    <View
      testID={props.testID ?? "ptilo_pixiv_ribbon_pill"}
      role="button"
      accessibilityLabel={props.tooltip ?? props.label}
      onPress={() => props.onPress?.()}
      style={{
        height: 32,
        paddingHorizontal: 11,
        borderRadius: 999,
        borderCurve: "continuous",
        backgroundColor: bg(),
        flexDirection: "row",
        alignItems: "center",
        columnGap: 5,
      }}
    >
      {props.icon ? (
        <Icon source={props.icon} size={14} color={fg()} />
      ) : props.iconGlyph ? (
        <Text style={{ fontSize: 13, color: fg() }}>{props.iconGlyph}</Text>
      ) : null}
      <Text
        style={{
          fontSize: 12,
          fontWeight: props.highlighted ? "700" : "600",
          color: fg(),
          numberOfLines: 1,
          textOverflow: "ellipsis",
        }}
      >
        {props.label}
      </Text>
      {props.showChevron ? (
        <Icon source={KEYBOARD_ARROW_DOWN} size={14} color={fg()} />
      ) : null}
    </View>
  );
}

/** Filter pill button displaying active filter count. */
export function Tree__PixivResultToolbar__filters(
  props: Pick<PtiloPixivResultToolbarProps, "activeFilterCount" | "onOpenFilter">,
): JSX.Element {
  const count = () => props.activeFilterCount ?? 0;
  const label = () => (count() > 0 ? `筛选 · ${count()}` : "筛选");

  return (
    <Tree__PixivResultToolbar__ribbonPill
      testID="ptilo_pixiv_filters"
      tooltip="筛选搜索结果"
      icon={FILTER_ALT}
      label={label()}
      highlighted={count() > 0}
      onPress={props.onOpenFilter}
    />
  );
}

/** Sort pill button displaying active sort rule label. */
export function Tree__PixivResultToolbar__sort(
  props: Pick<PtiloPixivResultToolbarProps, "activeSortLabel" | "onOpenSort">,
): JSX.Element {
  const active = () => Boolean(props.activeSortLabel && props.activeSortLabel.length > 0);
  const label = () => (active() ? String(props.activeSortLabel) : "排序");

  return (
    <Tree__PixivResultToolbar__ribbonPill
      testID="ptilo_pixiv_sort"
      tooltip={`排序方式 · ${label()}`}
      icon={SORT}
      label={label()}
      highlighted={active()}
      showChevron={true}
      onPress={props.onOpenSort}
    />
  );
}

/** Complete Pixiv result toolbar header strip. */
export function Tree__PixivResultToolbar_build(
  props: PtiloPixivResultToolbarProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const mode = () => props.searchMode ?? 0;
  const isWorks = () => mode() === 0;
  const chips = () => props.activeChips ?? [];
  const modes: readonly { readonly value: 0 | 1 | 2; readonly label: string }[] = [
    { value: 0, label: "作品" },
    { value: 1, label: "画师" },
    { value: 2, label: "小说" },
  ];

  return (
    <View
      testID={props.testID ?? "ptilo_search_compact_context_strip"}
      style={{ rowGap: 6 }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 8,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            columnGap: 4,
            flexGrow: 1,
            flexShrink: 1,
          }}
        >
          {modes.map((item) => (
              <Button
                variant={mode() === item.value ? "filled" : "tonal"}
                size="extraSmall"
                shape="round"
                onPress={() => props.onSelectMode?.(item.value)}
              >
                {item.label}
              </Button>
            ))}
        </View>

        <Tree__PixivResultToolbar__ribbonPill
          testID="ptilo_source_selector_dropdown"
          label={props.activeSourceLabel ?? "Pixiv"}
          showChevron={true}
          onPress={props.onOpenSourceMenu}
        />
      </View>

      {isWorks() && props.artistScopeBar ? props.artistScopeBar : null}

      {isWorks() ? (
        <Scroll horizontal={true}>
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}>
            <Tree__PixivResultToolbar__filters
              activeFilterCount={props.activeFilterCount}
              onOpenFilter={props.onOpenFilter}
            />
            <Tree__PixivResultToolbar__sort
              activeSortLabel={props.activeSortLabel}
              onOpenSort={props.onOpenSort}
            />

            {props.activeMediaLabel ? (
              <Button
                testID="ptilo_pixiv_active_media"
                variant="tonal"
                size="extraSmall"
                shape="round"
                trailingIcon={<Icon source={CLOSE} size={14} color={theme().colors.onSecondaryContainer} />}
                onPress={() => props.onClearMedia?.()}
              >
                {props.activeMediaLabel}
              </Button>
            ) : null}

            {chips().map((chip) => (
                <Button
                  variant="outlined"
                  size="extraSmall"
                  shape="round"
                  trailingIcon={chip.onRemove ? <Icon source={CLOSE} size={14} color={theme().colors.onSurfaceVariant} /> : undefined}
                  onPress={() => chip.onRemove?.()}
                >
                  {chip.label}
                </Button>
              ))}
          </View>
        </Scroll>
      ) : null}

      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          columnGap: 6,
        }}
      >
        <Text
          testID="ptilo_search_results_title"
          style={{
            flexGrow: 1,
            flexShrink: 1,
            fontSize: 12,
            fontWeight: "600",
            color: theme().colors.onSurfaceVariant,
            numberOfLines: 1,
            textOverflow: "ellipsis",
          }}
        >
          {`共 ${props.resultCount ?? 0} 条结果`}
        </Text>

        {props.showTranslateToggle !== false && props.onToggleTranslate ? (
          <Button
            variant="text"
            size="extraSmall"
            onPress={() => props.onToggleTranslate?.()}
          >
            翻译
          </Button>
        ) : null}

        {isWorks() && props.onCycleLayout ? (
          <Button
            variant="tonal"
            size="extraSmall"
            shape="round"
            onPress={() => props.onCycleLayout?.()}
          >
            {props.layoutLabel ?? "布局"}
          </Button>
        ) : null}

        {props.moreMenu ?? null}
      </View>
    </View>
  );
}
