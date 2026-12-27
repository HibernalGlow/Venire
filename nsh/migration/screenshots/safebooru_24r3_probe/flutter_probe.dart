import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';

import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ptilo_bridge/ptilo_bridge.dart';

import 'package:ptilo_flutter/features/discover/ptilo_site_home.dart';

import 'package:ptilo_flutter/i18n/strings.g.dart';
import 'package:ptilo_flutter/ptilo_app.dart';

import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_design_system/venire_design_system.dart';

class _InMemorySettingsTransport implements PtiloCoreTransport {
  _InMemorySettingsTransport([
    Map<String, String>? initial,
    this.workspaces = const [],
    this.activeWorkspaceId = 'ptilo',
  ]) : kv = Map<String, String>.from(initial ?? const {});

  final Map<String, String> kv;
  final List<PtiloWorkspaceDef> workspaces;
  String activeWorkspaceId;
  final Map<String, Map<String, Object?>> _sessions = {};

  @override
  bool get isConnected => true;

  @override
  String get transportName => 'site-tab-adaptation-test';

  @override
  Future<void> connect() async {}

  @override
  Future<void> disconnect() async {}

  @override
  Future<PtiloBridgeResponse> invoke(
    String method, [
    Map<String, Object?> params = const {},
  ]) async {
    if (method == 'settings.set') {
      kv[params['key'] as String] = params['value'].toString();
      return const PtiloBridgeResponse(id: '1', ok: true, result: {'ok': true});
    }
    if (method == 'settings.export') {
      return PtiloBridgeResponse(
        id: '1',
        ok: true,
        result: {
          'data': {'json': jsonEncode(kv)},
        },
      );
    }
    if (method == 'workspace.list' && workspaces.isNotEmpty) {
      return PtiloBridgeResponse(
        id: '1',
        ok: true,
        result: {
          'data': {
            'activeWorkspaceId': activeWorkspaceId,
            'workspaces': [for (final w in workspaces) w.toJson()],
          },
        },
      );
    }
    if (method == 'workspace.switch' && workspaces.isNotEmpty) {
      final id = params['workspaceId']?.toString() ?? activeWorkspaceId;
      activeWorkspaceId = id;
      return PtiloBridgeResponse(
        id: '1',
        ok: true,
        result: {
          'data': {
            'activeWorkspaceId': activeWorkspaceId,
            'workspaces': [for (final w in workspaces) w.toJson()],
          },
        },
      );
    }
    if (method == 'workspace.save_session') {
      final id = params['workspaceId']?.toString() ?? '';
      final snap = params['snapshot'];
      if (id.isNotEmpty && snap is Map) {
        _sessions[id] = Map<String, Object?>.from(snap);
      }
      return const PtiloBridgeResponse(id: '1', ok: true, result: {'ok': true});
    }
    if (method == 'workspace.get_session') {
      final id = params['workspaceId']?.toString() ?? '';
      return PtiloBridgeResponse(
        id: '1',
        ok: true,
        result: {'data': _sessions[id] ?? const <String, Object?>{}},
      );
    }
    return const PtiloBridgeResponse(id: '1', ok: true, result: {});
  }
}

final class _NoopDispatcher implements CapabilityDispatcher {
  @override
  Future<CapabilityResult> dispatch(CapabilityRequest request) async =>
      CapabilityResult.unhandled('noop');
}

void main() {
  setUpAll(() async {
    await LocaleSettings.setLocale(AppLocale.zhCn);
    for (final entry in {
      'PingFang SC': Platform.environment['PINGFANG']!,
      'MaterialIcons': '/opt/homebrew/share/flutter/bin/cache/artifacts/material_fonts/MaterialIcons-Regular.otf',
    }.entries) {
      final loader = FontLoader(entry.key)
        ..addFont(
          Future.value(
            ByteData.sublistView(File(entry.value).readAsBytesSync()),
          ),
        );
      await loader.load();
    }
  });
  for (final mobile in [false, true]) {
    final name = mobile ? 'mobile' : 'desktop';
    testWidgets('Safebooru workspace $name', (tester) async {
      final ratio = mobile ? 1.5 : 2.0;
      final size = Size(mobile ? 585 : 1920, 1209);
      tester.view.devicePixelRatio = ratio;
      tester.view.physicalSize = size;
      addTearDown(tester.view.reset);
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
      final transport = _InMemorySettingsTransport({}, [ws], ws.id);
      final key = GlobalKey();
      final base = VenireTheme.build(
        brightness: Brightness.dark,
        preset: VenirePalettePreset.ptiloSage,
      );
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
                client: PtiloCoreClient(transport: transport),
              ),
            ),
          ),
        ),
      );
      await tester.pump();
      for (var i = 0; i < 8; i++) {
        await tester.pump(const Duration(milliseconds: 120));
      }
      final home = tester.widget<PtiloSiteHome>(find.byType(PtiloSiteHome));
      expect(home.sourceId, 'safebooru');
      final boundary =
          key.currentContext!.findRenderObject()! as RenderRepaintBoundary;
      await tester.runAsync(() async {
        final image = await boundary.toImage(pixelRatio: ratio);
        final bytes = await image.toByteData(format: ui.ImageByteFormat.png);
        final file = File(
          "${Platform.environment['PROBE_DIR']}/flutter/$name.png",
        );
        file.parent.createSync(recursive: true);
        file.writeAsBytesSync(bytes!.buffer.asUint8List());
        image.dispose();
      });
      await tester.pumpWidget(const SizedBox.shrink());
    });
  }
}
