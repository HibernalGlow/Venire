/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/search/ptilo_site_collect_action.dart`.
 *
 * Shared site collection action button and status feedback banner.
 */

import { Text, View, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloSiteCollectStatusProps {
  readonly message: string;
  readonly visible?: boolean;
  readonly testID?: string;
}

/** Status feedback toast/banner matching `ptiloRunSiteCollectAction`. */
export function Tree_ptiloRunSiteCollectAction(
  props: PtiloSiteCollectStatusProps,
): JSX.Element | null {
  const theme = useVenireExpressiveTheme();
  if (props.visible === false || props.message.length === 0) return null;

  return (
    <View
      testID={props.testID ?? "ptilo_site_collect_snackbar"}
      style={{
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 12,
        backgroundColor: theme().colors.inverseSurface,
      }}
    >
      <Text
        style={{
          fontSize: 13,
          color: theme().colors.inverseOnSurface,
        }}
      >
        {props.message}
      </Text>
    </View>
  );
}

export interface PtiloSiteCollectActionProps {
  readonly label?: string;
  readonly disabled?: boolean;
  readonly collecting?: boolean;
  readonly onCollect?: () => void;
  readonly testID?: string;
}

/** Action button to collect current site results into a local pool. */
export function Tree_ptiloSiteCollectAction(
  props: PtiloSiteCollectActionProps,
): JSX.Element {
  return (
    <Button
      testID={props.testID ?? "ptilo_prisma_to_pool_btn"}
      variant="tonal"
      size="extraSmall"
      shape="round"
      disabled={Boolean(props.disabled || props.collecting)}
      accessibilityLabel={props.label ?? "采集到池"}
      onPress={() => props.onCollect?.()}
    >
      {props.collecting ? "采集中…" : (props.label ?? "采集")}
    </Button>
  );
}
