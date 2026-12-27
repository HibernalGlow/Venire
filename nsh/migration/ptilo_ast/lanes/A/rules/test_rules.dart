import 'dart:convert';
import 'dart:io';

import 'settings_leaf_rules.dart';

typedef RuleFn = RuleEmission Function(String sourceFile, IrRow ir, String source);

void main(List<String> args) {
  final writeExpected = args.contains('--write-expected');
  final rulesDir = File.fromUri(Platform.script).parent;
  final repoRoot = rulesDir.parent.parent.parent.parent.parent.parent;
  final samplesDir = Directory('${rulesDir.path}/samples');

  final cases = <String, RuleFn>{
    'PtiloCornerRadiusGlyph': emitPtiloCornerRadiusGlyph,
    'PtiloBorderStrokeGlyph': emitPtiloBorderStrokeGlyph,
    'PtiloElevationShadowGlyph': emitPtiloElevationShadowGlyph,
    'PtiloSettingsSectionHeading': emitPtiloSettingsSectionHeading,
    'PtiloSyncSectionHeading': emitPtiloSyncSectionHeading,
    'PtiloVisualOptionTile': emitPtiloVisualOptionTile,
    '_TunerTierChip': emitTunerTierChip,
  };

  var totalNodes = 0;
  for (final entry in cases.entries) {
    final name = entry.key;
    final fn = entry.value;
    final sampleFile = File('${samplesDir.path}/$name.ir.json');
    final ir = jsonDecode(sampleFile.readAsStringSync()) as IrRow;
    final relSource = ir['file'] as String;
    final source = File('${repoRoot.path}/$relSource').readAsStringSync();

    final emission = fn(relSource, ir, source);
    final expectedNodes = (ir['nodes'] as List).cast<IrRow>();
    if (emission.mappedLines.length != expectedNodes.length) {
      throw StateError(
        '$name: mapped ${emission.mappedLines.length} != expected ${expectedNodes.length}',
      );
    }
    for (final node in expectedNodes) {
      final id = node['id'] as String;
      if (!emission.mappedLines.containsKey(id)) {
        throw StateError('$name: missing mapped node $id');
      }
    }
    totalNodes += expectedNodes.length;

    final expectedFile = File('${samplesDir.path}/$name.expected.tsx');
    if (writeExpected) {
      expectedFile.writeAsStringSync(emission.tsx);
    } else {
      final expected = expectedFile.readAsStringSync();
      if (emission.tsx != expected) {
        throw StateError('$name: output differs from ${expectedFile.path}');
      }
    }

    // Negative mutation test 1: corrupting a field type must throw UnsupportedError.
    final mutatedFieldIr = jsonDecode(jsonEncode(ir)) as IrRow;
    (mutatedFieldIr['state'] as List).first['type'] = 'Object';
    _expectUnsupported(() => fn(relSource, mutatedFieldIr, source), '$name field mutation');

    // Negative mutation test 2: injecting an unexpected guard on root node must throw.
    final mutatedGuardIr = jsonDecode(jsonEncode(ir)) as IrRow;
    ((mutatedGuardIr['nodes'] as List).first['guards'] as List).add('if mutated');
    _expectUnsupported(() => fn(relSource, mutatedGuardIr, source), '$name guard mutation');
  }

  stdout.writeln(
    'Lane A standalone rules OK: ${cases.length} widgets, $totalNodes/33 AST nodes strictly mapped, ${cases.length * 2} negative mutations rejected.',
  );
}

void _expectUnsupported(void Function() fn, String label) {
  try {
    fn();
  } on UnsupportedError {
    return;
  }
  throw StateError('Expected UnsupportedError for $label');
}
