part of 'ptilo_interactive_workspace.dart';

extension _PtiloMobileRecommendFeed on _PtiloInteractiveWorkspaceState {
  Widget _buildMobileRecommendFeed() {
    final scheme = Theme.of(context).colorScheme;
    final works = _controller.visibleFeedArtworks;
    return M3RefreshIndicator(
      onRefresh: _controller.hydrateFromBackend,
      child: CustomScrollView(
        slivers: [
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(14, 10, 14, 8),
            sliver: SliverToBoxAdapter(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    children: [
                      Container(
                        width: 28,
                        height: 28,
                        decoration: BoxDecoration(
                          color: scheme.primaryContainer,
                          borderRadius: BorderRadius.circular(10),
                        ),
                        alignment: Alignment.center,
                        child: PtiloVectorIcon(
                          PtiloVectorIconData.icLauncherMonochrome,
                          size: 20,
                          color: scheme.onPrimaryContainer,
                        ),
                      ),
                      const SizedBox(width: 8),
                      Text(
                        'Ptilo',
                        style: Theme.of(context).textTheme.titleMedium
                            ?.copyWith(fontWeight: FontWeight.w800),
                      ),
                      const Spacer(),
                      PtiloStandaloneIconSquare(
                        vectorIcon: PtiloVectorIconData.backup,
                        size: 34,
                        onTap: _controller.triggerCloudSync,
                      ),
                      const SizedBox(width: 6),
                      PtiloStandaloneIconSquare(
                        vectorIcon: PtiloVectorIconData.settings,
                        size: 34,
                        onTap: () => _onSelectTab(PtiloTab.settings),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  PtiloDiscoverSegments(
                    selectedIndex: _mobileSegmentIndex,
                    onChanged: _selectMobileSegment,
                  ),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      PtiloStandaloneIconSquare(
                        vectorIcon: PtiloVectorIconData.listView,
                        size: 34,
                        onTap: _controller.cycleLayoutMode,
                        onLongPress: _showLayoutDensityPopover,
                      ),
                      const SizedBox(width: 6),
                      PtiloStandaloneIconSquare(
                        vectorIcon: PtiloVectorIconData.gridView,
                        size: 34,
                        onTap: _showLayoutDensityPopover,
                      ),
                      const SizedBox(width: 6),
                      PtiloStandaloneIconSquare(
                        vectorIcon: PtiloVectorIconData.play,
                        size: 34,
                        onTap: () => _onSelectTab(PtiloTab.quickReview),
                      ),
                      const SizedBox(width: 6),
                      PtiloStandaloneIconSquare(
                        vectorIcon: PtiloVectorIconData.r18Badge,
                        size: 34,
                        onTap: () => _onSelectTab(PtiloTab.ranking),
                      ),
                      const SizedBox(width: 6),
                      PtiloStandaloneIconSquare(
                        vectorIcon: PtiloVectorIconData.refresh,
                        size: 34,
                        onTap: _controller.hydrateFromBackend,
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Container(
                        width: 6,
                        height: 6,
                        decoration: BoxDecoration(
                          color: scheme.primary,
                          shape: BoxShape.circle,
                        ),
                      ),
                      const SizedBox(width: 6),
                      Text(
                        '今日排行榜',
                        style: Theme.of(context).textTheme.titleSmall
                            ?.copyWith(fontWeight: FontWeight.w700),
                      ),
                      const Spacer(),
                      GestureDetector(
                        onTap: () => _onSelectTab(PtiloTab.ranking),
                        child: Text(
                          '查看更多 >',
                          style: Theme.of(context).textTheme.labelSmall
                              ?.copyWith(
                                color: scheme.primary,
                                fontWeight: FontWeight.w600,
                              ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  SizedBox(
                    height: 146,
                    child: ListView.separated(
                      scrollDirection: Axis.horizontal,
                      itemCount: works.length.clamp(0, 6),
                      separatorBuilder: (_, _) => const SizedBox(width: 10),
                      itemBuilder: (context, index) {
                        final art = works[index];
                        return PtiloMobileRankMiniCard(
                          rank: index + 1,
                          artwork: art,
                          client: _controller.client,
                          onTap: () => _openDetail(art),
                        );
                      },
                    ),
                  ),
                ],
              ),
            ),
          ),
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(14, 6, 14, 88),
            sliver: SliverToBoxAdapter(
              child: PtiloMasonryGrid<PtiloArtworkItem>(
                items: works,
                columnCount:
                    _controller.layoutMode == PtiloFeedLayoutMode.stream
                    ? 1
                    : 2,
                mainAxisSpacing: 10,
                crossAxisSpacing: 10,
                aspectRatioOf: (art) => computePtiloAspectRatio(
                  width: art.width,
                  height: art.height,
                  mode: _controller.cardAspectMode,
                ),
                itemBuilder: (context, art, _) => PtiloOverlayArtworkCard(
                  artwork: art,
                  client: _controller.client,
                  sourcePrefix: 'mobile',
                  bookmarkCue: _controller.bookmarkCue,
                  bookmarked: _controller.bookmarkedIds.contains(art.id),
                  isKept: _controller.keptIds.contains(art.numericId),
                  infoStyle: _controller.cardInfoStyle,
                  enableMultiCarousel: _controller.masonryMultiImageCarousel,
                  aspectRatio: computePtiloAspectRatio(
                    width: art.width,
                    height: art.height,
                    mode: _controller.cardAspectMode,
                  ),
                  favoriteTags: _controller.favoriteTags,
                  blockedTags: _controller.mutedTags.toSet(),
                  onOpenDetail: () => _openDetail(art),
                  onOpenPage: (idx) => _openDetail(art, page: idx),
                  onToggleBookmark: () => _controller.toggleBookmark(art),
                  onOpenArtist: () => _controller.openArtistBubble(
                    art.artistId,
                    art.artistName,
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
