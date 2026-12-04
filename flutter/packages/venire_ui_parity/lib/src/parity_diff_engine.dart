import 'parity_trace_schema.dart';

/// 差异类别（与 Action -> State -> Layout -> Animation -> Render 五段模型一一对应）。
enum ParityDiffCategory {
  stateTransition,
  nodePresence,
  layoutGeometry,
  animationTiming,
  animationOvershoot,
  metricDeviation,
  visualKeyframe,
}

enum ParitySeverity { error, warning }

/// 单条可定位的行为差异记录（供 Agent 自动迁移循环读取并定向修复）。
class ParityDiffIssue {
  const ParityDiffIssue({
    required this.scenario,
    required this.checkpointIndex,
    required this.timeMs,
    required this.category,
    required this.severity,
    required this.message,
    this.expected,
    this.actual,
  });

  final String scenario;
  final int checkpointIndex;
  final int timeMs;
  final ParityDiffCategory category;
  final ParitySeverity severity;
  final String message;
  final String? expected;
  final String? actual;

  Map<String, Object?> toJson() => {
    'scenario': scenario,
    'checkpoint_index': checkpointIndex,
    'time_ms': timeMs,
    'category': category.name,
    'severity': severity.name,
    'message': message,
    if (expected != null) 'expected': expected,
    if (actual != null) 'actual': actual,
  };
}

/// 单个场景的比对结果。
class ScenarioParityResult {
  const ScenarioParityResult({
    required this.scenario,
    required this.baselineFramework,
    required this.actualFramework,
    required this.exploratory,
    required this.checkpointsCompared,
    required this.issues,
  });

  final String scenario;
  final String baselineFramework;
  final String actualFramework;
  final bool exploratory;
  final int checkpointsCompared;
  final List<ParityDiffIssue> issues;

  bool get passed => issues.every((i) => i.severity != ParitySeverity.error);

  int get errorCount =>
      issues.where((i) => i.severity == ParitySeverity.error).length;

  int get warningCount =>
      issues.where((i) => i.severity == ParitySeverity.warning).length;
}

/// 容差配置（消除不同平台字体渲染与亚像素四舍五入干扰，保留真实行为差异）。
class ParityDiffTolerances {
  const ParityDiffTolerances({
    this.maxNormalizedPositionDelta = 0.04,
    this.maxNormalizedSizeDelta = 0.05,
    this.maxOpacityDelta = 0.08,
    this.maxProgressDelta = 0.12,
    this.maxMetricRelativeDelta = 0.10,
    this.forbidOvershoot = true,
  });

  final double maxNormalizedPositionDelta;
  final double maxNormalizedSizeDelta;
  final double maxOpacityDelta;
  final double maxProgressDelta;
  final double maxMetricRelativeDelta;
  final bool forbidOvershoot;
}

/// 跨框架 Behavioral UI Parity 比对引擎。
class ParityDiffEngine {
  const ParityDiffEngine({
    this.tolerances = const ParityDiffTolerances(),
  });

  final ParityDiffTolerances tolerances;

