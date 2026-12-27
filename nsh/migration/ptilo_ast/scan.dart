import 'dart:convert';
import 'dart:io';

import 'package:analyzer/dart/analysis/analysis_context_collection.dart';
import 'package:analyzer/dart/analysis/results.dart';
import 'package:analyzer/dart/ast/ast.dart';
import 'package:analyzer/dart/ast/visitor.dart';
import 'package:analyzer/dart/element/element.dart';
import 'package:analyzer/dart/element/type.dart';
import 'package:crypto/crypto.dart';

typedef Row = Map<String, Object?>;
const source = 'vendor/ptilo/flutter/lib';
const bridge = 'bridges/ptilo_bridge/lib';
final repo = Directory('../../..').resolveSymbolicLinksSync();

Future<void> main(List<String> args) async {
  final dirs = [
    for (final key in [source, bridge]) '$repo/$key',
  ];
  final paths = [
    for (final dir in dirs)
      for (final file in Directory(
        dir,
      ).listSync(recursive: true, followLinks: false).whereType<File>())
        if (file.path.endsWith('.dart')) file.path,
  ]..sort();
  if (!paths.any((p) => p.startsWith(dirs.first)) ||
      !paths.contains('$repo/$bridge/src/rust/api.dart')) {
    throw StateError('Ptilo 或 FRB 源文件不存在');
  }
  final contexts = AnalysisContextCollection(includedPaths: dirs);
  final staged = Directory('out')..createSync();
  final temp = File('${staged.path}/scan.tmp');
  final writer = temp.openWrite();
  int errors = 0, widgets = 0, done = 0;
  try {
    for (final path in paths) {
      final rel = path.substring(repo.length + 1);
      final session = contexts.contextFor(path).currentSession;
      var result = await session.getResolvedUnit(path);
      if (result is! ResolvedUnitResult) throw StateError('$rel: $result');
      if (result.unit.directives.whereType<PartOfDirective>().isNotEmpty) {
        final library = await session.getResolvedLibraryContaining(path);
        if (library is ResolvedLibraryResult) {
          result = library.unitWithPath(path) ?? result;
        }
      }
      final scan = Scan(result);
      result.unit.accept(scan);
      final diagnostics = [
        for (final d in result.diagnostics)
          if (d.severity.name.toLowerCase() == 'error')
            {
              'at': d.offset,
              'message': d.message,
              'code': d.diagnosticCode.lowerCaseName,
            },
      ];
      errors += diagnostics.length;
      widgets += scan.nodes.length;
      writer.writeln(
        jsonEncode({
          'file': rel,
          'sha256': sha256.convert(utf8.encode(result.content)).toString(),
          'errors': diagnostics,
          'definitions': scan.defs,
          'nodes': scan.nodes,
          'calls': scan.calls,
          'state': scan.state,
        }),
      );
      if (++done % 50 == 0) {
        await writer.flush();
        stderr.writeln('$done / ${paths.length}');
      }
    }
  } finally {
    await writer.close();
    await contexts.dispose();
  }
  if (widgets == 0) throw StateError('没有解析出 Widget，请检查工作区 package_config');
  temp.renameSync('out/scan.jsonl');
  print('files=$done nodes=$widgets errors=$errors');
  if (errors > 0) {
    stderr.writeln(
      'Analyzer errors retained in out/scan.jsonl. See diagnostics before accepting a target.',
    );
  }
}

String? uri(Element? e) => e?.library?.uri.toString();
String? symbol(Element? e) {
  if (e == null) return null;
  final parent = e.enclosingElement;
  return [
    uri(e),
    if (parent is! LibraryElement) parent?.name,
    e.name,
  ].whereType<String>().join('#');
}

bool widget(DartType? t) =>
    t is InterfaceType &&
    [t, ...t.allSupertypes].any(
      (i) =>
          i.element.name == 'Widget' &&
          uri(i.element) == 'package:flutter/src/widgets/framework.dart',
    );

class Scan extends RecursiveAstVisitor<void> {
  Scan(this.unit);
  final ResolvedUnitResult unit;
  final defs = <Row>[], nodes = <Row>[], calls = <Row>[], state = <Row>[];
  final scopes = <String>[], parents = <Expression>[];
  final ids = <Expression, String>{};
  final ordinals = <String, int>{};
  String get owner => scopes.join('.');
  String raw(AstNode n) => unit.content.substring(n.offset, n.end);

  Row location(AstNode n) {
    final pos = unit.lineInfo.getLocation(n.offset);
    return {
      'owner': owner,
      'line': pos.lineNumber,
      'column': pos.columnNumber,
      'start': n.offset,
      'end': n.end,
    };
  }

