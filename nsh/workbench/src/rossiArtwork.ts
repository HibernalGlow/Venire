import type { LivePtiloArtwork } from "./ptiloBackend";
import type { BreezeComicSummary, RossiHighlight } from "./rossiBackend";
import type { RossiCardBadgeProjection, RossiTranslationKind } from "./rossiCruxBridge";

export const keyOf = (comic: BreezeComicSummary) => comic.pluginId + ":" + comic.comicId;
export function coverSize(comic: BreezeComicSummary) {
  const cover = comic.raw.cover as Record<string, unknown> | undefined;
  const width = Number(cover?.width ?? comic.raw.width);
  const height = Number(cover?.height ?? comic.raw.height);
  return width > 0 && height > 0 ? {width, height} : {width: 5, height: 7};
}

const TRANSLATION_BADGE_LABELS: Readonly<Record<RossiTranslationKind, string>> = {
  none: "",
  translated: "汉化",
  chinese: "中文",
  raw: "生肉",
};

export function formatRossiSourceBadge(badge?: RossiCardBadgeProjection): string {
  if (!badge) return "Rossi";
  const parts = ["Rossi"];
  const trLabel = TRANSLATION_BADGE_LABELS[badge.translation?.kind ?? "none"];
  if (trLabel) parts.push(trLabel);
  if (badge.showUnread) parts.push("未读");
  return parts.join(" · ");
}

export function asArtwork(
  book: BreezeComicSummary,
  cover = "",
  highlight?: RossiHighlight,
  badge?: RossiCardBadgeProjection,
): LivePtiloArtwork {
  const mergedHighlight: RossiHighlight | undefined =
    highlight?.artist || highlight?.tags?.length ? highlight : badge?.highlights ?? highlight;
  const artistName = book.author || mergedHighlight?.artist || "";
  // A circle or a second credit can match independently of the displayed author.
  // Keep the real byline and make the separate match searchable in the same card.
  const matched = mergedHighlight?.artist;
  const favoriteAuthor = !!matched && matched === artistName;
  const favorites = new Set(
    matched && !favoriteAuthor
      ? [matched, ...(mergedHighlight?.tags ?? [])]
      : mergedHighlight?.tags ?? [],
  );
  const tags = Array.from(new Set([...favorites, ...book.tags]));
  return {
    id: "breeze:" + keyOf(book), title: book.title, ...coverSize(book), cover,
    sourceLabel: formatRossiSourceBadge(badge), illustId: 0, authorId: 0, artistName, authorFollowed: false,
    artistRelation: favoriteAuthor ? "bookmarked" : "neutral",
    tags: tags.map(name => ({name, label:mergedHighlight?.labels?.[name], kind: favorites.has(name) ? "favorite" : undefined})),
    pageCount: Number(book.raw.pageCount) || 1, previewUrl: cover, pagePreviewUrls: [], pageUrls: [],
    isBookmarked: false, bookmarkCount: Number(book.raw.likesCount) || 0,
    totalViews: Number(book.raw.viewsCount) || 0, createDate: book.updatedAt ?? "",
  };
}
