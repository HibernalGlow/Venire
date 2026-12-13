import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_shell_ui/src/venire_macos_semantics.dart';

class _Binding extends AutomatedTestWidgetsFlutterBinding {
  final tree = MacOSSemanticsTree();
  int detaches = 0;

  @override
  ui.SemanticsUpdateBuilder createSemanticsUpdateBuilder() {
    return tree.wrap(super.createSemanticsUpdateBuilder(), (update) {
      detaches++;
      update.dispose();
    });
  }
}

void main() {
  final binding = _Binding();
  final tree = MacOSSemanticsTree();
  Map<int, Int32List> apply(Map<int, List<int>> nodes) => tree.apply(
    nodes.map((id, children) => MapEntry(id, Int32List.fromList(children))),
  );
  setUp(tree.clear);

  test(
    'nested moves detach once at the surviving ancestor, preserving siblings',
    () {
      apply({
        0: [1, 2, 3],
        2: [3025],
        3025: [4],
        4: [5],
      });
      // 2 and 4 move together. 3025 is no longer present in the new tree.
      final detach = apply({
        6: [2],
        2: [4],
        0: [3, 6, 1],
      });
      expect(detach, {
        0: [1, 3],
      });
      expect(tree.edgeCount, 6);
      expect(tree.branchCount, 4);
      expect(apply({0: []}), isEmpty);
      expect(tree.edgeCount, 0);
      expect(tree.branchCount, 0);
    },
  );

  test('nested moves below retired wrappers in separate branches', () {
    apply({
      0: [1, 2],
      1: [3],
      3: [4],
      4: [5],
      2: [6],
      6: [7],
      7: [8],
    });
    expect(
      apply({
        1: [4, 5],
        4: [],
        2: [7, 8],
        7: [],
      }),
      {1: [], 2: []},
    );
    expect(tree.edgeCount, 6);
    expect(tree.branchCount, 3);
    tree.clear();
    expect(tree.edgeCount, 0);
    expect(tree.branchCount, 0);
  });

  test('reorders and non-nested moves keep the normal single update', () {
    apply({
      0: [1, 2],
      1: [3, 4],
      2: [5],
    });
    expect(
      apply({
        0: [2, 1],
      }),
      isEmpty,
    );
    expect(
      apply({
        2: [3, 5],
        1: [4],
      }),
      isEmpty,
    );
    expect(
      apply({
        1: [3, 5],
        2: [4],
      }),
      isEmpty,
    );
    expect(tree.edgeCount, 5);
  });

  test('retiring a page repeatedly releases every descendant', () {
    for (var id = 1; id < 40001; id += 4) {
      apply({
        0: [id],
        id: [id + 1],
        id + 1: [id + 2, id + 3],
      });
      apply({0: []});
    }
    expect(tree.edgeCount, 0);
    expect(tree.branchCount, 0);
  });

  testWidgets(
    'a real semantics frame detaches nested keyed moves and keeps actions',
    (tester) async {
      final keys = List.generate(6, (_) => GlobalKey());
      var taps = 0;
      Widget page(bool wrap) {
        Widget child = const SizedBox.expand();
        for (var i = 0; i < keys.length; i++) {
          child = Semantics(
            key: keys[i],
            container: true,
            explicitChildNodes: true,
            label: 'item $i',
            onTap: i == 0 ? () => taps++ : null,
            child: child,
          );
          if (wrap) {
            child = Semantics(
              container: true,
              explicitChildNodes: true,
              label: 'wrapper $i',
              child: child,
            );
          }
        }
        return Directionality(textDirection: TextDirection.ltr, child: child);
      }

      await tester.pumpWidget(page(false));
      final initial = binding.tree.edgeCount;
      final before = binding.detaches;
      for (var i = 0; i < 20; i++) {
        await tester.pumpWidget(page(i.isEven));
        expect(binding.tree.edgeCount, initial + (i.isEven ? keys.length : 0));
        final node = tester.getSemantics(find.byKey(keys.first));
        expect(node.label, 'item 0');
        node.owner!.performAction(node.id, ui.SemanticsAction.tap);
      }
      expect(binding.detaches, before + 20);
      expect(taps, 20);
      await tester.pumpWidget(page(false));
      expect(binding.detaches, before + 20);
    },
  );
}
