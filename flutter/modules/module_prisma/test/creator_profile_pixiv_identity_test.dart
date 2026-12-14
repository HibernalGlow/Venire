import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:module_prisma/src/creator_ui/creator_profile_page.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_source_contracts/venire_source_contracts.dart';

class _IdentityFakeCatalog implements CreatorCatalogCapability {
  _IdentityFakeCatalog(this.profileBuilder) {
    _favController.add(_favorites);
  }

  final CreatorProfile Function(CreatorRef ref) profileBuilder;
  final _favController = StreamController<Set<CreatorRef>>.broadcast();
  final Set<CreatorRef> _favorites = <CreatorRef>{};

  @override
  Future<CreatorPage> listCreators({
    CreatorQuery query = const CreatorQuery(),
  }) async => CreatorPage(items: const [], page: query.page, hasMore: false);

  @override
  Future<List<CreatorSummary>> recommendedCreators() async => const [];

  @override
  Future<CreatorProfile> fetchCreator(CreatorRef ref) async =>
      profileBuilder(ref);

  @override
  Future<CreatorWorksPage> fetchWorks(
    CreatorRef ref, {
    int offset = 0,
    CreatorWorkFilter filter = CreatorWorkFilter.all,
  }) async => const CreatorWorksPage(items: [], offset: 0, hasMore: false);

  @override
  Future<void> toggleFavorite(CreatorRef ref) async {
    if (!_favorites.remove(ref)) _favorites.add(ref);
    _favController.add(Set<CreatorRef>.of(_favorites));
  }

  @override
  Stream<Set<CreatorRef>> watchFavorites() async* {
    yield Set<CreatorRef>.of(_favorites);
    yield* _favController.stream;
  }

  void dispose() => _favController.close();
}

void main() {
  testWidgets(
    'Fanbox creator resolves Pixiv UID directly, renders Pixiv icon, and reports unfollowed metadata',
    (tester) async {
      await tester.binding.setSurfaceSize(const Size(1280, 900));
      addTearDown(() => tester.binding.setSurfaceSize(null));

      final catalog = _IdentityFakeCatalog(
        (ref) => CreatorProfile(
          ref: ref,
          name: 'Fanbox Creator',
          displayName: 'Fanbox Alias',
          url: 'https://kemono.cr/fanbox/user/123456',
          links: const [
            SourceCreatorLink(
              id: '999',
              service: 'patreon',
              name: 'PatreonAlias',
            ),
          ],
          announcements: const [
            SourceCreatorAnnouncement(
              service: 'fanbox',
              userId: '123456',
              content: 'Main X: https://x.com/demo_artist',
            ),
          ],
        ),
      );
      addTearDown(catalog.dispose);

      String? openedPixivUid;
      var openPixivCalls = 0;
      String? tappedUrl;
      String? reportedBio;
      List<String>? reportedUrls;
      List<String>? reportedAliases;

      await tester.pumpWidget(
        MaterialApp(
          debugShowCheckedModeBanner: false,
          theme: const ExpressiveThemePack().buildTheme(
            preset: VenirePalettePreset.ptiloSage,
            brightness: Brightness.light,
          ),
          home: VenireMotionScope(
            tier: VenireMotionTier.off,
            child: CreatorProfilePage(
              catalog: catalog,
              creator: const CreatorRef(
                providerId: 'pawchive',
                service: 'fanbox',
                creatorId: '123456',
              ),
              initialName: 'Fanbox Creator',
              isFavorite: false,
              persistWorkspaceConfig: false,
              onOpenWork: (_, _, _) {},
              onOpenLink: (_) {},
              onOpenPixiv: (uid) {
                openPixivCalls++;
                openedPixivUid = uid;
              },
              onTapCreatorLink: (url) => tappedUrl = url,
              onProfileLoaded: (bio, urls, aliases) {
                reportedBio = bio;
                reportedUrls = urls;
                reportedAliases = aliases;
              },
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(reportedBio, contains('https://x.com/demo_artist'));
      expect(
        reportedUrls,
        containsAll([
          'https://www.pixiv.net/users/123456',
          'https://x.com/demo_artist',
          'https://www.patreon.com/user?u=999',
        ]),
      );
      expect(
        reportedAliases,
        containsAll(['Fanbox Creator', 'Fanbox Alias', 'PatreonAlias']),
      );

      final pixivBtn = find.byKey(
        const ValueKey('creator_profile_header_pixiv_btn'),
      );
      expect(pixivBtn, findsOneWidget);
      final resolvedGlyph = tester.widget<GlyphIcon>(
        find.descendant(of: pixivBtn, matching: find.byType(GlyphIcon)),
      );
      expect(resolvedGlyph.glyph, AppGlyphs.pixiv);
      await tester.tap(pixivBtn);
      await tester.pumpAndSettle();
      expect(openPixivCalls, 1);
      expect(openedPixivUid, '123456');

      final linkChip = find.byKey(
        const ValueKey('creator_profile_link_patreon_999'),
      );
      expect(linkChip, findsOneWidget);
      await tester.tap(linkChip);
      await tester.pumpAndSettle();
      expect(tappedUrl, 'https://kemono.cr/patreon/user/999');
      expect(tester.takeException(), isNull);
    },
  );

  for (final size in const [Size(360, 800), Size(1280, 800)]) {
    testWidgets(
      'Non-Fanbox creator without Pixiv UID renders default Pixiv icon falling back to search at ${size.width.toInt()}dp',
      (tester) async {
        await tester.binding.setSurfaceSize(size);
        addTearDown(() => tester.binding.setSurfaceSize(null));

        final catalog = _IdentityFakeCatalog(
          (ref) => CreatorProfile(
            ref: ref,
            name: 'Patreon Creator',
            url: 'https://kemono.cr/patreon/user/77777',
          ),
        );
        addTearDown(catalog.dispose);

        String? openedPixivUid = 'sentinel';
        var openPixivCalls = 0;

        await tester.pumpWidget(
          MaterialApp(
            debugShowCheckedModeBanner: false,
            theme: const ExpressiveThemePack().buildTheme(
              preset: VenirePalettePreset.ptiloSage,
              brightness: Brightness.light,
            ),
            home: VenireMotionScope(
              tier: VenireMotionTier.off,
              child: CreatorProfilePage(
                catalog: catalog,
                creator: const CreatorRef(
                  providerId: 'pawchive',
                  service: 'patreon',
                  creatorId: '77777',
                ),
                initialName: 'Patreon Creator',
                isFavorite: false,
                persistWorkspaceConfig: false,
                onOpenWork: (_, _, _) {},
                onOpenLink: (_) {},
                onOpenPixiv: (uid) {
                  openPixivCalls++;
                  openedPixivUid = uid;
                },
              ),
            ),
          ),
        );
        await tester.pumpAndSettle();

        final pixivBtn = find.byKey(
          const ValueKey('creator_profile_header_pixiv_btn'),
        );
        expect(pixivBtn, findsOneWidget);
        final glyph = tester.widget<GlyphIcon>(
          find.descendant(of: pixivBtn, matching: find.byType(GlyphIcon)),
        );
        expect(glyph.glyph, AppGlyphs.pixivSearch);
        expect(glyph.color, isNotNull);
        expect(glyph.color!.a, lessThan(0.7));
        await tester.tap(pixivBtn);
        await tester.pumpAndSettle();
        expect(openPixivCalls, 1);
        expect(openedPixivUid, isNull);
        expect(tester.takeException(), isNull);
      },
    );
  }
}
