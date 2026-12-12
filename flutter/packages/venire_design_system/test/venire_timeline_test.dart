import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

final class _FakeWork {
  const _FakeWork({required this.id, required this.artistName});

  final String id;
  final String artistName;
}

void main() {
  group('VenireTimelineConfig', () {
    test('presets round-trip through JSON and match matchedPreset', () {
      for (final preset in VenireTimelinePreset.values) {
        final cfg = VenireTimelineConfig.fromPreset(preset);
        expect(cfg.matchedPreset, preset);
        final decoded = VenireTimelineConfig.decodeJsonString(
          cfg.encodeJsonString(),
        );
        expect(decoded, cfg);
      }
      expect(
        VenireTimelineConfig.decodeJsonString('not-valid-json'),
        VenireTimelineConfig.disabled,
      );
    });

    test('normalizeFor clamps unsupported subGroup on artistProfile scope', () {
      final follow = VenireTimelineConfig.fromPreset(
        VenireTimelinePreset.dailyFollow,
      ).copyWith(subGroupLayout: VenireTimelineSubGroupLayout.horizontalSwimlane);
      final normalized = follow.normalizeFor(
        VenireTimelineScopeCapabilities.artistProfile,
      );
      expect(normalized.subGroup, VenireTimelineSubGroup.none);
      expect(
        normalized.subGroupLayout,
        VenireTimelineSubGroupLayout.inheritFeed,
      );
      expect(normalized.collapseAfter, isNull);
    });
  });

  group('VenireTimelineSection.decodeRustSections', () {
    test('decodes Rust timeline.build JSON payload and formats bucketKind titles', () {
      final works = {
        'w1': const _FakeWork(id: 'w1', artistName: 'Alice'),
        'w2': const _FakeWork(id: 'w2', artistName: 'Alice'),
        'w3': const _FakeWork(id: 'w3', artistName: 'Bob'),
      };

      final rawSections = <Object?>[
        {
          'bucketKey': 'rel:today',
          'bucketKind': {'type': 'today'},
          'anchorMs': 1797033600000,
          'isUndated': false,
          'itemIds': ['w1', 'w2'],
          'subGroups': [
            {
              'groupKey': 'rel:today::artist:alice',
              'subKey': 'artist:alice',
              'label': 'Alice',
              'itemIds': ['w1', 'w2'],
            },
          ],
        },
        {
          'bucketKey': 'month:2026-09',
          'bucketKind': {'type': 'month', 'year': 2026, 'month': 9},
          'anchorMs': 1788220800000,
          'isUndated': false,
          'itemIds': ['w3'],
          'subGroups': const <Object?>[],
        },
      ];

      final sections = VenireTimelineSection.decodeRustSections<_FakeWork>(
        rawSections,
        itemsById: works,
      );

      expect(sections.length, 2);
      expect(sections[0].title, 'Today');
      expect(sections[0].subGroups.single.title, 'Alice');
      expect(sections[0].subGroups.single.items.map((w) => w.id), ['w1', 'w2']);
      expect(sections[1].title, '2026-09');
      expect(sections[1].items.single.id, 'w3');
    });
  });

  group('VenireSliverTimeline widget', () {
    testWidgets('supports sub-group collapseAfter expansion, section collapse, and section select', (
      tester,
    ) async {
      final works = [
        for (var i = 1; i <= 5; i++)
          _FakeWork(id: 'w$i', artistName: 'Myan'),
      ];
      const cfg = VenireTimelineConfig(
        enabled: true,
        granularity: VenireTimelineGranularity.smartRelative,
        subGroup: VenireTimelineSubGroup.artist,
        collapseAfter: 2,
      );
      final sections = VenireTimelineSection.decodeRustSections<_FakeWork>(
        [
          {
            'bucketKey': 'rel:today',
            'bucketKind': {'type': 'today'},
            'isUndated': false,
            'itemIds': [for (final w in works) w.id],
            'subGroups': [
              {
                'groupKey': 'rel:today::a1',
                'subKey': 'a1',
                'label': 'Myan',
                'itemIds': [for (final w in works) w.id],
              },
            ],
          },
        ],
        itemsById: {for (final w in works) w.id: w},
      );

      VenireTimelineSection<_FakeWork>? selectedSection;

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: CustomScrollView(
              slivers: [
                VenireSliverTimeline<_FakeWork>(
                  sections: sections,
                  config: cfg,
                  isChronologicalSource: false,
                  onSelectSection: (s) => selectedSection = s,
                  sectionGridBuilder: (context, items, section, subGroup) =>
                      VenireSliverMasonryGrid<_FakeWork>(
                        items: items,
                        columnCount: 2,
                        itemBuilder: (ctx, item, idx) => SizedBox(
                          height: 80,
                          child: Text('CARD:${item.id}'),
                        ),
                      ),
                ),
              ],
            ),
          ),
        ),
      );

      expect(find.text('Grouped from 5 loaded items'), findsOneWidget);
      expect(find.text('Today'), findsOneWidget);
      expect(find.text('Myan'), findsOneWidget);
      expect(find.text('CARD:w1'), findsOneWidget);
      expect(find.text('CARD:w2'), findsOneWidget);
      expect(find.text('CARD:w3'), findsNothing);
      expect(find.text('+3 more'), findsOneWidget);

      await tester.tap(find.text('+3 more'));
      await tester.pumpAndSettle();
      expect(find.text('CARD:w5'), findsOneWidget);
      expect(find.text('Collapse'), findsOneWidget);

      await tester.tap(
        find.byKey(const ValueKey<String>('venire_timeline_select_rel:today')),
      );
      expect(selectedSection?.bucketKey, 'rel:today');

      await tester.tap(
        find.byKey(const ValueKey<String>('venire_timeline_toggle_rel:today')),
      );
      await tester.pumpAndSettle();
      expect(find.text('CARD:w1'), findsNothing);
    });

    testWidgets('renders horizontal swimlane when configured', (tester) async {
      final works = const [
        _FakeWork(id: 's1', artistName: 'LaneArtist'),
        _FakeWork(id: 's2', artistName: 'LaneArtist'),
      ];
      const cfg = VenireTimelineConfig(
        enabled: true,
        granularity: VenireTimelineGranularity.day,
        subGroup: VenireTimelineSubGroup.artist,
        subGroupLayout: VenireTimelineSubGroupLayout.horizontalSwimlane,
      );
      final sections = VenireTimelineSection.decodeRustSections<_FakeWork>(
        [
          {
            'bucketKey': 'day:2026-12-12',
            'bucketKind': {'type': 'day', 'year': 2026, 'month': 12, 'day': 12},
            'isUndated': false,
            'itemIds': ['s1', 's2'],
            'subGroups': [
              {
                'groupKey': 'day:2026-12-12::a1',
                'subKey': 'a1',
                'label': 'LaneArtist',
                'itemIds': ['s1', 's2'],
              },
            ],
          },
        ],
        itemsById: {for (final w in works) w.id: w},
      );

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: CustomScrollView(
              slivers: [
                VenireSliverTimeline<_FakeWork>(
                  sections: sections,
                  config: cfg,
                  sectionGridBuilder: (_, _, _, _) =>
                      const SliverToBoxAdapter(child: SizedBox.shrink()),
                  swimlaneItemBuilder: (_, item, _) =>
                      Card(child: Center(child: Text('LANE:${item.id}'))),
                ),
              ],
            ),
          ),
        ),
      );

      expect(find.text('LANE:s1'), findsOneWidget);
      expect(find.text('LANE:s2'), findsOneWidget);
    });
  });
}
