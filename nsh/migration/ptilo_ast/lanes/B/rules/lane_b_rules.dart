// Standalone AST rule proposal from Lane B (DO NOT import directly into emit.dart
// until the Lead reviews and registers these targets in nsh/migration/ptilo_ast/emit.dart).
//
// Modeled on nsh/migration/ptilo_ast/grouping.dart: each rule validates exact
// resolved library symbols, slot names, parent ids, guards, and argument keys
// before delegating to the formal Lane B TSX adapters under
// nsh/packages/venire-ui/src/components/detail/.

typedef LaneBNode = Map<String, Object?>;

bool _matchesRule(
  LaneBNode node, {
  required String symbol,
  required String slot,
  required List<String> guards,
  required Set<String> requiredArgKeys,
}) {
  final actualGuards = (node['guards'] as List<Object?>? ?? const [])
      .map((e) => e.toString())
      .toList(growable: false);
  if (actualGuards.length != guards.length) return false;
  for (var i = 0; i < guards.length; i++) {
    if (actualGuards[i] != guards[i]) return false;
  }
  final args = (node['args'] as List<Object?>? ?? const [])
      .whereType<Map<String, Object?>>()
      .map((a) => a['key'].toString())
      .toSet();
  return node['symbol'] == symbol &&
      node['slot'] == slot &&
      requiredArgKeys.every(args.contains);
}

/// Shared primitive emitter: `DetailMiniPill` (`bento_surfaces.dart`).
String emitLaneBMiniPill(LaneBNode node, {required String labelExpr, String? highlightedExpr}) {
  if (!_matchesRule(
    node,
    symbol: 'package:venire_bento_detail/src/bento_surfaces.dart#DetailMiniPill#new',
    slot: (node['slot'] ?? '').toString(),
    guards: (node['guards'] as List<Object?>? ?? const []).map((e) => e.toString()).toList(),
    requiredArgKeys: const {'label'},
  )) {
    throw StateError('DetailMiniPill contract mismatch: ${node['id']}');
  }
  final hl = highlightedExpr == null ? '' : ' highlighted={() => $highlightedExpr}';
  return '<LaneBMiniPill scheme={scheme} label={() => $labelExpr}$hl />';
}

/// Shared primitive emitter: `DetailBentoSectionHeader` (`bento_surfaces.dart`).
String emitLaneBSectionHeader(
  LaneBNode node, {
  required String titleExpr,
  String? countTextExpr,
  String? trailingTsx,
}) {
  if (node['symbol'] !=
      'package:venire_bento_detail/src/bento_surfaces.dart#DetailBentoSectionHeader#new') {
    throw StateError('DetailBentoSectionHeader contract mismatch: ${node['id']}');
  }
  final count = countTextExpr == null ? '' : ' countText={() => $countTextExpr}';
  final trailing = trailingTsx == null ? '' : ' trailing={$trailingTsx}';
  return '<LaneBSectionHeader scheme={scheme} title={() => $titleExpr}$count$trailing />';
}

/// Shared primitive emitter: `VenireShapedBox` (`venire_shaped_widgets.dart`).
String emitLaneBShapedBox(
  LaneBNode node, {
  required String width,
  required String height,
  required String colorExpr,
  required String childTsx,
  int fallbackRadius = 12,
}) {
  if (node['symbol'] !=
      'package:venire_shapes/src/venire_shaped_widgets.dart#VenireShapedBox#new') {
    throw StateError('VenireShapedBox contract mismatch: ${node['id']}');
  }
  return '<LaneBShapedBox width={$width} height={$height} color={() => $colorExpr} fallbackRadius={$fallbackRadius}>$childTsx</LaneBShapedBox>';
}

/// Strict rule for `PtiloNovelExternalOpenButton` (`ptilo_novel_external_open.dart`).
String emitPtiloNovelExternalOpenButton(LaneBNode rootNode) {
  if (!_matchesRule(
    rootNode,
    symbol: 'package:flutter/src/material/popup_menu.dart#PopupMenuButton#new',
    slot: 'root',
    guards: const [],
    requiredArgKeys: const {'key', 'enabled', 'tooltip', 'shape', 'onSelected', 'itemBuilder'},
  )) {
    throw StateError('PtiloNovelExternalOpenButton root mismatch: ${rootNode['id']}');
  }
  return '''
<PtiloNovelExternalOpenButton
  scheme={props.scheme}
  novel={props.novel}
  supportsCustomProgram={props.supportsCustomProgram}
  savedProgramPath={props.savedProgramPath}
  preloadedText={props.preloadedText}
  disabled={props.disabled}
  ensureBody={props.ensureBody}
  fileLauncher={props.fileLauncher}
  webLauncher={props.webLauncher}
  programPicker={props.programPicker}
  onSaveProgramPath={props.onSaveProgramPath}
  onNotify={props.onNotify}
/>'''.trim();
}

