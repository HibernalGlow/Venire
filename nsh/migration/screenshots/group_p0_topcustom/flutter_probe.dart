import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:ptilo_flutter/features/settings/ptilo_settings_store.dart';
import 'package:ptilo_flutter/i18n/strings.g.dart';
import 'package:ptilo_flutter/shell/ptilo_virtual_top_bar_settings_page.dart';
import 'package:venire_design_system/venire_design_system.dart';

/// In-memory settings transport for the real Flutter top-bar customization page.
final class _SettingsTransport implements PtiloCoreTransport {
  final _kv = <String, String>{};

  @override
  bool get isConnected => true;

  @override
  String get transportName => 'topcustom-probe';

  @override
  Future<void> connect() async {}

  @override
  Future<void> disconnect() async {}

  @override
  Future<PtiloBridgeResponse> invoke(
    String method, [
    Map<String, Object?> params = const {},
  ]) async {
    PtiloBridgeResponse ok([Map<String, Object?> data = const {}]) =>
        PtiloBridgeResponse(
          id: method,
          ok: true,
          result: {'ok': true, 'data': data},
        );
    switch (method) {
      case 'settings.export':
        return ok({'json': jsonEncode(<String, Object?>{})});
      case 'settings.get':
        return ok({'value': _kv[params['key']]});
      case 'settings.set':
        final key = params['key'] as String?;
        if (key != null) _kv[key] = params['value']!.toString();
        return ok();
      default:
        return ok();
    }
  }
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
    testWidgets('Top customization $name', (tester) async {
      // R6: match NSH macOS host DPR 2.0 on both desktop (1920x1210) and mobile (586x1210).
      const ratio = 2.0;
      final size = Size(mobile ? 586 : 1920, 1210);
      tester.view.devicePixelRatio = ratio;
      tester.view.physicalSize = size;
      addTearDown(tester.view.reset);

      final rust = _SettingsTransport();
      final client = PtiloCoreClient(
        transport: PtiloBackendRouter(
          rustTransport: rust,
          kotlinTransport: _SettingsTransport(),
          config: PtiloBackendRoutingConfig.singleRustFirst,
        ),
      );
      final store = PtiloSettingsStore(client: client);
      addTearDown(store.dispose);
      await store.hydrate();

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
              home: PtiloVirtualTopBarSettingsPage(settingsStore: store),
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
