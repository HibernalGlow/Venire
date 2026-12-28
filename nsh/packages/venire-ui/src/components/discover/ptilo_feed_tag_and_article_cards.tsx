/**
 * Real NSH TSX port of `ptilo_feed_tag_and_article_cards.dart`.
 * Includes `PtiloHotTagClusterCard` (single cover or 2–3 tile collage) and
 * `PtiloSpotlightArticleCard` (16:9 spotlight article card).
 */

import { Image, Text, View } from "nsh";
import { Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloHotTagTileProps {
  readonly url: string;
  readonly radius: number;
  readonly fallbackBg: string;
  readonly alt?: string;
}

export function Tree_PtiloHotTagClusterCard_build_buildTile(
  props: PtiloHotTagTileProps,
) {
  return (
    <View
      style={{
        flex: 1,
        height: "100%",
        borderRadius: props.radius,
        borderCurve: "continuous",
        overflow: "hidden",
        backgroundColor: props.fallbackBg,
      }}
    >
      {props.url ? (
        <Image
          source={props.url}
          accessibilityLabel={props.alt ?? "热门标签封面"}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      ) : null}
    </View>
  );
}

export interface PtiloHotTagClusterCardProps {
  readonly zh: string;
  readonly jp: string;
  readonly accentColor?: string;
  readonly previewUrl?: string;
  readonly previewUrls?: readonly string[];
  readonly onPress?: () => void;
  readonly testID?: string;
}

export function Tree_PtiloHotTagClusterCard_build(
  props: PtiloHotTagClusterCardProps,
) {
  const theme = useVenireExpressiveTheme();
  const fallbackBg = () => props.accentColor ?? theme().colors.primaryContainer;
  const resolvedUrls = [
    ...(props.previewUrl?.trim() ? [props.previewUrl.trim()] : []),
    ...(props.previewUrls ?? [])
      .map((u) => u.trim())
      .filter((u) => u.length > 0 && u !== props.previewUrl?.trim()),
  ].slice(0, 3);

  return (
    <View
      role="button"
      testID={props.testID ?? `hot-tag-card-${props.jp}`}
      accessibilityLabel={`探索热门标签 ${props.zh}`}
      onPress={() => props.onPress?.()}
      style={{ flexDirection: "column", flex: 1, minWidth: 0, rowGap: 6 }}
    >
      <View style={{ flex: 1, minHeight: 84, flexDirection: "row", columnGap: 4 }}>
        {resolvedUrls.length >= 2 ? (
          resolvedUrls.map((url, idx) => (
            <View
              key={`${idx}-${url}`}
              style={{ flex: idx === 0 ? 2 : 1, height: "100%" }}
            >
              <Tree_PtiloHotTagClusterCard_build_buildTile
                url={url}
                radius={idx === 0 ? 14 : 12}
                fallbackBg={fallbackBg()}
                alt={props.zh}
              />
            </View>
          ))
        ) : (
          <Tree_PtiloHotTagClusterCard_build_buildTile
            url={resolvedUrls[0] ?? ""}
            radius={14}
            fallbackBg={fallbackBg()}
            alt={props.zh}
          />
        )}
      </View>
      <View style={{ flexDirection: "column", rowGap: 1 }}>
        <Text
          style={{
            fontSize: 12,
            fontWeight: "700",
            color: theme().colors.onSurface,
            textOverflow: "ellipsis",
          }}
        >
          {props.zh}
        </Text>
        <Text
          style={{
            fontSize: 10,
            color: theme().colors.onSurfaceVariant,
            textOverflow: "ellipsis",
          }}
        >
          {props.jp}
        </Text>
      </View>
    </View>
  );
}

export interface PtiloSpotlightArticle {
  readonly id?: string;
  readonly title: string;
  readonly thumbnailUrl: string;
  readonly category?: string;
  readonly subcategoryLabel?: string;
  readonly publishDate?: string;
}

export interface PtiloSpotlightArticleCardProps {
  readonly article: PtiloSpotlightArticle;
  readonly onPress?: () => void;
  readonly width?: number;
  readonly testID?: string;
}

export function Tree_PtiloSpotlightArticleCard_build(
  props: PtiloSpotlightArticleCardProps,
) {
  const theme = useVenireExpressiveTheme();
  const categoryText =
    props.article.subcategoryLabel?.trim() || props.article.category?.trim() || "";
  const dateText = props.article.publishDate?.split("T")[0] ?? "";

  return (
    <Card
      variant="filled"
      testID={props.testID ?? `spotlight-article-${props.article.id ?? props.article.title}`}
      accessibilityLabel={`打开特辑 ${props.article.title}`}
      onPress={() => props.onPress?.()}
      style={{
        width: props.width ?? 248,
        borderRadius: 20,
        borderCurve: "continuous",
        overflow: "hidden",
        backgroundColor: theme().colors.surfaceContainerHigh,
        padding: 0,
      }}
    >
      <View
        style={{
          width: "100%",
          aspectRatio: 16 / 9,
          backgroundColor: theme().colors.surfaceContainerHighest,
          overflow: "hidden",
        }}
      >
        {props.article.thumbnailUrl ? (
          <Image
            source={props.article.thumbnailUrl}
            accessibilityLabel={props.article.title}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : null}
        {categoryText ? (
          <View
            style={{
              position: "absolute",
              top: 8,
              left: 8,
              paddingHorizontal: 7,
              paddingVertical: 2.5,
              borderRadius: 8,
              backgroundColor: theme().colors.tertiaryContainer,
            }}
          >
            <Text
              style={{
                fontSize: 10.5,
                fontWeight: "700",
                color: theme().colors.onTertiaryContainer,
              }}
            >
              {categoryText}
            </Text>
          </View>
        ) : null}
      </View>
      <View style={{ paddingHorizontal: 12, paddingVertical: 10, rowGap: 4 }}>
        <Text
          style={{
            fontSize: 12.5,
            fontWeight: "700",
            lineHeight: 17,
            color: theme().colors.onSurface,
            textOverflow: "ellipsis",
          }}
        >
          {props.article.title}
        </Text>
        {dateText ? (
          <Text style={{ fontSize: 10.5, color: theme().colors.onSurfaceVariant }}>
            {dateText}
          </Text>
        ) : null}
      </View>
    </Card>
  );
}
