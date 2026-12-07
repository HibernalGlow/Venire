import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:module_ptilo/module_ptilo.dart';
import 'package:module_rossi/module_rossi.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';
import 'package:venire_unified_app/main.dart';

void main() {
  for (final (args, defaultId, activeId, taskId) in [
    (<String>[], 'ptilo', 'ptilo', null),
    (['ptilo'], 'rossi', 'ptilo', 'ptilo'),
    (['rossi'], 'ptilo', 'rossi', 'rossi'),
    (['unknown'], 'rossi', 'rossi', null),
  ]) {
    testWidgets('Android entry $args with default $defaultId opens $activeId', (
      tester,
    ) async {
      await tester.binding.setSurfaceSize(const Size(420, 900));
      addTearDown(() => tester.binding.setSurfaceSize(null));
      final ptilo = PtiloModule(transport: LoopbackPtiloTransport());
      final appearance = await tester.runAsync(
        () => loadSavedPtiloAppearance(client: ptilo.client),
      );

      await tester.pumpWidget(
        buildUnifiedApp(
          ptiloModule: ptilo,
          savedAppearance: appearance!,
          rossiModule: RossiModule(embeddedFullRossi: false),
          preferredEntryModuleId: defaultId,
          entrypointArguments: args,
        ),
      );
      await tester.pumpAndSettle();

      final shell = tester.widget<VenireShellScope>(
        find.byType(VenireShellScope),
      );
      expect(shell.notifier!.activeModuleId, activeId);
      expect(shell.notifier!.windowService != null, taskId != null);
      expect(
        tester.widget<VenireApp>(find.byType(VenireApp)).androidTaskModuleId,
        taskId,
      );
      expect(tester.takeException(), isNull);
    });
  }
}
