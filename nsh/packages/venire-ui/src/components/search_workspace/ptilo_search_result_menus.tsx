/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/search/ptilo_search_result_menus.dart`.
 *
 * Pill-shaped menu triggers for search results and source switching.
 */

import { Text, View, type JSX } from "nsh";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloSearchMenuProps {
  readonly label: string;
  readonly tooltip?: string;
  readonly iconGlyph?: string;
  readonly compact?: boolean;
  readonly highlighted?: boolean;
  readonly onPress?: () => void;
  readonly testID?: string;
}

/** Pill trigger matching `buildSearchMenu`. */
export function Tree_buildSearchMenu(
  props: PtiloSearchMenuProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const fg = () =>
    props.highlighted
      ? theme().colors.onSecondaryContainer
      : theme().colors.onSurface;
  const bg = () =>
    props.highlighted
      ? theme().colors.secondaryContainer
      : theme().colors.surfaceContainer;

  return (
    <View
      testID={props.testID ?? "ptilo_search_menu"}
      role="button"
      accessibilityLabel={props.tooltip ? `${props.tooltip} · ${props.label}` : props.label}
      onPress={() => props.onPress?.()}
      style={{
        minHeight: props.compact ? 34 : 38,
        paddingHorizontal: props.compact ? 10 : 12,
        borderRadius: 999,
        backgroundColor: bg(),
        flexDirection: "row",
        alignItems: "center",
        columnGap: props.compact ? 4 : 6,
      }}
    >
      {!props.compact && props.iconGlyph ? (
        <Text style={{ fontSize: 15, color: fg() }}>{props.iconGlyph}</Text>
      ) : null}
      <Text
        style={{
          fontSize: props.compact ? 12 : 13,
          fontWeight: "600",
          color: fg(),
        }}
      >
        {props.label}
      </Text>
      <Text style={{ fontSize: 11, color: fg() }}>▾</Text>
    </View>
  );
}

export interface PtiloSearchSourceMenuProps {
  readonly activeSourceLabel: string;
  readonly compact?: boolean;
  readonly onPress?: () => void;
  readonly testID?: string;
}

/** Source selector dropdown pill matching `buildSearchSourceMenu`. */
export function Tree_buildSearchSourceMenu(
  props: PtiloSearchSourceMenuProps,
): JSX.Element {
  return (
    <Tree_buildSearchMenu
      testID={props.testID ?? "ptilo_source_selector_dropdown"}
      tooltip="切换图源"
      label={props.activeSourceLabel}
      iconGlyph="⊕"
      compact={props.compact}
      onPress={props.onPress}
    />
  );
}
