#!/usr/bin/env dart
// Venire Ptilo 机器派生全量迁移账本生成器与反虚报自动门禁（ADR-0006 / ADR-0011 / ADR-0012）。
//
// 用法：
//   dart run tools/verify_migration_ledger.dart --sync      # 从 vendor/ptilo 实时派生/补全 docs/PTILO_MIGRATION_LEDGER.json（保留已有状态与映射）
//   dart run tools/verify_migration_ledger.dart --strict    # 强制门禁校验并输出实测 VERIFIED / TOTAL 覆盖率（默认由 task verify:migration 调用）

import 'dart:convert';
import 'dart:io';

const _ptiloFlutterLib = 'vendor/ptilo/flutter/lib';

const List<String> _validStatuses = [
  'NOT_STARTED',
  'SKELETON',
  'PARTIAL',
  'VERIFIED',
];

void main(List<String> args) {
  final syncMode = args.contains('--sync');
  final strictMode = args.contains('--strict') || !syncMode;
  final root = Directory.current.absolute;
  final ledgerFile = File('${root.path}/docs/PTILO_MIGRATION_LEDGER.json');

  final discovered = _discoverKotlinTruth(root);
  if (syncMode) {
    _syncLedger(root, ledgerFile, discovered);
  }

  if (!ledgerFile.existsSync()) {
    stderr.writeln('ERROR: 账本文件不存在: ${ledgerFile.path}');
    stderr.writeln('请先执行: dart run tools/verify_migration_ledger.dart --sync');
    exit(2);
  }

  final exitCode = _verifyLedger(
    root: root,
    ledgerFile: ledgerFile,
    discovered: discovered,
    strict: strictMode,
  );
  exit(exitCode);
}

final class _DiscoveredItem {
  _DiscoveredItem({
    required this.id,
    required this.kind,
    required this.category,
    required this.title,
    required this.kotlinSources,
    this.requiresBackend = true,
    this.delegatedEngine,
  });

  final String id;
  final String kind; // screen | settings_pane | dialog | widget | settings_field
  final String category;
  final String title;
  final List<String> kotlinSources;
  final bool requiresBackend;
  final String? delegatedEngine; // rossi | fushi（阅读器引擎委派）
}

final class _KotlinTruth {
  _KotlinTruth({
    required this.items,
    required this.ktUiFiles,
    required this.ktUiLines,
    required this.settingSectionCount,
    required this.meWidgetCount,
    required this.settingsFieldCount,
  });

  final Map<String, _DiscoveredItem> items;
  final int ktUiFiles;
  final int ktUiLines;
  final int settingSectionCount;
  final int meWidgetCount;
  final int settingsFieldCount;
}

String _relPath(Directory root, File file) {
  final rootPrefix = root.path.endsWith('/') ? root.path : '${root.path}/';
  return file.path.startsWith(rootPrefix)
      ? file.path.substring(rootPrefix.length)
      : file.path;
}

String _toSnake(String raw) {
  final s1 = raw.replaceAllMapped(
    RegExp(r'([a-z0-9])([A-Z])'),
    (m) => '${m[1]}_${m[2]}',
  );
  return s1.replaceAll(RegExp(r'[^a-zA-Z0-9]+'), '_').toLowerCase().replaceAll(
        RegExp(r'^_+|_+$'),
        '',
      );
}

List<String> _extractKotlinEnumEntries(File file, String enumName) {
  if (!file.existsSync()) return const [];
  final text = file.readAsStringSync();
  final m = RegExp(r'\benum\s+class\s+' + RegExp.escape(enumName) + r'\b[^{]*\{')
      .firstMatch(text);
  if (m == null) return const [];
  final start = m.end;
  final semi = text.indexOf(';', start);
  final block = semi != -1 ? text.substring(start, semi) : text.substring(start);
  final entries = <String>[];
  var depth = 0;
  final buf = StringBuffer();
  for (final codeUnit in '$block,'.codeUnits) {
    final ch = String.fromCharCode(codeUnit);
    if (ch == '(' || ch == '[' || ch == '{') {
      depth++;
      buf.write(ch);
    } else if (ch == ')' || ch == ']' || ch == '}') {
      if (depth > 0) depth--;
      buf.write(ch);
    } else if (ch == ',' && depth == 0) {
      final item = buf.toString().trim();
      buf.clear();
      if (item.isNotEmpty) {
        final em = RegExp(r'^(?:@\w+(?:\([^)]*\))?\s*)*([A-Z][A-Z0-9_]*)\b')
            .firstMatch(item);
        if (em != null) entries.add(em.group(1)!);
      }
    } else {
      buf.write(ch);
    }
  }
  return entries;
}