  ScenarioParityResult compare(ParityTrace baseline, ParityTrace actual) {
    final issues = <ParityDiffIssue>[];
    final scenario = baseline.scenario;

    if (baseline.checkpoints.length != actual.checkpoints.length) {
      issues.add(
        ParityDiffIssue(
          scenario: scenario,
          checkpointIndex: -1,
          timeMs: 0,
          category: ParityDiffCategory.animationTiming,
          severity: ParitySeverity.error,
          message: '检查点数量不一致，虚拟时钟采样步长未对齐',
          expected: '${baseline.checkpoints.length} checkpoints',
          actual: '${actual.checkpoints.length} checkpoints',
        ),
      );
    }

    final count = baseline.checkpoints.length < actual.checkpoints.length
        ? baseline.checkpoints.length
        : actual.checkpoints.length;

    for (var i = 0; i < count; i++) {
      final exp = baseline.checkpoints[i];
      final act = actual.checkpoints[i];

      // 1. State Transition 等价检查
      if (exp.state != act.state) {
        issues.add(
          ParityDiffIssue(
            scenario: scenario,
            checkpointIndex: i,
            timeMs: act.timeMs,
            category: ParityDiffCategory.stateTransition,
            severity: ParitySeverity.error,
            message: 't=${act.timeMs}ms 状态转换不一致',
            expected: exp.state,
            actual: act.state,
          ),
        );
      }

      // 2. 弹簧过冲门禁（对齐 Ptilo CMP 临界阻尼 DampingRatioNoBouncy = 1.0f）
      if (tolerances.forbidOvershoot &&
          !exp.overshootDetected &&
          act.overshootDetected) {
        issues.add(
          ParityDiffIssue(
            scenario: scenario,
            checkpointIndex: i,
            timeMs: act.timeMs,
            category: ParityDiffCategory.animationOvershoot,
            severity: ParitySeverity.error,
            message: '检测到动画过冲（Overshoot），违背原版 Ptilo 临界阻尼约束',
            expected: 'overshoot_detected=false',
            actual: 'overshoot_detected=true',
          ),
        );
      }

      // 3. 虚拟时钟动画进度对齐检查
      if (exp.progress != null && act.progress != null) {
        final delta = (exp.progress! - act.progress!).abs();
        if (delta > tolerances.maxProgressDelta) {
          issues.add(
            ParityDiffIssue(
              scenario: scenario,
              checkpointIndex: i,
              timeMs: act.timeMs,
              category: ParityDiffCategory.animationTiming,
              severity: ParitySeverity.error,
              message: '动画进度偏差超过容差 (${tolerances.maxProgressDelta})',
              expected: exp.progress!.toStringAsFixed(3),
              actual: act.progress!.toStringAsFixed(3),
            ),
          );
        }
      }

      // 4. 关键逻辑节点显隐（State / Semantics）
      final actPresent = act.presentNodes.toSet();
      final actAbsent = act.absentNodes.toSet();
      for (final nodeId in exp.presentNodes) {
        if (!actPresent.contains(nodeId)) {
          issues.add(
            ParityDiffIssue(
              scenario: scenario,
              checkpointIndex: i,
              timeMs: act.timeMs,
              category: ParityDiffCategory.nodePresence,
              severity: ParitySeverity.error,
              message: '预期可见的逻辑节点缺失: $nodeId',
              expected: 'present:$nodeId',
              actual: 'missing',
            ),
          );
        }
      }
      for (final nodeId in exp.absentNodes) {
        if (actPresent.contains(nodeId) && !actAbsent.contains(nodeId)) {
          issues.add(
            ParityDiffIssue(
              scenario: scenario,
              checkpointIndex: i,
              timeMs: act.timeMs,
              category: ParityDiffCategory.nodePresence,
              severity: ParitySeverity.error,
              message: '预期隐藏/销毁的逻辑节点仍残留可见: $nodeId',
              expected: 'absent:$nodeId',
              actual: 'present:$nodeId',
            ),
          );
        }
      }

      // 5. 归一化几何布局比对（Layout）
      final actualById = {for (final n in act.nodes) n.id: n};
      for (final expNode in exp.nodes) {
        final actNode = actualById[expNode.id];
        if (actNode == null) {
          issues.add(
            ParityDiffIssue(
              scenario: scenario,
              checkpointIndex: i,
              timeMs: act.timeMs,
              category: ParityDiffCategory.layoutGeometry,
              severity: ParitySeverity.error,
              message: '几何快照缺少节点: ${expNode.id}',
              expected: 'node:${expNode.id}',
              actual: 'null',
            ),
          );
          continue;
        }
        if (expNode.visible != actNode.visible) {
          issues.add(
            ParityDiffIssue(
              scenario: scenario,
              checkpointIndex: i,
              timeMs: act.timeMs,
              category: ParityDiffCategory.nodePresence,
              severity: ParitySeverity.error,
              message: '节点 ${expNode.id} 可见性不一致',
              expected: '${expNode.visible}',
              actual: '${actNode.visible}',
            ),
          );
        }
        if (expNode.bounds != null && actNode.bounds != null) {
          final eb = expNode.bounds!;
          final ab = actNode.bounds!;
          final posDelta = [
            (eb.left - ab.left).abs(),
            (eb.top - ab.top).abs(),
          ].reduce((a, b) => a > b ? a : b);
          final sizeDelta = [
            (eb.width - ab.width).abs(),
            (eb.height - ab.height).abs(),
          ].reduce((a, b) => a > b ? a : b);
          if (posDelta > tolerances.maxNormalizedPositionDelta) {
            issues.add(
              ParityDiffIssue(
                scenario: scenario,
                checkpointIndex: i,
                timeMs: act.timeMs,
                category: ParityDiffCategory.layoutGeometry,
                severity: ParitySeverity.warning,
                message: '节点 ${expNode.id} 归一化位置偏移 ${posDelta.toStringAsFixed(3)}',
                expected: '(${eb.left}, ${eb.top})',
                actual: '(${ab.left}, ${ab.top})',
              ),
            );
          }
          if (sizeDelta > tolerances.maxNormalizedSizeDelta) {
            issues.add(
              ParityDiffIssue(
                scenario: scenario,
                checkpointIndex: i,
                timeMs: act.timeMs,
                category: ParityDiffCategory.layoutGeometry,
                severity: ParitySeverity.warning,
                message: '节点 ${expNode.id} 归一化尺寸偏移 ${sizeDelta.toStringAsFixed(3)}',
                expected: '${eb.width}x${eb.height}',
                actual: '${ab.width}x${ab.height}',
              ),
            );
          }
        }
      }

      // 6. 数值指标比对（如宽度、高度、卡片索引）
      for (final entry in exp.metrics.entries) {
        final actVal = act.metrics[entry.key];
        if (actVal == null) {
          issues.add(
            ParityDiffIssue(
              scenario: scenario,
              checkpointIndex: i,
              timeMs: act.timeMs,
              category: ParityDiffCategory.metricDeviation,
              severity: ParitySeverity.warning,
              message: '缺少指标 ${entry.key}',
              expected: '${entry.value}',
              actual: 'null',
            ),
          );
          continue;
        }
        final denom = entry.value.abs() < 1e-6 ? 1.0 : entry.value.abs();
        final relDelta = (entry.value - actVal).abs() / denom;
        if (relDelta > tolerances.maxMetricRelativeDelta) {
          issues.add(
            ParityDiffIssue(
              scenario: scenario,
              checkpointIndex: i,
              timeMs: act.timeMs,
              category: ParityDiffCategory.metricDeviation,
              severity: ParitySeverity.error,
              message: '指标 ${entry.key} 偏离 ${(relDelta * 100).toStringAsFixed(1)}%',
              expected: '${entry.value}',
              actual: '$actVal',
            ),
          );
        }
      }
    }

    return ScenarioParityResult(
      scenario: scenario,
      baselineFramework: baseline.framework,
      actualFramework: actual.framework,
      exploratory: baseline.exploratory || actual.exploratory,
      checkpointsCompared: count,
      issues: issues,
    );
  }

