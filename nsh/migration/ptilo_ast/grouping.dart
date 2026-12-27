part of 'emit.dart';

// Strict AST-verified emitters for search grouping & timeline widgets in
// `features/search/ptilo_search_grouping_widgets.dart`.
extension GroupingWidgets on Emitter {
  List<Statement> beginMulti(Map<String, String> expectedFields) {
    require(
      rows('definitions', name).single['base'] == 'StatelessWidget' &&
          fields.length == expectedFields.length &&
          fields.every((f) => expectedFields[f['name']] == f['type']),
      fields,
    );
    final build = parseString(content: source).unit.declarations
        .whereType<ClassDeclaration>()
        .singleWhere((c) => c.namePart.toSource().split('<').first == name)
        .body
        .childEntities
        .whereType<MethodDeclaration>()
        .singleWhere((m) => m.name.lexeme == 'build');
    lines.addAll([
      componentHeader,
      '// $file#$name.build',
      'import { type JSX, Text, View } from "nsh";',
      'import type { VenireDetailScheme } from "../detail/detail_tokens";',
    ]);
    return (build.body as BlockFunctionBody).block.statements;
  }

  Map<String, Row> checkNode(
    int i,
    String? symbol,
    int? parent,
    String slot,
    List<String> guards,
    Map<String, String?> expected,
  ) {
    final n = nodes[i];
    final args = {
      for (final a in (n['args'] as List).cast<Row>()) a['key'] as String: a,
    };
    require(
      (symbol == null ? (n['symbol'] == null && n['kind'] == 'callback') : n['symbol'] == symbol) &&
          n['slot'] == slot &&
          n['parent'] == (parent == null ? null : nodes[parent]['id']) &&
          jsonEncode(n['guards']) == jsonEncode(guards) &&
          args.length == expected.length &&
          expected.entries.every(
            (pair) =>
                args.containsKey(pair.key) &&
                (pair.value == null || args[pair.key]!['expr'] == pair.value),
          ),
      n,
    );
    return args;
  }

  String argExpr(Row arg) => source.substring(arg['start'], arg['end']);

  String literalDim(Row arg) => number(parseExpr(argExpr(arg)));

  String withValuesAlpha(Expression e, String expectedTarget) {
    if (e is! MethodInvocation ||
        e.target?.toSource() != expectedTarget ||
        e.methodName.name != 'withValues') {
      gap(e);
    }
    final a = arguments(e.argumentList, {'alpha'});
    return number(a['alpha']);
  }

  String labelSmallWeight(Expression e, String expectedColor) {
    if (e is! MethodInvocation ||
        e.target?.toSource() != 'Theme.of(context).textTheme.labelSmall' ||
        e.methodName.name != 'copyWith') {
      gap(e);
    }
    final a = arguments(e.argumentList, {'color', 'fontWeight'});
    require(a['color'].toString() == expectedColor, a);
    final weight = a['fontWeight'].toString();
    require(RegExp(r'^FontWeight\.w[1-9]00$').hasMatch(weight), weight);
    return weight.substring(12);
  }

  String labelSmallAlpha(Expression e, String expectedColorTarget) {
    if (e is! MethodInvocation ||
        e.target?.toSource() != 'Theme.of(context).textTheme.labelSmall' ||
        e.methodName.name != 'copyWith') {
      gap(e);
    }
    final a = arguments(e.argumentList, {'color'});
    return withValuesAlpha(a['color']!, expectedColorTarget);
  }