List<String> _extractMeWidgetIds(File file) {
  if (!file.existsSync()) return const [];
  final text = file.readAsStringSync();
  return RegExp(r'const\s+val\s+[A-Z0-9_]+\s*=\s*"([^"]+)"')
      .allMatches(text)
      .map((m) => m.group(1)!)
      .toList(growable: false);
}

int _countFileLines(Iterable<File> files) {
  var total = 0;
  for (final f in files) {
    if (f.existsSync()) {
      total += f.readAsLinesSync().length;
    }
  }
  return total;
}

List<File> _listKtFiles(Directory dir) {
  if (!dir.existsSync()) return const [];
  return dir
      .listSync(recursive: true)
      .whereType<File>()
      .where((f) => f.path.endsWith('.kt'))
      .toList()
    ..sort((a, b) => a.path.compareTo(b.path));
}

_KotlinTruth _discoverKotlinTruth(Directory root) {
  final discovered = <String, _DiscoveredItem>{};

  // 1. PtiloSettingSection (17 设置分区)
  final settingsScreenKt = File(
    '${root.path}/vendor/ptilo/shared/src/androidJvmMain/kotlin/org/nsh07/pomodoro/ui/PtiloSettingsScreen.kt',
  );
  final sections = _extractKotlinEnumEntries(
    settingsScreenKt,
    'PtiloSettingSection',
  );
  for (final sec in sections) {
    final id = 'settings.section.${sec.toLowerCase()}';
    discovered[id] = _DiscoveredItem(
      id: id,
      kind: 'settings_pane',
      category: 'settings',
      title: '设置分区：$sec',
      kotlinSources: [_relPath(root, settingsScreenKt)],
      requiresBackend: sec != 'ABOUT',
    );
  }

  // 2. MeWidgetIds (9 个「我的」小组件)
  final meCatalogKt = File(
    '${root.path}/vendor/ptilo/shared/src/commonMain/kotlin/org/nsh07/pomodoro/ui/widgets/PtiloMeWidgetCatalog.kt',
  );
  final meWidgets = _extractMeWidgetIds(meCatalogKt);
  for (final wid in meWidgets) {
    final id = 'me.widget.$wid';
    discovered[id] = _DiscoveredItem(
      id: id,
      kind: 'widget',
      category: 'me',
      title: '我的小组件：$wid',
      kotlinSources: [_relPath(root, meCatalogKt)],
      requiresBackend: true,
    );
  }

  // 3. 扫描 vendor/ptilo/shared 全部 UI Kotlin 文件，自动归类 Screens/Pages、Dialogs/Sheets、Panes、Widgets
  final commonUiDir = Directory(
    '${root.path}/vendor/ptilo/shared/src/commonMain/kotlin/org/nsh07/pomodoro/ui',
  );
  final androidJvmDir = Directory(
    '${root.path}/vendor/ptilo/shared/src/androidJvmMain/kotlin/org/nsh07/pomodoro/ui',
  );
  final ktFiles = [
    ..._listKtFiles(commonUiDir),
    ..._listKtFiles(androidJvmDir),
  ];

  final pageRe = RegExp(r'(?:Page|Screen)\.kt$');
  final dialogRe = RegExp(r'(?:Dialog|BottomSheet|Sheet|Popover|Overlay)\.kt$');
  final paneRe = RegExp(r'(?:Pane|Panes)\.kt$');
  final widgetRe = RegExp(r'(?:Widget|Widgets)\.kt$');

  for (final file in ktFiles) {
    final name = file.uri.pathSegments.last;
    final stem = name.substring(0, name.length - 3);
    final rel = _relPath(root, file);
    final slug = _toSnake(stem);

    // 跳过番茄钟上游遗留模块与已委派给 Rossi/Fushi 的阅读器内部 UI（ADR-0004）
    if (rel.contains('/timerScreen/') ||
        rel.contains('/motionshowcase/') ||
        rel.contains('/comic/') ||
        rel.contains('/reader/') ||
        // 番茄钟外壳与设置/统计页（Ptilo 未引用）；LicenseBottomSheet 由 PtiloAboutDetailPane 复用，保留
        (rel.contains('/settingsScreen/') &&
            !rel.endsWith('/LicenseBottomSheet.kt')) ||
        rel.contains('/statsScreen/') ||
        rel.endsWith('/ui/AppScreen.kt') ||
        rel.endsWith('/ui/Screen.kt')) {
      continue;
    }

    if (dialogRe.hasMatch(name)) {
      final id = 'ui.dialog.$slug';
      discovered.putIfAbsent(
        id,
        () => _DiscoveredItem(
          id: id,
          kind: 'dialog',
          category: 'dialogs',
          title: '弹窗/抽屉：$stem',
          kotlinSources: [rel],
          requiresBackend: false,
        ),
      );
    } else if (pageRe.hasMatch(name)) {
      final id = 'ui.screen.$slug';
      discovered.putIfAbsent(
        id,
        () => _DiscoveredItem(
          id: id,
          kind: 'screen',
          category: 'screens',
          title: '页面：$stem',
          kotlinSources: [rel],
          requiresBackend: true,
        ),
      );
    } else if (paneRe.hasMatch(name) && !name.contains('Settings')) {
      final id = 'ui.pane.$slug';
      discovered.putIfAbsent(
        id,
        () => _DiscoveredItem(
          id: id,
          kind: 'screen',
          category: 'panes',
          title: '面板：$stem',
          kotlinSources: [rel],
          requiresBackend: true,
        ),
      );
    } else if (widgetRe.hasMatch(name) && !name.contains('MeWidgetCatalog')) {
      final id = 'ui.widget.$slug';
      discovered.putIfAbsent(
        id,
        () => _DiscoveredItem(
          id: id,
          kind: 'widget',
          category: 'widgets',
          title: '组件：$stem',
          kotlinSources: [rel],
          requiresBackend: false,
        ),
      );
    }
  }

  // 3.5 阅读器引擎委派契约（图片/漫画 -> Rossi，小说 -> Fushi，禁止重写 CMP 阅读器）
  discovered['readers.image_handoff_rossi'] = _DiscoveredItem(
    id: 'readers.image_handoff_rossi',
    kind: 'screen',
    category: 'readers',
    title: '图片/漫画阅读器委派：经 OpenMediaRequest 无损移交 Rossi 阅读器',
    kotlinSources: const [
      'vendor/ptilo/shared/src/commonMain/kotlin/org/nsh07/pomodoro/ui/PtiloMangaReader.kt',
    ],
    requiresBackend: true,
    delegatedEngine: 'rossi',
  );
  discovered['readers.novel_handoff_fushi'] = _DiscoveredItem(
    id: 'readers.novel_handoff_fushi',
    kind: 'screen',
    category: 'readers',
    title: '小说阅读器委派：经 OpenNovelRequest 移交 Fushi 小说阅读器',
    kotlinSources: const [
      'vendor/ptilo/shared/src/androidJvmMain/kotlin/org/nsh07/pomodoro/ui/PtiloNovelInspectorPane.kt',
    ],
    requiresBackend: true,
    delegatedEngine: 'fushi',
  );

  // 4. 从 core/domain/.../*Settings.kt + PtiloSettings.kt 抽取全部设置字段（唯一真源）
  final domainDir = Directory(
    '${root.path}/vendor/ptilo/core/domain/src/commonMain/kotlin/org/ptilo/core/domain',
  );
  var settingsFieldCount = 0;
  if (domainDir.existsSync()) {
    final settingsFiles = domainDir
        .listSync()
        .whereType<File>()
        .where(
          (f) =>
              f.path.endsWith('Settings.kt') &&
              !f.path.endsWith('/PtiloSettings.kt'),
        )
        .toList()
      ..sort((a, b) => a.path.compareTo(b.path));

    final valRe = RegExp(r'^\s*val\s+([a-zA-Z_]\w*)\s*:\s*([^=\n]+)');
    for (final sf in settingsFiles) {
      final groupStem = sf.uri.pathSegments.last.replaceAll('.kt', '');
      final groupSlug = _toSnake(groupStem);
      final rel = _relPath(root, sf);
      for (final line in sf.readAsLinesSync()) {
        final m = valRe.firstMatch(line);
        if (m == null) continue;
        final fieldName = m.group(1)!;
        final fieldType = m.group(2)!.trim();
        final id = 'settings.field.$groupSlug.$fieldName';
        if (!discovered.containsKey(id)) {
          settingsFieldCount++;
          discovered[id] = _DiscoveredItem(
            id: id,
            kind: 'settings_field',
            category: 'settings_fields',
            title: '设置字段：$groupStem.$fieldName ($fieldType)',
            kotlinSources: [rel],
            requiresBackend: true,
          );
        }
      }
    }
  }

  final allAndroidJvmKt = _listKtFiles(
    Directory('${root.path}/vendor/ptilo/shared/src/androidJvmMain'),
  );
  final commonKt = _listKtFiles(commonUiDir);

  return _KotlinTruth(
    items: discovered,
    ktUiFiles: commonKt.length + allAndroidJvmKt.length,
    ktUiLines: _countFileLines(commonKt) + _countFileLines(allAndroidJvmKt),
    settingSectionCount: sections.length,
    meWidgetCount: meWidgets.length,
    settingsFieldCount: settingsFieldCount,
  );
}