  void scoped(
    String name,
    AstNode n,
    Element? e,
    void Function() body, {
    String? base,
    String? params,
  }) {
    scopes.add(name);
    defs.add({
      ...location(n),
      'symbol': symbol(e),
      'name': name,
      if (base != null) 'base': base,
      if (params != null) 'params': params,
      if (e is ExecutableElement) 'returns': e.returnType.getDisplayString(),
    });
    body();
    scopes.removeLast();
  }

  @override
  void visitClassDeclaration(ClassDeclaration n) {
    final e = n.declaredFragment?.element;
    scoped(
      e?.name ?? n.namePart.toSource(),
      n,
      e,
      () => super.visitClassDeclaration(n),
      base: n.extendsClause?.superclass.toSource(),
    );
  }

  @override
  void visitMixinDeclaration(MixinDeclaration n) {
    final e = n.declaredFragment?.element;
    scoped(e?.name ?? '<mixin>', n, e, () => super.visitMixinDeclaration(n));
  }

  @override
  void visitExtensionDeclaration(ExtensionDeclaration n) {
    final e = n.declaredFragment?.element;
    scoped(
      e?.name ?? '<extension>',
      n,
      e,
      () => super.visitExtensionDeclaration(n),
    );
  }

  @override
  void visitMethodDeclaration(MethodDeclaration n) {
    scoped(
      n.name.lexeme,
      n,
      n.declaredFragment?.element,
      () => super.visitMethodDeclaration(n),
      params: n.parameters?.toSource(),
    );
  }

  @override
  void visitFunctionDeclaration(FunctionDeclaration n) {
    scoped(
      n.name.lexeme,
      n,
      n.declaredFragment?.element,
      () => super.visitFunctionDeclaration(n),
      params: n.functionExpression.parameters?.toSource(),
    );
  }

  @override
  void visitFieldDeclaration(FieldDeclaration n) {
    for (final v in n.fields.variables) {
      state.add({
        ...location(v),
        'name': v.name.lexeme,
        'type': v.declaredFragment?.element.type.getDisplayString(),
        'init': v.initializer?.toSource(),
      });
    }
    super.visitFieldDeclaration(n);
  }

  // Follow final locals by resolved identity. Conditional and switch arms are
  // finite only if every branch resolves to a literal.
  final localRoutes = <Element, List<String>>{};

  @override
  void visitVariableDeclaration(VariableDeclaration n) {
    final element = n.declaredFragment?.element;
    if (element is LocalVariableElement &&
        element.isFinal &&
        n.initializer != null) {
      final choices = routes(n.initializer!);
      if (choices != null) localRoutes[element] = choices;
    }
    super.visitVariableDeclaration(n);
  }

  List<String>? routes(Expression e) {
    if (e is SimpleIdentifier) return localRoutes[e.element];
    if (e is StringInterpolation && e.elements.length == 3) {
      final start = e.elements.first as InterpolationString;
      final middle = (e.elements[1] as InterpolationExpression).expression;
      final end = e.elements.last as InterpolationString;
      if (middle is PrefixedIdentifier &&
          middle.identifier.name == 'name' &&
          middle.prefix.element is FormalParameterElement &&
          middle.prefix.staticType is InterfaceType) {
        final type = (middle.prefix.staticType as InterfaceType).element;
        if (type is EnumElement && type.fields.every((f) => f.name != 'name')) {
          return [
            for (final f in type.fields.where((f) => f.isEnumConstant))
              '${start.value}${f.name}${end.value}',
          ];
        }
      }
    }
    final arms = switch (e) {
      ConditionalExpression() => [e.thenExpression, e.elseExpression],
      SwitchExpression() => e.cases.map((c) => c.expression).toList(),
      _ => <Expression>[],
    };
    if (arms.isEmpty ||
        !arms.every((a) => a is StringLiteral && a.stringValue != null))
      return null;
    return arms.cast<StringLiteral>().map((a) => a.stringValue!).toList();
  }

  Row argument(Argument arg, int i) {
    final value = arg.argumentExpression;
    final type = arg.correspondingParameter?.type;
    return {
      'key': arg is NamedArgument
          ? arg.name.lexeme
          : arg.correspondingParameter?.name ?? '#$i',
      'type': type?.getDisplayString(),
      'start': value.offset,
      'end': value.end,
      if (value is StringLiteral && value.stringValue != null)
        'literal': value.stringValue,
      if (value is IntegerLiteral ||
          value is DoubleLiteral ||
          value is BooleanLiteral)
        'constant': raw(value),
      if (value is ListLiteral &&
          value.elements.every((e) => e is Expression && widget(e.staticType)))
        'directList': value.elements.map((e) => e.offset).toList(),
      if (value is SetOrMapLiteral && value.isMap)
        'map': [
          for (final item in value.elements)
            if (item is MapLiteralEntry && item.key is StringLiteral)
              {
                'key': (item.key as StringLiteral).stringValue,
                'type': item.value.staticType?.getDisplayString(),
                if (item.valueQuestion != null) 'omitNull': true,
              }
            else if (item is SpreadElement &&
                item.expression is SimpleIdentifier)
              {'spread': item.expression.toSource()}
            else
              null,
        ],
      if (routes(value) case final options?) 'alternatives': options,
      if (type is FunctionType) 'callback': true,
      if (value.length <= 200) 'expr': raw(value),
    };
  }

