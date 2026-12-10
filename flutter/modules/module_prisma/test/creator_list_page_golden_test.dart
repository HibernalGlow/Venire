import 'dart:async';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:module_prisma/src/creator_ui/creator_list_page.dart';
import 'package:venire_design_system/energy.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_source_contracts/venire_source_contracts.dart';

const _goldenFontFamily = 'VenireGoldenCJK';
bool _fontsLoaded = false;

Future<void> _ensureGoldenFontsLoaded() async {
  if (_fontsLoaded) return;
  _fontsLoaded = true;

  final cjkFile = File('/System/Library/Fonts/Hiragino Sans GB.ttc');
  if (cjkFile.existsSync()) {
    final loader = FontLoader(_goldenFontFamily);
    final bytes = await cjkFile.readAsBytes();
    loader.addFont(Future.value(ByteData.sublistView(bytes)));
    await loader.load();
  }

  const iconCandidates = [
    '/opt/homebrew/share/flutter/bin/cache/artifacts/material_fonts/MaterialIcons-Regular.otf',
    '/Users/glow/.local/share/mise/installs/flutter/3.44.8/bin/cache/artifacts/material_fonts/MaterialIcons-Regular.otf',
  ];
  for (final path in iconCandidates) {
    final f = File(path);
    if (f.existsSync()) {
      final iconLoader = FontLoader('MaterialIcons');
      final bytes = await f.readAsBytes();
      iconLoader.addFont(Future.value(ByteData.sublistView(bytes)));
      await iconLoader.load();
      break;
    }
  }
}

class _FakeCreatorCatalog implements CreatorCatalogCapability {
  _FakeCreatorCatalog() {
    _favController.add(_favorites);
  }

  final _favController = StreamController<Set<CreatorRef>>.broadcast();
  final Set<CreatorRef> _favorites = {
    const CreatorRef(providerId: 'pawchive', service: 'fanbox', creatorId: '1'),
    const CreatorRef(providerId: 'pawchive', service: 'patreon', creatorId: '2'),
  };

  static final DateTime _anchor = DateTime(2026, 12, 9, 16, 0);

  static final List<CreatorSummary> _allCreators = [
    CreatorSummary(
      ref: const CreatorRef(
        providerId: 'pawchive',
        service: 'fanbox',
        creatorId: '1',
      ),
      name: 'Anna Anon',
      postCount: 57568,
      updatedAt: DateTime(2026, 10, 20),
    ),
    CreatorSummary(
      ref: const CreatorRef(
        providerId: 'pawchive',
        service: 'patreon',
        creatorId: '2',
      ),
      name: 'Maplestar',
      postCount: 48792,
      updatedAt: _anchor.subtract(const Duration(minutes: 25)),
    ),
    CreatorSummary(
      ref: const CreatorRef(
        providerId: 'pawchive',
        service: 'patreon',
        creatorId: '3',
      ),
      name: 'theobrobine',
      postCount: 45712,
      updatedAt: DateTime(2026, 11, 30),
    ),
    CreatorSummary(
      ref: const CreatorRef(
        providerId: 'pawchive',
        service: 'patreon',
        creatorId: '4',
      ),
      name: 'Xipa',
      postCount: 40269,
      updatedAt: _anchor.subtract(const Duration(minutes: 10)),
    ),
    CreatorSummary(
      ref: const CreatorRef(
        providerId: 'pawchive',
        service: 'fantia',
        creatorId: '5',
      ),
      name: 'SakuraNeko',
      postCount: 19420,
      updatedAt: DateTime(2026, 12, 5),
    ),
    CreatorSummary(
      ref: const CreatorRef(
        providerId: 'pawchive',
        service: 'fanbox',
        creatorId: '6',
      ),
      name: 'Mika Pikazo',
      postCount: 12840,
      updatedAt: DateTime(2026, 12, 7),
    ),
    CreatorSummary(
      ref: const CreatorRef(
        providerId: 'pawchive',
        service: 'gumroad',
        creatorId: '7',
      ),
      name: 'Rella Studio',
      postCount: 8420,
      updatedAt: DateTime(2026, 11, 18),
    ),
    CreatorSummary(
      ref: const CreatorRef(
        providerId: 'pawchive',
        service: 'subscribestar',
        creatorId: '8',
      ),
      name: 'LM7 Archive',
      postCount: 6230,
      updatedAt: DateTime(2026, 12, 1),
    ),
    CreatorSummary(
      ref: const CreatorRef(
        providerId: 'pawchive',
        service: 'discord',
        creatorId: '9',
      ),
      name: 'Krenz Cushart',
      postCount: 5110,
      updatedAt: DateTime(2026, 11, 24),
    ),
  ];

  @override
  Future<CreatorPage> listCreators({
    CreatorQuery query = const CreatorQuery(),
  }) async {
    var list = _allCreators;
    if (query.service != CreatorArchiveService.all) {
      list = list
          .where(
            (c) =>
                c.ref.service.toLowerCase() ==
                query.service.name.toLowerCase(),
          )
          .toList();
    }
    if (query.query.isNotEmpty) {
      final q = query.query.toLowerCase();
      list = list
          .where((c) => c.effectiveName.toLowerCase().contains(q))
          .toList();
    }
    return CreatorPage(items: list, page: query.page, hasMore: false);
  }

  @override
  Future<List<CreatorSummary>> recommendedCreators({int limit = 12}) async =>
      _allCreators.take(5).toList();

  @override
  Future<CreatorProfile> fetchCreator(CreatorRef ref) async => CreatorProfile(
    ref: ref,
    name: ref.creatorId,
  );

