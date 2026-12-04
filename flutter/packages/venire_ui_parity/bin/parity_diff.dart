import 'dart:convert';
import 'dart:io';

import 'package:venire_ui_parity/src/parity_diff_engine.dart';
import 'package:venire_ui_parity/src/parity_trace_schema.dart';

/// CLI：比较基线目录（如 CMP）与目标目录（如 Flutter）中的同名 Behavioral Parity JSON 轨迹。
///
/// 用法：
/// `dart run venire_ui_parity:parity_diff <baseline_dir> <actual_dir> [--report <output.md>]`
void main(List<String> args) {
  if (args.length < 2) {
    stderr.writeln(
      'Usage: dart run venire_ui_parity:parity_diff <baseline_dir> <actual_dir> [--report <output.md>]',
    );
    exit(64);
  }

  final baselineDir = Directory(args[0]);
  final actualDir = Directory(args[1]);
  String? reportPath;
  for (var i = 2; i < args.length - 1; i++) {
    if (args[i] == '--report') {
      reportPath = args[i + 1];
    }
  }

  if (!baselineDir.existsSync() || !actualDir.existsSync()) {
    stderr.writeln('Error: baseline_dir or actual_dir does not exist.');
    exit(66);
  }

  final baselineFiles = baselineDir
      .listSync()
      .whereType<File>()
      .where((f) => f.path.endsWith('.json'))
      .toList()
    ..sort((a, b) => a.path.compareTo(b.path));

  const engine = ParityDiffEngine();
  final results = <ScenarioParityResult>[];

  for (final baseFile in baselineFiles) {
    final name = baseFile.uri.pathSegments.last;
    final actualFile = File('${actualDir.path}/$name');
    final baseline = ParityTrace.fromJson(
      jsonDecode(baseFile.readAsStringSync()) as Map<String, dynamic>,
    );

    if (!actualFile.existsSync()) {
      results.add(
        ScenarioParityResult(
          scenario: baseline.scenario,
          baselineFramework: baseline.framework,
          actualFramework: 'missing',
          exploratory: baseline.exploratory,
          checkpointsCompared: 0,
          issues: [
            ParityDiffIssue(
              scenario: baseline.scenario,
              checkpointIndex: -1,
              timeMs: 0,
              category: ParityDiffCategory.stateTransition,
              severity: ParitySeverity.error,
              message: '目标框架缺少对应场景轨迹文件: $name',
            ),
          ],
        ),
      );
      continue;
    }

    final actual = ParityTrace.fromJson(
      jsonDecode(actualFile.readAsStringSync()) as Map<String, dynamic>,
    );
    results.add(engine.compare(baseline, actual));
  }

  final report = engine.renderMarkdownReport(results);
  stdout.write(report);

  if (reportPath != null) {
    final outFile = File(reportPath);
    outFile.parent.createSync(recursive: true);
    outFile.writeAsStringSync(report);
  }

  final hasFailure = results.any((r) => !r.passed);
  exit(hasFailure ? 1 : 0);
}
