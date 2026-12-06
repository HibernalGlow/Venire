import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:module_ptilo/module_ptilo.dart';
import 'package:module_ptilo/src/ptilo_artist_and_tag_badges.dart';

import 'package:module_ptilo/src/ptilo_async_image.dart';
import 'package:module_ptilo/src/ptilo_detail_illust_modes.dart';
import 'package:module_ptilo/src/ptilo_discover_view.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';

const _pages = [
  'https://i.pximg.net/img-original/9001_p0.jpg',
  'https://i.pximg.net/img-original/9001_p1.jpg',
];
const _art = PtiloArtworkItem(
  id: '9001',
  title: 'Reader handoff fixture',
  translatedTitle: '',
  artistId: '1234',
  artistName: 'Artist',
  translatedArtistName: '',
  width: 800,
  height: 1200,
  pageCount: 2,
  bookmarkCount: 0,
  tags: ['test'],
  topColor: Colors.black,
  bottomColor: Colors.black,
  artistStatus: ArtistStatusSnapshot(state: ArtistRelationshipState.neutral),
  pageUrls: _pages,
);

final class _ReaderProvider implements VenireEmbeddedImageReaderProvider {
  @override
  ModuleDescriptor get descriptor => const ModuleDescriptor(
    id: 'rossi',
    displayName: 'Rossi',
    summary: '',
    capabilities: {ModuleCapability.mangaReader},
  );

  OpenMediaRequest? receivedRequest;

  @override
  Widget buildImageReader(
    BuildContext context,
    OpenMediaRequest request, {
    ColorScheme? colorScheme,
  }) {
    receivedRequest = request;
    return const Scaffold(body: Text('Inline reader'));
  }

  @override
  void cacheImageReaderPalette({
    ColorScheme? colorScheme,
    ColorScheme? lightScheme,
    ColorScheme? darkScheme,
    ThemeMode? themeMode,
  }) {}

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

final class _LaneDispatcher implements CapabilityDispatcher {
  final requests = <OpenMediaRequest>[];

  @override
  Future<CapabilityResult> dispatch(CapabilityRequest request) async {
    requests.add(request as OpenMediaRequest);
    return const CapabilityResult.ok(handledByModuleId: 'rossi');
  }
}

void main() {
  for (final embedded in [true, false]) {
    testWidgets(
      embedded ? '点详情图片移交中央阅读器泳道，保留 Ptilo 详情' : '独立 Ptilo 点详情图片仍原地复用 Rossi 阅读器',
      (tester) async {
        await tester.binding.setSurfaceSize(const Size(550, 900));
        addTearDown(() => tester.binding.setSurfaceSize(null));
        final provider = _ReaderProvider();
        final dispatcher = _LaneDispatcher();
        final shell = VenireShellController(
          modules: [provider],
          activeModuleId: embedded ? 'rossi' : 'ptilo',
          statusOf: (_) => ModuleStatus.ready,
          switchToModule: (_) async {},
          themeMode: ThemeMode.light,
          preset: VenirePalettePreset.ptiloSage,
          setThemeMode: (_) {},
          setPreset: (_) {},
        );
        addTearDown(shell.dispose);
        final navigator = GlobalKey<NavigatorState>();
        await tester.pumpWidget(
          VenireShellScope(
            controller: shell,
            child: MaterialApp(
              navigatorKey: navigator,
              home: PtiloInteractiveWorkspace(
                dispatcher: dispatcher,
                embedded: embedded,
              ),
            ),
          ),
        );
        await tester.pumpAndSettle();

        // Open the fixture through the same callback as the feed cards,
        // then tap the real detail preview on the second page.
        tester
            .widget<PtiloDiscoverView>(find.byType(PtiloDiscoverView))
            .onOpenDetail(_art, page: 1);
        await tester.pumpAndSettle();
        final detail = find.byType(PtiloIllustInspectorPane);
        final preview = find.descendant(
          of: detail,
          matching: find.byWidgetPredicate(
            (widget) =>
                widget is PtiloAsyncImage &&
                widget.url == _pages[1] &&
                widget.fit == BoxFit.contain,
          ),
        );
        await tester.tap(preview);
        await tester.pumpAndSettle();

        final OpenMediaRequest request;
        if (embedded) {
          expect(dispatcher.requests, hasLength(1));
          request = dispatcher.requests.single;
          expect(provider.receivedRequest, isNull);
          expect(find.byType(VenireImageReaderHost), findsNothing);
          expect(navigator.currentState!.canPop(), isFalse);
          expect(detail, findsOneWidget);
          expect(preview.hitTestable(), findsOneWidget);
        } else {
          expect(dispatcher.requests, isEmpty);
          expect(find.byType(VenireImageReaderHost), findsOneWidget);
          expect(navigator.currentState!.canPop(), isTrue);
          request = provider.receivedRequest!;
          navigator.currentState!.pop();
          await tester.pumpAndSettle();
          expect(detail, findsOneWidget);
        }
        expect(request.uri, 'ptilo://illust/9001');
        expect(request.pageUrls, _pages);
        expect(request.initialPage, 1);
        expect(request.sessionDelegate?.persistInHostHistory, isFalse);
        expect(tester.takeException(), isNull);
      },
    );
  }
}