void _syncLedger(
  Directory root,
  File ledgerFile,
  _KotlinTruth truth,
) {
  final existingById = <String, Map<String, Object?>>{};
  final orderedExisting = <Map<String, Object?>>[];

  if (ledgerFile.existsSync()) {
    final decoded =
        jsonDecode(ledgerFile.readAsStringSync()) as Map<String, Object?>;
    final rawItems = (decoded['items'] as List<Object?>?) ?? const [];
    for (final raw in rawItems) {
      if (raw is Map<String, Object?>) {
        final id = raw['id'] as String?;
        if (id != null && !existingById.containsKey(id)) {
          existingById[id] = Map<String, Object?>.from(raw);
          orderedExisting.add(existingById[id]!);
        }
      }
    }
  }

  // 回填已有条目的 kind，并追加机器派生的缺失条目（默认 NOT_STARTED）
  for (final item in orderedExisting) {
    final id = item['id'] as String;
    final found = truth.items[id];
    if (found != null) {
      item.putIfAbsent('kind', () => found.kind);
      item.putIfAbsent('requires_backend', () => found.requiresBackend);
    } else {
      item.putIfAbsent('kind', () => _inferKindFromId(id));
    }
  }

  // 剪除不再被发现、且尚无进展的 ui.* 陈旧条目（硬编码/有进展条目不动）
  final before = orderedExisting.length;
  orderedExisting.removeWhere((item) {
    final id = item['id'] as String;
    return id.startsWith('ui.') &&
        !truth.items.containsKey(id) &&
        item['status'] == 'NOT_STARTED';
  });
  final pruned = before - orderedExisting.length;
  stdout.writeln('[sync] 剪除陈旧条目 $pruned 项。');

  var added = 0;
  for (final entry in truth.items.entries) {
    if (existingById.containsKey(entry.key)) continue;
    final d = entry.value;
    orderedExisting.add({
      'id': d.id,
      'kind': d.kind,
      'category': d.category,
      'title': d.title,
      'kotlin_sources': d.kotlinSources,
      'dart_files': <String>[],
      'requires_backend': d.requiresBackend,
      if (d.delegatedEngine != null) 'delegated_engine': d.delegatedEngine,
      'status': 'NOT_STARTED',
    });
    added++;
  }

  final out = <String, Object?>{
    'schemaVersion': 2,
    'description':
        'Venire Ptilo 机器派生全量迁移真源账本（ADR-0006 / ADR-0011 / ADR-0012）。严禁虚报完成：仅允许 NOT_STARTED / SKELETON / PARTIAL / VERIFIED 四态；升为 VERIFIED 必须通过源码映射、真后端接线、行为/视觉对账与 UI 双端截图四道硬校验。',
    'generatedFrom': const [
      'vendor/ptilo/shared/src/commonMain/kotlin/org/nsh07/pomodoro/ui',
      'vendor/ptilo/shared/src/androidJvmMain/kotlin/org/nsh07/pomodoro/ui',
      'vendor/ptilo/core/domain/src/commonMain/kotlin/org/ptilo/core/domain/*Settings.kt',
    ],
    'items': orderedExisting,
  };

  ledgerFile.parent.createSync(recursive: true);
  ledgerFile.writeAsStringSync(
    '${const JsonEncoder.withIndent('  ').convert(out)}\n',
  );
  stdout.writeln(
    '[sync] 已同步 docs/PTILO_MIGRATION_LEDGER.json：新增 $added 项，总计 ${orderedExisting.length} 项。',
  );
}

