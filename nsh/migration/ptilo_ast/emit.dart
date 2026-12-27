import 'dart:convert';
import 'dart:io';

import 'paths.dart';

import 'package:analyzer/dart/analysis/utilities.dart';
import 'package:analyzer/dart/ast/ast.dart';
import 'package:crypto/crypto.dart';

part 'special.dart';
part 'grouping.dart';

typedef Row = Map<String, dynamic>;
const targets = {
  'features/me/ptilo_me_widgets.dart': ['MeTinyBadge'],
  'features/discover/ptilo_shaft_rank_cards.dart': ['PtiloShaftRankBadge'],
  'features/search/ptilo_search_artist_and_result_slivers.dart': [
    'PtiloSearchArtistScopeBar',
  ],
  'features/search/ptilo_search_grouping_widgets.dart': [
    'PtiloSearchMiniDockPill',
    'PtiloSearchHeaderTogglePill',
    'PtiloSearchCategoryGroupHeader',
    'PtiloSearchCategoryGroupedWrap',
    '_TimelineBucketSection',
    'PtiloSearchTimelineView',
  ],
  'features/settings/ptilo_cards_setting_controls.dart': ['PtiloMiniBadgePill'],
};

Never gap(Object reason) => throw UnsupportedError('$reason');
void require(bool ok, Object reason) {
  if (!ok) gap(reason);
}

// Resolve slots and constructors from the scan. Parse nested style expressions
// from the exact same source, including values longer than the IR excerpt limit.
class Emitter {
  Emitter(this.file, this.name, this.ir, this.source);
  final String file, name, source;
  final Row ir;
  late final nodes = rows('nodes', '$name.build');
  late final fields = rows('fields', name);
  final lines = <String>[];
  final mapped = <String, int>{};
  final locals = <String, String>{};
  bool toggle = false;
  bool get clickable => fields.any((f) => f['name'] == 'onTap');
  List<Row> rows(String key, String owner) =>
      (ir[key] as List).cast<Row>().where((r) => r['owner'] == owner).toList();

  String read(String expr) {
    if (locals.containsKey(expr)) return locals[expr]!;
    final field = fields.where((f) => f['name'] == expr).firstOrNull;
    if (field != null) {
      return switch (field['type']) {
        'bool' || 'String' || 'Color' => 'props.$expr()',
        'void Function()' || 'IconData' => 'props.$expr',
        _ => gap(expr),
      };
    }
    return gap('unresolved value $expr');
  }

  String color(Expression e) {
    if (e is ConditionalExpression) {
      return '${read(e.condition.toSource())} ? ${color(e.thenExpression)} : ${color(e.elseExpression)}';
    }
    if (e is PrefixedIdentifier &&
        e.prefix.name == 'scheme' &&
        locals.containsKey('scheme')) {
      return 'props.scheme().${e.identifier.name}';
    }
    return read(e.toSource());
  }

  // Only accept source control flow that can be lowered without dropping a branch.
  void body() {
    final unit = parseString(content: source).unit;
    final cls = unit.declarations.whereType<ClassDeclaration>().singleWhere(
      (d) => d.namePart.toSource() == name,
    );
    require(
      rows('definitions', name).single['base'] == 'StatelessWidget',
      name,
    );
    final method = cls.body.childEntities
        .whereType<MethodDeclaration>()
        .singleWhere((m) => m.name.lexeme == 'build');
    final statements = (method.body as BlockFunctionBody).block.statements;
    final roots = nodes.where((n) => n['parent'] == null).toList();
    final direct = roots.length == 1;
    final tail = direct ? 1 : 3;
    for (final s in statements.take(statements.length - tail)) {
      if (s is! VariableDeclarationStatement || !s.variables.isFinal) gap(s);
      final v = s.variables.variables.single;
      final e = v.initializer!;
      final id = v.name.lexeme;
      if ((id == 'scheme' && e.toSource() == 'Theme.of(context).colorScheme') ||
          (id == 'tt' && e.toSource() == 'Theme.of(context).textTheme')) {
        locals[id] = e.toSource();
      } else {
        locals[id] = color(e);
      }
    }
    final last = statements.last as ReturnStatement;
    if (direct) {
      require(last.expression!.offset == roots.single['start'], last);
      return;
    }
    final decl =
        statements[statements.length - 3] as VariableDeclarationStatement;
    final pill = decl.variables.variables.single;
    final guard = statements[statements.length - 2];
    require(
      roots.length == 2 &&
          roots.last['kind'] == 'Tooltip' &&
          pill.name.lexeme == 'pill' &&
          pill.initializer!.offset == roots.first['start'] &&
          guard.toSource() ==
              'if (tooltip == null || tooltip!.isEmpty) return pill;' &&
          last.expression!.offset == roots.last['start'],
      guard,
    );
    final args = values(roots.last, {'message', 'child'});
    require(
      args['message']!.toSource() == 'tooltip!' &&
          args['child']!.toSource() == 'pill',
      args,
    );
    toggle = true;
  }

