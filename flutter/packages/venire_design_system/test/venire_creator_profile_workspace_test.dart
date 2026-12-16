import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

void main() {
  testWidgets('renders the complete profile layout around site content', (
    tester,
  ) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: VenireCreatorProfileWorkspace(
          topBar: Text('Creator title'),
          profileHeader: Text('Creator data'),
          tabs: Text('Profile tabs'),
          content: Text('Site timeline'),
        ),
      ),
    );

    expect(find.byType(Scaffold), findsOneWidget);
    expect(find.text('Creator title'), findsOneWidget);
    expect(find.text('Creator data'), findsOneWidget);
    expect(find.text('Profile tabs'), findsOneWidget);
    expect(find.text('Site timeline'), findsOneWidget);
  });

  testWidgets('supports embedding in a retained Ptilo workspace', (
    tester,
  ) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: Column(
          children: [
            Expanded(
              child: VenireCreatorProfileWorkspace(
                topBar: Text('Artist controls'),
                tabs: Text('Artist tabs'),
                content: Text('Artist works'),
                wrapInScaffold: false,
                safeArea: false,
              ),
            ),
          ],
        ),
      ),
    );

    expect(find.byType(Scaffold), findsNothing);
    expect(find.text('Artist controls'), findsOneWidget);
    expect(find.text('Artist works'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('renders optional site-owned profile actions', (tester) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: VenireCreatorProfileWorkspace(
          topBar: Text('Creator title'),
          profileActions: Text('Transfer works'),
          tabs: Text('Profile tabs'),
          content: Text('Site timeline'),
        ),
      ),
    );

    expect(find.text('Transfer works'), findsOneWidget);
  });
}
