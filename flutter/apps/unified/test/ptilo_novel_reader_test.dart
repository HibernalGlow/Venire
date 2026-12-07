import 'dart:async';

import 'package:flutter/material.dart' show BackButton;
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:module_ptilo/module_ptilo.dart';
import 'package:module_rossi/module_rossi.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';
import 'package:venire_unified_app/main.dart';

void main() {
  testWidgets('Ptilo opens Fushi in place without adding a workspace', (
    tester,
  ) async {
    await tester.binding.setSurfaceSize(const Size(1440, 900));
    addTearDown(() => tester.binding.setSurfaceSize(null));

    final ptilo = PtiloModule(transport: LoopbackPtiloTransport());
    final appearance = await tester.runAsync(
      () => loadSavedPtiloAppearance(client: ptilo.client),
    );
    await tester.pumpWidget(
      buildUnifiedApp(
        ptiloModule: ptilo,
        savedAppearance: appearance!,
        rossiModule: RossiModule(embeddedFullRossi: false),
        preferredEntryModuleId: 'ptilo',
      ),
    );
    await tester.pumpAndSettle();

    final workspace = find.byType(PtiloInteractiveWorkspace);
    final shell = VenireShellScope.maybeOf(tester.element(workspace))!;
    expect(shell.modules.map((module) => module.descriptor.id), [
      'rossi',
      'ptilo',
    ]);
    await shell.switchToModule('fushi');
    expect(shell.activeModuleId, 'ptilo');

    final novel = await ptilo.client.readNovel(42);
    final state = tester.state(workspace) as dynamic;
    final reading = state.handoffNovelForTest(
      novelId: '42',
      title: novel.title,
      contentText: novel.text,
      authorName: novel.authorName,
    ) as Future<void>;
    unawaited(reading);
    await tester.pumpAndSettle();

    final host = tester.widget<VenireNovelReaderHost>(
      find.byType(VenireNovelReaderHost),
    );
    expect(host.request.uri, 'ptilo://novel/42');
    expect(find.text(novel.text), findsOneWidget);
    expect(find.byKey(const ValueKey('fushi_novel_toc_btn')), findsOneWidget);
    expect(shell.activeModuleId, 'ptilo');
    expect(
      (await shell.dispatcher!.dispatch(host.request)).handledByModuleId,
      'fushi',
    );

    await tester.tap(find.byType(BackButton));
    await tester.pumpAndSettle();
    await reading;
    expect(workspace, findsOneWidget);
    expect(find.byType(VenireNovelReaderHost), findsNothing);
  });
}