  Map<String, Expression> values(Row n, Set<String> keys) {
    require(
      n['library'].toString().startsWith('package:flutter/src/') &&
          n['symbol'] == '${n['library']}#${n['kind']}#new' &&
          (n['guards'] as List).isEmpty,
      n['id'],
    );
    final args = (n['args'] as List).cast<Row>();
    require(
      keys.length == args.length && args.every((a) => keys.contains(a['key'])),
      'unexpected arguments at ${n['id']}',
    );
    return {
      for (final a in args)
        if (!{'child', 'children'}.contains(a['key']) || n['kind'] == 'Tooltip')
          a['key'] as String: parseExpr(source.substring(a['start'], a['end'])),
    };
  }

  Expression parseExpr(String text) {
    final u = parseString(content: 'final value = $text;').unit;
    return (u.declarations.single as TopLevelVariableDeclaration)
        .variables
        .variables
        .single
        .initializer!;
  }

  Map<String, Expression> named(Expression e, String callee, Set<String> keys) {
    if (e is! MethodInvocation ||
        e.target != null ||
        e.methodName.name != callee) {
      gap(e);
    }
    return arguments(e.argumentList, keys);
  }

  Map<String, Expression> arguments(ArgumentList list, Set<String> keys) {
    final result = <String, Expression>{};
    for (final a in list.arguments) {
      if (a is! NamedArgument || !keys.contains(a.name.lexeme)) gap(a);
      result[a.name.lexeme] = a.argumentExpression;
    }
    return result;
  }

  String number(Expression? e) {
    if (e is! IntegerLiteral && e is! DoubleLiteral)
      gap('expected literal dimension, got $e');
    return e!.toSource();
  }

  String inset(Expression e) {
    if (e is! InstanceCreationExpression ||
        e.constructorName.toSource() != 'EdgeInsets.symmetric')
      gap(e);
    final a = arguments(e.argumentList, {'horizontal', 'vertical'});
    return "paddingHorizontal: ${number(a['horizontal'])}, paddingVertical: ${number(a['vertical'])}";
  }

