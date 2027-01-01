/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/search/ptilo_collection_filter_bar.dart`.
 *
 * Unified collection filter trigger, quick sort preset menu, and active filter
 * chips strip using `nsh-m3` controls and `useVenireExpressiveTheme()` tokens.
 */

import { Text, View, signal, type JSX } from "nsh";
import { Button, Divider, Icon } from "nsh-m3";
import {
  CHECK,
  CLOSE,
  KEYBOARD_ARROW_DOWN,
  RESTART_ALT,
  SORT,
  TUNE,
} from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloSortRuleSpec {
  readonly field: string;
  readonly descending: boolean;
  readonly shortLabel: string;
}

export interface PtiloQuickSortPreset {
  readonly id: string;
  readonly label: string;
  readonly rules: readonly PtiloSortRuleSpec[];
}

export interface PtiloActiveFilterChipItem {
  readonly dimKey: string;
  readonly label: string;
}

export const PTILO_DEFAULT_QUICK_SORT_PRESETS: readonly PtiloQuickSortPreset[] = [
  { id: "default", label: "默认顺序", rules: [] },
  {
    id: "bookmarks_desc",
    label: "收藏数（高→低）",
    rules: [{ field: "bookmarks", descending: true, shortLabel: "收藏↓" }],
  },
  {
    id: "bookmarks_asc",
    label: "收藏数（低→高）",
    rules: [{ field: "bookmarks", descending: false, shortLabel: "收藏↑" }],
  },
  {
    id: "published_desc",
    label: "最新发布",
    rules: [{ field: "published", descending: true, shortLabel: "最新↓" }],
  },
  {
    id: "published_asc",
    label: "最早发布",
    rules: [{ field: "published", descending: false, shortLabel: "最早↑" }],
  },
  {
    id: "views_desc",
    label: "浏览量（高→低）",
    rules: [{ field: "views", descending: true, shortLabel: "浏览↓" }],
  },
  {
    id: "rate_desc",
    label: "收藏率（高→低）",
    rules: [{ field: "rate", descending: true, shortLabel: "收藏率↓" }],
  },
  {
    id: "pages_desc",
    label: "页数（多→少）",
    rules: [{ field: "pages", descending: true, shortLabel: "页数↓" }],
  },
  {
    id: "title_asc",
    label: "标题（A→Z）",
    rules: [{ field: "title", descending: false, shortLabel: "标题↑" }],
  },
];

export interface PtiloCollectionQuickSortButtonProps {
  readonly scopeKey: string;
  readonly activeRules: readonly PtiloSortRuleSpec[];
  readonly presets?: readonly PtiloQuickSortPreset[];
  readonly compact?: boolean;
  readonly onApplySort: (rules: readonly PtiloSortRuleSpec[]) => void;
  readonly onOpenAdvancedSort?: () => void;
  readonly testID?: string;
}

export interface PtiloCollectionFilterButtonProps {
  readonly scopeKey: string;
  readonly activeCount: number;
  readonly activeRules?: readonly PtiloSortRuleSpec[];
  readonly presets?: readonly PtiloQuickSortPreset[];
  readonly label?: string;
  readonly compact?: boolean;
  readonly showQuickSort?: boolean;
  readonly onOpenFilterSheet: () => void;
  readonly onApplySort?: (rules: readonly PtiloSortRuleSpec[]) => void;
  readonly testID?: string;
}

export interface PtiloCollectionActiveFilterChipsProps {
  readonly scopeKey: string;
  readonly chips: readonly PtiloActiveFilterChipItem[];
  readonly filteredCount?: number;
  readonly totalCount?: number;
  readonly showReset?: boolean;
  readonly inlineRow?: boolean;
  readonly resetLabel?: string;
  readonly onRemoveChip: (dimKey: string) => void;
  readonly onReset?: () => void;
  readonly testID?: string;
}

function sameSortRules(
  a: readonly PtiloSortRuleSpec[],
  b: readonly PtiloSortRuleSpec[],
): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i].field !== b[i].field || a[i].descending !== b[i].descending) {
      return false;
    }
  }
  return true;
}

/** Quick sort button with expandable preset picker panel. */
export function Tree_PtiloCollectionFilterButton__buildQuickSortButton(
  props: PtiloCollectionQuickSortButtonProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const [menuOpen, setMenuOpen] = signal(false);
  const presets = () => props.presets ?? PTILO_DEFAULT_QUICK_SORT_PRESETS;
  const hasSort = () => props.activeRules.length > 0;
  const sortLabel = () =>
    hasSort() ? props.activeRules.map((r) => r.shortLabel).join(" › ") : "排序";

  return (
    <View
      testID={props.testID ?? `ptilo_collection_sort_wrap_${props.scopeKey}`}
      style={{ alignItems: "flex-start", rowGap: 6 }}
    >
      <Button
        variant={hasSort() ? "tonal" : "outlined"}
        size={props.compact ? "extraSmall" : "small"}
        shape="round"
        leadingIcon={<Icon source={SORT} size={16} />}
        trailingIcon={
          props.compact && !hasSort() ? undefined : (
            <Icon source={KEYBOARD_ARROW_DOWN} size={16} />
          )
        }
        accessibilityLabel={hasSort() ? `排序：${sortLabel()}` : "排序方式"}
        onPress={() => setMenuOpen(!menuOpen())}
      >
        {sortLabel()}
      </Button>

      {menuOpen() ? (
        <View
          testID={`ptilo_collection_sort_menu_${props.scopeKey}`}
          style={{
            padding: 10,
            borderRadius: 16,
            backgroundColor: theme().colors.surfaceContainerHigh,
            borderWidth: 1,
            borderColor: theme().colors.outlineVariant,
            rowGap: 4,
            minWidth: 196,
          }}
        >
          {presets().map((preset) => {
            const checked = () => sameSortRules(props.activeRules, preset.rules);
            return (
              <Button
                variant={checked() ? "tonal" : "text"}
                size="extraSmall"
                shape="round"
                leadingIcon={checked() ? <Icon source={CHECK} size={16} /> : undefined}
                accessibilityLabel={preset.label}
                onPress={() => {
                  props.onApplySort(preset.rules);
                  setMenuOpen(false);
                }}
              >
                {preset.label}
              </Button>
            );
          })}

          {props.onOpenAdvancedSort ? (
            <View style={{ rowGap: 4 }}>
              <Divider />
              <Button
                variant="text"
                size="extraSmall"
                leadingIcon={<Icon source={TUNE} size={16} />}
                accessibilityLabel="多条件优先级排序"
                onPress={() => {
                  setMenuOpen(false);
                  props.onOpenAdvancedSort?.();
                }}
              >
                多条件优先级排序…
              </Button>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

/** Collection filter trigger button optionally paired with the quick sort button. */
export function Tree_PtiloCollectionFilterButton_build(
  props: PtiloCollectionFilterButtonProps,
): JSX.Element {
  const activeCount = () => Math.max(0, Math.floor(props.activeCount));
  const label = () => props.label ?? "筛选";
  const buttonText = () => (activeCount() > 0 ? `${label()} (${activeCount()})` : label());
  const showQuickSort = () => props.showQuickSort !== false;

  const trigger = (
    <Button
      testID={props.testID ?? `ptilo_collection_filter_btn_${props.scopeKey}`}
      variant={activeCount() > 0 ? "filled" : "tonal"}
      size={props.compact ? "extraSmall" : "small"}
      shape="round"
      leadingIcon={<Icon source={TUNE} size={16} />}
      accessibilityLabel={buttonText()}
      onPress={props.onOpenFilterSheet}
    >
      {buttonText()}
    </Button>
  );

  if (!showQuickSort()) {
    return trigger;
  }

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 6,
      }}
    >
      {trigger}
      <Tree_PtiloCollectionFilterButton__buildQuickSortButton
        scopeKey={props.scopeKey}
        activeRules={props.activeRules ?? []}
        presets={props.presets}
        compact={props.compact}
        onApplySort={(rules) => props.onApplySort?.(rules)}
        onOpenAdvancedSort={props.onOpenFilterSheet}
      />
    </View>
  );
}

/** Displays active filter dimension chips with individual clear and reset actions. */
export function Tree_PtiloCollectionActiveFilterChips_build(
  props: PtiloCollectionActiveFilterChipsProps,
): JSX.Element | null {
  const theme = useVenireExpressiveTheme();
  if (props.chips.length === 0) return null;

  return (
    <View
      testID={props.testID ?? `ptilo_collection_active_chips_${props.scopeKey}`}
      style={{
        flexDirection: "row",
        flexWrap: props.inlineRow ? "nowrap" : "wrap",
        alignItems: "center",
        gap: 6,
      }}
    >
      {props.filteredCount != null && props.totalCount != null ? (
        <View
          style={{
            paddingHorizontal: 8,
            paddingVertical: 3,
            borderRadius: 999,
            backgroundColor: theme().colors.secondaryContainer,
          }}
        >
          <Text
            style={{
              fontSize: 11,
              lineHeight: 14,
              fontWeight: "700",
              color: theme().colors.onSecondaryContainer,
            }}
          >
            {`${props.filteredCount} / ${props.totalCount}`}
          </Text>
        </View>
      ) : null}

      {props.chips.map((chip) => (
        <View
          role="button"
          testID={`ptilo_collection_chip_${props.scopeKey}_${chip.dimKey}`}
          accessibilityLabel={`移除筛选：${chip.label}`}
          onPress={() => props.onRemoveChip(chip.dimKey)}
          style={{
            flexDirection: "row",
            alignItems: "center",
            columnGap: 5,
            paddingHorizontal: 10,
            paddingVertical: 4,
            borderRadius: 999,
            backgroundColor: theme().colors.primaryContainer,
          }}
        >
          <Text
            style={{
              fontSize: 12,
              lineHeight: 16,
              fontWeight: "600",
              color: theme().colors.onPrimaryContainer,
              numberOfLines: 1,
              textOverflow: "ellipsis",
            }}
          >
            {chip.label}
          </Text>
          <Icon
            source={CLOSE}
            size={14}
            color={theme().colors.onPrimaryContainer}
          />
        </View>
      ))}

      {props.showReset !== false && props.onReset ? (
        <Button
          variant="outlined"
          size="extraSmall"
          shape="round"
          leadingIcon={<Icon source={RESTART_ALT} size={16} />}
          accessibilityLabel={props.resetLabel ?? "重置筛选"}
          onPress={() => props.onReset?.()}
        >
          {props.resetLabel ?? "重置"}
        </Button>
      ) : null}
    </View>
  );
}
