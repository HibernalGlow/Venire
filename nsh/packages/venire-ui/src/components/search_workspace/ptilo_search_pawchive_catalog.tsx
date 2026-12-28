/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/search/ptilo_search_pawchive_catalog.dart`.
 *
 * Pawchive creator catalog list header and favorite toggle action button.
 */

import { Text, View, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloCreatorFavoritesToggleProps {
  readonly creatorId: string;
  readonly creatorName: string;
  readonly isFavorite: boolean;
  readonly disabled?: boolean;
  readonly onToggle: (creatorId: string) => void;
  readonly testID?: string;
}

export interface PtiloSearchPawchiveCatalogProps {
  readonly title?: string;
  readonly subtitle?: string | null;
  readonly loading?: boolean;
  readonly errorMessage?: string | null;
  readonly onRefresh?: () => void;
  readonly children?: JSX.Element;
  readonly testID?: string;
}

/** Favorite toggle button matching `_PtiloCreatorFavorites._toggle`. */
export function Tree__PtiloCreatorFavorites_toggle(
  props: PtiloCreatorFavoritesToggleProps,
): JSX.Element {
  return (
    <Button
      testID={props.testID ?? `ptilo_creator_fav_${props.creatorId}`}
      variant={props.isFavorite ? "filled" : "outlined"}
      size="extraSmall"
      shape="round"
      disabled={Boolean(props.disabled)}
      accessibilityLabel={
        props.isFavorite
          ? `取消收藏创作者 ${props.creatorName}`
          : `收藏创作者 ${props.creatorName}`
      }
      onPress={() => props.onToggle(props.creatorId)}
    >
      {props.isFavorite ? "★ 已收藏" : "☆ 收藏"}
    </Button>
  );
}

/** Container view matching `_PtiloSearchPawchiveCatalogState.build`. */
export function Tree__PtiloSearchPawchiveCatalogState_build(
  props: PtiloSearchPawchiveCatalogProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      testID={props.testID ?? "ptilo_search_pawchive_catalog"}
      style={{
        rowGap: 10,
        padding: 12,
        borderRadius: 18,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <View style={{ flexShrink: 1 }}>
          <Text style={{ fontSize: 15, fontWeight: "700", color: theme().colors.onSurface }}>
            {props.title ?? "Pawchive 创作者目录"}
          </Text>
          {props.subtitle ? (
            <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
              {props.subtitle}
            </Text>
          ) : null}
        </View>

        {props.onRefresh ? (
          <Button
            variant="tonal"
            size="extraSmall"
            shape="round"
            disabled={Boolean(props.loading)}
            accessibilityLabel="刷新创作者目录"
            onPress={() => props.onRefresh?.()}
          >
            {props.loading ? "加载中…" : "刷新"}
          </Button>
        ) : null}
      </View>

      {props.errorMessage ? (
        <Text style={{ fontSize: 12, color: theme().colors.error }}>
          {props.errorMessage}
        </Text>
      ) : null}

      {props.children ?? null}
    </View>
  );
}