  String categoryGroupHeader() {
    final statements = beginMulti({'token': 'String?', 'count': 'int'});
    require(
      statements.length == 6 &&
          nodes.length == 6 &&
          statements[0].toSource() ==
              'final scheme = Theme.of(context).colorScheme;' &&
          statements[1].toSource() ==
              'final info = token == null ? null : ptiloTagCategoryInfo(context, token!);' &&
          statements[2].toSource() ==
              'final color = info != null ? ptiloTagCategoryColor(scheme, info.tone) : scheme.onSurfaceVariant;' &&
          statements[3].toSource() ==
              'final icon = info?.icon ?? Icons.label_outline_rounded;' &&
          statements[4].toSource() ==
              'final label = info?.label ?? context.t.ptilo.tag_dict_group_uncategorized;' &&
          (statements[5] as ReturnStatement).expression!.offset ==
              nodes[0]['start'],
      name,
    );
    checkNode(
      0,
      'package:flutter/src/widgets/basic.dart#Row#new',
      null,
      'root',
      [],
      {'mainAxisSize': 'MainAxisSize.min', 'children': null},
    );
    final iconArgs = checkNode(
      1,
      'package:flutter/src/widgets/icon.dart#Icon#new',
      0,
      'children',
      [],
      {'icon': 'icon', 'size': null, 'color': 'color'},
    );
    final gap1 = checkNode(
      2,
      'package:flutter/src/widgets/basic.dart#SizedBox#new',
      0,
      'children',
      [],
      {'width': null},
    );
    final labelText = checkNode(
      3,
      'package:flutter/src/widgets/text.dart#Text#new',
      0,
      'children',
      [],
      {'data': 'label', 'style': null},
    );
    final gap2 = checkNode(
      4,
      'package:flutter/src/widgets/basic.dart#SizedBox#new',
      0,
      'children',
      [],
      {'width': null},
    );
    final countText = checkNode(
      5,
      'package:flutter/src/widgets/text.dart#Text#new',
      0,
      'children',
      [],
      {'data': "'\$count'", 'style': null},
    );

    final iconSize = literalDim(iconArgs['size']!);
    final w1 = literalDim(gap1['width']!);
    final w2 = literalDim(gap2['width']!);
    final labelWeight = labelSmallWeight(
      parseExpr(labelText['style']!['expr']),
      'color',
    );
    final countAlpha = labelSmallAlpha(
      parseExpr(countText['style']!['expr']),
      'scheme.onSurfaceVariant',
    );

    lines.addAll([
      'import { detailHexAlpha } from "../detail/detail_tokens";',
      'import { resolveSearchCategoryHeader, SearchCategoryIcon } from "./SearchGroupingAdapters";',
      '',
      'export interface ${name}Props {',
      '  readonly testID?: string;',
      '  readonly token: () => string | null;',
      '  readonly count: () => number;',
      '  readonly scheme: () => VenireDetailScheme;',
      '}',
      '',
      'export function $name(props: ${name}Props) {',
      '  const resolved = () => resolveSearchCategoryHeader(props.token(), props.scheme());',
      '  return (',
    ]);
    at(
      0,
      '    <View testID={props.testID} style={{ flexDirection: "row", alignItems: "center" }}>',
    );
    at(
      1,
      '      <SearchCategoryIcon name={() => resolved().icon} size={$iconSize} color={() => resolved().color} />',
    );
    at(2, '      <View style={{ width: $w1 }} />');
    at(
      3,
      '      <Text style={{ fontFamily: "PingFang SC", fontSize: 11, lineHeight: 16, letterSpacing: 0.5, fontWeight: "$labelWeight", color: resolved().color }}>{resolved().label}</Text>',
    );
    at(4, '      <View style={{ width: $w2 }} />');
    at(
      5,
      '      <Text style={{ fontFamily: "PingFang SC", fontSize: 11, lineHeight: 16, letterSpacing: 0.5, color: detailHexAlpha(props.scheme().onSurfaceVariant, $countAlpha) }}>{String(props.count())}</Text>',
    );
    lines.addAll(['    </View>', '  );', '}', '']);
    return lines.join('\n');
  }

