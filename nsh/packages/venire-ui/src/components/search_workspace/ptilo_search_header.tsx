/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/search/ptilo_search_header.dart`.
 *
 * Compact search header combining title/back action, search bar slot,
 * source/scope pills, and trailing action slot.
 */

import { Text, View, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloSearchHeaderProps {
  readonly title?: string;
  readonly subtitle?: string | null;
  readonly compact?: boolean;
  readonly showBack?: boolean;
  readonly onBack?: () => void;
  readonly searchBar?: JSX.Element;
  readonly scopeStrip?: JSX.Element;
  readonly trailingActions?: JSX.Element;
  readonly testID?: string;
}

/** Shared search workspace header layout matching `_SearchHeader._buildSearchHeader`. */
export function Tree__SearchHeader__buildSearchHeader(
  props: PtiloSearchHeaderProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const compact = () => Boolean(props.compact);

  return (
    <View
      testID={props.testID ?? "ptilo_search_header"}
      style={{
        rowGap: compact() ? 6 : 10,
        paddingHorizontal: compact() ? 10 : 16,
        paddingVertical: compact() ? 8 : 12,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderBottomWidth: 1,
        borderBottomColor: theme().colors.outlineVariant,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 10,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8, flexShrink: 1 }}>
          {props.showBack && props.onBack ? (
            <Button
              variant="text"
              size="extraSmall"
              shape="round"
              accessibilityLabel="返回"
              onPress={() => props.onBack?.()}
            >
              ‹
            </Button>
          ) : null}

          <View style={{ flexShrink: 1 }}>
            <Text
              style={{
                fontSize: compact() ? 15 : 18,
                fontWeight: "700",
                color: theme().colors.onSurface,
              }}
            >
              {props.title ?? "搜索"}
            </Text>
            {props.subtitle ? (
              <Text
                style={{
                  fontSize: 12,
                  color: theme().colors.onSurfaceVariant,
                }}
              >
                {props.subtitle}
              </Text>
            ) : null}
          </View>
        </View>

        {props.trailingActions ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            {props.trailingActions}
          </View>
        ) : null}
      </View>

      {props.searchBar ?? null}
      {props.scopeStrip ?? null}
    </View>
  );
}
