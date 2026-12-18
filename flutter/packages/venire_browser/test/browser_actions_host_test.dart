import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_inappwebview/flutter_inappwebview.dart';
import 'package:material_ui/material_ui.dart';
import 'package:otoban_browser/otoban_browser.dart';
import 'package:venire_browser/venire_browser.dart';

class _EmptyPage extends Fake implements InAppWebViewController {
  @override
  Future<dynamic> evaluateJavascript({
    required String source,
    ContentWorld? contentWorld,
  }) async => null;
}

void main() {
  testWidgets(
    'Otoban overflow menu and reader notices work inside a Venire host',
    (tester) async {
      tester.view.devicePixelRatio = 1;
      tester.view.physicalSize = const Size(420, 720);
      addTearDown(tester.view.resetDevicePixelRatio);
      addTearDown(tester.view.resetPhysicalSize);
      late OtobanBrowserTab current;
      final page = Uri.parse('https://example.org/page');
      await tester.pumpWidget(
        MaterialApp(
          // Keep the same bridge that the production Rossi host uses.
          // ignore: deprecated_member_use
          builder: (_, child) => MaterialUiCompatibilityBridge(child: child!),
          home: VenireBrowser(
            initialUrl: page,
            onSendToReader: (collection) => collection.release(),
            loadFreyaExtensions: false,
            webViewBuilder: (_, tab, host) {
              current = tab;
              return Text(tab.url.toString());
            },
          ),
        ),
      );
      current.attachController(_EmptyPage());
      await tester.pumpAndSettle();
      final more = find.byType(OtobanOverflowMenuButton);
      final strings = tester
          .widget<OtobanBrowser>(find.byType(OtobanBrowser))
          .strings;
      await tester.tap(more);
      await tester.pumpAndSettle();
      final reader = find.text(strings.readerModeEnter);
      await tester.ensureVisible(reader);
      await tester.tap(reader);
      await tester.pumpAndSettle();
      expect(find.text(strings.readerModeEmpty), findsOneWidget);
      expect(tester.takeException(), isNull);
      await tester.tap(more);
      await tester.pumpAndSettle();
      expect(find.text(strings.bookmarkAdd), findsOneWidget);
      await tester.tapAt(const Offset(2, 2));
      await tester.pumpAndSettle();
      expect(find.text(strings.bookmarkAdd), findsNothing);
    },
  );
}
