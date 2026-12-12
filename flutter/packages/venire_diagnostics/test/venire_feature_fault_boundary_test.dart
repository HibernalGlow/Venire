import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_diagnostics/venire_diagnostics.dart';

Widget _boundary(
  VenireFeatureFaultRegistry registry,
  String id,
  Widget child,
) => VenireFeatureFaultBoundary(
  registry: registry,
  featureId: id,
  fallbackBuilder: (_, retry) =>
      TextButton(onPressed: retry, child: Text('Retry $id')),
  child: child,
);

Widget _app(List<Widget> children) => MaterialApp(
  theme: ThemeData(splashFactory: InkRipple.splashFactory),
  home: Scaffold(body: Column(children: children)),
);

void main() {
  testWidgets(
    'deferred build failure isolates the nearest feature until retry',
    (tester) async {
      final registry = VenireFeatureFaultRegistry();
      final builderBefore = ErrorWidget.builder;
      var shouldFail = true;
      var builds = 0;
      var taps = 0;

      Widget app() => _app([
        _boundary(
          registry,
          'test.outer',
          _boundary(
            registry,
            'test.inner',
            LayoutBuilder(
              builder: (_, _) {
                builds++;
                if (shouldFail) throw StateError('deferred build injection');
                return const Text('recovered');
              },
            ),
          ),
        ),
        _boundary(
          registry,
          'test.sibling',
          TextButton(onPressed: () => taps++, child: const Text('Healthy')),
        ),
      ]);

      await tester.pumpWidget(app());
      expect(tester.takeException(), isA<StateError>());
      await tester.pumpAndSettle();
      expect(find.text('Retry test.inner'), findsOneWidget);
      expect(find.text('Retry test.outer'), findsNothing);
      await tester.tap(find.text('Healthy'));
      expect(taps, 1);

      await tester.pumpWidget(const SizedBox.shrink());
      expect(ErrorWidget.builder, same(builderBefore));
      shouldFail = false;
      await tester.pumpWidget(app());
      expect(
        builds,
        1,
        reason: 'navigation must not retry a quarantined feature',
      );
      await tester.tap(find.text('Retry test.inner'));
      await tester.pumpAndSettle();
      expect(find.text('recovered'), findsOneWidget);
      expect(builds, 2);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('guarded Done action disables only its own feature', (
    tester,
  ) async {
    final registry = VenireFeatureFaultRegistry();
    var healthyActions = 0;
    await tester.pumpWidget(
      _app([
        _boundary(
          registry,
          'test.layout',
          Builder(
            builder: (context) => TextButton(
              onPressed: VenireFeatureFaultBoundary.guard(
                context,
                () => throw StateError('injected Done failure'),
              ),
              child: const Text('Done'),
            ),
          ),
        ),
        TextButton(
          onPressed: () => healthyActions++,
          child: const Text('Navigate'),
        ),
      ]),
    );

    await tester.tap(find.text('Done'));
    await tester.pumpAndSettle();
    expect(find.text('Retry test.layout'), findsOneWidget);
    expect(find.text('Done'), findsNothing);
    await tester.tap(find.text('Navigate'));
    expect(healthyActions, 1);
    expect(tester.takeException(), isNull);
  });

  testWidgets('a late async failure cannot quarantine a retried feature', (
    tester,
  ) async {
    final registry = VenireFeatureFaultRegistry();
    final late = Completer<void>();
    await tester.pumpWidget(
      _app([
        _boundary(
          registry,
          'test.async',
          Builder(
            builder: (context) => Column(
              children: [
                TextButton(
                  onPressed: VenireFeatureFaultBoundary.guardAsync(
                    context,
                    () => late.future,
                  ),
                  child: const Text('Start pending'),
                ),
                TextButton(
                  onPressed: VenireFeatureFaultBoundary.guardAsync(
                    context,
                    () async => throw StateError('current async failure'),
                  ),
                  child: const Text('Trip'),
                ),
              ],
            ),
          ),
        ),
      ]),
    );

    await tester.tap(find.text('Start pending'));
    await tester.tap(find.text('Trip'));
    await tester.pumpAndSettle();
    expect(find.text('Retry test.async'), findsOneWidget);
    await tester.tap(find.text('Retry test.async'));
    await tester.pumpAndSettle();
    late.completeError(StateError('late previous attempt failure'));
    await tester.pumpAndSettle();
    expect(tester.takeException(), isA<StateError>());
    expect(find.text('Trip'), findsOneWidget);
    expect(find.text('Retry test.async'), findsNothing);
  });

  testWidgets('a failed layout does not cascade into its enclosing feature', (
    tester,
  ) async {
    final registry = VenireFeatureFaultRegistry();
    await tester.pumpWidget(
      _app([
        _boundary(
          registry,
          'test.layout-parent',
          _boundary(registry, 'test.layout-child', const _FailingLayout()),
        ),
        const Text('Healthy'),
      ]),
    );
    expect(tester.takeException(), isA<StateError>());
    await tester.pumpAndSettle();
    expect(find.text('Retry test.layout-child'), findsOneWidget);
    expect(find.text('Retry test.layout-parent'), findsNothing);
    expect(find.text('Healthy'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets(
    'render failure is scoped and existing error handling is preserved',
    (tester) async {
      final registry = VenireFeatureFaultRegistry();
      final previousHandler = FlutterError.onError;
      await tester.pumpWidget(
        _app([
          _boundary(registry, 'test.paint', const _FailingPaint()),
          _boundary(registry, 'test.healthy', const Text('Healthy')),
        ]),
      );
      expect(tester.takeException(), isA<StateError>());
      await tester.pumpAndSettle();
      expect(find.text('Retry test.paint'), findsOneWidget);
      expect(find.text('Healthy'), findsOneWidget);

      await tester.pumpWidget(
        _app([
          SizedBox.square(
            dimension: 64,
            child: Builder(
              builder: (_) => throw StateError('outside of either scope'),
            ),
          ),
          _boundary(registry, 'test.healthy', const Text('Healthy')),
        ]),
      );
      expect(tester.takeException(), isA<StateError>());
      await tester.pumpAndSettle();
      expect(find.text('Healthy'), findsOneWidget);
      expect(find.text('Retry test.healthy'), findsNothing);
      await tester.pumpWidget(const SizedBox.shrink());
      expect(FlutterError.onError, same(previousHandler));
    },
  );
}

class _FailingPaint extends SingleChildRenderObjectWidget {
  const _FailingPaint() : super(child: const SizedBox.square(dimension: 20));

  @override
  RenderObject createRenderObject(BuildContext context) => _FailingRenderBox();
}

class _FailingRenderBox extends RenderProxyBox {
  @override
  void paint(PaintingContext context, Offset offset) {
    throw StateError('scoped paint injection');
  }
}

class _FailingLayout extends LeafRenderObjectWidget {
  const _FailingLayout();

  @override
  RenderBox createRenderObject(BuildContext context) => _FailingLayoutBox();
}

class _FailingLayoutBox extends RenderBox {
  @override
  void performLayout() {
    throw StateError('scoped layout injection');
  }
}
