import 'dart:io';

import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';

import 'parity_trace_schema.dart';

/// Flutter `WidgetTester` 确定性虚拟时钟行为录制器：
/// - 固定动画起点、输入事件与虚拟时钟 `tester.pump(Duration)`；
/// - 默认按 0% / 25% / 50% / 75% / 100% 采样动画轨迹，检测弹簧过冲与状态/几何一致性；
/// - 输出框架无关的 [ParityTrace] JSON，可直接与 Compose `mainClock` 基准比对。
class FlutterBehavioralParityRecorder {
  FlutterBehavioralParityRecorder({
    required this.tester,
    required this.scenario,
    required this.viewport,
    this.exploratory = false,
    this.notes,
  });

  final WidgetTester tester;
  final String scenario;
  final Size viewport;
  final bool exploratory;
  final String? notes;

  final List<ParityAction> _actions = [];
  final List<ParityCheckpoint> _checkpoints = [];
  int _virtualTimeMs = 0;

  int get virtualTimeMs => _virtualTimeMs;

  void recordAction(ParityAction action) {
    _actions.add(action);
  }

  /// 推进虚拟时钟并记录时间偏移。
  Future<void> advanceClock(Duration duration) async {
    await tester.pump(duration);
    _virtualTimeMs += duration.inMilliseconds;
  }

  /// 点击目标节点并记录 Interaction Trace。
  Future<void> tapTarget(String targetId, Finder finder) async {
    _actions.add(ParityAction(type: 'tap', target: targetId));
    await tester.tap(finder);
    await tester.pump();
  }

  /// 长按目标节点并记录 Interaction Trace。
  Future<void> longPressTarget(String targetId, Finder finder) async {
    _actions.add(ParityAction(type: 'long_press', target: targetId));
    await tester.longPress(finder);
    await tester.pump();
  }

  /// 模拟单向拖动（支持拖动阈值与手势响应测试）。
  Future<void> dragTarget(
    String targetId,
    Finder finder,
    Offset offset, {
    int steps = 5,
    Duration stepDuration = const Duration(milliseconds: 20),
  }) async {
    final start = tester.getCenter(finder);
    final end = start + offset;
    _actions.add(
      ParityAction(
        type: 'drag',
        target: targetId,
        from: [start.dx / viewport.width, start.dy / viewport.height],
        to: [end.dx / viewport.width, end.dy / viewport.height],
        durationMs: steps * stepDuration.inMilliseconds,
      ),
    );
    final gesture = await tester.startGesture(start);
    final delta = offset / steps.toDouble();
    for (var i = 0; i < steps; i++) {
      await gesture.moveBy(delta);
      await advanceClock(stepDuration);
    }
    await gesture.up();
    await tester.pump();
  }

  /// 探索性对抗动作：拖动到一半后反向拉回起点再释放（验证半程取消不误触发）。
  Future<void> dragHalfwayAndReverse(
    String targetId,
    Finder finder,
    Offset halfOffset, {
    int halfSteps = 4,
    Duration stepDuration = const Duration(milliseconds: 20),
  }) async {
    final start = tester.getCenter(finder);
    final mid = start + halfOffset;
    _actions.add(
      ParityAction(
        type: 'drag_and_reverse',
        target: targetId,
        from: [start.dx / viewport.width, start.dy / viewport.height],
        to: [mid.dx / viewport.width, mid.dy / viewport.height],
        durationMs: halfSteps * 2 * stepDuration.inMilliseconds,
      ),
    );
    final gesture = await tester.startGesture(start);
    final forwardDelta = halfOffset / halfSteps.toDouble();
    for (var i = 0; i < halfSteps; i++) {
      await gesture.moveBy(forwardDelta);
      await advanceClock(stepDuration);
    }
    for (var i = 0; i < halfSteps; i++) {
      await gesture.moveBy(-forwardDelta);
      await advanceClock(stepDuration);
    }
    await gesture.up();
    await tester.pump();
  }

  /// 按固定百分比（默认 0% / 25% / 50% / 75% / 100%）采样整段动画生命周期。
  Future<void> sampleAnimationLifecycle({
    required Duration totalDuration,
    required String Function(double progress) stateForProgress,
    required Map<String, Finder> trackedNodes,
    Map<String, double> Function(double progress)? metricsBuilder,
    bool Function(double progress)? overshootDetector,
    List<double> sampleFractions = const [0.0, 0.25, 0.5, 0.75, 1.0],
  }) async {
    var previousFraction = 0.0;
    for (final fraction in sampleFractions) {
      final deltaMs =
          ((fraction - previousFraction) * totalDuration.inMilliseconds)
              .round();
      if (deltaMs > 0) {
        await advanceClock(Duration(milliseconds: deltaMs));
      } else {
        await tester.pump();
      }
      previousFraction = fraction;

      captureCheckpoint(
        state: stateForProgress(fraction),
        progress: fraction,
        overshootDetected: overshootDetector?.call(fraction) ?? false,
        trackedNodes: trackedNodes,
        metrics: metricsBuilder?.call(fraction) ?? const {},
      );
    }
  }

  /// 在当前虚拟时钟点采集一次完整的四层快照。
  void captureCheckpoint({
    required String state,
    double? progress,
    bool overshootDetected = false,
    Map<String, Finder> trackedNodes = const {},
    Map<String, double> metrics = const {},
  }) {
    final nodes = <NodeGeometrySnapshot>[];
    final present = <String>[];
    final absent = <String>[];

    for (final entry in trackedNodes.entries) {
      final matches = entry.value.evaluate();
      if (matches.isEmpty) {
        absent.add(entry.key);
        nodes.add(NodeGeometrySnapshot(id: entry.key, visible: false));
      } else {
        present.add(entry.key);
        Rect? rect;
        try {
          rect = tester.getRect(entry.value.first);
        } catch (_) {
          rect = null;
        }
        nodes.add(
          NodeGeometrySnapshot(
            id: entry.key,
            visible: true,
            bounds: rect == null
                ? null
                : NormalizedRect(
                    left: rect.left / viewport.width,
                    top: rect.top / viewport.height,
                    width: rect.width / viewport.width,
                    height: rect.height / viewport.height,
                  ),
          ),
        );
      }
    }

    _checkpoints.add(
      ParityCheckpoint(
        timeMs: _virtualTimeMs,
        state: state,
        progress: progress,
        overshootDetected: overshootDetected,
        nodes: nodes,
        presentNodes: present,
        absentNodes: absent,
        metrics: metrics,
      ),
    );
  }

  ParityTrace buildTrace() {
    return ParityTrace(
      scenario: scenario,
      framework: 'flutter',
      viewportWidth: viewport.width,
      viewportHeight: viewport.height,
      exploratory: exploratory,
      notes: notes,
      actions: List.unmodifiable(_actions),
      checkpoints: List.unmodifiable(_checkpoints),
    );
  }

  /// 将录制完成的轨迹写入磁盘（用于跨框架 CLI 比对与 CI 归档）。
  File writeTraceToFile(String path) {
    final file = File(path);
    file.parent.createSync(recursive: true);
    file.writeAsStringSync('${buildTrace().toPrettyJson()}\n');
    return file;
  }
}