  /// 生成 Markdown 格式的跨框架 Behavioral Parity 差异报告。
  String renderMarkdownReport(List<ScenarioParityResult> results) {
    final buf = StringBuffer();
    final passedCount = results.where((r) => r.passed).length;
    buf.writeln('# Venire Behavioral UI Parity 报告');
    buf.writeln();
    buf.writeln(
      '- **场景总数**：${results.length}（通过 $passedCount / 失败 ${results.length - passedCount}）',
    );
    buf.writeln();
    buf.writeln('| 场景 | 类型 | 基准 → 目标 | 检查点 | Error | Warning | 状态 |');
    buf.writeln('| :--- | :--- | :--- | ---: | ---: | ---: | :--- |');
    for (final r in results) {
      final kind = r.exploratory ? '对抗探索' : '核心交互';
      final status = r.passed ? 'PASS' : 'FAIL';
      buf.writeln(
        '| `${r.scenario}` | $kind | ${r.baselineFramework} → ${r.actualFramework} | ${r.checkpointsCompared} | ${r.errorCount} | ${r.warningCount} | **$status** |',
      );
    }

    final withIssues = results.where((r) => r.issues.isNotEmpty).toList();
    if (withIssues.isNotEmpty) {
      buf.writeln();
      buf.writeln('## 差异明细');
      for (final r in withIssues) {
        buf.writeln();
        buf.writeln('### `${r.scenario}`');
        for (final issue in r.issues) {
          buf.writeln(
            '- **[${issue.severity.name.toUpperCase()} · ${issue.category.name}]** '
            '`cp#${issue.checkpointIndex} @ ${issue.timeMs}ms`：${issue.message}'
            '${issue.expected != null ? '（预期 `${issue.expected}`，实际 `${issue.actual}`）' : ''}',
          );
        }
      }
    }
    return buf.toString();
  }
}