  void render(Row node, int depth) {
    final id = node['id'] as String;
    final children = nodes.where((n) => n['parent'] == id).toList();
    final kind = node['kind'];
    final indent = '  ' * depth;
    void put(String s) => lines.add('$indent$s');
    Map<String, Expression> args(Set<String> keys) => values(node, keys);
    mapped[id] = lines.length + 1;
    final slot = kind == 'Row' ? 'children' : 'child';
    require(children.every((c) => c['slot'] == slot), id);
    if (!{'Icon', 'SizedBox', 'Text', 'Row'}.contains(kind))
      require(children.length == 1, id);
    switch (kind) {
      case 'Material':
        final a = args({'color', 'shape', 'clipBehavior', 'child'});
        require(
          a['shape'].toString() == 'const StadiumBorder()' &&
              a['clipBehavior'].toString() == 'Clip.antiAlias',
          a,
        );
        put(
          '<View style={{ borderRadius: 999, overflow: "hidden", backgroundColor: ${color(a['color']!)} }}>',
        );
      case 'InkWell':
        final a = args({'onTap', 'child'});
        put(
          '<View role="button" testID={props.testID} accessibilityLabel={props.label()}',
        );
        if (toggle) {
          mapped[nodes.last['id']] = lines.length + 1;
          put('  tooltip={props.tooltip ? (');
          put(
            '    <Tooltip class="rounded-lg px-2 py-1" style={{ backgroundColor: props.scheme().onSurface }}>',
          );
          put(
            '      <Text style={{ color: props.scheme().surface }}>{props.tooltip}</Text>',
          );
          put('    </Tooltip>');
          put(
            '  ) : undefined} accessibilityState={{ pressed: props.active() }}',
          );
        }
        put(
          '  onPress={${read(a['onTap']!.toSource())}} style={{ cursor: "pointer" }}',
        );
        put('  hoverStyle={{ opacity: 1 - VENIRE_DESKTOP_FEEL.hoverAlpha }}');
        put('  activeStyle={{ opacity: 1 - VENIRE_DESKTOP_FEEL.pressAlpha }}>');
      case 'Padding':
        final a = args({'padding', 'child'});
        put('<View style={{ ${inset(a['padding']!)} }}>');
      case 'Container':
        final aligned = (node['args'] as List).any(
          (a) => a['key'] == 'alignment',
        );
        final a = args({
          'padding',
          'decoration',
          if (aligned) 'alignment',
          'child',
        });
        if (aligned)
          require(a['alignment'].toString() == 'Alignment.center', a);
        final align = aligned
            ? 'alignItems: "center", justifyContent: "center", '
            : '';
        final decor = named(a['decoration']!, 'BoxDecoration', {
          'color',
          'borderRadius',
        });
        final r = decor['borderRadius'];
        if (r is! MethodInvocation ||
            r.target?.toSource() != 'BorderRadius' ||
            r.methodName.name != 'circular')
          gap(r ?? id);
        final radius = number(
          r.argumentList.arguments.single.argumentExpression,
        );
        put(
          '<View testID={props.testID} style={{ ${inset(a['padding']!)}, ${align}borderRadius: $radius, backgroundColor: ${color(decor['color']!)} }}>',
        );
      case 'Row':
        final a = args({'mainAxisSize', 'children'});
        require(a['mainAxisSize'].toString() == 'MainAxisSize.min', a);
        final list = (node['args'] as List).singleWhere(
          (a) => a['key'] == 'children',
        );
        final items = parseExpr(
          source.substring(list['start'], list['end']),
        ) as ListLiteral;
        require(
          items.elements.length == children.length &&
              items.elements.every((e) => e is Expression),
          id,
        );
        put('<View style={{ flexDirection: "row", alignItems: "center" }}>');
      case 'Icon':
        final a = args({'icon', 'size', 'color'});
        put(
          '<SearchPillIcon name={${read(a['icon']!.toSource())}} size={${number(a['size'])}} color={() => ${color(a['color']!)}} />',
        );
        return;
      case 'SizedBox':
        put('<View style={{ width: ${number(args({'width'})['width'])} }} />');
        return;
      case 'Text':
        final limited = (node['args'] as List).any(
          (a) => a['key'] == 'maxLines',
        );
        final a = args({
          'data',
          'style',
          if (limited) ...{'maxLines', 'overflow'},
        });
        if (limited)
          require(
            a['maxLines'].toString() == '1' &&
                a['overflow'].toString() == 'TextOverflow.ellipsis',
            a,
          );
        final clamp = limited
            ? 'numberOfLines: 1, textOverflow: "ellipsis", '
            : '';
        final style = a['style'];
        if (style is! MethodInvocation ||
            style.methodName.name != 'copyWith' ||
            !{
              'tt.labelSmall',
              'Theme.of(context).textTheme.labelSmall',
            }.contains(style.target?.toSource()))
          gap(style ?? id);
        final t = arguments(style.argumentList, {
          'fontSize',
          'fontWeight',
          'color',
          'height',
        });
        final weight = t['fontWeight'].toString();
        require(RegExp(r'^FontWeight\.w[1-9]00$').hasMatch(weight), weight);
        final size = t.containsKey('fontSize') ? number(t['fontSize']) : '11';
        final height = t.containsKey('height')
            ? '$size * ${number(t['height'])}'
            : '16';
        put(
          '<Text style={{ ${clamp}fontFamily: "PingFang SC", fontSize: $size, lineHeight: $height, letterSpacing: 0.5, fontWeight: "${weight.substring(12)}", color: ${color(t['color']!)} }}>',
        );
        put('  {${read(a['data']!.toSource())}}');
        put('</Text>');
        return;
      default:
        gap(id);
    }
    for (final c in children) {
      render(c, depth + 1);
    }
    put('</View>');
  }