  void record(
    Expression n,
    String name,
    Element? e,
    ArgumentList args,
    void Function() body,
  ) {
    final parent = parents.lastOrNull;
    final path = <String>[];
    String slot = 'root';
    for (AstNode? a = n; a != null && a != parent; a = a.parent) {
      if (a is Argument &&
          a.parent is ArgumentList &&
          a.parent?.parent == parent) {
        slot = a is NamedArgument
            ? a.name.lexeme
            : a.correspondingParameter?.name ??
                  '#${(a.parent as ArgumentList).arguments.indexOf(a)}';
      }
      final p = a.parent;
      if (p is IfElement)
        path.add('${p.elseElement == a ? "else" : "if"} ${raw(p.expression)}');
      if (p is IfStatement)
        path.add(
          '${p.elseStatement == a ? "else" : "if"} ${raw(p.expression)}',
        );
      if (p is ConditionalExpression)
        path.add(
          '${p.elseExpression == a ? "else" : "if"} ${raw(p.condition)}',
        );
      if (p is ForElement) path.add('for ${raw(p.forLoopParts)}');
      if (p is ForStatement) path.add('for ${raw(p.forLoopParts)}');
      if (p is SwitchExpressionCase) path.add('case ${raw(p.guardedPattern)}');
      if (p is SwitchCase) path.add('case ${raw(p.expression)}');
      if (p is SpreadElement) path.add('spread');
      if (p is FunctionExpression && p.parent is! FunctionDeclaration)
        path.add('closure');
    }
    final prefix = '${parent == null ? owner : ids[parent]}/$slot:$name';
    final id =
        '$prefix[${ordinals.update(prefix, (i) => i + 1, ifAbsent: () => 0)}]';
    ids[n] = id;
    nodes.add({
      ...location(n),
      'id': id,
      'parent': ids[parent],
      'slot': slot,
      'kind': name,
      'symbol': symbol(e),
      'library': uri(e),
      'guards': path.reversed.toList(),
      'args': [for (final (i, a) in args.arguments.indexed) argument(a, i)],
    });
    parents.add(n);
    body();
    parents.removeLast();
  }

  @override
  void visitInstanceCreationExpression(InstanceCreationExpression n) {
    final type = n.staticType;
    if (!widget(type)) return super.visitInstanceCreationExpression(n);
    final ctor = n.constructorName;
    final name = [
      type!.element!.name!,
      if (ctor.name != null) ctor.name!.name,
    ].join('.');
    record(
      n,
      name,
      ctor.element,
      n.argumentList,
      () => super.visitInstanceCreationExpression(n),
    );
  }

  @override
  void visitMethodInvocation(MethodInvocation n) {
    final e = n.methodName.element;
    final name = n.methodName.name;
    final target = n.realTarget?.staticType?.getDisplayString();
    final args = n.argumentList.arguments;
    final first = args.firstOrNull?.argumentExpression;
    final library = uri(e) ?? '';
    final isBridge =
        library.startsWith('package:ptilo_bridge/') ||
        (target?.startsWith('PtiloCore') ?? false);
    if (isBridge ||
        e == null ||
        name == 'setState' ||
        library.startsWith('package:ptilo_flutter/') ||
        name == 'invoke' ||
        name.startsWith('ptiloFrb')) {
      calls.add({
        ...location(n),
        'name': name,
        'symbol': symbol(e),
        'receiver': target,
        'parent': ids[parents.lastOrNull],
        'bridge': isBridge,
        if (name == 'invoke' && first is StringLiteral)
          'rpc': first.stringValue,
        if (isBridge ||
            (args.isNotEmpty &&
                const {
                  'method',
                  'operation',
                }.contains(args.first.correspondingParameter?.name)))
          'args': [for (final (i, a) in args.indexed) argument(a, i)],
      });
    }
    if (widget(n.staticType)) {
      record(
        n,
        'call.$name',
        e,
        n.argumentList,
        () => super.visitMethodInvocation(n),
      );
    } else {
      super.visitMethodInvocation(n);
    }
  }

  @override
  void visitFunctionExpressionInvocation(FunctionExpressionInvocation n) {
    if (widget(n.staticType)) {
      record(
        n,
        'callback',
        n.element,
        n.argumentList,
        () => super.visitFunctionExpressionInvocation(n),
      );
    } else {
      super.visitFunctionExpressionInvocation(n);
    }
  }
}
