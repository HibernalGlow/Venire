import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

void main() {
  test('action shape rules round-trip and default off for legacy data', () {
    const shaped = VenireTopWorkspaceItemRule(
      id: 'search',
      placement: VenireTopWorkspaceItemPlacement.visible,
      shaped: true,
    );
    expect(VenireTopWorkspaceItemRule.fromJson(shaped.toJson()), shaped);
    expect(
      VenireTopWorkspaceItemRule.fromJson(const {
        'id': 'search',
        'placement': 'visible',
      }).shaped,
      isFalse,
    );
  });

  testWidgets('renders a composite slot in its configured position', (
    tester,
  ) async {
    const specs = <VenireTopWorkspaceActionSpec>[
      VenireTopWorkspaceActionSpec(
        id: 'back',
        label: 'Back',
        icon: Icon(Icons.arrow_back),
        key: ValueKey('back-action'),
      ),
      VenireTopWorkspaceActionSpec(
        id: 'path',
        label: 'Path',
        icon: Icon(Icons.folder),
        contentBuilder: _buildPathSlot,
      ),
      VenireTopWorkspaceActionSpec(
        id: 'refresh',
        label: 'Refresh',
        icon: Icon(Icons.refresh),
        key: ValueKey('refresh-action'),
      ),
    ];
    const rules = <VenireTopWorkspaceItemRule>[
      VenireTopWorkspaceItemRule(
        id: 'back',
        placement: VenireTopWorkspaceItemPlacement.visible,
      ),
      VenireTopWorkspaceItemRule(
        id: 'path',
        placement: VenireTopWorkspaceItemPlacement.visible,
      ),
      VenireTopWorkspaceItemRule(
        id: 'refresh',
        placement: VenireTopWorkspaceItemPlacement.visible,
      ),
    ];

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: Center(
            child: VenireCustomizableActionGroup(specs: specs, rules: rules),
          ),
        ),
      ),
    );

    expect(find.byKey(const ValueKey('path-slot')), findsOneWidget);
    final backLeft = tester.getTopLeft(
      find.byKey(const ValueKey('back-action')),
    );
    final pathLeft = tester.getTopLeft(find.byKey(const ValueKey('path-slot')));
    final refreshLeft = tester.getTopLeft(
      find.byKey(const ValueKey('refresh-action')),
    );
    expect(backLeft.dx, lessThan(pathLeft.dx));
    expect(pathLeft.dx, lessThan(refreshLeft.dx));
  });

  testWidgets('shows a menu trigger for a composite slot placed in overflow', (
    tester,
  ) async {
    var pathActionTriggered = false;
    final specs = <VenireTopWorkspaceActionSpec>[
      VenireTopWorkspaceActionSpec(
        id: 'path',
        label: 'Path',
        icon: const Icon(Icons.folder),
        overflowItemBuilder: (context, previewOnly) => VenireMoreMenuItem(
          label: 'Path actions',
          onPressed: previewOnly ? null : () => pathActionTriggered = true,
        ),
      ),
      const VenireTopWorkspaceActionSpec(
        id: 'hidden-path',
        label: 'Hidden path',
        icon: Icon(Icons.folder_off),
        contentBuilder: _buildHiddenPathSlot,
      ),
    ];
    const rules = <VenireTopWorkspaceItemRule>[
      VenireTopWorkspaceItemRule(
        id: 'path',
        placement: VenireTopWorkspaceItemPlacement.overflow,
      ),
      VenireTopWorkspaceItemRule(
        id: 'hidden-path',
        placement: VenireTopWorkspaceItemPlacement.hidden,
      ),
    ];

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: Center(
            child: VenireCustomizableActionGroup(
              specs: specs,
              rules: rules,
              overflowTooltip: 'More actions',
            ),
          ),
        ),
      ),
    );

    expect(find.byTooltip('More actions'), findsOneWidget);
    expect(find.byKey(const ValueKey('hidden-path-slot')), findsNothing);
    await tester.tap(find.byTooltip('More actions'));
    await tester.pumpAndSettle();
    expect(find.text('Path actions'), findsOneWidget);
    await tester.tap(find.text('Path actions'));
    await tester.pumpAndSettle();
    expect(pathActionTriggered, isTrue);
  });

  test('round-trips action order and placement through JSON', () {
    const original = VenireTopWorkspaceConfig(
      showInlineSearch: false,
      mergeHeaderRows: false,
      tabDisplayMode: VenireTopWorkspaceTabMode.compact,
      actions: [
        VenireTopWorkspaceItemRule(
          id: 'path',
          placement: VenireTopWorkspaceItemPlacement.overflow,
        ),
        VenireTopWorkspaceItemRule(
          id: 'sort',
          placement: VenireTopWorkspaceItemPlacement.visible,
        ),
        VenireTopWorkspaceItemRule(
          id: 'filter',
          placement: VenireTopWorkspaceItemPlacement.hidden,
        ),
      ],
    );

    final json = jsonDecode(original.toJsonString()) as Map<String, Object?>;
    final restored = VenireTopWorkspaceConfig.fromJson(json);

    expect(restored, original);
    expect(
      restored.normalizedRules(const [
        VenireTopWorkspaceActionSpec(
          id: 'path',
          label: 'Path',
          icon: Icon(Icons.folder),
        ),
        VenireTopWorkspaceActionSpec(
          id: 'sort',
          label: 'Sort',
          icon: Icon(Icons.sort),
        ),
        VenireTopWorkspaceActionSpec(
          id: 'filter',
          label: 'Filter',
          icon: Icon(Icons.filter_list),
        ),
        VenireTopWorkspaceActionSpec(
          id: 'view',
          label: 'View',
          icon: Icon(Icons.view_agenda),
          defaultPlacement: VenireTopWorkspaceItemPlacement.overflow,
        ),
      ]),
      [
        const VenireTopWorkspaceItemRule(
          id: 'path',
          placement: VenireTopWorkspaceItemPlacement.overflow,
        ),
        const VenireTopWorkspaceItemRule(
          id: 'sort',
          placement: VenireTopWorkspaceItemPlacement.visible,
        ),
        const VenireTopWorkspaceItemRule(
          id: 'filter',
          placement: VenireTopWorkspaceItemPlacement.hidden,
        ),
        const VenireTopWorkspaceItemRule(
          id: 'view',
          placement: VenireTopWorkspaceItemPlacement.overflow,
        ),
      ],
    );
  });
}

Widget _buildPathSlot(BuildContext context, bool previewOnly) => const SizedBox(
  key: ValueKey('path-slot'),
  width: 96,
  child: Text('Breadcrumb'),
);

Widget _buildHiddenPathSlot(BuildContext context, bool previewOnly) =>
    const SizedBox(
      key: ValueKey('hidden-path-slot'),
      child: Text('Hidden breadcrumb'),
    );
