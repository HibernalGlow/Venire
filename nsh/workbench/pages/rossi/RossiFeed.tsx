import { cleanup, computed, effect, Image, signal } from "nsh";
import { asArtwork, keyOf } from "../../src/rossiArtwork";
import { resolveArtworkWeightedWallScore } from "../../../packages/venire-ui/src/components/discover/ptilo_weighted_masonry";
import { PtiloRecommendPage, createRecommendLayout } from "../PtiloRecommendPage";
import { BoardSettings } from "../../src/SettingWidgets";
import { comicMetadata } from "../../src/rossiDetail";
import type { LivePtiloArtwork } from "../../src/ptiloBackend";
import {
  breezeCardInfo, buildComicDetailData, readBreezeRecord, queryBookshelf, resolveCardCover,
  setBreezeFavorite, subscribeBreezeShelf, rossiHighlights, type BreezeComicSummary, type RossiHighlight,
} from "../../src/rossiBackend";
import { projectRossiCardBadges, type RossiCardBadgeProjection } from "../../src/rossiCruxBridge";

export interface Comics {
  readonly anchorTracker?: import("../ptilo_recommend_page_shared").PtiloRecommendPageProps["anchorTracker"];
  readonly onCover?: (url:string) => void;
  readonly onOpenComic: (comic: BreezeComicSummary) => void;
  readonly onOpenReader?: (comic: BreezeComicSummary) => void | Promise<void>;
  readonly onSearch: (pluginId: string, keyword: string, extern?: Record<string, unknown>) => void;
}

// Only mounted cells need missing metadata. A click can always start immediately.
const queued = new Set<() => Promise<void>>();
let running = 0;
function pump() {
  while (running < 2 && queued.size) {
    const next = queued.values().next().value!;
    queued.delete(next);
    running++;
    void next().finally(() => { running--; pump(); });
  }
}

