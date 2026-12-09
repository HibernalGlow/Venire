import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

Widget _host(Widget child) => MaterialApp(home: Scaffold(body: Center(child: child)));

void main() {
  testWidgets('running shows pause, hides resume', (t) async {
    var paused = false;
    await t.pumpWidget(_host(VenireSyncIndicator(
      status: const VenireSyncStatus(phase: VenireSyncPhase.running, processed: 120, pages: 4),
      onPause: () => paused = true,
      onResume: () {},
    )));
    expect(find.text('Syncing'), findsOneWidget);
    expect(find.textContaining('120 items'), findsOneWidget);
    expect(find.byTooltip('Resume'), findsNothing);
    await t.tap(find.byTooltip('Pause'));
    expect(paused, isTrue);
  });

  testWidgets('paused shows resume and retry countdown', (t) async {
    await t.pumpWidget(_host(VenireSyncIndicator(
      status: VenireSyncStatus(
        phase: VenireSyncPhase.paused,
        retryAt: DateTime.now().add(const Duration(seconds: 90)),
      ),
      onResume: () {},
      onPause: () {},
    )));
    expect(find.text('Paused'), findsOneWidget);
    expect(find.textContaining('Retry in 1m'), findsOneWidget);
    expect(find.byTooltip('Resume'), findsOneWidget);
    expect(find.byTooltip('Pause'), findsNothing);
    await t.pumpWidget(const SizedBox());
  });

  testWidgets('error shows retry; strings scope localizes', (t) async {
    await t.pumpWidget(_host(VenireSyncStringsScope(
      strings: const VenireSyncStrings(error: '同步失败'),
      child: VenireSyncIndicator(
        status: const VenireSyncStatus(phase: VenireSyncPhase.error),
        onRetry: () {},
      ),
    )));
    expect(find.text('同步失败'), findsOneWidget);
    expect(find.byTooltip('Retry'), findsOneWidget);
  });

  testWidgets('compact renders label only', (t) async {
    await t.pumpWidget(_host(const VenireSyncIndicator(
      status: VenireSyncStatus(phase: VenireSyncPhase.done),
      compact: true,
    )));
    expect(find.text('Synced'), findsOneWidget);
    expect(find.byType(IconButton), findsNothing);
  });
}
