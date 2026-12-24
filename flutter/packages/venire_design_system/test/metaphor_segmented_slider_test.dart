import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

void main() {
  const qualityStops = [
    VenireMetaphorStop<int>(value: 360, label: '360P', subtitle: 'SD'),
    VenireMetaphorStop<int>(value: 480, label: '480P', subtitle: 'Clear'),
    VenireMetaphorStop<int>(value: 720, label: '720P', subtitle: 'HD'),
    VenireMetaphorStop<int>(value: 1080, label: '1080P', subtitle: 'Full HD'),
    VenireMetaphorStop<int>(value: 2160, label: '4K', subtitle: 'Ultra HD'),
  ];

  testWidgets('renders headline, dot-matrix metaphor, and Glyph Connected Group', (
    tester,
  ) async {
    var selectedQuality = 1080;
    var selectedCodec = 'AVC';

    await tester.pumpWidget(
      MaterialApp(
        theme: ThemeData.from(
          colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF5D7A44)),
        ),
        home: Scaffold(
          body: StatefulBuilder(
            builder: (context, setState) {
              return Padding(
                padding: const EdgeInsets.all(16),
                child: VenireMetaphorSegmentedSlider<int, String>(
                  title: 'Quality',
                  stops: qualityStops,
                  selectedValue: selectedQuality,
                  onChanged: (v) => setState(() => selectedQuality = v),
                  attachedGroupTitle: 'Codec',
                  selectedAttachedValue: selectedCodec,
                  onAttachedChanged: (v) => setState(() => selectedCodec = v),
                  attachedOptions: [
                    VenireMetaphorGroupOption<String>(
                      value: 'AVC',
                      label: 'AVC',
                      icon: const GlyphIcon(AppGlyphs.dashboard, size: 16),
                    ),
                    VenireMetaphorGroupOption<String>(
                      value: 'HEVC',
                      label: 'HEVC',
                      icon: const GlyphIcon(AppGlyphs.target, size: 16),
                    ),
                    VenireMetaphorGroupOption<String>(
                      value: 'AV1',
                      label: 'AV1',
                      icon: const GlyphIcon(AppGlyphs.bolt, size: 16),
                    ),
                  ],
                ),
              );
            },
          ),
        ),
      ),
    );

    expect(find.text('1080P'), findsNWidgets(2)); // headline + stop label
    expect(find.text('Full HD'), findsOneWidget);
    expect(find.byType(VenireDotMatrixMetaphor), findsOneWidget);
    expect(find.byType(ConnectedButtonGroup), findsOneWidget);
    expect(find.byType(GlyphIcon), findsNWidgets(3));

    // Tap stop label '720P' to snap detent.
    await tester.tap(find.text('720P'));
    await tester.pumpAndSettle();
    expect(selectedQuality, 720);
    expect(find.text('HD'), findsOneWidget);

    // Tap bottom Connected Button Group option 'AV1'.
    await tester.tap(find.text('AV1'));
    await tester.pumpAndSettle();
    expect(selectedCodec, 'AV1');
  });

  testWidgets('supports keyboard Left/Right/Home/End and slider semantics', (
    tester,
  ) async {
    var selectedQuality = 720;

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: StatefulBuilder(
            builder: (context, setState) {
              return VenireMetaphorSegmentedSlider<int, String>(
                title: 'Quality',
                semanticSliderLabel: 'Video Quality',
                variant: VenireMetaphorVariant.morphTrail,
                stops: qualityStops,
                selectedValue: selectedQuality,
                onChanged: (v) => setState(() => selectedQuality = v),
              );
            },
          ),
        ),
      ),
    );

    expect(find.byType(VenireMorphTrailMetaphor), findsOneWidget);

    final handle = tester.ensureSemantics();
    final sliderFinder = find.bySemanticsLabel('Video Quality');
    expect(sliderFinder, findsOneWidget);
    final node = tester.getSemantics(sliderFinder);
    expect(node.value, '720P HD');
    expect(node.increasedValue, '1080P Full HD');
    expect(node.decreasedValue, '480P Clear');
    handle.dispose();

    // Focus slider and press ArrowRight, ArrowLeft, End, Home.
    final focusNode = tester
        .widgetList<Focus>(find.byType(Focus))
        .firstWhere((f) => f.focusNode != null || f.canRequestFocus);
    expect(focusNode, isNotNull);

    await tester.sendKeyEvent(LogicalKeyboardKey.tab);
    await tester.pump();
    await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
    await tester.pumpAndSettle();
    expect(selectedQuality, 1080);

    await tester.sendKeyEvent(LogicalKeyboardKey.end);
    await tester.pumpAndSettle();
    expect(selectedQuality, 2160);

    await tester.sendKeyEvent(LogicalKeyboardKey.home);
    await tester.pumpAndSettle();
    expect(selectedQuality, 360);
  });

  testWidgets('honors reduced motion (disableAnimations) without hanging', (
    tester,
  ) async {
    var selectedQuality = 480;

    await tester.pumpWidget(
      MediaQuery(
        data: const MediaQueryData(disableAnimations: true),
        child: MaterialApp(
          home: Scaffold(
            body: StatefulBuilder(
              builder: (context, setState) {
                return VenireMetaphorSegmentedSlider<int, String>(
                  stops: qualityStops,
                  selectedValue: selectedQuality,
                  onChanged: (v) => setState(() => selectedQuality = v),
                );
              },
            ),
          ),
        ),
      ),
    );

    await tester.tap(find.text('4K'));
    await tester.pump();
    expect(selectedQuality, 2160);
  });
}