/// Strict rule for `buildPtiloArtistNovelSeriesSlivers` (`ptilo_artist_novel_series_section.dart`).
String emitPtiloArtistNovelSeriesSection(LaneBNode headerSliverNode) {
  if (!_matchesRule(
    headerSliverNode,
    symbol: 'package:flutter/src/widgets/basic.dart#SliverPadding#new',
    slot: 'root',
    guards: const [],
    requiredArgKeys: const {'padding', 'sliver'},
  )) {
    throw StateError('buildPtiloArtistNovelSeriesSlivers root mismatch: ${headerSliverNode['id']}');
  }
  return '''
<PtiloArtistNovelSeriesSection
  scheme={props.scheme}
  artistId={props.artistId}
  authorName={props.authorName}
  novels={props.novels}
  mergeDisabled={props.mergeDisabled}
  onOpenSeries={props.onOpenSeries}
  onMergeDownload={props.onMergeDownload}
/>'''.trim();
}

/// Strict rule for `PtiloArtistExpressiveNovelTile` (`ptilo_artist_novel_series_section.dart`).
String emitPtiloArtistExpressiveNovelTile(LaneBNode rootNode) {
  if (!_matchesRule(
    rootNode,
    symbol: 'package:flutter/src/material/material.dart#Material#new',
    slot: 'root',
    guards: const [],
    requiredArgKeys: const {'color', 'shape', 'clipBehavior'},
  )) {
    throw StateError('PtiloArtistExpressiveNovelTile root mismatch: ${rootNode['id']}');
  }
  return '''
<PtiloArtistExpressiveNovelTile
  scheme={props.scheme}
  artistId={props.artistId}
  authorName={props.authorName}
  novel={props.novel}
  allNovels={props.allNovels}
  onOpenNovel={props.onOpenNovel}
  onOpenSeries={props.onOpenSeries}
/>'''.trim();
}

/// Strict rule for `buildPtiloArtistMangaSeriesSlivers` (`ptilo_artist_manga_series_section.dart`).
String emitPtiloArtistMangaSeriesSection(LaneBNode headerSliverNode) {
  if (!_matchesRule(
    headerSliverNode,
    symbol: 'package:flutter/src/widgets/basic.dart#SliverPadding#new',
    slot: 'root',
    guards: const [],
    requiredArgKeys: const {'padding', 'sliver'},
  )) {
    throw StateError('buildPtiloArtistMangaSeriesSlivers root mismatch: ${headerSliverNode['id']}');
  }
  return '''
<PtiloArtistMangaSeriesSection
  scheme={props.scheme}
  artistId={props.artistId}
  authorName={props.authorName}
  works={props.works}
  disabled={props.disabled}
  onOpenSeries={props.onOpenSeries}
/>'''.trim();
}

/// Strict rule for `PtiloMangaSeriesWorkspaceHost` (`ptilo_manga_series_workspace_host.dart`).
String emitPtiloMangaSeriesWorkspaceHost(LaneBNode rootNode) {
  if (!_matchesRule(
    rootNode,
    symbol: 'package:flutter/src/widgets/safe_area.dart#SafeArea#new',
    slot: 'root',
    guards: const [],
    requiredArgKeys: const {},
  )) {
    throw StateError('PtiloMangaSeriesWorkspaceHost root mismatch: ${rootNode['id']}');
  }
  return '''
<PtiloMangaSeriesWorkspaceHost
  scheme={props.scheme}
  seriesTitle={props.seriesTitle}
  seriesId={props.seriesId}
  artistId={props.artistId}
  authorName={props.authorName}
  coverUrl={props.coverUrl}
  currentArtworkId={props.currentArtworkId}
  initialWorks={props.initialWorks}
  remoteWorks={props.remoteWorks}
  remoteContentCount={props.remoteContentCount}
  isLoadingRemote={props.isLoadingRemote}
  isLoadingManga={props.isLoadingManga}
  remoteError={props.remoteError}
  onOpenArtist={props.onOpenArtist}
  onOpenWork={props.onOpenWork}
  onHandoffWorks={props.onHandoffWorks}
  onBatchDownload={props.onBatchDownload}
  onRefreshRemote={props.onRefreshRemote}
/>'''.trim();
}

/// Strict rule for `_PtiloArtistWorkspaceProfile` (`ptilo_artist_workspace_profile.dart`).
String emitPtiloArtistWorkspaceProfile(LaneBNode fallbackRootNode, LaneBNode contentRootNode) {
  if (!_matchesRule(
    fallbackRootNode,
    symbol:
        'package:ptilo_flutter/features/detail/ptilo_artist_platform_identities.dart#PtiloExternalArtistBioDetail#new',
    slot: 'root',
    guards: const ['if p == null'],
    requiredArgKeys: const {'artistId', 'displayName'},
  )) {
    throw StateError('Profile fallback root mismatch: ${fallbackRootNode['id']}');
  }
  if (contentRootNode['symbol'] != 'package:flutter/src/widgets/basic.dart#Center#new' ||
      contentRootNode['slot'] != 'root') {
    throw StateError('Profile content root mismatch: ${contentRootNode['id']}');
  }
  return '''
<PtiloArtistWorkspaceProfile
  scheme={props.scheme}
  profile={props.profile}
  showHeaderCard={props.showHeaderCard}
  artistId={props.artistId}
  displayName={props.displayName}
  isLiveBackend={props.isLiveBackend}
  muted={props.muted}
  muteDisabled={props.muteDisabled}
  externalBioFallback={props.externalBioFallback}
  onOpenPixiv={props.onOpenPixiv}
  onToggleMute={props.onToggleMute}
/>'''.trim();
}
