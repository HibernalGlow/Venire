import 'dart:async';
import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:otoban_browser/otoban_browser.dart';
import 'package:ptilo_flutter/features/detail/ptilo_detail_and_workspace_views.dart';
import 'package:ptilo_flutter/features/web_media/ptilo_browser_bubble.dart';
import 'package:ptilo_flutter/features/web_media/ptilo_web_media_browser.dart';
import 'package:ptilo_flutter/features/web_media/ptilo_web_media_models.dart';
import 'package:ptilo_flutter/features/web_media/ptilo_web_media_work_mapper.dart';
import 'package:ptilo_flutter/i18n/strings.g.dart' as ptilo_i18n;
import 'package:ptilo_flutter/workspace/ptilo_workspace_controller.dart';
import 'package:venire_browser/venire_browser.dart';
import 'package:zephyr/service/reader/external_reader_media.dart';
import 'package:zephyr/workspace/cubit/workspace_cubit.dart';
import 'package:zephyr/workspace/registry/workspace_ids.dart';
import 'package:zephyr/workspace/registry/workspace_panel_registry.dart';
import 'package:zephyr/workspace/widgets/containers/embedded_browser_lane.dart';

/// Wraps the real [VenireBrowser] inside [PtiloWebMediaBrowserLauncher] so the
/// dual-host test exercises genuine Otoban controllers without platform WebViews.
final class _VenireBrowserTestLauncher implements PtiloWebMediaBrowserLauncher {
  _VenireBrowserTestLauncher({
    required this.cookieLookup,
    required this.onRequestExit,
  });

  final OtobanCookieHeaderLookup cookieLookup;
  final VoidCallback onRequestExit;

  @override
  Widget buildBrowser({
    required Uri initialUrl,
    required ValueChanged<PtiloWebMediaScanResult> onMediaSelected,
    Widget? toolbarTrailing,
  }) => VenireBrowser(
    initialUrl: initialUrl,
    cookieLookup: cookieLookup,
    onRequestExitBrowser: onRequestExit,
    toolbarTrailing: toolbarTrailing,
    onSendToReader: (selection) =>
        onMediaSelected(ptiloBrowserSelection(selection)),
    webViewBuilder: (_, tab, _) => Text('ptilo-tab:${tab.url}'),
  );
}

