import { PtiloOverlayArtworkCard, type PtiloOverlayArtworkCardProps } from "../../packages/venire-ui/src/components/cards";
import type { FreyaSharedStore } from "./freyaSharedStore";

/** One binding for the live settings target and production waterfall cells. */
export function ConfiguredArtworkCard(props: Pick<PtiloOverlayArtworkCardProps,
  "artwork" | "width" | "height" | "testID" | "metadataAnchor" | "authorAnchor" | "bookmarked" |
  "onToggleBookmark" | "onOpenReader" | "onOpenArtist" | "onOpenDetail" | "onTagPress" |
  "infoStyle" | "cornerRadius" | "resolvePreview" | "previewSource"> & {store: FreyaSharedStore}) {
  const store = props.store;
  const enabled = (key: string) => store.boolValue("cards." + key, true);
  const tagMode = () => store.stringValue("cards.cardTagDisplayMode", store.cardShowTags() ? "ALL" : "OFF").toUpperCase();
  return <PtiloOverlayArtworkCard
    testID={props.testID} metadataAnchor={props.metadataAnchor} authorAnchor={props.authorAnchor}
    artwork={{ ...props.artwork,
      maxVisibleTags: store.numberValue("cards.cardMaxVisibleTags", 3),
      rankBadge: enabled("cardShowRankBadge") ? props.artwork.rankBadge : undefined,
      isR18: enabled("cardShowR18Badge") && props.artwork.isR18 }}
    resolvePreview={props.resolvePreview} previewSource={props.previewSource}
    width={props.width} height={props.height}
    borderWidth={store.numberValue("cards.cardBorderWidthDp", 0)}
    elevation={store.numberValue("cards.cardElevationDp", 1)}
    infoStyle={props.infoStyle ?? store.cardInfoStyle()} cornerRadius={props.cornerRadius ?? store.cardCornerRadiusDp()}
    isDark={store.isDark} bookmarked={props.bookmarked}
    onToggleBookmark={props.onToggleBookmark} onOpenArtist={props.onOpenArtist}
    onOpenDetail={props.onOpenDetail} onOpenReader={props.onOpenReader} onTagPress={props.onTagPress}
    showTitle={enabled("cardShowTitle")} showAuthor={enabled("cardShowAuthor")}
    followCheck={enabled("followCheck")} followTint={enabled("followTint")}
    showAuthorAvatar={enabled("cardShowAuthorAvatar")} showBadges={enabled("cardShowBadges")}
    showPageBadge={enabled("cardShowPageBadge")} showBookmarkCount={enabled("cardShowBookmarks")}
    compactBookmarkCount={enabled("cardCompactBookmarkCount")}
    showTags={tagMode() !== "OFF"} tagDisplayMode={tagMode()}
    showAiBadge={enabled("cardShowAiBadge")} enableMultiCarousel={enabled("masonryMultiImageCarousel")} />;
}
