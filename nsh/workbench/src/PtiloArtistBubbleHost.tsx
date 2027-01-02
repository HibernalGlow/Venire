/**
 * Live Workbench host for the Ptilo Artist Detail Workspace (`item.kind === "artist"`).
 * Binds `PtiloArtistWorkspace` 1:1 to real Rust RPCs via `ptiloArtistClient.ts`
 * and `ptiloCollectionFilterClient.ts` (`collection.filter`).
 */

import { cleanup, computed, effect, signal, untracked, openUrl, Text, View } from "nsh";
import { PtiloOverlayArtworkCard } from "../../packages/venire-ui/src/components/cards/PtiloOverlayArtworkCard";
import type { WorkspaceBubbleItem } from "../../packages/venire-ui/src/components/bubbles";
import {
  PtiloArtistWorkspace,
  type ArtistLayoutMode,
  type ArtistNovelItem,
  type ArtistNovelSeriesGroup,
  type ArtistWorkspaceTabId,
  type PtiloArtistProfileData,
  type RelatedArtistSummary,
} from "../../packages/venire-ui/src/components/detail";
import { PtiloUnifiedCollectionFilterSheet } from "../../packages/venire-ui/src/components/dialogs/ptilo_unified_collection_filter_sheet";
import {
  EMPTY_PTILO_UNIFIED_FILTER,
  buildUnifiedFilterSummaryChips,
  clearUnifiedFilterDimension,
  isReactionFilterActive,
  isUnifiedFilterActive,
  type PtiloUnifiedFilter,
} from "../../packages/venire-ui/src/components/dialogs/ptilo_unified_filter_model";
import { VenireReactionInlineRow } from "../../packages/venire-ui/src/components/reactions";
import type { PtiloReactionCatalogItem } from "../../packages/venire-ui/src/components/reactions/ptilo_reaction_store";
import type { AppWorkspacePagesProps } from "./AppWorkspacePages";
import type { AppBubblesController } from "./appBubblesController";
import { detailActions } from "./ptilo/detailActions";
import {
  deriveArtistTagFacets,
  deriveMangaSeriesGroups,
  fetchArtistBookmarks,
  fetchArtistIllustrations,
  fetchArtistManga,
  fetchArtistNovels,
  fetchArtistWorkspaceBundle,
  fetchRelatedArtists,
  parsePixivUserId,
  toggleArtistMuteRpc,
} from "./ptiloArtistClient";
import {
  downloadArtwork,
  getCachedImageUrl,
  hydrateArtworkCoverUrls,
  resolveCachedImageUrl,
  type LivePtiloArtwork,
} from "./ptiloBackend";
import {
  filterCollectionViaRustRpc,
  loadScopedCollectionFilter,
  saveScopedCollectionFilter,
} from "./ptiloCollectionFilterClient";
import { sharedReactionsBridge } from "./reactionsCruxBridge";
import { ArtistHeaderActions } from "./ArtistHeaderActions";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import { Button, Dialog } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import { Tree__PtiloSpringStackReviewStageState_build as ReviewStack } from "../../packages/venire-ui/src/components/quick_review/ptilo_quick_review_stage";
import { PtiloMasonryGrid } from "../../packages/venire-ui/src/components/discover/PtiloMasonryGrid";
import { PtiloFeedDensityPopover } from "../../packages/venire-ui/src/components/discover/PtiloFeedDensityPanel";
import { bindFeedDensityPanelProps, createFeedDensityCruxController } from "./feedDensityCruxBridge";

export interface PtiloArtistBubbleHostProps {
  readonly compact: () => boolean;
  readonly isArtistFollowed?: (art: Pick<LivePtiloArtwork, "authorId">) => boolean;
  readonly item: WorkspaceBubbleItem;
  readonly bubbles: AppBubblesController;
  readonly pages: Omit<AppWorkspacePagesProps, "compact">;
  readonly onOpenDetail: AppWorkspacePagesProps["onOpenDetail"];
}

