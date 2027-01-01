/**
 * Live Workbench host for the Ptilo Artist Detail Workspace (`item.kind === "artist"`).
 * Binds `PtiloArtistWorkspace` 1:1 to real Rust RPCs via `ptiloArtistClient.ts`.
 */

import { cleanup, computed, effect, signal, untracked, View } from "nsh";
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
import type { AppWorkspacePagesProps } from "./AppWorkspacePages";
import type { AppBubblesController } from "./appBubblesController";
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
import { sharedReactionsBridge } from "./reactionsCruxBridge";
import { VenireReactionInlineRow } from "../../packages/venire-ui/src/components/reactions";
import { detailActions } from "./ptilo/detailActions";
import { downloadArtwork, hydrateArtworkCoverUrls, resolveCachedImageUrl, type LivePtiloArtwork } from "./ptiloBackend";

export interface PtiloArtistBubbleHostProps {
  readonly isArtistFollowed?: (art: Pick<LivePtiloArtwork,"authorId">) => boolean;
  readonly item: WorkspaceBubbleItem;
  readonly bubbles: AppBubblesController;
  readonly pages: Omit<AppWorkspacePagesProps, "compact">;
  readonly onOpenDetail: AppWorkspacePagesProps["onOpenDetail"];
}

export function PtiloArtistBubbleHost(props: PtiloArtistBubbleHostProps) {
  const { item, bubbles: b, pages } = props;
  const userId = parsePixivUserId(item.contentId ?? item.artistId ?? item.workspaceId);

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
  const layoutMode = signal<ArtistLayoutMode>("masonry");
  const loading = signal(true);
  const loadingMore = signal(false);
  const failed = signal(false);

  const profile = signal<PtiloArtistProfileData | null>(null);
  const avatarUrl = signal<string | undefined>(undefined);
  const backgroundUrl = signal<string | undefined>(undefined);
  const followed = (authorId: number) => props.isArtistFollowed?.({authorId}) ?? false;
  const artist = (authorId: number, artistName: string, authorFollowed?: boolean) =>
    ({id: `artist:${authorId}`, authorId, artistName, authorFollowed});
  function toggleFollow(id: number, name: string) {
    void detailActions.run("follow", artist(id, name), followed(id));
  }
  const isMuted = signal(false);

  const illusts = signal<readonly LivePtiloArtwork[]>([]);
  const nextIllustCursor = signal<string | null>(null);
  const manga = signal<readonly LivePtiloArtwork[]>([]);
  const bookmarks = signal<readonly LivePtiloArtwork[]>([]);
  const novels = signal<readonly ArtistNovelItem[]>([]);
  const novelSeries = signal<readonly ArtistNovelSeriesGroup[]>([]);

  const filterOpen = signal(false);
  const activeTag = signal<string | null>(null);

  const selecting = signal(false);
  const selectedIds = signal<readonly string[]>([]);

  const relatedOpen = signal(false);
  const relatedLoading = signal(false);
  const relatedArtists = signal<readonly RelatedArtistSummary[]>([]);

  const viewportWidth = signal(960);

  let generation = 0;
  cleanup(() => {
    generation++;
  });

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

  async function loadAll(forceRefresh = false) {
    if (!userId) {
      failed.set(true);
      loading.set(false);
      return;
    }
    const seq = ++generation;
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
        void resolveCachedImageUrl(bundle.backgroundImageUrl, "pixiv").then(
          (cached) => {
            if (seq === generation && cached) backgroundUrl.set(cached);
          },
        );
      }
      detailActions.hints([...bundle.illusts, ...mangaPage.items,
        artist(userId, bundle.profile?.name ?? item.displayTitle, bundle.isFollowed)]);
      illusts.set(bundle.illusts);
      nextIllustCursor.set(bundle.nextIllustCursor ?? null);
      manga.set(mangaPage.items);
      novels.set(novelData.novels);
      novelSeries.set(novelData.series);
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
      const merged = [...illusts(), ...added];
      illusts.set(merged);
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
      const list = await fetchRelatedArtists(userId);
      if (seq !== generation || scope !== detailActions.currentScope()) return;
      detailActions.hints(list.flatMap(u => {
        const id = parsePixivUserId(u.artistId);
        return id ? [artist(id,u.name,u.isFollowed)] : [];
      }));
      relatedArtists.set(list);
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

  const tagFacets = computed(() => deriveArtistTagFacets(rawTabWorks()));

  const filteredWorks = computed<readonly LivePtiloArtwork[]>(() => {
    const tag = activeTag()?.trim().toLowerCase();
    const list = rawTabWorks();
    if (!tag) return list;
    return list.filter((w) =>
      (w.tags ?? []).some((t) => t.name.toLowerCase() === tag),
    );
  });

  const mangaSeries = computed(() =>
    deriveMangaSeriesGroups(activeTab() === "manga" ? manga() : rawTabWorks()),
  );

  const columns = () => {
    const mode = layoutMode();
    if (mode === "stream") return 1;
    return Math.max(2, Math.floor((viewportWidth() - 24) / 210));
  };

  const cardWidth = () => {
    const cols = columns();
    return Math.max(
      140,
      Math.floor((viewportWidth() - 24 - (cols - 1) * 10) / cols),
    );
  };

  const cardHeight = (art: LivePtiloArtwork) => {
    const mode = layoutMode();
    const w = cardWidth();
    if (mode === "grid") return w;
    if (mode === "stream") return Math.round(w * 0.62);
    const ratio = Math.max(
      0.68,
      Math.min(1.55, (art.height || 1400) / Math.max(1, art.width || 1100)),
    );
    return Math.round(w * ratio);
  };

  const toggleSelectionId = (id: string) => {
    const cur = selectedIds();
    if (cur.includes(id)) {
      selectedIds.set(cur.filter((x) => x !== id));
    } else {
      selectedIds.set([...cur, id]);
    }
  };

  const handleSelectAll = () => {
    const allIds = filteredWorks().map((w) => w.id);
    if (selectedIds().length >= allIds.length && allIds.length > 0) {
      selectedIds.set([]);
    } else {
      selectedIds.set(allIds);
    }
  };

  async function applySelected(action: "bookmark" | "keep" | "download") {
    const scope = detailActions.currentScope();
    const picked = new Set(selectedIds());
    for (const art of filteredWorks()) {
      if (scope !== detailActions.currentScope()) return;
      if (!picked.has(art.id)) continue;
      if (action === "download") await detailActions.run(action,art,false,downloadArtwork);
      else {
        const selected = (action === "keep" ? pages.keptIds() : pages.bookmarkedIds()).includes(art.id);
        await detailActions.run(action,art,selected,undefined,true);
      }
    }
  }

  const cycleLayout = () => {
    const cur = layoutMode();
    layoutMode.set(
      cur === "masonry" ? "grid" : cur === "grid" ? "stream" : "masonry",
    );
  };

  const renderWorksGrid = () => {
    const works = filteredWorks();
    if (works.length === 0) return null;
    const cols = columns();
    const buckets: LivePtiloArtwork[][] = Array.from({ length: cols }, () => []);
    works.forEach((art, idx) => {
      buckets[idx % cols]!.push(art);
    });

    return (
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 10 }}>
        {buckets.map((colItems) => (
          <View style={{ flex: 1, minWidth: 0, flexDirection: "column", gap: 10 }}>
            {colItems.map((art) => {
              const isSelected = selectedIds().includes(art.id);
              return (
                <View
                  style={{
                    borderRadius: 16,
                    borderWidth: selecting() && isSelected ? 2 : 0,
                  }}
                >
                  <PtiloOverlayArtworkCard
                    artwork={art}
                    isDark={pages.isDark}
                    width={cardWidth()}
                    height={cardHeight(art)}
                    resolvePreview={resolveCachedImageUrl}
                    previewSource={art.sourceLabel}
                    bookmarked={() => pages.bookmarkedIds().includes(art.id)}
                    onToggleBookmark={() => pages.onToggleBookmark(art.id, art)}
                    onOpenArtist={() =>
                      b.openArtist(art.authorId, art.artistName)
                    }
                    onOpenDetail={(page) => {
                      if (selecting()) {
                        toggleSelectionId(art.id);
                      } else {
                        props.onOpenDetail(art.id, art, page);
                      }
                    }}
                  />
                </View>
              );
            })}
          </View>
        ))}
      </View>
    );
  };

  return (
    <View
      class="flex-1"
      onLayout={(e) => {
        if (e.bounds.size.width > 0) viewportWidth.set(e.bounds.size.width);
      }}
    >
      <PtiloArtistWorkspace
        artistId={String(userId ?? item.workspaceId)}
        reactionSlot={artistKey && pages.backendReady() && sharedReactionsBridge.account() === pages.activeAccountId()
          ? () => <VenireReactionInlineRow subject="artist" subjectKey={artistKey}
              controller={sharedReactionsBridge} isDark={pages.isDark}/>
          : undefined}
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
        filterOpen={filterOpen()}
        activeTag={activeTag()}
        tagFacets={tagFacets()}
        filteredCount={filteredWorks().length}
        unfilteredCount={rawTabWorks().length}
        mangaSeries={mangaSeries()}
        novelSeries={novelSeries()}
        novels={novels()}
        hasMoreWorks={
          (activeTab() === "all" || activeTab() === "illustrations") &&
          Boolean(nextIllustCursor())
        }
        loadingMoreWorks={loadingMore()}
        relatedSheetOpen={relatedOpen()}
        relatedArtists={relatedArtists().map(u => {
          const id = parsePixivUserId(u.artistId);
          return id ? {...u, isFollowed:followed(id)} : u;
        })}
        relatedLoading={relatedLoading()}
        onSelectTab={(tab) => {
          manualTabPicked.set(true);
          activeTab.set(tab);
          activeTag.set(null);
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
        onToggleFilter={() => filterOpen.set(!filterOpen())}
        onSelectTag={(tag) => activeTag.set(tag)}
        onClearFilter={() => activeTag.set(null)}
        onToggleSelect={() => {
          const next = !selecting();
          selecting.set(next);
          if (!next) selectedIds.set([]);
        }}
        onScopedSearch={() => {
          const name = profile()?.name ?? item.displayTitle;
          if (name) b.openTag(name);
        }}
        onOpenRelated={() => {
          relatedOpen.set(true);
          void loadRelated(false);
        }}
        onCloseRelated={() => relatedOpen.set(false)}
        onRefreshRelated={() => void loadRelated(true)}
        onOpenRelatedArtist={(aid, name) => {
          relatedOpen.set(false);
          b.openArtist(aid, name);
        }}
        onToggleRelatedFollow={(aid) => {
          const targetId = parsePixivUserId(aid);
          if (!targetId) return;
          const target = relatedArtists().find(u => u.artistId === aid);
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
        onRefresh={() => void loadAll(true)}
        onRetry={() => void loadAll(true)}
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
    </View>
  );
}
