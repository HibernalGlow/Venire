// Debug entrypoint for an isolated unified runner only. Never imported by production.
import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
// Same MaterialApp and ThemeData types as the unified runner.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:module_rossi/module_rossi.dart';
import 'package:nsh_flutter_embed/nsh_flutter_embed.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';
import 'package:venire_unified_app/main.dart' as unified;
import 'package:zephyr/src/rust/api/qjs.dart';
import 'package:zephyr/util/rust/rust_loader.dart';

const _runtime = 'breeze.venire.isolation';
const _bundle = 'isolation.cjs';
const _route = 'dart.venireIsolation';
const _type = 'dev.venire/nsh';
const _plugin = '''
let count = 0;
module.exports = {
  tick: async () => {
    const n = ++count;
    const reply = await bridge.call("dart.venireIsolation", n);
    return {n, reply};
  }
};
''';

void check(bool ok, String why) {
  if (!ok) throw StateError(why);
}

final host = RossiQjsPluginHost();
late Completer<void> entered, resume;
int callbacks = 0;
String? scope;

Future<void> snapshot(bool alive) async {
  final data = jsonDecode(await qjsDebugSnapshot(runtimeName: _runtime));
  final vm = data['runtime'];
  final qjs = data['qjs'];
  check(
    vm['initialized'] == alive &&
        qjs['inFlightTaskCount'] == 0 &&
        qjs['trackedTaskCount'] == 0 &&
        qjs['hostCacheEntriesForRuntime'] == 0,
    'runtime resources $vm $qjs',
  );
  if (!alive) return;
  scope ??= vm['cacheScopeId'] as String;
  check(
    vm['cacheScopeId'] == scope &&
        vm['currentBundle'] == _bundle &&
        vm['options']['fs'] == false,
    'runtime identity changed $vm',
  );
}

Future<void> install() async {
  await initRustLib();
  await snapshot(false);
  registerFunction(
    functionName: _route,
    dartCallback: (raw) async {
      final args = jsonDecode(raw);
      callbacks++;
      check(
        args is List &&
            args.length == 2 &&
            args[0] == _runtime &&
            args[1] == callbacks &&
            !entered.isCompleted,
        'wrong callback $raw',
      );
      entered.complete();
      await resume.future;
      return 'ack-$callbacks';
    },
  );
  await host.ensureBundle(
    runtimeName: _runtime,
    bundleName: _bundle,
    bundleJs: _plugin,
  );
  await snapshot(true);
  await tick(1, () async {});
  print('ISO plugin ready scope=$scope bytecode=${qjsBytecodeVersion()}');
}

Future<void> tick(int n, Future<void> Function() during) async {
  entered = Completer<void>();
  resume = Completer<void>();
  final task = host.callJson(
    runtimeName: _runtime,
    sourceId: _runtime,
    fnPath: 'tick',
    args: const {},
    taskGroupKey: 'isolation-$n',
  );
  try {
    await entered.future.timeout(const Duration(seconds: 8));
    await during();
  } finally {
    resume.complete();
  }
  final result = await task;
  check(
    callbacks == n && result['n'] == n && result['reply'] == 'ack-$n',
    'state or callback lost $result',
  );
  await snapshot(true);
  print('ISO ack=$n scope=$scope idle');
}

// A released native panel must have removed the generation's method handler.
Future<void> released(int generation) async {
  await WidgetsBinding.instance.endOfFrame;
  final old = MethodChannel('$_type/$generation');
  try {
    await old.invokeMethod<bool>('focus');
    throw StateError('handler for $generation survived release');
  } on MissingPluginException {
    print('ISO detached=$generation');
  }
}

// Read only this probe process. The unified APK extracts JNI libraries.
// Missing or ambiguous mappings cannot establish load order.
void checkImages(String stage, {required bool plugin, required bool ui}) {
  if (!Platform.isAndroid) return;
  final maps = File('/proc/self/maps').readAsLinesSync();
  int count(String name) => maps
      .where((line) => line.endsWith('/$name.so'))
      .map((line) => line.split(' ').last)
      .toSet()
      .length;
  final windcore = count('libwindcore');
  final nsh = count('libnsh');
  print('ISO images=$stage plugin=$windcore ui=$nsh');
  check(
    windcore == (plugin ? 1 : 0) && nsh == (ui ? 1 : 0),
    'unexpected process mappings at $stage',
  );
}

Future<void> main(List<String> args) async {
  try {
    final order = Platform.isAndroid
        ? (args.isEmpty
              ? 'plugin-first'
              : args.single == 'rossi'
              ? 'ui-first'
              : null)
        : Platform.environment['VENIRE_ISOLATION_ORDER'];
    check(
      kDebugMode &&
          (Platform.isMacOS || Platform.isAndroid) &&
          NshImagePicker.enabled &&
          (order == 'ui-first' || order == 'plugin-first'),
      'debug probe only',
    );
    initializeVenireBinding();
    checkImages('initial', plugin: false, ui: false);
    if (order == 'plugin-first') {
      await install();
      checkImages('first', plugin: true, ui: false);
    }

    // Real first platform view before Rossi bootstrap, even in the UI-first case.
    // The next 20 remounts use the full application and its live file card.
    final key = GlobalKey();
    runApp(
      MaterialApp(
        theme: VenireTheme.build(brightness: Brightness.light),
        home: SizedBox.expand(key: key),
      ),
    );
    await WidgetsBinding.instance.endOfFrame;
    if (Platform.isMacOS) {
      final window = await const MethodChannel('$_type/probe')
          .invokeMethod<int>('window');
      check(window != null, 'no host window');
      print('ISO window=$window');
    } else {
      print('ISO dpr=${View.of(key.currentContext!).devicePixelRatio}');
    }
    final first = NshImagePicker.open(
      key.currentContext!,
      images: const {1: '01.png'},
      revision: 'first',
      title: 'Images',
      cancel: 'Cancel',
    );
    check(await first == 1, 'first NSH selection failed');
    await released(1);
    if (order == 'ui-first') {
      checkImages('first', plugin: false, ui: true);
      await install();
    }
    checkImages('both', plugin: true, ui: true);
    final card = Completer<void>();
    final closed = <int, Completer<void>>{};
    final original = debugPrint;
    debugPrint = (message, {wrapWidth}) {
      original(message, wrapWidth: wrapWidth);
      if (message == null) return;
      if (message.startsWith('NSH probe card=')) card.complete();
      const prefix = 'NSH panel released generation=';
      if (message.startsWith(prefix)) {
        closed[int.parse(message.substring(prefix.length))]!.complete();
      }
    };
    await unified.main(args);
    await card.future.timeout(const Duration(seconds: 65));
    for (int generation = 2; generation <= 21; generation++) {
      // The driver sends input only once the plugin has called back into Dart.
      await tick(generation, () async {
        final gate = closed[generation] = Completer<void>();
        print('ISO pending=$generation');
        await gate.future.timeout(const Duration(seconds: 10));
        await released(generation);
      });
    }
    debugPrint = original;
    checkImages('final', plugin: true, ui: true);
    check(await host.dropRuntime(_runtime), 'runtime was already absent');
    await snapshot(false);
    check(!await host.dropRuntime(_runtime), 'double drop');
    print('ISO complete order=$order callbacks=$callbacks disposed');
    if (Platform.isAndroid) {
      // End only this dedicated probe process so the second order starts cold.
      await Future<void>.delayed(const Duration(seconds: 2));
      exit(0);
    }
  } catch (e, stack) {
    print('ISO failed $e\n$stack');
    exit(1);
  }
}
