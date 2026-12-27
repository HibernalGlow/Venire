/**
 * Atomic 1:1 port of `PtiloSpotlightArticleCard`
 * (`ptilo_feed_tag_and_article_cards.dart` — Pixivision article card).
 *
 * - `248px` width, `20px` continuous radius filled surface card.
 * - `16:9` cover image with top-left category pill (`tertiaryContainer` @ 94%).
 * - `12/10/12/10` padding, 2-line bold title (`14px`), ISO publish date (`11px`).
 */

import { Image, Text, View, type ImageAsset } from "nsh";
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
  const cardBg = () => (props.isDark() ? "#232730" : "#ECEFF4");
  const onSurface = () => (props.isDark() ? "#F2F3F5" : "#181A1F");
  const onSurfaceVariant = () => (props.isDark() ? "#9A9EA6" : "#5B606B");
  const badgeBg = () =>
    props.isDark() ? "rgba(79, 55, 139, 0.94)" : "rgba(234, 221, 255, 0.94)";
  const badgeFg = () => (props.isDark() ? "#EADDFF" : "#21005D");

  const w = props.width ?? 248;
  const coverH = Math.round((w * 9) / 16);
  const dateOnly = props.article.publishDate.split("T")[0] ?? "";
  const liftY = () =>
    (props.hoverProgress?.() ?? 0) * PTILO_TAG_ARTICLE_MOTION.hoverLift.maxLiftPx;

  return (
    <View
      role="button"
      testID={props.testID ?? "ptilo-spotlight-article-card"}
      onPress={() => props.onPress?.()}
      style={{
        width: w,
        borderRadius: 20,
        borderCurve: "continuous",
        backgroundColor: cardBg(),
        overflow: "hidden",
        flexDirection: "column",
        cursor: "pointer",
        transform: [{ translateY: liftY() }],
      }}
    >
      {/* 16:9 Cover + Top-Left Category Badge */}
      <View
        style={{
          width: w,
          height: coverH,
          position: "relative",
          backgroundColor: props.isDark() ? "#1C1F26" : "#DFE3EB",
        }}
      >
        <Image
          src={props.article.thumbnail}
          style={{
            width: w,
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
              paddingHorizontal: 7,
              paddingVertical: 2.5,
              borderRadius: 8,
              backgroundColor: badgeBg(),
            }}
          >
            <Text
              style={{
                fontSize: 10.5,
                fontWeight: "700",
                lineHeight: 14,
                color: badgeFg(),
              }}
            >
              {props.article.categoryLabel}
            </Text>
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
        }}
      >
        <Text
          style={{
            fontSize: 14,
            fontWeight: "700",
            lineHeight: 20,
            color: onSurface(),
            numberOfLines: 2,
            textOverflow: "ellipsis",
          }}
        >
          {props.article.title}
        </Text>
        {dateOnly ? (
          <Text
            style={{
              marginTop: 4,
              fontSize: 11,
              fontWeight: "500",
              lineHeight: 16,
              color: onSurfaceVariant(),
            }}
          >
            {dateOnly}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
