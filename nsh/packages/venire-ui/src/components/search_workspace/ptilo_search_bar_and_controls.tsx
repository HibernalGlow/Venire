/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/search/ptilo_search_bar_and_controls.dart`.
 *
 * Interactive search bar with highlighted suggestion overlay, history/tag chips,
 * clear/submit controls, and leading/trailing action slots.
 */

import { Each, Text, TextInput, View, type JSX } from "nsh";
import { Button, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloSearchSuggestionItem {
  readonly id: string;
  readonly text: string;
  readonly subtitle?: string | null;
  readonly kind?: "tag" | "history" | "artist" | "preset";
}

export interface PtiloSearchHighlightedTextProps {
  readonly text: string;
  readonly query: string;
  readonly testID?: string;
}

export interface PtiloSearchDropdownOverlayProps {
  readonly open: boolean;
  readonly query: string;
  readonly suggestions: readonly PtiloSearchSuggestionItem[];
  readonly onSelectSuggestion: (item: PtiloSearchSuggestionItem) => void;
  readonly onClearHistory?: () => void;
  readonly testID?: string;
}

export interface PtiloSearchBarProps {
  readonly value: string;
  readonly placeholder?: string;
  readonly suggestions?: readonly PtiloSearchSuggestionItem[];
  readonly dropdownOpen?: boolean;
  readonly disabled?: boolean;
  readonly leading?: JSX.Element;
  readonly trailing?: JSX.Element;
  readonly onChangeValue: (next: string) => void;
  readonly onSubmit: (query: string) => void;
  readonly onClear?: () => void;
  readonly onSelectSuggestion?: (item: PtiloSearchSuggestionItem) => void;
  readonly onOpenFilter?: () => void;
  readonly testID?: string;
}

/** Displays suggestion text with query match emphasis. */
export function Tree__PtiloSearchBarState__buildHighlightedText(
  props: PtiloSearchHighlightedTextProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const q = () => props.query.trim().toLowerCase();
  const hasMatch = () => q().length > 0 && props.text.toLowerCase().includes(q());

  return (
    <Text
      testID={props.testID ?? "ptilo_search_highlighted_text"}
      style={{
        fontSize: 13,
        fontWeight: hasMatch() ? "700" : "500",
        color: hasMatch() ? theme().colors.primary : theme().colors.onSurface,
      }}
    >
      {props.text}
    </Text>
  );
}

/** Dropdown overlay showing matching search suggestions and history entries. */
export function Tree__PtiloSearchBarState__buildDropdownOverlay(
  props: PtiloSearchDropdownOverlayProps,
): JSX.Element | null {
  const theme = useVenireExpressiveTheme();
  if (!props.open || props.suggestions.length === 0) return null;

  return (
    <View
      testID={props.testID ?? "ptilo_search_dropdown_overlay"}
      style={{
        padding: 10,
        borderRadius: 18,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 4,
      }}
    >
      <Each
        items={props.suggestions}
        key={(item, idx) => `sugg_${item.id}_${idx}`}
      >
        {(item) => (
          <View
            role="button"
            accessibilityLabel={item.text}
            onPress={() => props.onSelectSuggestion(item)}
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingHorizontal: 10,
              paddingVertical: 8,
              borderRadius: 12,
              backgroundColor: theme().colors.surfaceContainerLow,
              columnGap: 8,
            }}
          >
            <Tree__PtiloSearchBarState__buildHighlightedText
              text={item.text}
              query={props.query}
            />
            {item.subtitle ? (
              <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant }}>
                {item.subtitle}
              </Text>
            ) : null}
          </View>
        )}
      </Each>

      {props.onClearHistory ? (
        <View style={{ rowGap: 4 }}>
          <Divider />
          <View style={{ alignItems: "flex-end" }}>
            <Button
              variant="text"
              size="extraSmall"
              accessibilityLabel="清空搜索历史"
              onPress={() => props.onClearHistory?.()}
            >
              清空历史
            </Button>
          </View>
        </View>
      ) : null}
    </View>
  );
}

/** Inner content row of the search bar. */
export function Tree__PtiloSearchBarState__buildContents(
  props: PtiloSearchBarProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      style={{
        minHeight: 44,
        paddingHorizontal: 12,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        backgroundColor: theme().colors.surfaceContainerLow,
        flexDirection: "row",
        alignItems: "center",
        columnGap: 8,
      }}
    >
      {props.leading ?? (
        <Text style={{ fontSize: 14, color: theme().colors.onSurfaceVariant }}>⌕</Text>
      )}

      <TextInput
        value={props.value}
        placeholder={props.placeholder ?? "搜索作品、标签或画师"}
        accessibilityLabel="搜索关键词"
        onChange={props.onChangeValue}
        onSubmit={() => props.onSubmit(props.value)}
        style={{
          flexGrow: 1,
          flexShrink: 1,
          height: 36,
          fontSize: 14,
          color: theme().colors.onSurface,
        }}
      />

      {props.value.length > 0 ? (
        <Button
          variant="text"
          size="extraSmall"
          shape="round"
          accessibilityLabel="清空搜索词"
          onPress={() => {
            props.onChangeValue("");
            props.onClear?.();
          }}
        >
          ×
        </Button>
      ) : null}

      {props.onOpenFilter ? (
        <Button
          variant="tonal"
          size="extraSmall"
          shape="round"
          accessibilityLabel="打开筛选"
          onPress={() => props.onOpenFilter?.()}
        >
          筛选
        </Button>
      ) : null}

      <Button
        variant="filled"
        size="extraSmall"
        shape="round"
        disabled={Boolean(props.disabled)}
        accessibilityLabel="执行搜索"
        onPress={() => props.onSubmit(props.value)}
      >
        搜索
      </Button>

      {props.trailing ?? null}
    </View>
  );
}

/** Complete search bar with optional suggestion dropdown overlay. */
export function Tree__PtiloSearchBarState_build(
  props: PtiloSearchBarProps,
): JSX.Element {
  return (
    <View
      testID={props.testID ?? "ptilo_search_bar"}
      style={{ rowGap: 6 }}
    >
      <Tree__PtiloSearchBarState__buildContents {...props} />
      <Tree__PtiloSearchBarState__buildDropdownOverlay
        open={Boolean(props.dropdownOpen)}
        query={props.value}
        suggestions={props.suggestions ?? []}
        onSelectSuggestion={(item) => props.onSelectSuggestion?.(item)}
      />
    </View>
  );
}
