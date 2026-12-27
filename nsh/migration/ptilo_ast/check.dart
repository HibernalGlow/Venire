import 'dart:convert';
import 'dart:io';

import 'paths.dart';

import 'emit.dart' as tsx;
import 'rpc_codegen.dart';

Future<void> main() async {
  await tsx.main(['--check']);
  final scans = File('out/scan.jsonl')
      .readAsLinesSync()
      .map((line) => jsonDecode(line) as tsx.Row)
      .toList();
  tsx.require(
    searchClient(scans) == File('../../../$searchBinding').readAsStringSync(),
    'stale search binding',
  );
  final file =
      'vendor/ptilo/flutter/lib/features/search/ptilo_search_grouping_widgets.dart';
  final source = File('../../../$file').readAsStringSync();
  final ir =
      jsonDecode(File('out/page-ir.json').readAsStringSync())['targets'][file]
          as tsx.Row;
  const name = 'PtiloSearchMiniDockPill';
  String render(String code) => tsx.Emitter(file, name, ir, code).generate();
  final original = render(source);
  // Keep ranges stable while changing one numeric AST argument.
  final changed = source.replaceFirst(
    'horizontal: 10',
    'horizontal: 17',
    source.indexOf('class $name '),
  );
  tsx.require(
    render(changed) ==
            original.replaceFirst(
              'paddingHorizontal: 10',
              'paddingHorizontal: 17',
            ) &&
        changed != source,
    'padding did not follow the source',
  );
  const headerName = 'PtiloSearchCategoryGroupHeader';
  final headerOriginal = tsx.Emitter(file, headerName, ir, source).generate();
  final headerChanged = source.replaceFirst(
    'size: 13',
    'size: 15',
    source.indexOf('class $headerName '),
  );
  tsx.require(
    tsx.Emitter(file, headerName, ir, headerChanged).generate() ==
            headerOriginal.replaceFirst('size={13}', 'size={15}') &&
        headerChanged != source,
    'category header icon size did not follow the source',
  );
  final node = (ir['nodes'] as List).singleWhere(
    (n) => n['owner'] == '$name.build' && n['kind'] == 'InkWell',
  );
  final symbol = node['symbol'];
  void rejects(void Function() mutation) {
    mutation();
    try {
      render(source);
    } on UnsupportedError {
      return;
    }
    throw StateError('unsupported input was emitted');
  }

  rejects(() => node['symbol'] = 'package:example/ink.dart#InkWell#new');
  node['symbol'] = symbol;
  rejects(() => node['guards'] = ['if active']);
  node['guards'] = [];
  rejects(() => node['args'].add({'key': 'onLongPress'}));
  final pages =
      jsonDecode(File('out/page-ir.json').readAsStringSync())['targets']
          as tsx.Row;
  tsx.Emitter component(String name, [String Function(String)? edit]) {
    final file =
        'vendor/ptilo/flutter/lib/${tsx.targets.entries.singleWhere((e) => e.value.contains(name)).key}';
    final source = File('../../../$file').readAsStringSync();
    return tsx.Emitter(file, name, pages[file], edit?.call(source) ?? source);
  }

  const badge = 'PtiloShaftRankBadge';
  final originalBadge = component(badge).generate();
  final changedBadge = component(
    badge,
    (s) => s.replaceFirst('0xFFFFD54F', '0xFFFFD54E'),
  ).generate();
  tsx.require(
    changedBadge != originalBadge &&
        changedBadge == originalBadge.replaceFirst('#FFD54F', '#FFD54E'),
    'rank switch lost its source',
  );
  final artist = component('PtiloSearchArtistScopeBar');
  artist.nodes.singleWhere((n) => n['kind'] == 'TextButton')['guards'] = [
    'if filters.length > 2',
  ];
  try {
    artist.generate();
    throw StateError('unexpected clear condition silently emitted');
  } on UnsupportedError {
    // Changed branch must be reviewed before regeneration.
  }
  final byId = {
    for (final r in scans)
      for (final n in r['nodes']) "${r['file']}#${n['id']}": n['line'],
  };
  for (final line in File('out/coverage.jsonl').readAsLinesSync()) {
    final entry = jsonDecode(line);
    tsx.require(
      byId.remove("${entry['file']}#${entry['id']}") == entry['sourceLine'],
      'coverage missing or duplicate',
    );
    if (entry['target'] != null) {
      final text = File("../../../${entry['target']}").readAsLinesSync();
      tsx.require(text[entry['line'] - 1].trim().isNotEmpty, entry);
    } else {
      tsx.require(entry['gap'] is String, entry);
    }
  }
  tsx.require(byId.isEmpty, 'incomplete coverage index');
  print(
    'PASS reproducibility, argument propagation, unsupported symbol/guard/argument, source index',
  );
}