  @override
  Future<CreatorWorksPage> fetchWorks(
    CreatorRef ref, {
    int offset = 0,
    CreatorWorkFilter filter = CreatorWorkFilter.all,
  }) async => CreatorWorksPage(items: const [], offset: offset, hasMore: false);

  @override
  Future<bool> isFavorite(CreatorRef ref) async => _favorites.contains(ref);

  @override
  Future<bool> toggleFavorite(CreatorRef ref) async {
    final added = _favorites.add(ref);
    if (!added) _favorites.remove(ref);
    _favController.add(Set<CreatorRef>.of(_favorites));
    return added;
  }

  @override
  Stream<Set<CreatorRef>> watchFavorites() async* {
    yield Set<CreatorRef>.of(_favorites);
    yield* _favController.stream;
  }

  void dispose() {
    _favController.close();
  }
}

ThemeData _withGoldenFont(ThemeData base) => base.copyWith(
  splashFactory: InkRipple.splashFactory,
  textTheme: base.textTheme.apply(fontFamily: _goldenFontFamily),
  primaryTextTheme: base.primaryTextTheme.apply(fontFamily: _goldenFontFamily),
);

Widget _buildHarness({
  required ThemeData theme,
  required CreatorCatalogCapability catalog,
  required Size size,
  VenireTopWorkspaceConfig? workspaceConfig,
}) {
  return MediaQuery(
    data: MediaQueryData(size: size),
    child: MaterialApp(
      debugShowCheckedModeBanner: false,
      theme: _withGoldenFont(theme),
      home: VenireMotionScope(
        tier: VenireMotionTier.off,
        child: CreatorListPage(
          catalog: catalog,
          title: '创作者',
          persistWorkspaceConfig: false,
          initialWorkspaceConfig: workspaceConfig,
          onOpenCreator: (_, _) {},
          onOpenAccounts: () {},
        ),
      ),
    ),
  );
}

Future<void> _settle(WidgetTester tester, {int frames = 8}) async {
  for (var i = 0; i < frames; i++) {
    await tester.pump(const Duration(milliseconds: 50));
  }
}

void main() {
  setUpAll(_ensureGoldenFontsLoaded);
  // 固定相对时间基准，与测试数据锚点一致，避免 "N 天前" 随运行日期漂移。
  setUp(() => CreatorListPage.clock = () => DateTime(2026, 12, 9, 16, 0));
  tearDown(() => CreatorListPage.clock = DateTime.now);

  testWidgets('CreatorListPage visual goldens across themes & customizer', (
    tester,
  ) async {
    const desktopSize = Size(1280, 780);
    tester.view.physicalSize = desktopSize;
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.reset);

    final catalog = _FakeCreatorCatalog();
    addTearDown(catalog.dispose);

    // 1. Expressive Light Desktop
    final expressiveLight = const ExpressiveThemePack().buildTheme(
      preset: VenirePalettePreset.ptiloSage,
      brightness: Brightness.light,
    );
    await tester.pumpWidget(
      KeyedSubtree(
        key: const ValueKey('golden_expressive_light'),
        child: _buildHarness(
          theme: expressiveLight,
          catalog: catalog,
          size: desktopSize,
        ),
      ),
    );
    await _settle(tester);
    await expectLater(
      find.byType(MaterialApp),
      matchesGoldenFile('goldens/creator_list_01_expressive_light_desktop.png'),
    );

    // 2. Expressive Dark Desktop
    final expressiveDark = const ExpressiveThemePack().buildTheme(
      preset: VenirePalettePreset.ptiloSage,
      brightness: Brightness.dark,
    );
    await tester.pumpWidget(
      KeyedSubtree(
        key: const ValueKey('golden_expressive_dark'),
        child: _buildHarness(
          theme: expressiveDark,
          catalog: catalog,
          size: desktopSize,
        ),
      ),
    );
    await _settle(tester);
    await expectLater(
      find.byType(MaterialApp),
      matchesGoldenFile('goldens/creator_list_02_expressive_dark_desktop.png'),
    );

    // 3. EnergyUI Dark Desktop
    final energyDark = const EnergyThemePack().buildTheme(
      preset: VenirePalettePreset.ptiloSage,
      brightness: Brightness.dark,
    );
    await tester.pumpWidget(
      KeyedSubtree(
        key: const ValueKey('golden_energy_dark'),
        child: _buildHarness(
          theme: energyDark,
          catalog: catalog,
          size: desktopSize,
        ),
      ),
    );
    await _settle(tester);
    await expectLater(
      find.byType(MaterialApp),
      matchesGoldenFile('goldens/creator_list_03_energy_dark_desktop.png'),
    );

    // 4. Open Customizable Top Workspace Sheet via overflow menu
    await tester.tap(find.byIcon(Icons.more_horiz_rounded));
    await _settle(tester);
    await tester.tap(find.text('自定义顶部工作区'));
    await _settle(tester);
    expect(find.textContaining('自定义「创作者」顶部工作区'), findsOneWidget);
    await expectLater(
      find.byType(MaterialApp),
      matchesGoldenFile('goldens/creator_list_04_customizer_sheet.png'),
    );

    // Close customizer
    await tester.tap(find.text('取消'));
    await _settle(tester);

    // 5. Mobile Portrait Expressive Light
    const mobileSize = Size(412, 860);
    tester.view.physicalSize = mobileSize;
    await tester.pumpWidget(
      KeyedSubtree(
        key: const ValueKey('golden_expressive_light_mobile'),
        child: _buildHarness(
          theme: expressiveLight,
          catalog: catalog,
          size: mobileSize,
        ),
      ),
    );
    await _settle(tester);
    await expectLater(
      find.byType(MaterialApp),
      matchesGoldenFile('goldens/creator_list_05_expressive_light_mobile.png'),
    );
  });
}
