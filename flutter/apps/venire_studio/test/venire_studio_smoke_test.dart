import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_studio/main.dart';
import 'package:venire_studio/src/definitions/core_definitions.dart';
import 'package:venire_studio/src/studio_models.dart';
import 'package:venire_studio/src/studio_preview_screen.dart';

void main() {
  testWidgets('Venire Studio 目录与全部组件 Definition 均能正常渲染并生成代码', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(1280, 800);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);

    await tester.pumpWidget(const VenireStudioApp());
    await tester.pumpAndSettle();
    expect(find.textContaining('Venire Studio'), findsOneWidget);

    for (final def in kVenireStudioDefinitions) {
      final code = def.generateCode(
        def.initialConfig,
        VenireInteractionState.normal,
        VenireCompositionPreset.full,
      );
      expect(code.trim().isNotEmpty, isTrue, reason: '${def.id} 应生成非空 Dart 代码');

      await tester.pumpWidget(
        MaterialApp(
          theme: VenireTheme.build(brightness: Brightness.light),
          builder: (context, child) =>
              ExpressiveThemeBridge(child: child ?? const SizedBox.shrink()),
          home: VenireStudioPreviewScreen(
            definition: def,
            themeState: const VenireStudioThemeState(),
            onThemeChanged: (_) {},
          ),
        ),
      );
      await tester.pump();
      expect(find.text(def.name), findsWidgets);
    }
  });
}