void main() {
  testWidgets(
    'Rossi lane and Ptilo bubble coexist with isolated navigation, selection menus, media sends, reverse close, and reopen',
    (tester) async {
      tester.view.physicalSize = const Size(2000, 1000);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);

      final rossi = WorkspaceCubit();
      final ptilo = PtiloWorkspaceController();
      final rossiEdit = TextEditingController(
        text: 'rossi.example.test/nav-from-menu',
      );
      final ptiloEdit = TextEditingController(
        text: 'ptilo.example.test/nav-from-menu',
      );
      addTearDown(() {
        PtiloWebMediaWorkRegistry.instance.clearForTest();
        rossi.close();
        ptilo.dispose();
        rossiEdit.dispose();
        ptiloEdit.dispose();
      });

      final panelDef = WorkspacePanelRegistry.I.find(WorkspacePanelId.browser)!;
      final browserSide = WorkspacePanelRegistry.I
          .effectivePanelLayout(panelDef, rossi.state.board)
          .side;

      PtiloWebMediaBrowserLauncher ptiloLauncher() =>
          _VenireBrowserTestLauncher(
            cookieLookup: (uri) async => 'ptilo-secret=${uri.path}',
            onRequestExit: () {
              final id = ptilo.bubbles.selectedWorkspaceId;
              if (id != null) ptilo.bubbles.dismissWorkspace(id);
            },
          );

      await tester.pumpWidget(
        ptilo_i18n.TranslationProvider(
          child: BlocProvider.value(
            value: rossi,
            child: MaterialApp(
              home: Scaffold(
                body: Row(
                  children: [
                    // Left: Rossi host (selection input + embedded browser lane)
                    Expanded(
                      child: Column(
                        children: [
                          Builder(
                            builder: (context) => TextField(
                              key: const ValueKey('rossi_input'),
                              controller: rossiEdit,
                              contextMenuBuilder: browserTextMenu(
                                label: browserLabel(context),
                                onOpen: (uri) =>
                                    openRossiBrowser(context, initialUrl: uri),
                              ),
                            ),
                          ),
                          Expanded(
                            child: BlocBuilder<WorkspaceCubit, dynamic>(
                              builder: (context, _) {
                                final visible =
                                    rossi.state.activePanel[browserSide
                                        .laneId] ==
                                    WorkspacePanelId.browser;
                                if (!visible) return const SizedBox.shrink();
                                return EmbeddedBrowserLane(
                                  cookieLookup: (uri) async =>
                                      'rossi-secret=${uri.path}',
                                  webViewBuilder: (_, tab, _) =>
                                      Text('rossi-tab:${tab.url}'),
                                );
                              },
                            ),
                          ),
                        ],
                      ),
                    ),
                    // Right: Ptilo host (selection input + bubble workspace host)
                    Expanded(
                      child: Column(
                        children: [
                          Builder(
                            builder: (context) => TextField(
                              key: const ValueKey('ptilo_input'),
                              controller: ptiloEdit,
                              contextMenuBuilder: browserTextMenu(
                                label: browserLabel(context),
                                onOpen: (uri) => openPtiloBrowserBubble(
                                  context,
                                  ptilo.bubbles,
                                  initialUrl: uri,
                                  launcher: ptiloLauncher(),
                                ),
                              ),
                            ),
                          ),
                          Expanded(
                            child: ListenableBuilder(
                              listenable: ptilo.bubbles,
                              builder: (_, _) => PtiloBubbleWorkspaceHost(
                                controller: ptilo,
                                onOpenDetail: (_) => fail(
                                  'Ptilo browser bubble must not touch main detail',
                                ),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      );

      // 1. Open both hosts simultaneously with independent URLs.
      final rossiCtx = tester.element(
        find.byKey(const ValueKey('rossi_input')),
      );
      final ptiloCtx = tester.element(
        find.byKey(const ValueKey('ptilo_input')),
      );
      openRossiBrowser(
        rossiCtx,
        initialUrl: Uri.parse('https://rossi.example.test/page1'),
      );
      openPtiloBrowserBubble(
        ptiloCtx,
        ptilo.bubbles,
        initialUrl: Uri.parse('https://ptilo.example.test/page1?token=secret'),
        launcher: ptiloLauncher(),
      );
      await tester.pumpAndSettle();

      final initialBrowsers = tester
          .widgetList<OtobanBrowser>(find.byType(OtobanBrowser))
          .toList();
      expect(initialBrowsers, hasLength(2));
      final rossiBrowser = initialBrowsers.first;
      final ptiloBrowser = initialBrowsers.last;
      expect(rossiBrowser.controller, isNot(same(ptiloBrowser.controller)));
      expect(
        rossiBrowser.controller!.store,
        isNot(same(ptiloBrowser.controller!.store)),
      );
      expect(
        find.text('rossi-tab:https://rossi.example.test/page1'),
        findsOneWidget,
      );
      expect(
        find.text('ptilo-tab:https://ptilo.example.test/page1?token=secret'),
        findsOneWidget,
      );

      // 2. Context menu selection in Rossi affects only Rossi.
      await tester.tap(find.byKey(const ValueKey('rossi_input')));
      rossiEdit.selection = TextSelection(
        baseOffset: 0,
        extentOffset: rossiEdit.text.length,
      );
      await tester.pump();
      final rossiEditable = tester.state<EditableTextState>(
        find.descendant(
          of: find.byKey(const ValueKey('rossi_input')),
          matching: find.byType(EditableText),
        ),
      );
      rossiEditable.showToolbar();
      await tester.pumpAndSettle();
      expect(find.text('Copy'), findsOneWidget);
      await tester.tap(find.text(browserLabel(rossiCtx)));
      await tester.pumpAndSettle();

      expect(rossiBrowser.controller!.tabs.tabs, hasLength(2));
      expect(ptiloBrowser.controller!.tabs.tabs, hasLength(1));
      expect(
        find.text('rossi-tab:https://rossi.example.test/nav-from-menu'),
        findsOneWidget,
      );

      // Non-web scheme must not show Browser action in Ptilo input.
      ptiloEdit.text = 'javascript:alert(1)';
      await tester.tap(find.byKey(const ValueKey('ptilo_input')));
      ptiloEdit.selection = TextSelection(
        baseOffset: 0,
        extentOffset: ptiloEdit.text.length,
      );
      await tester.pump();
      final ptiloEditable = tester.state<EditableTextState>(
        find.descendant(
          of: find.byKey(const ValueKey('ptilo_input')),
          matching: find.byType(EditableText),
        ),
      );
      ptiloEditable.showToolbar();
      await tester.pumpAndSettle();
      expect(find.text(browserLabel(ptiloCtx)), findsNothing);
      ptiloEditable.hideToolbar();
      await tester.pumpAndSettle();

      // 3. Send media from Rossi -> Reader, and from Ptilo -> bubble detail, with isolated credentials.
      final rossiPage = Uri.parse('https://rossi.example.test/nav-from-menu');
      final rossiPick = OtobanMediaCollection(
        pageUri: rossiPage,
        pageTitle: 'Rossi Gallery',
        items: [
          OtobanMediaItem(
            uri: Uri.parse('https://cdn.rossi.test/r1.jpg'),
            type: OtobanMediaType.image,
            pageUri: rossiPage,
            pageTitle: 'Rossi Gallery',
          ),
        ],
      );
      rossiBrowser.onSendToReader(rossiPick);
      await tester.pumpAndSettle();
      expect(rossiPick.isReleased, isTrue);
      expect(rossi.state.readerTarget, isNotNull);
      expect(ptilo.bubbles.activeWorkspace?.activeLocalDetailId, isNull);

      final rossiEntry = ExternalReaderMediaRegistry.instance.lookup(
        'webpage',
        rossi.state.readerTarget!.comicId,
      )!;
      expect(
        (await rossiEntry.resolveHeadersFor(
          'https://cdn.rossi.test/r1.jpg',
        ))['Cookie'],
        'rossi-secret=/r1.jpg',
      );

      // 4. Reverse close: close Rossi first, verify Ptilo keeps its tab & sends media cleanly.
      rossiBrowser.onRequestExitBrowser?.call();
      rossi.closeReader();
      await tester.pumpAndSettle();
      expect(
        await rossiEntry.resolveHeadersFor('https://cdn.rossi.test/r1.jpg'),
        isEmpty,
      );
      expect(
        WorkspacePanelRegistry.I
            .effectivePanelLayout(panelDef, rossi.state.board)
            .visible,
        isFalse,
      );
      expect(
        find.text('ptilo-tab:https://ptilo.example.test/page1?token=secret'),
        findsOneWidget,
      );

      // Late send on closed Rossi browser is rejected cleanly.
      final lateRossiPick = OtobanMediaCollection(
        pageUri: rossiPage,
        pageTitle: 'Late Rossi',
        items: [
          OtobanMediaItem(
            uri: Uri.parse('https://cdn.rossi.test/late.jpg'),
            type: OtobanMediaType.image,
            pageUri: rossiPage,
            pageTitle: 'Late Rossi',
          ),
        ],
      );
      rossiBrowser.onSendToReader(lateRossiPick);
      await tester.pumpAndSettle();
      expect(lateRossiPick.isReleased, isTrue);
      expect(rossi.state.readerTarget, isNull);

      // Ptilo still sends media to its own bubble detail with Ptilo-only credentials.
      final ptiloPage = Uri.parse(
        'https://ptilo.example.test/page1?token=secret',
      );
      final ptiloPick = OtobanMediaCollection(
        pageUri: ptiloPage,
        pageTitle: 'Ptilo Article',
        items: [
          OtobanMediaItem(
            uri: Uri.parse('https://cdn.ptilo.test/p1.png'),
            type: OtobanMediaType.image,
            pageUri: ptiloPage,
            pageTitle: 'Ptilo Article',
          ),
        ],
      );
      ptiloBrowser.onSendToReader(ptiloPick);
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 500));
      expect(ptiloPick.isReleased, isTrue);

      final bubbleId = ptilo.bubbles.selectedWorkspaceId!;
      final workId = ptilo.bubbles.activeWorkspace!.activeLocalDetailId!;
      final artwork = ptilo.bubbleDetail(bubbleId, workId)!.artwork;
      final ptiloLease = PtiloWebMediaWorkRegistry.instance
          .resolveReaderHeadersFor(artwork, 'https://cdn.ptilo.test/p1.png');
      expect(ptiloLease['Cookie'], 'ptilo-secret=/p1.png');
      expect(jsonEncode(ptilo.bubbles.toJson()), isNot(contains('secret')));

      // Close Ptilo bubble: credentials cleared and late callback rejected.
      ptilo.bubbles.dismissWorkspace(bubbleId);
      await tester.pumpAndSettle();
      expect(ptiloLease, isEmpty);
      expect(find.text('ptilo-tab:$ptiloPage'), findsNothing);
      expect(
        ptilo.bubbles.workspaces.any((item) => item.workspaceId == bubbleId),
        isFalse,
      );

      final latePtiloPick = OtobanMediaCollection(
        pageUri: ptiloPage,
        pageTitle: 'Late Ptilo',
        items: [
          OtobanMediaItem(
            uri: Uri.parse('https://cdn.ptilo.test/late.png'),
            type: OtobanMediaType.image,
            pageUri: ptiloPage,
            pageTitle: 'Late Ptilo',
          ),
        ],
      );
      ptiloBrowser.onSendToReader(latePtiloPick);
      await tester.pumpAndSettle();
      expect(latePtiloPick.isReleased, isTrue);
      expect(
        ptilo.bubbles.workspaces.any((item) => item.workspaceId == bubbleId),
        isFalse,
      );

      // 5. Reopen both hosts cleanly after closing both.
      openRossiBrowser(
        rossiCtx,
        initialUrl: Uri.parse('https://rossi.example.test/reopened'),
      );
      openPtiloBrowserBubble(
        ptiloCtx,
        ptilo.bubbles,
        initialUrl: Uri.parse('https://ptilo.example.test/reopened'),
        launcher: ptiloLauncher(),
      );
      await tester.pumpAndSettle();
      expect(
        find.text('rossi-tab:https://rossi.example.test/reopened'),
        findsOneWidget,
      );
      expect(
        find.text('ptilo-tab:https://ptilo.example.test/reopened'),
        findsOneWidget,
      );
      await tester.pumpWidget(const SizedBox.shrink());
      await tester.pumpAndSettle();
    },
  );
}
