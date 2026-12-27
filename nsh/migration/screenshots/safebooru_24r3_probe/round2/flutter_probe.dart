import 'dart:io';
import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ptilo_flutter/i18n/strings.g.dart';
import 'package:ptilo_flutter/ptilo_app.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_source_contracts/venire_source_contracts.dart';

import '../../../../../vendor/ptilo/flutter/test/x_fixture.dart' show XFixture;
import '../../../../../vendor/ptilo/flutter/test/sites-platforms/ptilo_pawchive_qjs_test.dart'
    show FixtureSiteHost;

class _NoopDispatcher implements CapabilityDispatcher {
  @override
  Future<CapabilityResult> dispatch(CapabilityRequest request) async =>
      CapabilityResult.unhandled('noop');
}

class _SafebooruHost extends FixtureSiteHost {
  @override
  Future<Map<String, Object?>> callJson({
    required String runtimeName,
    required String sourceId,
    required String fnPath,
    required Map<String, Object?> args,
    Map<String, Object?> extern = const {},
    Map<String, Object?>? siteNetworkProfile,
    String taskGroupKey = '',
  }) async =>
      {'items': [], 'hasNextPage': false};
}

void main() {
  setUpAll(() async {
    await LocaleSettings.setLocale(AppLocale.zhCn);
    for (final entry in {
      'PingFang SC': Platform.environment['PINGFANG']!,
      'MaterialIcons':
          '/opt/homebrew/share/flutter/bin/cache/artifacts/material_fonts/MaterialIcons-Regular.otf',
    }.entries) {
      final loader = FontLoader(entry.key)
        ..addFont(Future.value(
            ByteData.sublistView(File(entry.value).readAsBytesSync())));
      await loader.load();
    }
  });

  for (final mobile in [false, true]) {
    final name = mobile ? 'mobile' : 'desktop';
    testWidgets('Safebooru workspace $name', (tester) async {
      final ratio = mobile ? 1.5 : 2.0;
      final size = Size(mobile ? 586 : 1920, 1210);
      tester.view.devicePixelRatio = ratio;
      tester.view.physicalSize = size;
      addTearDown(tester.view.reset);

      const secureChannel =
          MethodChannel('plugins.it_nomads.com/flutter_secure_storage');
      TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
          .setMockMethodCallHandler(secureChannel, (_) async => null);
      addTearDown(() {
        TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
            .setMockMethodCallHandler(secureChannel, null);
      });

      final host = _SafebooruHost();
      final hosts = VenireQjsPluginHostRegistry.instance;
      final previous = hosts.activeHost;
      hosts.registerHost(host);
      addTearDown(() {
        hosts.unregisterHost(host);
        if (previous != null) hosts.registerHost(previous);
      });

      final rpc = XFixture();
      const ws = PtiloWorkspaceDef(
        id: 'safebooru',
        name: 'Safebooru',
        providers: [
          {
            'providerId': 'gelbooru',
            'instanceId': 'booru.safebooru',
            'enabled': true,
          },
        ],
        homeTabName: 'SEARCH',
      );
      rpc.initialWorkspaces = {
        'activeWorkspaceId': ws.id,
        'workspaces': [
          for (final preset in PtiloWorkspaceDef.defaultPresets())
            preset.toJson(),
          ws.toJson(),
        ],
      };

      final base = VenireTheme.build(
        brightness: Brightness.dark,
        preset: VenirePalettePreset.ptiloSage,
      );
      final key = GlobalKey();
      await tester.pumpWidget(
        RepaintBoundary(
          key: key,
          child: TranslationProvider(
            child: MaterialApp(
              debugShowCheckedModeBanner: false,
              theme: base.copyWith(
                textTheme: base.textTheme.apply(fontFamily: 'PingFang SC'),
              ),
              home: PtiloInteractiveWorkspace(
                dispatcher: _NoopDispatcher(),
                client: rpc.client,
              ),
            ),
          ),
        ),
      );
      await tester.pump();
      for (var i = 0; i < 10; i++) {
        await tester.pump(const Duration(milliseconds: 160));
      }
      final boundary =
          key.currentContext!.findRenderObject()! as RenderRepaintBoundary;
      await tester.runAsync(() async {
        final image = await boundary.toImage(pixelRatio: ratio);
        final bytes = await image.toByteData(format: ui.ImageByteFormat.png);
        final file =
            File("${Platform.environment['PROBE_DIR']}/flutter/$name.png");
        file.parent.createSync(recursive: true);
        file.writeAsBytesSync(bytes!.buffer.asUint8List());
        image.dispose();
      });
      await tester.pumpWidget(const SizedBox.shrink());
    });
  }
}
