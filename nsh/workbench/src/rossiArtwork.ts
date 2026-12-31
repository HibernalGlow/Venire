import type { LivePtiloArtwork } from "./ptiloBackend";
import type { BreezeComicSummary, RossiHighlight } from "./rossiBackend";

export const keyOf = (comic: BreezeComicSummary) => comic.pluginId + ":" + comic.comicId;
function coverSize(comic: BreezeComicSummary) {
  const cover = comic.raw.cover as Record<string, unknown> | undefined;
  const width = Number(cover?.width ?? comic.raw.width);
  const height = Number(cover?.height ?? comic.raw.height);
  return width > 0 && height > 0 ? {width, height} : {width: 5, height: 7};
}

export function asArtwork(book: BreezeComicSummary, cover = "", highlight?: RossiHighlight): LivePtiloArtwork {
  const artistName = book.author || highlight?.artist || "";
  // A circle or a second credit can match independently of the displayed author.
  // Keep the real byline and make the separate match searchable in the same card.
  const matched = highlight?.artist;
  const favoriteAuthor = !!matched && matched === artistName;
  const favorites = new Set(matched && !favoriteAuthor ? [matched, ...highlight?.tags ?? []] : highlight?.tags ?? []);
  const tags = Array.from(new Set([...favorites, ...book.tags]));
  return {
    id: "breeze:" + keyOf(book), title: book.title, ...coverSize(book), cover,
    sourceLabel: "Rossi", illustId: 0, authorId: 0, artistName, authorFollowed: false,
    artistRelation: favoriteAuthor ? "bookmarked" : "neutral",
    tags: tags.map(name => ({name, label:highlight?.labels?.[name], kind: favorites.has(name) ? "favorite" : undefined})),
    pageCount: Number(book.raw.pageCount) || 1, previewUrl: cover, pagePreviewUrls: [], pageUrls: [],
    isBookmarked: false, bookmarkCount: Number(book.raw.likesCount) || 0,
    totalViews: Number(book.raw.viewsCount) || 0, createDate: book.updatedAt ?? "",
  };
}