  String categoryGroupedWrap() {
    final statements = beginMulti({
      'groups': 'List<PtiloSearchCategoryGroup<T>>',
      'itemBuilder': 'Widget Function(BuildContext, T)',
    });
    require(
      statements.length == 1 &&
          nodes.length == 6 &&
          (statements.single as ReturnStatement).expression!.offset ==
              nodes[0]['start'],
      name,
    );
    const loopGuard = 'for var i = 0; i < groups.length; i++';
    checkNode(
      0,
      'package:flutter/src/widgets/basic.dart#Column#new',
      null,
      'root',
      [],
      {'crossAxisAlignment': 'CrossAxisAlignment.start', 'children': null},
    );
    final gapBetween = checkNode(
      1,
      'package:flutter/src/widgets/basic.dart#SizedBox#new',
      0,
      'children',
      [loopGuard, 'spread', 'if i > 0'],
      {'height': null},
    );
    checkNode(
      2,
      'package:ptilo_flutter/features/search/ptilo_search_grouping_widgets.dart#PtiloSearchCategoryGroupHeader#new',
      0,
      'children',
      [loopGuard, 'spread'],
      {'token': 'groups[i].token', 'count': 'groups[i].items.length'},
    );
    final gapHeader = checkNode(
      3,
      'package:flutter/src/widgets/basic.dart#SizedBox#new',
      0,
      'children',
      [loopGuard, 'spread'],
      {'height': null},
    );
    final wrap = checkNode(
      4,
      'package:flutter/src/widgets/basic.dart#Wrap#new',
      0,
      'children',
      [loopGuard, 'spread'],
      {'spacing': null, 'runSpacing': null, 'children': null},
    );
    checkNode(
      5,
      null,
      4,
      'children',
      ['for final item in groups[i].items'],
      {'context': 'context', 'item': 'item'},
    );

    final hBetween = literalDim(gapBetween['height']!);
    final hHeader = literalDim(gapHeader['height']!);
    final spacing = literalDim(wrap['spacing']!);
    final runSpacing = literalDim(wrap['runSpacing']!);

    lines.addAll([
      'import { PtiloSearchCategoryGroupHeader } from "./PtiloSearchCategoryGroupHeader.gen";',
      'import type { PtiloSearchCategoryGroup } from "./SearchGroupingAdapters";',
      '',
      'export interface ${name}Props<T> {',
      '  readonly testID?: string;',
      '  readonly groups: () => readonly PtiloSearchCategoryGroup<T>[];',
      '  readonly scheme: () => VenireDetailScheme;',
      '  readonly itemKey: (item: T, index: number) => string;',
      '  readonly itemBuilder: (item: T) => JSX.Element;',
      '}',
      '',
      'export function $name<T>(props: ${name}Props<T>) {',
      '  const indexedGroups = () => props.groups().map((group, index) => ({ group, index }));',
      '  return (',
    ]);
    at(
      0,
      '    <View testID={props.testID} style={{ flexDirection: "column", alignItems: "flex-start" }}>',
    );
    lines.add(
      '      <Each of={indexedGroups()} key={(entry) => (entry.group.token ?? "__uncategorized__") + ":" + entry.index}>{(entry) => (',
    );
    lines.add('        <View style={{ flexDirection: "column", alignItems: "flex-start" }}>');
    at(
      1,
      '          <If when={entry().index > 0}><View style={{ height: $hBetween }} /></If>',
    );
    at(
      2,
      '          <PtiloSearchCategoryGroupHeader token={() => entry().group.token} count={() => entry().group.items.length} scheme={props.scheme} />',
    );
    at(3, '          <View style={{ height: $hHeader }} />');
    at(
      4,
      '          <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: $spacing, rowGap: $runSpacing }}>',
    );
    at(
      5,
      '            <Each of={entry().group.items.map((item, idx) => ({ item, idx }))} key={(it) => props.itemKey(it.item, it.idx)}>{(it) => props.itemBuilder(it().item)}</Each>',
    );
    lines.addAll([
      '          </View>',
      '        </View>',
      '      )}</Each>',
      '    </View>',
      '  );',
      '}',
      '',
    ]);
    return lines.join('\n');
  }