String _inferKindFromId(String id) {
  if (id.startsWith('settings.section.')) return 'settings_pane';
  if (id.startsWith('settings.field.')) return 'settings_field';
  if (id.startsWith('me.widget.') || id.startsWith('ui.widget.')) return 'widget';
  if (id.contains('dialog') || id.contains('sheet')) return 'dialog';
  return 'screen';
}

int _verifyLedger({
  required Directory root,
  required File ledgerFile,
  required _KotlinTruth discovered,
  required bool strict,
}) {
  final decoded =
      jsonDecode(ledgerFile.readAsStringSync()) as Map<String, Object?>;
  final rawItems = (decoded['items'] as List<Object?>?) ?? const [];
  final errors = <String>[];
  final warnings = <String>[];

  final itemIds = <String>{};
  final items = <Map<String, Object?>>[];
  for (final raw in rawItems) {
    if (raw is Map<String, Object?>) {
      items.add(raw);
      final id = raw['id'] as String?;
      if (id != null) itemIds.add(id);
    }
  }

  // 0. 机器派生反漏报校验：vendor/ptilo 实有条目不得从账本中删除或遗漏
  var omittedCount = 0;
  for (final d in discovered.items.values) {
    if (!itemIds.contains(d.id)) {
      omittedCount++;
      if (omittedCount <= 20) {
        errors.add(
          '[OMISSION] 缺少机器派生条目 `${d.id}` (${d.kotlinSources.join(", ")}) — 请运行 dart run tools/verify_migration_ledger.dart --sync',
        );
      }
    }
  }
  if (omittedCount > 20) {
    errors.add('[OMISSION] 另有 ${omittedCount - 20} 项机器派生条目未同步到账本');
  }

  // 读取 Ptilo Flutter 实现用于后端接线核验
  final ptiloFlutterDir = Directory('${root.path}/$_ptiloFlutterLib');
  final ptiloFlutterFiles = ptiloFlutterDir.existsSync()
      ? ptiloFlutterDir
          .listSync(recursive: true)
          .whereType<File>()
          .where((f) => f.path.endsWith('.dart'))
          .toList()
      : <File>[];
  final ptiloFlutterAllText =
      ptiloFlutterFiles.map((f) => f.readAsStringSync()).join('\n');

  final statusTotals = <String, int>{for (final s in _validStatuses) s: 0};
  final byKind = <String, Map<String, int>>{};
  final byCategory = <String, Map<String, int>>{};

  void bump(Map<String, Map<String, int>> map, String key, String status) {
    final bucket = map.putIfAbsent(
      key,
      () => {for (final s in _validStatuses) s: 0, 'total': 0},
    );
    bucket[status] = (bucket[status] ?? 0) + 1;
    bucket['total'] = (bucket['total'] ?? 0) + 1;
  }

  for (final it in items) {
    final id = (it['id'] as String?) ?? '<missing>';
    final category = (it['category'] as String?) ?? 'uncategorized';
    final kind = (it['kind'] as String?) ?? _inferKindFromId(id);
    final status = (it['status'] as String?) ?? 'NOT_STARTED';
    final requiresBackend = (it['requires_backend'] as bool?) ?? true;

    if (!_validStatuses.contains(status)) {
      errors.add('[SCHEMA] $id: 非法状态 `$status`（仅允许 $_validStatuses）');
      continue;
    }

    statusTotals[status] = (statusTotals[status] ?? 0) + 1;
    bump(byKind, kind, status);
    bump(byCategory, category, status);

    final ktSources =
        (it['kotlin_sources'] as List<Object?>?)?.cast<String>() ?? const [];
    for (final rel in ktSources) {
      if (!File('${root.path}/$rel').existsSync()) {
        warnings.add('[SOURCE_MISSING] $id: 找不到 Kotlin 源码 `$rel`');
      }
    }

    final dartFiles =
        (it['dart_files'] as List<Object?>?)?.cast<String>() ?? const [];
    if ((status == 'PARTIAL' || status == 'VERIFIED') && dartFiles.isEmpty) {
      errors.add('[NO_DART] $id 标为 $status 但未声明 dart_files');
    }

    final dartBuffer = StringBuffer();
    for (final rel in dartFiles) {
      final f = File('${root.path}/$rel');
      if (!f.existsSync()) {
        errors.add('[DART_MISSING] $id: 找不到目标 Dart 文件 `$rel`');
      } else {
        final content = f.readAsStringSync();
        if (content.trim().isEmpty) {
          errors.add('[DART_EMPTY] $id: 目标 Dart 文件为空 `$rel`');
        }
        dartBuffer.writeln(content);
      }
    }
    final combinedDart = dartBuffer.toString();

    // 对所有 VERIFIED 条目执行四道反虚报硬校验
    if (status == 'VERIFIED') {
      // 硬校验 1：源码映射校验（文件 + 符号真实存在）
      final reqSymbols =
          (it['required_dart_symbols'] as List<Object?>?)?.cast<String>() ??
              const [];
      if (reqSymbols.isEmpty) {
        errors.add('[CHECK1_SOURCE] $id 标为 VERIFIED 但缺少 required_dart_symbols');
      } else {
        for (final sym in reqSymbols) {
          if (!RegExp(r'\b' + RegExp.escape(sym) + r'\b')
              .hasMatch(combinedDart)) {
            errors.add(
              '[CHECK1_SOURCE] $id: 声明的 Dart 符号 `$sym` 不存在于 ${dartFiles.join(", ")}',
            );
          }
        }
      }

      // 硬校验 2：真后端接线校验（必须真实调用 PtiloCoreClient / FRB 或兼容 Bridge RPC）
      final reqBridgeCalls =
          (it['required_bridge_calls'] as List<Object?>?)?.cast<String>() ??
              const [];
      if (requiresBackend && reqBridgeCalls.isEmpty) {
        errors.add(
          '[CHECK2_BACKEND] $id 标为 VERIFIED 且需要后端接线，但未声明 required_bridge_calls（禁止纯内存假 UI）',
        );
      }
      for (final call in reqBridgeCalls) {
        if (!combinedDart.contains(call) && !ptiloFlutterAllText.contains(call)) {
          errors.add(
            '[CHECK2_BACKEND] $id: 未找到真实 Ptilo 后端桥接调用 `$call`',
          );
        }
      }

      // 硬校验 3：行为与视觉对账校验（必须绑定可运行测试 + 原版 CMP 结构/截图对账证据）
      final testFiles =
          (it['test_files'] as List<Object?>?)?.cast<String>() ?? const [];
      final testAnchors =
          (it['required_test_anchors'] as List<Object?>?)?.cast<String>() ??
              const [];
      if (testFiles.isEmpty || testAnchors.isEmpty) {
        errors.add(
          '[CHECK3_TEST] $id 标为 VERIFIED 但未绑定 test_files 与 required_test_anchors',
        );
      } else {
        final testBuf = StringBuffer();
        for (final rel in testFiles) {
          final tf = File('${root.path}/$rel');
          if (!tf.existsSync()) {
            errors.add('[CHECK3_TEST] $id: 测试文件不存在 `$rel`');
          } else {
            testBuf.writeln(tf.readAsStringSync());
          }
        }
        final testText = testBuf.toString();
        for (final anchor in testAnchors) {
          if (!testText.contains(anchor)) {
            errors.add('[CHECK3_TEST] $id: 测试文件缺少用例/断言锚点 `$anchor`');
          }
        }
      }

      final parityEvidence =
          (it['parity_evidence'] as List<Object?>?)?.cast<String>() ?? const [];
      if (parityEvidence.isEmpty) {
        errors.add(
          '[CHECK3_PARITY] $id 标为 VERIFIED 但缺少 parity_evidence（原版 CMP 与 Venire 结构/截图对账报告）',
        );
      } else {
        for (final rel in parityEvidence) {
          if (!File('${root.path}/$rel').existsSync()) {
            errors.add('[CHECK3_PARITY] $id: 对账证据文件不存在 `$rel`');
          }
        }
      }

      // 硬校验 4：UI 项强制真截图并排对比校验（见 docs/VISUAL_SCREENSHOT_PARITY_GUIDE.md）
      const uiKinds = {'screen', 'settings_pane', 'dialog', 'widget'};
      if (uiKinds.contains(kind)) {
        final shot = it['screenshot_evidence'];
        if (shot is! Map<String, Object?>) {
          errors.add(
            '[CHECK4_SCREENSHOT] $id ($kind) 标为 VERIFIED 但缺少 screenshot_evidence（必须包含 baseline 与 venire 实测截图路径）',
          );
        } else {
          for (final field in const ['baseline', 'venire']) {
            final rel = (shot[field] as String?)?.trim() ?? '';
            if (rel.isEmpty) {
              errors.add(
                '[CHECK4_SCREENSHOT] $id: screenshot_evidence.$field 不能为空',
              );
              continue;
            }
            final lower = rel.toLowerCase();
            if (!(lower.endsWith('.png') ||
                lower.endsWith('.jpg') ||
                lower.endsWith('.jpeg') ||
                lower.endsWith('.webp'))) {
              errors.add(
                '[CHECK4_SCREENSHOT] $id: screenshot_evidence.$field 必须为图片文件（.png/.jpg/.webp），当前为 `$rel`',
              );
              continue;
            }
            final imgFile = File('${root.path}/$rel');
            if (!imgFile.existsSync() || imgFile.lengthSync() <= 0) {
              errors.add(
                '[CHECK4_SCREENSHOT] $id: 截图文件不存在或为空 `$rel`',
              );
            }
          }
        }
      }
    }
  }

  final total = items.length;
  final verified = statusTotals['VERIFIED'] ?? 0;
  final pct = total > 0 ? (verified * 100.0 / total) : 0.0;

  String ratio(String kindKey) {
    final b = byKind[kindKey];
    if (b == null) return '0/0';
    return '${b['VERIFIED'] ?? 0}/${b['total'] ?? 0}';
  }

  String meWidgetRatio() {
    var v = 0;
    var t = 0;
    for (final it in items) {
      final id = (it['id'] as String?) ?? '';
      if (id.startsWith('me.widget.')) {
        t++;
        if (it['status'] == 'VERIFIED') v++;
      }
    }
    return '$v/$t';
  }

  final dartLines = _countFileLines(ptiloFlutterFiles);

  final out = StringBuffer()
    ..writeln('# Venire Ptilo 迁移账本反虚报门禁实测报告')
    ..writeln('')
    ..writeln(
      'COVERAGE | Screens: ${ratio('screen')} | Settings Panes: ${ratio('settings_pane')} | Dialogs/Sheets: ${ratio('dialog')} | Widgets: ${ratio('widget')} (Me Widgets: ${meWidgetRatio()}) | Settings Fields: ${ratio('settings_field')} | TOTAL VERIFIED: $verified/$total (${pct.toStringAsFixed(1)}%)',
    )
    ..writeln('')
    ..writeln(
      '- **状态分布**：`VERIFIED` ${statusTotals['VERIFIED']} · `PARTIAL` ${statusTotals['PARTIAL']} · `SKELETON` ${statusTotals['SKELETON']} · `NOT_STARTED` ${statusTotals['NOT_STARTED']}',
    )
    ..writeln(
      '- **Kotlin 源码真源**：${discovered.ktUiFiles} UI 文件 / ${discovered.ktUiLines} 行（`PtiloSettingSection` ${discovered.settingSectionCount} 分区、`MeWidgetIds` ${discovered.meWidgetCount} 小组件、`PtiloSettings` ${discovered.settingsFieldCount} 叶子字段）',
    )
    ..writeln(
      '- **Flutter `$_ptiloFlutterLib` 实测**：${ptiloFlutterFiles.length} 文件 / $dartLines 行',
    )
    ..writeln('- **门禁校验错误**：${errors.length} 项（警告 ${warnings.length} 项）')
    ..writeln('')
    ..writeln('| 维度 (kind) | VERIFIED | PARTIAL | SKELETON | NOT_STARTED | 小计 |')
    ..writeln('| :--- | ---: | ---: | ---: | ---: | ---: |');

  for (final k in (byKind.keys.toList()..sort())) {
    final b = byKind[k]!;
    out.writeln(
      '| `$k` | ${b['VERIFIED']} | ${b['PARTIAL']} | ${b['SKELETON']} | ${b['NOT_STARTED']} | ${b['total']} |',
    );
  }

  if (errors.isNotEmpty) {
    out.writeln('');
    out.writeln('## 门禁失败项（禁止宣称完成）');
    for (final e in errors) {
      out.writeln('- $e');
    }
  }
  if (warnings.isNotEmpty) {
    out.writeln('');
    out.writeln('## 警告');
    for (final w in warnings) {
      out.writeln('- $w');
    }
  }

  final reportFile = File('${root.path}/build/migration_ledger_report.md');
  reportFile.parent.createSync(recursive: true);
  reportFile.writeAsStringSync(out.toString());
  stdout.write(out.toString());

  if (strict && errors.isNotEmpty) {
    return 1;
  }
  return 0;
}
