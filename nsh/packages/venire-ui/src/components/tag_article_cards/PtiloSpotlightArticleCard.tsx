/**
 * Atomic 1:1 port of `PtiloSpotlightArticleCard`
 * (`ptilo_feed_tag_and_article_cards.dart` — Pixivision article card).
 *
 * - `248px` width, `20px` continuous radius filled surface card.
 * - `16:9` cover image with top-left category pill (`tertiaryContainer` @ 94%).
 * - `12/10/12/10` padding, 2-line bold title (`14px`), ISO publish date (`11px`).
 */

import { Image, Text, View, type ImageAsset } from "nsh";
import { Badge } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { VenireSuperellipseSurface } from "../expressive/VenireSuperellipse";
import { PTILO_TAG_ARTICLE_MOTION } from "./PtiloTagArticleMotion";

export interface PtiloSpotlightArticleData {
  readonly id: string;
  readonly title: string;
  readonly categoryLabel: string;
  readonly publishDate: string;
  readonly thumbnail: string | ImageAsset;
}

export interface PtiloSpotlightArticleCardProps {
  readonly article: PtiloSpotlightArticleData;
  readonly width?: number;
  readonly isDark: () => boolean;
  /** Controlled hover lift progress `[0..1]` for deterministic filmstrip capture. */
  readonly hoverProgress?: () => number;
  readonly onPress?: () => void;
  readonly testID?: string;
}

export function PtiloSpotlightArticleCard(
  props: PtiloSpotlightArticleCardProps,
) {
  const theme = useVenireExpressiveTheme();
  const cardBg = () => theme().colors.surfaceContainerHigh;
  const coverBg = () => theme().colors.surfaceContainerHighest;
  const onSurface = () => theme().colors.onSurface;
  const onSurfaceVariant = () => theme().colors.onSurfaceVariant;

  const w = props.width ?? 248;
  const coverH = Math.round((w * 9) / 16);
  const dateOnly = props.article.publishDate.split("T")[0] ?? "";
  const liftY = () =>
    (props.hoverProgress?.() ?? 0) * PTILO_TAG_ARTICLE_MOTION.hoverLift.maxLiftPx;

  return (
    <View
      role="button"
      testID={props.testID ?? "ptilo-spotlight-article-card"}
      accessibilityLabel={`${props.article.title}，${props.article.categoryLabel || "专题"}${dateOnly ? `，${dateOnly}` : ""}`}
      accessibilityState={{ selected: false }}
      onPress={() => props.onPress?.()}
      style={{
        width: w,
        maxWidth: "100%",
        flexShrink: 0,
        cursor: "pointer",
        transform: [{ translateY: liftY() }],
      }}
    >
      <VenireSuperellipseSurface
        radius={20}
        fillColor={cardBg()}
        style={{
          width: w,
          maxWidth: "100%",
          overflow: "hidden",
          flexDirection: "column",
        }}
      >
        {/* 16:9 Cover + Top-Left Category Badge */}
        <View
          style={{
            width: w,
            maxWidth: "100%",
            height: coverH,
            position: "relative",
            backgroundColor: coverBg(),
            overflow: "hidden",
          }}
        >
          <Image
            src={props.article.thumbnail}
            accessibilityLabel={props.article.title}
            style={{
              width: "100%",
              height: coverH,
              objectFit: "cover",
            }}
          />
          {props.article.categoryLabel ? (
            <View
              style={{
                position: "absolute",
                top: 8,
                left: 8,
                maxWidth: Math.max(0, w - 16),
                overflow: "hidden",
              }}
            >
              <Badge
                inline
                label={props.article.categoryLabel}
                containerColor={theme().colors.tertiaryContainer}
                contentColor={theme().colors.onTertiaryContainer}
                accessibilityLabel={`分类 ${props.article.categoryLabel}`}
              />
            </View>
          ) : null}
        </View>

        {/* Body Metadata */}
        <View
          style={{
            paddingTop: 10,
            paddingBottom: 10,
            paddingLeft: 12,
            paddingRight: 12,
            flexDirection: "column",
            minWidth: 0,
          }}
        >
          <Text
            class="line-clamp-2"
            style={{
              fontSize: 14,
              fontWeight: "700",
              lineHeight: 20,
              color: onSurface(),
              textOverflow: "ellipsis",
              flexShrink: 1,
              minWidth: 0,
            }}
          >
            {props.article.title}
          </Text>
          {dateOnly ? (
            <Text
              class="truncate"
              style={{
                marginTop: 4,
                fontSize: 11,
                fontWeight: "500",
                lineHeight: 16,
                color: onSurfaceVariant(),
                flexShrink: 1,
                minWidth: 0,
              }}
            >
              {dateOnly}
            </Text>
          ) : null}
        </View>
      </VenireSuperellipseSurface>
    </View>
  );
}
