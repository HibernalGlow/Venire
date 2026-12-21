// Only loaded by the explicit debug integration build. Uses the real Rossi
// navigator, folder service and reader. Input comes from the native runner.
import 'dart:async';
import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/foundation.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:zephyr/config/router/router.gr.dart' as routes;
import 'package:zephyr/main.dart' as rossi;
import 'package:zephyr/workspace/widgets/cards/file_manager_card.dart';

bool _scheduled = false;
const _probe = MethodChannel('dev.venire/nsh/probe');

Future<void> runPickerProbe() async {
  if (!kDebugMode ||
      !const bool.fromEnvironment('VENIRE_NSH_E2E') ||
      _scheduled)
    return;
  _scheduled = true;
  final router = rossi.appRouter;
  for (var i = 0; i < 240; i++) {
    await Future<void>.delayed(const Duration(milliseconds: 250));
    if (router.navigatorKey.currentContext != null &&
        router.current.name == routes.NavigationBar.name)
      break;
  }
  if (router.current.name != routes.NavigationBar.name) {
    debugPrint('NSH probe bootstrap failed');
    return;
  }
  final dir = await Directory.systemTemp.createTemp('venire_panel_');
  var page = 0;
  for (final color in [0xffe41424, 0xff12de42, 0xff1650df]) {
    final recorder = ui.PictureRecorder();
    final canvas = Canvas(recorder);
    canvas.drawColor(Color(color), BlendMode.src);
    canvas.drawCircle(
      const Offset(180, 192),
      66,
      Paint()..color = Colors.white,
    );
    final picture = recorder.endRecording();
    final image = await picture.toImage(640, 960);
    final data = await image.toByteData(format: ui.ImageByteFormat.png);
    await File('${dir.path}/0${++page}.png')
        .writeAsBytes(data!.buffer.asUint8List());
    image.dispose();
    picture.dispose();
  }
  final key = GlobalKey();
  unawaited(
    router.pushNativeRoute<void>(
      MaterialPageRoute<void>(
        builder: (_) => Scaffold(
          body: SafeArea(
            child: FileManagerCard(
              key: key,
              isStandalone: true,
              isExpanded: true,
              onToggle: () {},
              debugDirectory: dir.path,
            ),
          ),
        ),
      ),
    ),
  );
  String? last;
  for (var i = 0; i < 400; i++) {
    await Future<void>.delayed(const Duration(milliseconds: 250));
    final context = key.currentContext;
    if (context == null) continue;
    RenderBox? button;
    void visit(Element element) {
      if (element.widget.key == const ValueKey('rossi.pick-image')) {
        button = element.findRenderObject() as RenderBox?;
      } else {
        element.visitChildren(visit);
      }
    }

    context.visitChildElements(visit);
    final box = button;
    final state = router.current.name;
    if (last != state) {
      debugPrint('NSH probe route=$state');
      last = state;
    }
    if (box == null ||
        !box.hasSize ||
        ModalRoute.of(context)?.isCurrent != true ||
        ModalRoute.of(context)?.animation?.isCompleted != true)
      continue;
    final center = box.localToGlobal(box.size.center(Offset.zero));
    final dpr = View.of(context).devicePixelRatio;
    if (Platform.isMacOS) {
      for (var attempt = 0; attempt < 40; attempt++) {
        final window = await _probe.invokeMethod<int>('window');
        if (window != null) {
          debugPrint('NSH probe window=$window');
          break;
        }
        await Future<void>.delayed(const Duration(milliseconds: 250));
      }
    }
    debugPrint('NSH probe card=${center.dx},${center.dy},$dpr');
    return;
  }
  debugPrint('NSH probe no images');
}
