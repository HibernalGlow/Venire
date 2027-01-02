/**
 * Atomic 1:1 port of `PtiloShaftTrendingArtistCard` (`ptilo_shaft_rank_cards.dart`).
 */

import { Image, Text, View, type ImageAsset } from "nsh";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { PtiloShaftMetricPill } from "./PtiloShaftMetricPill";
import { PtiloShaftRankBadge } from "./PtiloShaftRankBadge";

export interface PtiloShaftTrendingArtistData {
  readonly rank: number;
  readonly name: string;
  readonly account: string;
  readonly followDeltaLabel: string;
  readonly avatar?: string | ImageAsset;
}

export interface PtiloShaftTrendingArtistCardProps {
  readonly item: PtiloShaftTrendingArtistData;
  readonly isDark: () => boolean;
  readonly onPress?: () => void;
  readonly testID?: string;
}

export function PtiloShaftTrendingArtistCard(
  props: PtiloShaftTrendingArtistCardProps,
) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;
  const cardBg = () => colors().surfaceContainerHigh;
  const borderColor = () => colors().outlineVariant;
  const onSurface = () => colors().onSurface;
  const muted = () => colors().onSurfaceVariant;
  const avatarBg = () => colors().primaryContainer;
  const avatarFg = () => colors().onPrimaryContainer;

  return (
    <View
      role="button"
      testID={props.testID}
      accessibilityLabel={props.item.name}
      onPress={() => props.onPress?.()}
      style={{
        paddingHorizontal: 14,
        paddingVertical: 12,
        borderRadius: 20,
        borderCurve: "continuous",
        backgroundColor: cardBg(),
        borderWidth: 1,
        borderColor: borderColor(),
        flexDirection: "row",
        alignItems: "center",
        columnGap: 12,
        cursor: "pointer",
      }}
    >
      <PtiloShaftRankBadge rank={props.item.rank} isDark={props.isDark} />

      <View
        style={{
          width: 44,
          height: 44,
          borderRadius: 999,
          overflow: "hidden",
          backgroundColor: avatarBg(),
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {props.item.avatar ? (
          <Image
            src={props.item.avatar}
            style={{ width: 44, height: 44, objectFit: "cover" }}
          />
        ) : (
          <Text
            style={{
              fontSize: 16,
              fontWeight: "800",
              color: avatarFg(),
            }}
          >
            {props.item.name.slice(0, 1)}
          </Text>
        )}
      </View>

      <View style={{ flex: 1, minWidth: 0, flexDirection: "column" }}>
        <Text
          style={{
            fontSize: 15,
            fontWeight: "800",
            lineHeight: 20,
            color: onSurface(),
            numberOfLines: 1,
            flexShrink: 1,
            minWidth: 0,
            textOverflow: "ellipsis",
          }}
        >
          {props.item.name}
        </Text>
        <Text
          style={{
            fontSize: 12,
            fontWeight: "400",
            lineHeight: 16,
            color: muted(),
            numberOfLines: 1,
            flexShrink: 1,
            minWidth: 0,
            textOverflow: "ellipsis",
          }}
        >
          {`@${props.item.account}`}
        </Text>
      </View>

      <PtiloShaftMetricPill
        label={props.item.followDeltaLabel}
        highlighted
        isDark={props.isDark}
      />
    </View>
  );
}