  String generate() {
    require((ir['diagnostics'] as List).isEmpty, '$file has Analyzer errors');
    if (name == 'PtiloShaftRankBadge') return rankBadge();
    if (name == 'PtiloSearchArtistScopeBar') return artistBar();
    if (name == 'PtiloSearchCategoryGroupHeader') return categoryGroupHeader();
    if (name == 'PtiloSearchCategoryGroupedWrap') return categoryGroupedWrap();
    if (name == '_TimelineBucketSection') return timelineBucketSection();
    if (name == 'PtiloSearchTimelineView') return timelineView();
    body();
    lines.addAll([
      componentHeader,
      '// $file#${name}.build',
      'import { Text, View } from "nsh";',
      if (clickable)
        'import { VENIRE_DESKTOP_FEEL } from "../../tokens/venire_theme";',
      if (toggle)
        'import type { VenireDetailScheme } from "../detail/detail_tokens";',
      if (toggle) 'import { Tooltip } from "nsh/base";',
      if (toggle) 'import { SearchPillIcon, type SearchPillIconName } from "./SearchPillIcon";',
      '',
      'export interface ${name}Props {',
      '  readonly testID?: string;',
      if (toggle) '  readonly scheme: () => VenireDetailScheme;',
    ]);
    for (final f in fields) {
      final type = switch (f['type']) {
        'bool' => '() => boolean',
        'String' || 'Color' => '() => string',
        'void Function()' => '() => void',
        'IconData' => 'SearchPillIconName',
        'String?' => 'string',
        _ => gap(f),
      };
      lines.add(
        '  readonly ${f['name']}${f['type'] == 'String?' ? '?' : ''}: $type;',
      );
    }
    lines.addAll([
      '}',
      '',
      'export function $name(props: ${name}Props) {',
      '  return (',
    ]);
    render(nodes.first, 2);
    require(mapped.length == nodes.length, 'unmapped descendants');
    lines.addAll(['  );', '}', '']);
    return lines.join('\n');
  }
}

Future<void> main(List<String> args) async {
  final page =
      jsonDecode(File('out/page-ir.json').readAsStringSync())['targets'] as Row;
  final files = <String, String>{};
  final index = <String, Row>{};
  final failures = <String, String>{};
  for (final entry in targets.entries) {
    final file = 'vendor/ptilo/flutter/lib/${entry.key}';
    final ir = page[file] as Row;
    final source = File('../../../$file').readAsStringSync();
    require(
      sha256.convert(utf8.encode(source)).toString() == ir['sourceHash'],
      'rescan $file',
    );
    for (final name in entry.value) {
      final path = componentPath(file, name);
      final emitter = Emitter(file, name, ir, source);
      try {
        final text = emitter.generate();
        files[path] = text;
        emitter.mapped.forEach(
          (id, line) => index['$file#$id'] = {'target': path, 'line': line},
        );
      } catch (error) {
        failures['$file#$name.build'] = '$error';
      }
    }
  }
  final coverage = File('out/coverage.jsonl').openWrite();
  int total = 0;
  for (final f in page.entries) {
    for (final n in f.value['nodes']) {
      total++;
      final hit = index['${f.key}#${n['id']}'];
      coverage.writeln(
        jsonEncode({
          'file': f.key,
          'sourceLine': n['line'],
          'id': n['id'],
          'symbol': n['symbol'],
          if (hit != null)
            ...hit
          else
            'gap':
                failures['${f.key}#${n['owner']}'] ??
                'No enabled rule for ${n['owner']}',
        }),
      );
    }
  }
  await coverage.close();
  if (failures.isNotEmpty) throw StateError(failures.toString());
  for (final f in files.entries) {
    final target = File('../../../${f.key}');
    if (args.contains('--check')) {
      require(
        target.existsSync() && target.readAsStringSync() == f.value,
        'stale ${f.key}',
      );
    } else {
      require(
        !target.existsSync() ||
            target.readAsStringSync().startsWith(
              '$componentHeader\n// vendor/ptilo/flutter/lib/',
            ),
        'Review ${f.key}',
      );
      target.parent.createSync(recursive: true);
      target.writeAsStringSync(f.value);
    }
  }
  print(
    'TSX components=${files.length} emitted=${index.length}/$total pending=${total - index.length}',
  );
}
