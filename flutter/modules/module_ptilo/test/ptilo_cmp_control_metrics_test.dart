import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:module_ptilo/i18n/strings.g.dart';
import 'package:module_ptilo/src/ptilo_quick_review_page.dart';
import 'package:module_ptilo/src/ptilo_search_bar_and_controls.dart';
import 'package:module_ptilo/src/ptilo_search_smart_router.dart';
import 'package:module_ptilo/src/ptilo_workspace_controller.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_quick_review/venire_quick_review.dart';

Finder _key(String value) => find.byKey(ValueKey(value));

Finder _face(Finder control) =>
    find.descendant(of: control, matching: find.byType(Material)).first;

Finder _icon(Finder control) =>
    find.descendant(of: control, matching: find.byType(Icon)).first;

Future<void> _pumpSurface(
  WidgetTester tester,
  Widget surface, {
  required double width,
  double textScale = 1,
}) async {
  tester.view.devicePixelRatio = 1;
  tester.view.physicalSize = Size(width, 844);
  addTearDown(tester.view.resetDevicePixelRatio);
  addTearDown(tester.view.resetPhysicalSize);
  await tester.pumpWidget(
    MaterialApp(
      theme: VenireTheme.build(brightness: Brightness.light),
      builder: (context, child) => MediaQuery.withClampedTextScaling(
        minScaleFactor: textScale,
        maxScaleFactor: textScale,
        child: child!,
      ),
      home: Scaffold(body: surface),
    ),
  );
  await tester.pumpAndSettle();
}

void main() {
  setUpAll(() => LocaleSettings.setLocale(AppLocale.zhCn));

  for (final (width, titleSize) in [(360.0, 16.0), (1024.0, 22.0)]) {
    testWidgets('Quick Review: CMP face, glyph and target at $width', (
      tester,
    ) async {
      final controller = QuickReviewController();
      addTearDown(controller.dispose);
      var presentationToggles = 0;
      await _pumpSurface(
        tester,
        PtiloQuickReviewPage(
          artworks: const [],
          controller: controller,
          currentIndex: 0,
          onAdvanceIndex: (_) {},
          hasAccount: false,
          sourceLabel: 'Recent activity',
          onTogglePresentation: () => presentationToggles++,
        ),
        width: width,
      );
      final settings = _key('quick_review_settings');
      final presentation = _key('quick_review_presentation_toggle');
      for (final (button, glyphSize) in [
        (settings, 18.0),
        (presentation, 20.0),
      ]) {
        expect(tester.getSize(button), const Size.square(48));
        expect(tester.getSize(_face(button)), const Size.square(48));
        expect(tester.getSize(_icon(button)), Size.square(glyphSize));
      }
      final header = _key('quick_review_header');
      final title = tester.widget<Text>(
        find.descendant(of: header, matching: find.text(t.ptilo.quick_review)),
      );
      expect(title.style!.fontSize, titleSize);
      expect(title.style!.fontWeight, FontWeight.w900);
      expect(
        tester.getSemantics(presentation).tooltip,
        t.ptilo.open_review_in_bubble,
      );

      // The two header actions remain reachable in keyboard order.
      await tester.sendKeyEvent(LogicalKeyboardKey.tab);
      await tester.sendKeyEvent(LogicalKeyboardKey.tab);
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      expect(presentationToggles, 1);

      final target = tester.getRect(presentation);
      await tester.tapAt(target.centerLeft + const Offset(2, 0));
      expect(presentationToggles, 2);
      expect(tester.takeException(), isNull);
    });
  }

  for (final (width, compact, height) in [
    (320.0, true, 46.0),
    (900.0, false, 48.0),
  ]) {
    testWidgets('Search: keep CMP faces and enlarge hit targets at $width', (
      tester,
    ) async {
      final controller = PtiloWorkspaceController();
      final query = TextEditingController(text: 'Pixiv');
      addTearDown(controller.dispose);
      addTearDown(query.dispose);
      var cleared = 0;
      var submitted = 0;
      await _pumpSurface(
        tester,
        PtiloSearchBar(
          controller: controller,
          queryTextController: query,
          searchType: PtiloSearchType.keyword,
          searchMode: 0,
          isCompact: compact,
          isLoading: false,
          chips: const [],
          smartSuggestions: const [],
          onSearchTypeChange: (_) {},
          onDraftChanged: (_) {},
          onClear: () => cleared++,
          onSubmit: () => submitted++,
          onRemoveChip: (_) {},
          onSelectAutocomplete: (_) {},
          onAppendAutocomplete: (_) {},
          onSelectSmartSuggestion: (_) {},
          trailingAccessory: const SizedBox(width: 44),
        ),
        width: width,
      );
      final submit = _key('ptilo_search_submit_btn');
      final clear = _key('ptilo_search_clear_btn');
      expect(tester.getSize(_key('ptilo_search_bar_face')).height, height);
      expect(tester.getSize(_face(submit)).height, 34);
      expect(tester.getSize(submit).height, height);
      expect(tester.getSize(_face(clear)), const Size.square(28));
      expect(tester.getSize(clear), Size(48, height));
      expect(tester.getSize(_icon(clear)), const Size.square(15));
      final input = tester.widget<TextField>(_key('ptilo_search_input'));
      expect(input.style!.fontSize, 14);
      final text = find.descendant(
        of: submit,
        matching: find.text(t.ptilo.search),
      );
      final labelStyle = DefaultTextStyle.of(tester.element(text)).style;
      expect(labelStyle.fontSize, 14);
      expect(labelStyle.fontWeight, FontWeight.w600);

      await tester.tapAt(tester.getRect(submit).topCenter + const Offset(0, 2));
      await tester.tapAt(
        tester.getRect(clear).bottomCenter - const Offset(0, 2),
      );
      expect(submitted, 1);
      expect(cleared, 1);
      expect(tester.takeException(), isNull);
    });
  }

  testWidgets('Media scope keeps its 32 dp face and working 48 dp target', (
    tester,
  ) async {
    final controller = PtiloWorkspaceController();
    addTearDown(controller.dispose);
    Widget scope = ListenableBuilder(
      listenable: controller,
      builder: (_, _) => PtiloSearchSourceScopeStrip(
        controller: controller,
        showExternalOverview: false,
        onOpenTagWorkspace: () {},
        onOpenSubscriptions: () {},
      ),
    );
    await _pumpSurface(tester, scope, width: 360);
    final all = _key('ptilo_search_media_all');
    final illust = _key('ptilo_search_media_illust');
    expect(tester.getSize(_face(all)).height, 32);
    expect(tester.getSize(_face(illust)).height, 32);
    expect(tester.getSize(all).height, 48);
    expect(tester.getSize(illust).height, 48);
    final filter = tester.widget<FilterChip>(illust);
    expect(filter.labelStyle!.fontSize, 12);
    expect(filter.labelStyle!.fontWeight, FontWeight.w600);
    expect(tester.widget<FilterChip>(all).selected, isTrue);
    await tester.tapAt(tester.getRect(illust).topCenter + const Offset(0, 2));
    await tester.pumpAndSettle();
    expect(controller.searchMediaType, PtiloMediaLens.illust);
    expect(tester.widget<FilterChip>(illust).selected, isTrue);

    await _pumpSurface(tester, scope, width: 360, textScale: 2);
    expect(tester.getSize(illust).height, greaterThanOrEqualTo(48));
    expect(tester.takeException(), isNull);
  });
}