/** Data and actions only. The same recommendation page owns every card and layout setting. */
export function RossiFeed(props: Comics & {items: readonly BreezeComicSummary[]; layout?: ReturnType<typeof createRecommendLayout>; showHeader?: boolean}) {
  const store = BoardSettings()!;
  const layout = props.layout ?? createRecommendLayout(store);
  const originals = computed(() => new Map(props.items.map(book => ["breeze:" + keyOf(book), book])));
  const prepared = new Map<BreezeComicSummary, {book:BreezeComicSummary; artwork:LivePtiloArtwork}>();
  // The bounded backend cache also serves the next visual owner across breakpoints.
  // Stable row objects prevent page append or a neighboring cover measurement
  // from tearing down mounted cards and restarting their plugin calls.
  const cells = new WeakMap<BreezeComicSummary, LivePtiloArtwork>();
  const covers = new WeakMap<BreezeComicSummary, string>();
  const metrics = signal(0);
  let reflow: ReturnType<typeof setTimeout> | undefined;
  cleanup(() => { if (reflow !== undefined) clearTimeout(reflow); });
  const works = computed(() => {
    metrics();
    return props.items.map(item => {
      const cell = cells.get(item) ?? asArtwork(item);
      cells.set(item, cell);
      return cell;
    });
  });
  // Only ask Rust about mounted rows. Appending a page or measuring one image
  // must not re-match every book in the scroll history.
  const highlights = new WeakMap<BreezeComicSummary, RossiHighlight>();
  const badges = new WeakMap<BreezeComicSummary, RossiCardBadgeProjection>();
  const pending = new Map<(hit: RossiHighlight, badge?: RossiCardBadgeProjection) => void, BreezeComicSummary>();
  let flush: ReturnType<typeof setTimeout> | undefined;
  cleanup(() => { if (flush !== undefined) clearTimeout(flush); pending.clear(); });
  const requestHighlights = (
    book: BreezeComicSummary,
    receive: (hit: RossiHighlight, badge?: RossiCardBadgeProjection) => void,
  ) => {
    pending.set(receive, book);
    flush ??= setTimeout(() => {
      flush = undefined;
      const batch = [...pending];
      pending.clear();
      if (!batch.length) return;
      const books = batch.map(([, item]) => item);
      const projected = projectRossiCardBadges(books);
      void rossiHighlights(books).then(hits => {
        batch.forEach(([deliver, item], i) => {
          const badge = projected?.[i];
          const hit = hits[i] ?? badge?.highlights;
          if (badge) badges.set(item, badge);
          if (hit) highlights.set(item, hit);
          if (hit || badge) deliver(hit ?? {}, badge);
        });
      });
    }, 0);
  };
  const revision = signal(0);
  const weightRevision = signal(0);
  cleanup(subscribeBreezeShelf(() => revision.update(v => v + 1)));
  // Only batch-hydrate Rossi favorite-tag / favorite-artist highlights when the
  // opt-in weighted exhibition-wall toggle is ON; keeps ordinary waterfall zero-overhead.
  effect(() => {
    if (!layout.weightedWall()) return;
    if (layout.layoutMode() === "stream") return;
    revision();
    const missing = props.items.filter((book) => !highlights.has(book) && !prepared.has(book));
    if (!missing.length) return;
    let cancelled = false;
    cleanup(() => { cancelled = true; });
    const projected = projectRossiCardBadges(missing);
    void rossiHighlights(missing).then((hits) => {
      if (cancelled) return;
      let changed = false;
      missing.forEach((book, idx) => {
        const badge = projected?.[idx];
        const hit = hits[idx] ?? badge?.highlights;
        if (badge) { badges.set(book, badge); changed = true; }
        if (hit) { highlights.set(book, hit); changed = true; }
      });
      if (changed) weightRevision.update((v) => v + 1);
    }).catch(() => {});
  });
  const getItemWeight = (art: LivePtiloArtwork) => {
    weightRevision();
    const original = originals().get(art.id);
    if (!original) return resolveArtworkWeightedWallScore(art);
    const resolved = prepared.get(original)?.artwork ?? asArtwork(original, "", highlights.get(original), badges.get(original));
    return resolveArtworkWeightedWallScore(resolved, { isBookmarked: bookmarkedIds().has(art.id) });
  };
  const favorite = (book: BreezeComicSummary) => !!readBreezeRecord("favorites.get", keyOf(book));
  const bookmarks = computed(() => {
    revision();
    return queryBookshelf("favorites.active_keys", {uniqueKeys: props.items.map(keyOf)}).map(key => "breeze:" + key);
  });
  // Column repacking must not issue one synchronous storage query per book.
  const bookmarkedIds = computed(() => new Set(bookmarks()));
  let reportedCover = false;
  const prepare = (art: LivePtiloArtwork) => {
    const original = originals().get(art.id);
    if (!original) return () => art;
    const cover = signal(covers.get(original) ?? "");
    const enriched = signal<LivePtiloArtwork | null>(prepared.get(original)?.artwork ?? null);
    let live = true;
    const hit = signal(highlights.get(original));
    const cardBadge = signal(badges.get(original));
    const receive = (value: RossiHighlight, nextBadge?: RossiCardBadgeProjection) => {
      if (!live || enriched()) return;
      hit.set(value);
      if (nextBadge) cardBadge.set(nextBadge);
    };
    if (!highlights.has(original) && !prepared.has(original)) requestHighlights(original, receive);
    const hydrate = async () => {
      try {
        const next = await breezeCardInfo(original);
        if (!live) return;
        const [badge] = projectRossiCardBadges([next]) ?? [];
        const [highlight] = await rossiHighlights([next]);
        if (!live) return;
        if (badge) badges.set(original, badge);
        const artwork = asArtwork(next, "", highlight ?? badge?.highlights, badge);
        prepared.set(original, {book:next, artwork});
        if (prepared.size > 96) prepared.delete(prepared.keys().next().value!);
        enriched.set(artwork);
      } catch { /* A failed preview must not prevent opening a detail. */ }
    };
    cleanup(() => { live = false; queued.delete(hydrate); pending.delete(receive); });
    if (!cover()) void resolveCardCover(original).then(async src => {
      if (!live || !src) return;
      if (!reportedCover && props.onCover) {
        reportedCover = true;
        props.onCover(src);
      }
      covers.set(original, src);
      cover.set(src);
      // Measure the file already cached by Breeze. The recommendation page owns
      // all aspect-mode clamping, column packing and spacing.
      if (!src.startsWith("file://") || typeof Image.getSize !== "function") return;
      const size = await Image.getSize(src).catch(() => null);
      if (!live || !size || !(size.width > 0 && size.height > 0)) return;
      if (art.width * size.height === art.height * size.width) return;
      cells.set(original, {...art, width:size.width, height:size.height});
      reflow ??= setTimeout(() => { reflow = undefined; metrics.update(v => v + 1); }, 80);
    });
    effect(() => {
      const showTags = store.stringValue("cards.cardTagDisplayMode", store.cardShowTags() ? "ALL" : "OFF").toUpperCase() !== "OFF";
      if (!original.raw.offline && !enriched() && !["minimal","pure"].includes(layout.infoStyle()) &&
          ((!original.author && store.boolValue("cards.cardShowAuthor", true)) ||
           (showTags && !(original.hasTags ?? original.tags.length)))) {
        queued.add(hydrate);
        cleanup(() => { queued.delete(hydrate); });
        pump();
      }
    });
    return computed(() => {
      const item = enriched() ?? asArtwork(original, "", hit(), cardBadge());
      return {...item, cover:cover(), previewUrl:cover(), width:art.width, height:art.height};
    });
  };
  const search = (art: LivePtiloArtwork, name: string) => {
    const original = originals().get(art.id);
    if (!name || !original) return;
    const book = prepared.get(original)?.book ?? original;
    const action = comicMetadata(book.raw).actions.get(name);
    props.onSearch(book.pluginId, action?.keyword || name, action?.extern);
  };
  const toggle = (id: string) => {
    const original = originals().get(id);
    if (!original) return;
    const current = prepared.get(original)?.book ?? original;
    setBreezeFavorite({...buildComicDetailData(current, []), breezeMetadata: {
      cover:current.raw.cover, creator:current.raw.creator ?? {name:current.author},
      metadata:current.raw.metadata, titleMeta:current.raw.titleMeta,
    }}, !favorite(current));
  };
  return <PtiloRecommendPage embeddedFeed anchorTracker={props.anchorTracker} store={store} feedLayout={layout} showHeader={props.showHeader} testID="rossi-feed"
    liveWorks={works} liveBookmarkedIds={bookmarks} prepareArtwork={prepare} getItemWeight={getItemWeight}
    artworkTestID={art => `rossi-comic-${art.id.slice("breeze:".length).replace(":", "-")}`}
    onArtworkSearch={search} onToggleBookmark={toggle}
    onOpenDetail={art => { const item = originals().get(art.id); if (item) props.onOpenComic(item); }}
    onOpenReader={props.onOpenReader ? art => { const item = originals().get(art.id); return item ? props.onOpenReader?.(item) : undefined; } : undefined}
    showHoverReaderButton={props.onOpenReader ? art => {
      const item = originals().get(art.id);
      return item ? badges.get(item)?.showRead !== false : false;
    } : undefined} />;
}