  String timelineBucketSection() {
    final statements = beginMulti({
      'bucket': 'PtiloSearchTimelineBucket<T>',
      'isLast': 'bool',
      'accentColor': 'Color',
      'railColor': 'Color',
      'timestampOf': 'int Function(T)',
      'itemBuilder': 'Widget Function(BuildContext, T, String)',
      'now': 'DateTime?',
    });
    require(
      statements.length == 2 &&
          nodes.length == 19 &&
          statements[0].toSource() ==
              'final scheme = Theme.of(context).colorScheme;' &&
          (statements[1] as ReturnStatement).expression!.offset ==
              nodes[0]['start'],
      name,
    );

    checkNode(0, 'package:flutter/src/widgets/basic.dart#IntrinsicHeight#new', null, 'root', [], {'child': null});
    checkNode(1, 'package:flutter/src/widgets/basic.dart#Row#new', 0, 'child', [], {
      'crossAxisAlignment': 'CrossAxisAlignment.stretch',
      'children': null,
    });
    final railColBox = checkNode(2, 'package:flutter/src/widgets/basic.dart#SizedBox#new', 1, 'children', [], {'width': null, 'child': null});
    checkNode(3, 'package:flutter/src/widgets/basic.dart#Column#new', 2, 'child', [], {'children': null});
    final dotTop = checkNode(4, 'package:flutter/src/widgets/basic.dart#SizedBox#new', 3, 'children', [], {'height': null});
    final dotBox = checkNode(5, 'package:flutter/src/widgets/container.dart#Container#new', 3, 'children', [], {'width': null, 'height': null, 'decoration': null});
    checkNode(6, 'package:flutter/src/widgets/basic.dart#Expanded#new', 3, 'children', ['if !isLast'], {'child': null});
    final railBar = checkNode(7, 'package:flutter/src/widgets/container.dart#Container#new', 6, 'child', [], {'width': null, 'margin': null, 'color': 'railColor'});
    final railGap = checkNode(8, 'package:flutter/src/widgets/basic.dart#SizedBox#new', 1, 'children', [], {'width': null});
    checkNode(9, 'package:flutter/src/widgets/basic.dart#Expanded#new', 1, 'children', [], {'child': null});
    final bodyPad = checkNode(10, 'package:flutter/src/widgets/basic.dart#Padding#new', 9, 'child', [], {'padding': null, 'child': null});
    checkNode(11, 'package:flutter/src/widgets/basic.dart#Column#new', 10, 'child', [], {
      'crossAxisAlignment': 'CrossAxisAlignment.start',
      'children': null,
    });
    checkNode(12, 'package:flutter/src/widgets/basic.dart#Row#new', 11, 'children', [], {'children': null});
    final titleText = checkNode(13, 'package:flutter/src/widgets/text.dart#Text#new', 12, 'children', [], {'data': 'bucket.label', 'style': null});
    final titleGap = checkNode(14, 'package:flutter/src/widgets/basic.dart#SizedBox#new', 12, 'children', [], {'width': null});
    final countText = checkNode(15, 'package:flutter/src/widgets/text.dart#Text#new', 12, 'children', [], {'data': "'\${bucket.items.length}'", 'style': null});
    final wrapGap = checkNode(16, 'package:flutter/src/widgets/basic.dart#SizedBox#new', 11, 'children', [], {'height': null});
    final wrap = checkNode(17, 'package:flutter/src/widgets/basic.dart#Wrap#new', 11, 'children', [], {'spacing': null, 'runSpacing': null, 'children': null});
    checkNode(
      18,
      null,
      17,
      'children',
      ['for final item in bucket.items'],
      {'context': 'context', 'item': 'item', 'timeLabel': null},
    );

    final railW = literalDim(railColBox['width']!);
    final topH = literalDim(dotTop['height']!);
    final dotW = literalDim(dotBox['width']!);
    final dotH = literalDim(dotBox['height']!);
    final dotDecor = named(
      parseExpr(source.substring(dotBox['decoration']!['start'], dotBox['decoration']!['end'])),
      'BoxDecoration',
      {'color', 'shape', 'border'},
    );
    require(
      dotDecor['color'].toString() == 'accentColor' &&
          dotDecor['shape'].toString() == 'BoxShape.circle',
      dotDecor,
    );
    final borderExpr = dotDecor['border'] as MethodInvocation;
    require(
      borderExpr.target?.toSource() == 'Border' &&
          borderExpr.methodName.name == 'all',
      borderExpr,
    );
    final borderArgs = arguments(borderExpr.argumentList, {'color', 'width'});
    require(borderArgs['color'].toString() == 'scheme.surface', borderArgs);
    final dotBorderW = number(borderArgs['width']);

    final railLineW = literalDim(railBar['width']!);
    final railMarginExpr = parseExpr(railBar['margin']!['expr']) as InstanceCreationExpression;
    require(railMarginExpr.constructorName.toSource() == 'EdgeInsets.symmetric', railMarginExpr);
    final railMarginV = number(arguments(railMarginExpr.argumentList, {'vertical'})['vertical']);

    final gapX = literalDim(railGap['width']!);
    final padExpr = parseExpr(bodyPad['padding']!['expr']) as MethodInvocation;
    require(
      padExpr.target?.toSource() == 'EdgeInsets' &&
          padExpr.methodName.name == 'only',
      padExpr,
    );
    final bottomCond = arguments(padExpr.argumentList, {'bottom'})['bottom'] as ConditionalExpression;
    require(bottomCond.condition.toSource() == 'isLast', bottomCond);
    final bottomLast = number(bottomCond.thenExpression);
    final bottomMore = number(bottomCond.elseExpression);

    final titleWeight = labelSmallWeight(parseExpr(titleText['style']!['expr']), 'accentColor');
    final titleGapW = literalDim(titleGap['width']!);
    final countAlpha = labelSmallAlpha(parseExpr(countText['style']!['expr']), 'scheme.onSurfaceVariant');
    final wrapGapH = literalDim(wrapGap['height']!);
    final spacing = literalDim(wrap['spacing']!);
    final runSpacing = literalDim(wrap['runSpacing']!);

    lines.addAll([
      'import { detailHexAlpha } from "../detail/detail_tokens";',
      'import { ptiloFormatSearchTimelineTime, type PtiloSearchTimelineBucket } from "./SearchGroupingAdapters";',
      '',
      'export interface ${name}Props<T> {',
      '  readonly bucket: () => PtiloSearchTimelineBucket<T>;',
      '  readonly isLast: () => boolean;',
      '  readonly accentColor: () => string;',
      '  readonly railColor: () => string;',
      '  readonly scheme: () => VenireDetailScheme;',
      '  readonly timestampOf: (item: T) => number;',
      '  readonly itemKey: (item: T, index: number) => string;',
      '  readonly itemBuilder: (item: T, timeLabel: string) => JSX.Element;',
      '  readonly now?: () => Date | undefined;',
      '}',
      '',
      'export function $name<T>(props: ${name}Props<T>) {',
      '  return (',
    ]);
    at(0, '    <View style={{ flexDirection: "row", alignItems: "stretch" }}>');
    at(1, '      <View style={{ flex: 1, flexDirection: "row", alignItems: "stretch" }}>');
    at(2, '        <View style={{ width: $railW, flexDirection: "column", alignItems: "center" }}>');
    at(3, '          <View style={{ flex: 1, flexDirection: "column", alignItems: "center" }}>');
    at(4, '            <View style={{ height: $topH }} />');
    at(5, '            <View style={{ width: $dotW, height: $dotH, borderRadius: 999, backgroundColor: props.accentColor(), borderWidth: $dotBorderW, borderColor: props.scheme().surface }} />');
    at(6, '            <If when={!props.isLast()}>');
    at(7, '              <View style={{ flex: 1, width: $railLineW, marginVertical: $railMarginV, backgroundColor: props.railColor() }} />');
    lines.add('            </If>');
    lines.add('          </View>');
    lines.add('        </View>');
    at(8, '        <View style={{ width: $gapX }} />');
    at(9, '        <View style={{ flex: 1 }}>');
    at(10, '          <View style={{ paddingBottom: props.isLast() ? $bottomLast : $bottomMore }}>');
    at(11, '            <View style={{ flexDirection: "column", alignItems: "flex-start" }}>');
    at(12, '              <View style={{ flexDirection: "row", alignItems: "center" }}>');
    at(13, '                <Text style={{ fontFamily: "PingFang SC", fontSize: 11, lineHeight: 16, letterSpacing: 0.5, fontWeight: "$titleWeight", color: props.accentColor() }}>{props.bucket().label}</Text>');
    at(14, '                <View style={{ width: $titleGapW }} />');
    at(15, '                <Text style={{ fontFamily: "PingFang SC", fontSize: 11, lineHeight: 16, letterSpacing: 0.5, color: detailHexAlpha(props.scheme().onSurfaceVariant, $countAlpha) }}>{String(props.bucket().items.length)}</Text>');
    lines.add('              </View>');
    at(16, '              <View style={{ height: $wrapGapH }} />');
    at(17, '              <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: $spacing, rowGap: $runSpacing }}>');
    at(18, '                <Each of={props.bucket().items.map((item, idx) => ({ item, idx }))} key={(it) => props.itemKey(it.item, it.idx)}>{(it) => props.itemBuilder(it().item, ptiloFormatSearchTimelineTime(props.timestampOf(it().item), props.now?.()))}</Each>');
    lines.addAll([
      '              </View>',
      '            </View>',
      '          </View>',
      '        </View>',
      '      </View>',
      '    </View>',
      '  );',
      '}',
      '',
    ]);
    return lines.join('\n');
  }

