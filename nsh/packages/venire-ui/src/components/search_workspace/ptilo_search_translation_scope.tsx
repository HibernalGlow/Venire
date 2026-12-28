/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/search/ptilo_search_translation_scope.dart`.
 *
 * Translation host wrapper and compact tag metadata icon badges (category mark
 * and translation origin badge).
 */

import { Text, View, type JSX } from "nsh";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloSearchTranslationHostProps {
  readonly enabled?: boolean;
  readonly children: JSX.Element;
  readonly testID?: string;
}

/** Provides search-level translation context around child search views. */
export function Tree__PtiloSearchTranslationHostState_build(
  props: PtiloSearchTranslationHostProps,
): JSX.Element {
  return (
    <View testID={props.testID ?? "ptilo_search_translation_host"}>
      {props.children}
    </View>
  );
}

export interface PtiloSearchTagMetaIconsProps {
  readonly categoryLabel?: string | null;
  readonly originLabel?: string | null;
  readonly showCategory?: boolean;
  readonly showOrigin?: boolean;
  readonly testID?: string;
}

/** Compact inline category mark and translation origin badge for search tag chips. */
export function Tree_PtiloSearchTagMetaIcons_build(
  props: PtiloSearchTagMetaIconsProps,
): JSX.Element | null {
  const theme = useVenireExpressiveTheme();
  const hasCategory = () =>
    Boolean(props.showCategory !== false && props.categoryLabel);
  const hasOrigin = () =>
    Boolean(props.showOrigin !== false && props.originLabel);

  if (!hasCategory() && !hasOrigin()) return null;

  return (
    <View
      testID={props.testID ?? "ptilo_search_tag_meta_icons"}
      style={{
        flexDirection: "row",
        alignItems: "center",
        columnGap: 4,
      }}
    >
      {hasCategory() ? (
        <View
          style={{
            paddingHorizontal: 5,
            paddingVertical: 1,
            borderRadius: 6,
            backgroundColor: theme().colors.tertiaryContainer,
          }}
        >
          <Text
            style={{
              fontSize: 10,
              fontWeight: "700",
              color: theme().colors.onTertiaryContainer,
            }}
          >
            {props.categoryLabel ?? ""}
          </Text>
        </View>
      ) : null}

      {hasOrigin() ? (
        <View
          style={{
            paddingHorizontal: 5,
            paddingVertical: 1,
            borderRadius: 6,
            backgroundColor: theme().colors.secondaryContainer,
          }}
        >
          <Text
            style={{
              fontSize: 10,
              fontWeight: "600",
              color: theme().colors.onSecondaryContainer,
            }}
          >
            {props.originLabel ?? ""}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
