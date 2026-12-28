/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/search/ptilo_search_type_controls.dart`.
 *
 * 6-mode search type switcher pill, smart suggestion capsule, and works/artist/novel
 * adaptive segmented tabs.
 */

import { Each, Scroll, Text, View, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { PTILO_SEARCH_TYPES, type PtiloSearchTypeId } from "./search_tokens";

export interface PtiloSearchTypeSwitcherProps {
  readonly selectedType: PtiloSearchTypeId;
  readonly iconOnlyWhenDefault?: boolean;
  readonly compact?: boolean;
  readonly onPress?: () => void;
  readonly onSelectType?: (type: PtiloSearchTypeId) => void;
  readonly testID?: string;
}

/** Pill trigger matching `PtiloSearchTypeSwitcher`. */
export function Tree_PtiloSearchTypeSwitcher_build(
  props: PtiloSearchTypeSwitcherProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const spec = () =>
    PTILO_SEARCH_TYPES.find((t) => t.id === props.selectedType) ??
    PTILO_SEARCH_TYPES[0];
  const hideLabel = () =>
    Boolean(props.iconOnlyWhenDefault) &&
    (props.selectedType === "smart" || props.selectedType === "keyword");

  return (
    <View
      testID={props.testID ?? "ptilo_search_type_switcher"}
      role="button"
      accessibilityLabel={`当前搜索模式: ${spec().title}，点击切换模式`}
      onPress={() => props.onPress?.()}
      style={{
        height: props.compact ? 28 : 32,
        paddingLeft: hideLabel() ? 7 : 8,
        paddingRight: hideLabel() ? 5 : 6,
        borderRadius: 999,
        backgroundColor: theme().colors.surfaceContainerHigh,
        flexDirection: "row",
        alignItems: "center",
        columnGap: hideLabel() ? 2 : 4,
      }}
    >
      <Text style={{ fontSize: props.compact ? 12 : 13, color: theme().colors.primary }}>
        ⌕
      </Text>
      {!hideLabel() ? (
        <Text
          style={{
            fontSize: 12,
            fontWeight: "600",
            color: theme().colors.onSurface,
          }}
        >
          {spec().shortLabel}
        </Text>
      ) : null}
      <Text style={{ fontSize: 10, color: theme().colors.onSurfaceVariant }}>▾</Text>
    </View>
  );
}

export interface PtiloSmartSuggestionCapsuleProps {
  readonly label: string;
  readonly onPress?: () => void;
  readonly testID?: string;
}

/** Capsule button matching `_SmartSuggestionCapsule`. */
export function Tree__SmartSuggestionCapsule_build(
  props: PtiloSmartSuggestionCapsuleProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      testID={props.testID ?? "ptilo_smart_suggestion_capsule"}
      role="button"
      accessibilityLabel={props.label}
      onPress={() => props.onPress?.()}
      style={{
        height: 32,
        paddingLeft: 10,
        paddingRight: 12,
        borderRadius: 999,
        backgroundColor: theme().colors.secondaryContainer,
        flexDirection: "row",
        alignItems: "center",
        columnGap: 6,
      }}
    >
      <Text style={{ fontSize: 13, color: theme().colors.onSecondaryContainer }}>✦</Text>
      <Text
        style={{
          fontSize: 12,
          fontWeight: "500",
          color: theme().colors.onSecondaryContainer,
        }}
      >
        {props.label}
      </Text>
    </View>
  );
}

export interface PtiloSearchModeTabsProps {
  readonly selectedMode: 0 | 1 | 2;
  readonly compact?: boolean;
  readonly onSelectMode: (mode: 0 | 1 | 2) => void;
  readonly testID?: string;
}

/** Segmented mode tabs (works / artist / novel) matching `PtiloSearchModeTabs`. */
export function Tree_PtiloSearchModeTabs_build(
  props: PtiloSearchModeTabsProps,
): JSX.Element {
  const options: readonly { readonly value: 0 | 1 | 2; readonly label: string }[] = [
    { value: 0, label: "作品" },
    { value: 1, label: "画师" },
    { value: 2, label: "小说" },
  ];

  return (
    <Scroll horizontal={true}>
      <View
        testID={props.testID ?? "ptilo_search_mode_tabs"}
        style={{
          flexDirection: "row",
          alignItems: "center",
          columnGap: props.compact ? 4 : 6,
        }}
      >
        <Each
          items={options}
          key={(opt) => `search_mode_tab_${opt.value}`}
        >
          {(opt) => (
            <Button
              variant={props.selectedMode === opt.value ? "filled" : "tonal"}
              size="extraSmall"
              shape="round"
              onPress={() => props.onSelectMode(opt.value)}
            >
              {opt.label}
            </Button>
          )}
        </Each>
      </View>
    </Scroll>
  );
}