  String timelineView() {
    final statements = beginMulti({
      'buckets': 'List<PtiloSearchTimelineBucket<T>>',
      'timestampOf': 'int Function(T)',
      'itemBuilder': 'Widget Function(BuildContext, T, String)',
      'now': 'DateTime?',
    });
    require(
      statements.length == 2 &&
          nodes.length == 2 &&
          statements[0].toSource() ==
              'final scheme = Theme.of(context).colorScheme;' &&
          (statements[1] as ReturnStatement).expression!.offset ==
              nodes[0]['start'],
      name,
    );
    checkNode(0, 'package:flutter/src/widgets/basic.dart#Column#new', null, 'root', [], {
      'crossAxisAlignment': 'CrossAxisAlignment.stretch',
      'children': null,
    });
    final section = checkNode(
      1,
      'package:ptilo_flutter/features/search/ptilo_search_grouping_widgets.dart#_TimelineBucketSection#new',
      0,
      'children',
      ['for var i = 0; i < buckets.length; i++'],
      {
        'bucket': 'buckets[i]',
        'isLast': 'i == buckets.length - 1',
        'accentColor': 'i == 0 ? scheme.primary : scheme.tertiary',
        'railColor': null,
        'timestampOf': 'timestampOf',
        'itemBuilder': 'itemBuilder',
        'now': 'now',
      },
    );
    final railAlpha = withValuesAlpha(
      parseExpr(section['railColor']!['expr']),
      'scheme.outlineVariant',
    );
    lines.addAll([
      'import { detailHexAlpha } from "../detail/detail_tokens";',
      'import { _TimelineBucketSection } from "./_TimelineBucketSection.gen";',
      'import type { PtiloSearchTimelineBucket } from "./SearchGroupingAdapters";',
      '',
      'export interface ${name}Props<T> {',
      '  readonly testID?: string;',
      '  readonly buckets: () => readonly PtiloSearchTimelineBucket<T>[];',
      '  readonly scheme: () => VenireDetailScheme;',
      '  readonly timestampOf: (item: T) => number;',
      '  readonly itemKey: (item: T, index: number) => string;',
      '  readonly itemBuilder: (item: T, timeLabel: string) => JSX.Element;',
      '  readonly now?: () => Date | undefined;',
      '}',
      '',
      'export function $name<T>(props: ${name}Props<T>) {',
      '  const indexedBuckets = () => {',
      '    const list = props.buckets();',
      '    return list.map((bucket, index) => ({ bucket, index, isLast: index === list.length - 1 }));',
      '  };',
      '  return (',
    ]);
    at(0, '    <View testID={props.testID} style={{ flexDirection: "column", alignItems: "stretch" }}>');
    at(
      1,
      '      <Each of={indexedBuckets()} key={(entry) => entry.bucket.key}>{(entry) => (<_TimelineBucketSection bucket={() => entry().bucket} isLast={() => entry().isLast} accentColor={() => entry().index === 0 ? props.scheme().primary : props.scheme().tertiary} railColor={() => detailHexAlpha(props.scheme().outlineVariant, $railAlpha)} scheme={props.scheme} timestampOf={props.timestampOf} itemKey={props.itemKey} itemBuilder={props.itemBuilder} now={props.now} />)}</Each>',
    );
    lines.addAll(['    </View>', '  );', '}', '']);
    return lines.join('\n');
  }
}