function deriveNovelSeriesGroups(
  items: readonly ArtistNovelItem[],
): readonly ArtistNovelSeriesGroup[] {
  const seriesMap = new Map<string, ArtistNovelSeriesGroup>();
  for (const n of items) {
    const title = n.seriesTitle?.trim();
    if (!title) continue;
    const prev = seriesMap.get(title);
    if (prev) {
      seriesMap.set(title, { ...prev, chapterCount: prev.chapterCount + 1 });
    } else {
      seriesMap.set(title, {
        title,
        seriesId: n.seriesId ?? null,
        chapterCount: 1,
      });
    }
  }
  return Array.from(seriesMap.values());
}

function isRemoteHttpUrl(url: string | undefined): url is string {
  return typeof url === "string" && /^https?:\/\//i.test(url.trim());
}

export function PtiloArtistBubbleHost(props: PtiloArtistBubbleHostProps) {
  const { item, bubbles: b, pages } = props;
  const userId = parsePixivUserId(item.contentId ?? item.artistId ?? item.workspaceId);
  // Workspace IDs are recycled. Persist filters against the same artist as Flutter.
  const scopeKey = `artist:${userId ?? item.workspaceId}`;

  // Ptilo's resolve_artist_subject_key maps this handle to any linked identity.
  // Never derive a subject from a display name or the currently open artwork.
  const artistKey = userId ? `pixiv:${userId}` : "";
  sharedReactionsBridge.bindFreyaStore(pages.sharedStore);
  effect(() => {
    const account = sharedReactionsBridge.account();
    if (!artistKey || !pages.backendReady() || account !== pages.activeAccountId()) return;
    void sharedReactionsBridge.hydrateFromBackend();
    void sharedReactionsBridge.hydrateSubjectFromBackend("artist", artistKey);
  });

  const activeTab = signal<ArtistWorkspaceTabId>("all");
  const manualTabPicked = signal(false);
  const theme = useVenireExpressiveTheme();
  const zone = () => pages.sharedStore.resolveTopBarConfigForPage("artist");
  const customize = () => pages.onOpenTopBarCustomizer("artist");
  const density = createFeedDensityCruxController(pages.sharedStore, { destination: "artist" });
  const densityOpen = signal(false);
  const squareGrid = signal(false);
  const layoutMode = (): ArtistLayoutMode => squareGrid() ? "grid" : density.effectiveLayoutMode();
  const reviewOpen = signal(false);
  const reviewIndex = signal(0);
  const browserFailed = signal(false);
  const filterFailed = signal(false);
  const loading = signal(true);
  const loadingMore = signal(false);
  const failed = signal(false);

  const profile = signal<PtiloArtistProfileData | null>(null);
  const avatarUrl = signal<string | undefined>(undefined);
  const backgroundUrl = signal<string | undefined>(undefined);
  const followed = (authorId: number) => props.isArtistFollowed?.({ authorId }) ?? false;
  const artist = (authorId: number, artistName: string, authorFollowed?: boolean) => ({
    id: `artist:${authorId}`,
    authorId,
    artistName,
    authorFollowed,
  });
  function toggleFollow(id: number, name: string) {
    void detailActions.run("follow", artist(id, name), followed(id));
  }
  const isMuted = signal(false);

  const illusts = signal<readonly LivePtiloArtwork[]>([]);
  const nextIllustCursor = signal<string | null>(null);
  const manga = signal<readonly LivePtiloArtwork[]>([]);
  const bookmarks = signal<readonly LivePtiloArtwork[]>([]);
  const novels = signal<readonly ArtistNovelItem[]>([]);

  const initialFilter = loadScopedCollectionFilter(
    pages.sharedStore,
    scopeKey,
  );
  const collectionFilter = signal<PtiloUnifiedFilter>(initialFilter);
  const collectionFilterOpen = signal(false);
  const focusQueryOnOpen = signal(false);
  const filteredResult = signal<{
    readonly works: readonly LivePtiloArtwork[];
    readonly novels: readonly ArtistNovelItem[];
  } | null>(null);

  const selecting = signal(false);
  const selectedIds = signal<readonly string[]>([]);

  const relatedOpen = signal(false);
  const relatedLoading = signal(false);
  const relatedArtists = signal<readonly RelatedArtistSummary[]>([]);

  const viewportWidth = signal(960);

  let generation = 0;
  let filterSeq = 0;
  cleanup(() => {
    generation++;
    filterSeq++;
  });

  function applyCollectionFilter(next: PtiloUnifiedFilter) {
    collectionFilter.set(next);
    selecting.set(false);
    selectedIds.set([]);
    if (!isUnifiedFilterActive(next)) {
      filterSeq++;
      filteredResult.set(null);
    }
    void saveScopedCollectionFilter(
      pages.sharedStore,
      scopeKey,
      next,
    ).catch(() => {});
  }

  function hydrateWorkList(
    items: readonly LivePtiloArtwork[],
    target: { update(fn: (v: readonly LivePtiloArtwork[]) => readonly LivePtiloArtwork[]): void },
    seq: number,
  ) {
    if (items.length === 0) return;
    hydrateArtworkCoverUrls(items, {
      sourceId: "pixiv",
      isActive: () => seq === generation,
      onBatch: (resolved) => {
        target.update((prev) =>
          prev.map((w) => {
            const localUri = resolved.get(w.id);
            return localUri && localUri !== w.cover ? { ...w, cover: localUri } : w;
          }),
        );
      },
    });
  }

  async function hydrateRelatedImages(
    list: readonly RelatedArtistSummary[],
    seq: number,
  ) {
    const urls = new Set<string>();
    for (const u of list) {
      if (isRemoteHttpUrl(u.avatarUrl)) urls.add(u.avatarUrl.trim());
      for (const sample of u.sampleUrls ?? []) {
        if (isRemoteHttpUrl(sample)) urls.add(sample.trim());
      }
    }
    const queue = Array.from(urls);
    if (queue.length === 0) return;
    let cursor = 0;
    const workerCount = Math.min(4, queue.length);
    const workers = Array.from({ length: workerCount }, async () => {
      while (cursor < queue.length) {
        if (seq !== generation) return;
        const rawUrl = queue[cursor++];
        const localUri = await resolveCachedImageUrl(rawUrl, "pixiv");
        if (!localUri || seq !== generation) continue;
        relatedArtists.update((prev) =>
          prev.map((u) => {
            const avatarMatch = u.avatarUrl?.trim() === rawUrl;
            const samples = u.sampleUrls ?? [];
            const sampleMatch = samples.some((s) => s.trim() === rawUrl);
            if (!avatarMatch && !sampleMatch) return u;
            return {
              ...u,
              avatarUrl: avatarMatch ? localUri : u.avatarUrl,
              sampleUrls: sampleMatch
                ? samples.map((s) => (s.trim() === rawUrl ? localUri : s))
                : samples,
            };
          }),
        );
      }
    });
    await Promise.all(workers);
  }

  async function loadAll(forceRefresh = false) {
    if (!userId) {
      failed.set(true);
      loading.set(false);
      return;
    }
    const seq = ++generation;
    loadingMore.set(false);
    if (forceRefresh) {
      bookmarks.set([]);
      if (activeTab() === "bookmarks") void loadBookmarksIfNeeded();
    }
    const scope = detailActions.currentScope();
    loading.set(true);
    failed.set(false);
    try {
      const [bundle, mangaPage, novelData] = await Promise.all([
        fetchArtistWorkspaceBundle(userId, forceRefresh),
        fetchArtistManga(userId).catch(() => ({ items: [], nextCursor: null })),
        fetchArtistNovels(userId).catch(() => ({ novels: [], series: [] })),
      ]);
      if (seq !== generation || scope !== detailActions.currentScope()) return;
      profile.set(bundle.profile);
      const rawAvatar = bundle.avatarUrl ?? item.avatarUrl ?? undefined;
      if (rawAvatar) {
        void resolveCachedImageUrl(rawAvatar, "pixiv").then((cached) => {
          if (seq === generation && cached) avatarUrl.set(cached);
        });
      }
      if (bundle.backgroundImageUrl) {
        void resolveCachedImageUrl(bundle.backgroundImageUrl, "pixiv").then((cached) => {
          if (seq === generation && cached) backgroundUrl.set(cached);
        });
      }
      detailActions.hints([
        ...bundle.illusts,
        ...mangaPage.items,
        artist(userId, bundle.profile?.name ?? item.displayTitle, bundle.isFollowed),
      ]);
      illusts.set(bundle.illusts);
      nextIllustCursor.set(bundle.nextIllustCursor ?? null);
      manga.set(mangaPage.items);
      novels.set(novelData.novels);
      hydrateWorkList(bundle.illusts, illusts, seq);
      hydrateWorkList(mangaPage.items, manga, seq);
      b.reportUsage(item.workspaceId, bundle.illusts.length, false);

      // Mirror Flutter: auto-redirect 0-work Pixiv users to bookmarks tab
      const p = bundle.profile;
      if (
        !manualTabPicked() &&
        p &&
        (p.totalIllusts ?? 0) === 0 &&
        (p.totalManga ?? 0) === 0 &&
        (p.totalNovels ?? 0) === 0
      ) {
        activeTab.set("bookmarks");
      }
    } catch {
      if (seq === generation) failed.set(true);
    } finally {
      if (seq === generation) loading.set(false);
    }
  }

  async function loadBookmarksIfNeeded() {
    if (!userId || bookmarks().length > 0) return;
    const seq = generation;
    try {
      const res = await fetchArtistBookmarks(userId);
      if (seq !== generation) return;
      bookmarks.set(res.items);
      hydrateWorkList(res.items, bookmarks, seq);
    } catch {
      // Keep empty bookmarks gracefully
    }
  }

  async function loadMoreIllusts() {
    const cursor = nextIllustCursor();
    if (!userId || !cursor || loadingMore()) return;
    const seq = generation;
    loadingMore.set(true);
    try {
      const page = await fetchArtistIllustrations(userId, cursor);
      if (seq !== generation) return;
      const seen = new Set(illusts().map((w) => w.id));
      const added = page.items.filter((w) => !seen.has(w.id));
      illusts.set([...illusts(), ...added]);
      nextIllustCursor.set(page.nextCursor ?? null);
      hydrateWorkList(added, illusts, seq);
    } finally {
      loadingMore.set(false);
    }
  }

  async function loadRelated(force = false) {
    if (!userId) return;
    if (!force && relatedArtists().length > 0) return;
    const seq = generation;
    const scope = detailActions.currentScope();
    relatedLoading.set(true);
    try {
      const list = await fetchRelatedArtists(userId, force);
      if (seq !== generation || scope !== detailActions.currentScope()) return;
      detailActions.hints(
        list.flatMap((u) => {
          const id = parsePixivUserId(u.artistId);
          return id ? [artist(id, u.name, u.isFollowed)] : [];
        }),
      );
      const pool = pages.artworks();
      const enriched = list.map((u) => {
        if ((u.sampleUrls?.length ?? 0) > 0) return u;
        const targetId = parsePixivUserId(u.artistId);
        if (!targetId) return u;
        const fallbackUrls: string[] = [];
        for (const art of pool) {
          if (art.authorId !== targetId) continue;
          const raw = (art.previewUrl || (typeof art.cover === "string" ? art.cover : "")).trim();
          if (!raw || fallbackUrls.includes(raw)) continue;
          fallbackUrls.push(getCachedImageUrl(raw) ?? raw);
          if (fallbackUrls.length >= 6) break;
        }
        return fallbackUrls.length > 0 ? { ...u, sampleUrls: fallbackUrls } : u;
      });
      relatedArtists.set(enriched);
      void hydrateRelatedImages(enriched, seq);
    } catch {
      if (seq === generation) relatedArtists.set([]);
    } finally {
      if (seq === generation) relatedLoading.set(false);
    }
  }

  effect(() => {
    pages.activeAccountId();
    untracked(() => {
      relatedArtists.set([]);
      relatedOpen.set(false);
      relatedLoading.set(false);
      bookmarks.set([]);
      selectedIds.set([]);
      loadingMore.set(false);
      filteredResult.set(null);
      void loadAll(false);
    });
  });

  effect(() => {
    if (activeTab() === "bookmarks") {
      untracked(() => void loadBookmarksIfNeeded());
    }
  });

  const rawTabWorks = computed<readonly LivePtiloArtwork[]>(() => {
    const t = activeTab();
    if (t === "illustrations") return illusts();
    if (t === "manga") return manga();
    if (t === "bookmarks") return bookmarks();
    if (t === "all") {
      const seen = new Set<string>();
      const combined: LivePtiloArtwork[] = [];
      for (const w of [...illusts(), ...manga()]) {
        if (!seen.has(w.id)) {
          seen.add(w.id);
          combined.push(w);
        }
      }
      return combined;
    }
    return [];
  });

  const rawTabNovels = computed<readonly ArtistNovelItem[]>(() => {
    const t = activeTab();
    return t === "all" || t === "novels" ? novels() : [];
  });

  const activeFilterChips = computed(() =>
    buildUnifiedFilterSummaryChips(collectionFilter()),
  );
  const filterIsActive = computed(() => activeFilterChips().length > 0);
  const tagFacets = computed(() =>
    deriveArtistTagFacets(rawTabWorks(), rawTabNovels()),
  );

  // Run Rust `collection.filter` whenever active filter or relevant data changes.
  effect(() => {
    const tab = activeTab();
    const f = collectionFilter();
    const works = rawTabWorks();
    const tabNovels = rawTabNovels();
    const accountId = pages.activeAccountId();
    const bookmarkedIds = f.hideBookmarked ? pages.bookmarkedIds() : undefined;
    const mutedTags = f.applyMutes ? (pages.mutedTags?.() ?? []) : undefined;
    const needsReactions =
      isReactionFilterActive(f.reactionFilter) ||
      f.sort === "rating" ||
      f.sort === "rating_desc" ||
      f.sort === "rating_asc" ||
      f.sortRules.some((r) => r.field === "rating");
    if (needsReactions) sharedReactionsBridge.revision();

    filterFailed.set(false);
    if (tab === "info" || !isUnifiedFilterActive(f) || (works.length === 0 && tabNovels.length === 0)) {
      filterSeq++;
      filteredResult.set(null);
      return;
    }

    const seq = ++filterSeq;
    filteredResult.set(null);
    const ownerName = profile()?.name ?? item.displayTitle;
    void filterCollectionViaRustRpc({
      scope: "artist",
      works,
      novels: tabNovels,
      authorId: userId ?? 0,
      authorName: ownerName,
      filter: f,
      accountId,
      bookmarkedIds,
      mutedTags,
    }).then((res) => {
      if (seq !== filterSeq) return;
      filterFailed.set(res.usedFallback);
      filteredResult.set({ works: res.works, novels: res.novels });
    });
  });

  const filteredWorks = computed<readonly LivePtiloArtwork[]>(() => {
    if (!filterIsActive()) return rawTabWorks();
    return filteredResult()?.works ?? rawTabWorks();
  });

  const filteredNovels = computed<readonly ArtistNovelItem[]>(() => {
    if (!filterIsActive()) return rawTabNovels();
    return filteredResult()?.novels ?? rawTabNovels();
  });

  const mangaSeries = computed(() =>
    deriveMangaSeriesGroups(filteredWorks()),
  );

  const novelSeries = computed(() =>
    deriveNovelSeriesGroups(filteredNovels()),
  );

  const reactionCatalog = computed<readonly PtiloReactionCatalogItem[]>(() =>
    sharedReactionsBridge.view().catalog.map((e) => ({
      emojiId: e.emojiId,
      glyph: e.glyph,
      label: e.label,
      imageRef: e.imageRef || null,
      groupKey: e.groupKey,
      equivalentTag: e.equivalentTag ?? null,
      sortOrder: e.sortOrder,
    })),
  );

  const toggleSelectionId = (id: string) => {
    const cur = selectedIds();
    selectedIds.set(cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]);
  };

  const handleSelectAll = () => {
    const allIds = filteredWorks().map((w) => w.id);
    selectedIds.set(
      selectedIds().length >= allIds.length && allIds.length > 0 ? [] : allIds,
    );
  };

  async function applySelected(action: "bookmark" | "keep" | "download") {
    const scope = detailActions.currentScope();
    const picked = new Set(selectedIds());
    for (const art of filteredWorks()) {
      if (scope !== detailActions.currentScope()) return;
      if (!picked.has(art.id)) continue;
      if (action === "download") {
        await detailActions.run(action, art, false, downloadArtwork);
      } else {
        const selected = (
          action === "keep" ? pages.keptIds() : pages.bookmarkedIds()
        ).includes(art.id);
        await detailActions.run(action, art, selected, undefined, true);
      }
    }
  }

  const cycleLayout = () => {
    const cur = layoutMode();
    squareGrid.set(cur === "masonry");
    if (cur !== "masonry") density.setLayoutMode(cur === "grid" ? "stream" : "masonry");
  };

  const toggleSelect = () => {
    selecting.update(v => !v);
    selectedIds.set([]);
  };
  const openRelated = () => {
    relatedOpen.set(true);
    void loadRelated(false);
  };
  const refresh = () => {
    if (!loading()) void loadAll(true);
  };
  const openArtistSite = async () => {
    if (!userId) return;
    const result = await openUrl("https://www.pixiv.net/users/" + userId).catch(() => ({opened: false}));
    browserFailed.set(!result.opened);
  };
  const headerHandlers = {
    layout: cycleLayout,
    filter: () => openCollectionFilter(false),
    quick_review: () => { reviewIndex.set(0); reviewOpen.set(true); },
    select: toggleSelect,
    scoped_search: () => openCollectionFilter(true),
    open_in_browser: () => void openArtistSite(),
    related: openRelated,
    follow: () => { if (userId) toggleFollow(userId, profile()?.name ?? item.displayTitle); },
    refresh,
  };

  const openCollectionFilter = (focusQuery: boolean) => {
    if (activeTab() === "info") {
      manualTabPicked.set(true);
      activeTab.set("all");
    }
    focusQueryOnOpen.set(focusQuery);
    collectionFilterOpen.set(true);
  };

  const renderWorksGrid = () => filteredWorks().length ? (
    <PtiloMasonryGrid
      items={filteredWorks()} itemKey={art => art.id}
      viewportWidth={Math.max(1, viewportWidth() - 24)}
      layoutMode={layoutMode()} spacing={density.view().grid_spacing_dp}
      cardMinWidthDp={density.view().masonry_min_width_dp}
      densityOffset={density.view().density_offset}
      aspectMode={layoutMode() === "grid" ? "square" : layoutMode() === "stream" ? "landscape" : density.view().aspect_mode}
      getItemSize={art => ({width: art.width, height: art.height})}
      renderItem={(art, cell) => (
        <View style={{
          borderRadius: 16, borderColor: theme().colors.primary,
          borderWidth: selecting() && selectedIds().includes(art.id) ? 2 : 0,
        }}>
          <PtiloOverlayArtworkCard
            artwork={art} isDark={pages.isDark} width={cell.width} height={cell.height}
            cornerRadius={density.view().corner_radius_dp} infoStyle={density.view().info_style}
            showTags={density.view().card_show_tags}
            resolvePreview={resolveCachedImageUrl} previewSource={art.sourceLabel}
            bookmarked={() => pages.bookmarkedIds().includes(art.id)}
            onToggleBookmark={() => pages.onToggleBookmark(art.id, art)}
            onOpenArtist={() => { if (art.authorId !== userId) b.openArtist(art.authorId, art.artistName); }}
            onOpenDetail={page => {
              if (selecting()) toggleSelectionId(art.id);
              else props.onOpenDetail(art.id, art, page);
            }}
          />
        </View>
      )}
    />
  ) : null;

  const reviewItems = () => {
    const bookmarked = new Set(pages.bookmarkedIds());
    const kept = new Set(pages.keptIds());
    return filteredWorks().map(art => ({
      id: art.id, title: art.title, artistName: art.artistName, pageCount: art.pageCount,
      previewUrl: typeof art.cover === "string" && art.cover ? art.cover : art.previewUrl,
      bookmarked: bookmarked.has(art.id), kept: kept.has(art.id),
    }));
  };
  const reviewArt = (id: string) => filteredWorks().find(art => art.id === id);

  return (
    <View
      class="flex-1"
      onLayout={(e) => {
        if (e.bounds.size.width > 0) viewportWidth.set(e.bounds.size.width);
      }}
    >
      <PtiloArtistWorkspace
        artistId={String(userId ?? item.workspaceId)}
        mergeHeaderRows={zone().mergeHeaderRows}
        tabDisplayMode={zone().tabDisplayMode}
        onCustomizeHeader={customize}
        filterFailed={filterFailed()}
        headerActionsSlot={() => (
          <ArtistHeaderActions zone={zone} tab={activeTab()} hasWorks={filteredWorks().length > 0}
            pixiv={userId !== null} layout={layoutMode()} filterCount={activeFilterChips().length}
            selected={{
              filter: collectionFilterOpen() || activeFilterChips().length > 0,
              select: selecting(), scoped_search: Boolean(collectionFilter().query.trim()),
              follow: userId !== null && followed(userId),
            }}
            handlers={headerHandlers} customize={customize} onDensity={() => densityOpen.set(true)} />
        )}
        reactionSlot={
          artistKey &&
          pages.backendReady() &&
          sharedReactionsBridge.account() === pages.activeAccountId()
            ? () => (
                <VenireReactionInlineRow
                  subject="artist"
                  subjectKey={artistKey}
                  controller={sharedReactionsBridge}
                  isDark={pages.isDark}
                />
              )
            : undefined
        }
        artistName={item.displayTitle}
        profile={profile()}
        avatar={avatarUrl()}
        backgroundImage={backgroundUrl()}
        isFollowing={userId !== null && followed(userId)}
        isMuted={isMuted()}
        activeTab={activeTab()}
        layoutMode={layoutMode()}
        loading={loading()}
        failed={failed()}
        selecting={selecting()}
        selectedCount={selectedIds().length}
        totalCount={filteredWorks().length}
        filterOpen={collectionFilterOpen()}
        activeFilterChips={activeFilterChips()}
        activeFilterCount={activeFilterChips().length}
        scopedSearchActive={collectionFilter().query.trim().length > 0}
        activeTag={collectionFilter().tag}
        tagFacets={tagFacets()}
        filteredCount={filteredWorks().length + filteredNovels().length}
        unfilteredCount={rawTabWorks().length + rawTabNovels().length}
        mangaSeries={mangaSeries()}
        novelSeries={novelSeries()}
        novels={filteredNovels()}
        hasMoreWorks={
          (activeTab() === "all" || activeTab() === "illustrations") &&
          Boolean(nextIllustCursor())
        }
        loadingMoreWorks={loadingMore()}
        relatedSheetOpen={relatedOpen()}
        relatedArtists={relatedArtists().map((u) => {
          const id = parsePixivUserId(u.artistId);
          return id ? { ...u, isFollowed: followed(id) } : u;
        })}
        relatedLoading={relatedLoading()}
        relatedPreviewCount={pages.sharedStore.numberValue(
          "cards.recommendedArtistPreviewCount",
          6,
        )}
        filterSheetSlot={() => (
          <PtiloUnifiedCollectionFilterSheet
            open={collectionFilterOpen()}
            compact={viewportWidth() < 640}
            initialFilter={collectionFilter()}
            title={profile()?.name ?? item.displayTitle}
            totalCount={rawTabWorks().length + rawTabNovels().length}
            tagFacets={tagFacets()}
            reactionCatalog={reactionCatalog()}
            focusQuery={focusQueryOnOpen()}
            onDismiss={() => {
              collectionFilterOpen.set(false);
              focusQueryOnOpen.set(false);
            }}
            onApply={(next) => {
              applyCollectionFilter(next);
            }}
          />
        )}
        onSelectTab={(tab) => {
          manualTabPicked.set(true);
          selectedIds.set([]);
          selecting.set(false);
          activeTab.set(tab);
        }}
        onToggleFollow={() => {
          if (userId) toggleFollow(userId, profile()?.name ?? item.displayTitle);
        }}
        onToggleMute={(next) => {
          if (!userId) return;
          isMuted.set(next);
          void toggleArtistMuteRpc(
            userId,
            profile()?.name ?? item.displayTitle,
            next,
          ).catch(() => isMuted.set(!next));
        }}
        onCycleLayout={cycleLayout}
        onToggleFilter={() => openCollectionFilter(false)}
        onSelectTag={(tag) =>
          applyCollectionFilter({ ...collectionFilter(), tag })
        }
        onRemoveFilterChip={(dimKey) =>
          applyCollectionFilter(
            clearUnifiedFilterDimension(collectionFilter(), dimKey),
          )
        }
        onClearFilter={() => applyCollectionFilter(EMPTY_PTILO_UNIFIED_FILTER)}
        onToggleSelect={toggleSelect}
        onScopedSearch={() => openCollectionFilter(true)}
        onOpenRelated={openRelated}
        onCloseRelated={() => relatedOpen.set(false)}
        onRefreshRelated={() => void loadRelated(true)}
        onOpenRelatedArtist={(aid, name) => {
          relatedOpen.set(false);
          b.openArtist(aid, name);
        }}
        onToggleRelatedFollow={(aid) => {
          const targetId = parsePixivUserId(aid);
          if (!targetId) return;
          const target = relatedArtists().find((u) => u.artistId === aid);
          if (target) toggleFollow(targetId, target.name);
        }}
        onOpenNovel={(novel) => {
          b.openNovel(`novel:${novel.id}`, novel.title, novel.coverUrl);
        }}
        onOpenNovelSeries={(group) => {
          if (group.seriesId) {
            b.openNovelSeries(String(group.seriesId), group.title);
          }
        }}
        onOpenNovelSeriesByTitle={(title, sid) => {
          if (sid) b.openNovelSeries(String(sid), title);
        }}
        onLoadMoreWorks={() => void loadMoreIllusts()}
        onRefresh={refresh}
        onRetry={() => void loadAll(true)}
        stageHostsWindowActions={props.compact() || b.windowMode() === "floating"}
        onToggleFloating={b.toggleFloating}
        onCollapseBubble={() => b.setWindowMode("collapsed")}
        onBack={b.navigateBackInWorkspace}
        onClose={() => b.dismiss(item.workspaceId)}
        onSelectAll={handleSelectAll}
        onBatchBookmark={() => void applySelected("bookmark")}
        onBatchKeep={() => void applySelected("keep")}
        onBatchDownload={() => void applySelected("download")}
        onExitSelection={() => {
          selecting.set(false);
          selectedIds.set([]);
        }}
      >
        {renderWorksGrid()}
      </PtiloArtistWorkspace>
      {densityOpen() ? <PtiloFeedDensityPopover
        testID="artist-density-popover" open={densityOpen} onOpenChange={value => densityOpen.set(value)}
        anchorTop={58} anchorRight={12} {...bindFeedDensityPanelProps(density)}
        onSetLayoutMode={mode => { squareGrid.set(false); density.setLayoutMode(mode); }}
        showTimeline={false} showDesktopOnly={!props.compact()} showWeightedWall={false}
      /> : null}
      {browserFailed() ? <Dialog open title={tr("artist.browserFailed")} onDismiss={() => browserFailed.set(false)}>
        <Button label={tr("common.close")} onPress={() => browserFailed.set(false)} />
      </Dialog> : null}
      {reviewOpen() && filteredWorks().length ? (
        <View class="absolute inset-0 p-[12px] gap-[8px]" style={{zIndex: 5, backgroundColor: theme().colors.surface}}>
          <View class="flex-row items-center">
            <Text class="flex-1" style={{color: theme().colors.onSurface}}>{profile()?.name ?? item.displayTitle}</Text>
            <Button label={tr("common.close")} onPress={() => reviewOpen.set(false)} />
          </View>
          <ReviewStack artworks={reviewItems()} currentIndex={reviewIndex()}
            onAdvanceIndex={index => reviewIndex.set(index)}
            onOpenDetail={({id}) => {
              const art = reviewArt(id);
              if (art) { reviewOpen.set(false); props.onOpenDetail(id, art); }
            }}
            onToggleBookmark={({id}) => { const art = reviewArt(id); if (art) pages.onToggleBookmark(id, art); }}
            onToggleKeep={({id}) => { const art = reviewArt(id); if (art) pages.onToggleKeep(art); }}
          />
        </View>
      ) : null}
    </View>
  );
}
