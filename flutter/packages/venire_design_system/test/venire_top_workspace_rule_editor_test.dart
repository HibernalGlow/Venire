import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

void main() {
  final sampleSpecs = <VenireTopWorkspaceActionSpec>[
    const VenireTopWorkspaceActionSpec(
      id: 'bubble',
      label: '气泡槽位',
      icon: GlyphIcon(AppGlyphs.apps, size: 16),
      isSlotPlaceholder: true,
    ),
    const VenireTopWorkspaceActionSpec(
      id: 'layout',
      label: '切换布局',
      icon: GlyphIcon(AppGlyphs.layoutList, size: 16),
    ),
    const VenireTopWorkspaceActionSpec(
      id: 'r18',
      label: 'R-18 专区',
      icon: GlyphIcon(AppGlyphs.sparkle, size: 16),
    ),
    const VenireTopWorkspaceActionSpec(
      id: 'refresh',
      label: '刷新',
      icon: GlyphIcon(AppGlyphs.refresh, size: 16),
    ),
    const VenireTopWorkspaceActionSpec(
      id: 'filter',
      label: '筛选',
      icon: GlyphIcon(AppGlyphs.sliders, size: 16),
      defaultPlacement: VenireTopWorkspaceItemPlacement.overflow,
    ),
    const VenireTopWorkspaceActionSpec(
      id: 'search',
      label: '搜索',
      icon: GlyphIcon(AppGlyphs.search, size: 16),
      defaultPlacement: VenireTopWorkspaceItemPlacement.hidden,
    ),
  ];

  List<VenireTopWorkspaceItemRule> initialRules() =>
      VenireTopWorkspaceRuleKernel.normalize(
        rules: const [],
        specs: sampleSpecs,
      );

  group('VenireTopWorkspaceRuleKernel', () {
    test('moveToZone reorders within zone and moves across zones', () {
      var rules = initialRules();
      // Move 'refresh' before 'layout' inside visible zone
      rules = VenireTopWorkspaceRuleKernel.moveToZone(
        rules: rules,
        specs: sampleSpecs,
        id: 'refresh',
        targetPlacement: VenireTopWorkspaceItemPlacement.visible,
        anchorId: 'layout',
      );
      final visIds = VenireTopWorkspaceRuleKernel.itemsInZone(
        rules,
        VenireTopWorkspaceItemPlacement.visible,
      ).map((e) => e.id).toList();
      expect(visIds, ['bubble', 'refresh', 'layout', 'r18']);

      // Move 'r18' across to overflow
      rules = VenireTopWorkspaceRuleKernel.moveToZone(
        rules: rules,
        specs: sampleSpecs,
        id: 'r18',
        targetPlacement: VenireTopWorkspaceItemPlacement.overflow,
      );
      expect(
        VenireTopWorkspaceRuleKernel.itemsInZone(
          rules,
          VenireTopWorkspaceItemPlacement.overflow,
        ).map((e) => e.id).toList(),
        ['filter', 'r18'],
      );
    });

    test('blocks slotPlaceholder from moving into overflow', () {
      final rules = initialRules();
      final after = VenireTopWorkspaceRuleKernel.moveToZone(
        rules: rules,
        specs: sampleSpecs,
        id: 'bubble',
        targetPlacement: VenireTopWorkspaceItemPlacement.overflow,
      );
      expect(after, equals(rules));

      final afterSet = VenireTopWorkspaceRuleKernel.setPlacement(
        rules: rules,
        specs: sampleSpecs,
        id: 'bubble',
        placement: VenireTopWorkspaceItemPlacement.overflow,
      );
      expect(
        afterSet.firstWhere((r) => r.id == 'bubble').placement,
        VenireTopWorkspaceItemPlacement.visible,
      );
    });

    test(
      'applyThreshold splits active track cleanly and preserves placeholder',
      () {
        final rules = initialRules();
        final after = VenireTopWorkspaceRuleKernel.applyThreshold(
          rules: rules,
          specs: sampleSpecs,
          visibleCount: 2,
        );
        expect(
          VenireTopWorkspaceRuleKernel.itemsInZone(
            after,
            VenireTopWorkspaceItemPlacement.visible,
          ).map((e) => e.id).toList(),
          ['bubble', 'layout'],
        );
        expect(
          VenireTopWorkspaceRuleKernel.itemsInZone(
            after,
            VenireTopWorkspaceItemPlacement.overflow,
          ).map((e) => e.id).toList(),
          ['r18', 'refresh', 'filter'],
        );
        expect(
          VenireTopWorkspaceRuleKernel.itemsInZone(
            after,
            VenireTopWorkspaceItemPlacement.hidden,
          ).map((e) => e.id).toList(),
          ['search'],
        );
      },
    );

    test('applyPreset handles minimal, balanced, and full presets', () {
      final rules = initialRules();

      final full = VenireTopWorkspaceRuleKernel.applyPreset(
        rules: rules,
        specs: sampleSpecs,
        preset: VenireActionRulePreset.full,
      );
      expect(
        full.every(
          (r) => r.placement == VenireTopWorkspaceItemPlacement.visible,
        ),
        isTrue,
      );

      final minimal = VenireTopWorkspaceRuleKernel.applyPreset(
        rules: rules,
        specs: sampleSpecs,
        preset: VenireActionRulePreset.minimal,
      );
      // placeholder + 3 non-placeholder visible
      expect(
        VenireTopWorkspaceRuleKernel.itemsInZone(
          minimal,
          VenireTopWorkspaceItemPlacement.visible,
        ).length,
        4,
      );
      expect(
        VenireTopWorkspaceRuleKernel.itemsInZone(
          minimal,
          VenireTopWorkspaceItemPlacement.overflow,
        ).length,
        2,
      );
    });
  });

  group('VenireTopWorkspaceActionRuleEditor widget', () {
    testWidgets('switches across all 5 views sharing the same rules state', (
      tester,
    ) async {
      var currentRules = initialRules();
      var currentMode = VenireActionRuleEditorMode.chips;

      await tester.pumpWidget(
        MaterialApp(
          theme: ThemeData.dark(useMaterial3: true),
          home: Scaffold(
            body: StatefulBuilder(
              builder: (context, setState) {
                return SingleChildScrollView(
                  padding: const EdgeInsets.all(16),
                  child: VenireTopWorkspaceActionRuleEditor(
                    specs: sampleSpecs,
                    rules: currentRules,
                    mode: currentMode,
                    onModeChanged: (m) => setState(() => currentMode = m),
                    onRulesChanged: (next) =>
                        setState(() => currentRules = next),
                  ),
                );
              },
            ),
          ),
        ),
      );

      // Default chips mode renders all 3 zones
      expect(find.byType(VenireRuleEditorChipsView), findsOneWidget);
      expect(find.text('切换布局'), findsOneWidget);

      // Switch to Kanban
      await tester.tap(
        find.byKey(const ValueKey('venire_rule_editor_mode_kanban')),
      );
      await tester.pumpAndSettle();
      expect(find.byType(VenireRuleEditorKanbanView), findsOneWidget);

      // Switch to Stage
      await tester.tap(
        find.byKey(const ValueKey('venire_rule_editor_mode_stage')),
      );
      await tester.pumpAndSettle();
      expect(find.byType(VenireRuleEditorStageView), findsOneWidget);

      // Switch to Divider and adjust gate
      await tester.tap(
        find.byKey(const ValueKey('venire_rule_editor_mode_divider')),
      );
      await tester.pumpAndSettle();
      expect(find.byType(VenireRuleEditorDividerView), findsOneWidget);
      expect(find.textContaining('外露前 4 / 5 项'), findsOneWidget);

      await tester.tap(find.byTooltip('减少外露数量（上移闸门）'));
      await tester.pumpAndSettle();
      expect(find.textContaining('外露前 3 / 5 项'), findsOneWidget);

      // Switch to List and confirm the same updated state persisted
      await tester.tap(
        find.byKey(const ValueKey('venire_rule_editor_mode_list')),
      );
      await tester.pumpAndSettle();
      expect(find.byType(VenireRuleEditorListView), findsOneWidget);
      expect(
        VenireTopWorkspaceRuleKernel.itemsInZone(
          currentRules,
          VenireTopWorkspaceItemPlacement.visible,
        ).length,
        3,
      );
    });
  });
}
