import 'dart:convert';
import 'dart:io';

import 'package:analyzer/dart/analysis/utilities.dart';
import 'package:analyzer/dart/ast/ast.dart';
import 'package:crypto/crypto.dart';

import 'paths.dart';

const inspector =
    'vendor/ptilo/flutter/lib/features/detail/ptilo_detail_illust_modes.dart';
const shared = 'flutter/packages/venire_side_detail/lib/src/media';
const media = '$shared/venire_detail_media_view.dart';
const strip = '$shared/venire_detail_thumbnail_strip.dart';
const output = '$ui/components/detail/PtiloDetailMedia.gen.tsx';

Iterable<AstNode> walk(AstNode tree) sync* {
  yield tree;
  for (final child in tree.childEntities.whereType<AstNode>()) {
    yield* walk(child);
  }
}

void check(bool ok, Object reason) {
  if (!ok) throw UnsupportedError(reason.toString());
}

String render(Map<String, dynamic> ir, Map<String, String> sources) {
  final stage = (ir['nodes'] as List).singleWhere(
    (n) => n['kind'] == 'VenireDetailMediaView',
  );
  check(
    stage['symbol'] ==
            'package:venire_side_detail/src/media/venire_detail_media_view.dart#VenireDetailMediaView#new' &&
        stage['guards'].single == 'if totalPages > 1' &&
        stage['slot'] == 'root',
    stage,
  );
  final params = {for (final a in stage['args']) a['key']: a};
  for (final pair in {
    'pageBuilder': '(context, idx, _) => pageTile(idx)',
    'onOpenPage': '_openMediaPage',
    'pageCount': 'totalPages',
    'initialPage': '_activePage',
    'pageLabel': '(i) => context.t.ptilo.detail_page_n(n: i + 1)',
    'thumbnailSettings': 'thumbSettings',
    'config': 'mediaConfig',
  }.entries) {
    check(params[pair.key]['expr'] == pair.value, pair);
  }
  final changed = params['onPageChanged'];
  final changeBody = sources[inspector]!.substring(
    changed['start'],
    changed['end'],
  );
  check(
    parseString(content: 'final f = $changeBody;').unit.toSource() == 'final f = (idx) {if (idx != _activePage && mounted) {setState(() => _activePage = idx); widget.onPageChanged?.call(idx);}};',
    changeBody,
  );

  final ast = {
    for (final entry in sources.entries)
      entry.key: walk(parseString(content: entry.value).unit).toList(),
  };
  MethodDeclaration method(String file, String name) => ast[file]!
      .whereType<MethodDeclaration>()
      .singleWhere((m) => m.name.lexeme == name);
  Expression variable(String file, String name) => ast[file]!
      .whereType<VariableDeclaration>()
      .singleWhere((v) => v.name.lexeme == name)
      .initializer!;
  String number(Expression value) {
    check(value is IntegerLiteral || value is DoubleLiteral, value);
    return value.toSource();
  }

  final count =
      (method(media, '_count').body as ExpressionFunctionBody).expression
          as MethodInvocation;
  check(
    count.target.toString() == 'widget.pageCount' &&
        count.methodName.name == 'clamp' &&
        count.argumentList.arguments.first.toString() == '1',
    count,
  );
  final select = method(media, '_select').body.toSource();
  check(
    select.contains(
          'final i = index.clamp(0, _count - 1); if (i == _page) return;',
        ) &&
        select.contains('widget.onPageChanged?.call(i);'),
    select,
  );
  final item = method(strip, '_item');
  final numbered = ast[strip]!
      .whereType<FieldFormalParameter>()
      .where((p) => p.name?.lexeme == 'thumbnailSize')
      .single;
  final size = variable(strip, 'size') as ConditionalExpression;
  final grow = size.thenExpression as BinaryExpression;
  check(
    size.condition.toString() == 'selected' &&
        size.elseExpression.toString() == 'base' &&
        grow.leftOperand.toString() == 'base' &&
        grow.operator.lexeme == '+',
    size,
  );
  final onTap = walk(item)
      .whereType<NamedArgument>()
      .singleWhere((a) => a.name.lexeme == 'onTap');
  check(onTap.argumentExpression.toSource() == '() => widget.onSelectPage(idx)', onTap);
  final radius =
      (method(strip, '_itemRadius').body as ExpressionFunctionBody).expression
          as SwitchExpression;
  final morph = radius.cases
      .singleWhere(
        (c) => c.guardedPattern.pattern.toString().endsWith('.expressiveMorph'),
      )
      .expression;
  check(morph.toSource() == 'selected ? size / 2 : size * 0.3', morph);
  final padding = walk(method(strip, 'build'))
      .whereType<InstanceCreationExpression>()
      .singleWhere((e) => e.toSource().startsWith('const EdgeInsets.symmetric('));
  final insets = {
    for (final arg
        in padding.argumentList.arguments.whereType<NamedArgument>())
      arg.name.lexeme: number(arg.argumentExpression),
  };
  final fit = variable(inspector, 'tileFit') as ConditionalExpression;
  check(fit.condition.toSource() == 'totalPages > 1', fit);
  String fitClass(Expression e) => switch (e.toSource()) {
    'BoxFit.cover' => 'object-cover',
    'BoxFit.contain' => 'object-contain',
    _ => throw UnsupportedError(e.toString()),
  };
  final config = {
    'STAGE_LINE': stage['line'].toString(),
    'STRIP_LINE': (ast[strip]!.first as CompilationUnit).lineInfo
        .getLocation(item.offset)
        .lineNumber
        .toString(),
    'PAGES': number(count.argumentList.arguments.last.argumentExpression),
    'TABS': number(variable(inspector, 'ptiloSideDetailTabsMinWidth')),
    'THUMB': number(numbered.defaultClause!.value),
    'GROW': number(grow.rightOperand),
    'GAP': number(variable(strip, '_gap')),
    'PADX': insets['horizontal']!,
    'PADY': insets['vertical']!,
    'MULTI': fitClass(fit.thenExpression),
    'SINGLE': fitClass(fit.elseExpression),
  };
  return template.replaceAllMapped(RegExp(r'@(\w+)@'), (m) => config[m[1]]!);
}

void main(List<String> args) {
  final ir = jsonDecode(
    File('out/page-ir.json').readAsStringSync(),
  )['targets'][inspector];
  final sources = {
    for (final f in [inspector, media, strip])
      f: File('../../../$f').readAsStringSync(),
  };
  check(
    ir['sourceHash'] ==
            sha256.convert(utf8.encode(sources[inspector]!)).toString() &&
        (ir['diagnostics'] as List).isEmpty,
    'rescan $inspector',
  );
  final text = render(ir, sources);
  final target = File('../../../$output');
  if (args.contains('--check')) {
    check(target.readAsStringSync() == text, 'stale $output');
    check(
      render(ir, {
                ...sources,
                strip: sources[strip]!.replaceFirst(
                  'thumbnailSize = 40',
                  'thumbnailSize = 48',
                ),
              }) ==
              text.replaceFirst('const base = 40', 'const base = 48') &&
          text.contains('const base = 40'),
      'size propagation',
    );
    try {
      render(ir, {
        ...sources,
        strip: sources[strip]!.replaceFirst(
          'widget.onSelectPage(idx)',
          'widget.onSelectPage(0)',
        ),
      });
      throw StateError('lost index accepted');
    } on UnsupportedError {
      /* Required rejection. */
    }
  } else {
    check(
      !target.existsSync() ||
          target.readAsStringSync().startsWith(
            '// Generated by detail_codegen.dart',
          ),
      output,
    );
    target.writeAsStringSync(text);
  }
  print('PASS detail media binding: $output');
}

const template = r'''// Generated by detail_codegen.dart. Edit the AST rule or media adapters.
// ptilo_detail_illust_modes.dart:@STAGE_LINE@ + venire_detail_media_view.dart
// venire_detail_thumbnail_strip.dart:@STRIP_LINE@ (default capsule and morph).
import { effect, Image, Scroll, signal, Text, View, type ImageAsset, type ScrollRef } from "nsh";
import { Carousel, CarouselContent, CarouselItem } from "nsh/base";
import { detailHexAlpha, type VenireDetailScheme } from "./detail_tokens";

export const detailPageLimit = @PAGES@;
const base = @THUMB@;
const gap = @GAP@;
const grow = @GROW@;
export interface DetailMediaProps {
  count: number;
  active: () => number;
  scheme: () => VenireDetailScheme;
  image: (index: number) => string | ImageAsset | undefined;
  select: (index: number) => void;
  open: () => void;
  showGrid: () => void;
  failed?: (index: number) => boolean;
  retry?: (index: number) => void;
  height: number;
  reader?: boolean;
}

function pageLabel(i: number) { return "第 " + (i + 1) + " 页"; }

export function VenireDetailThumbnailStrip(p: DetailMediaProps) {
  let scroll: ScrollRef | undefined;
  const indices = Array.from({length: p.count}, (_, i) => i);
  const dim = Math.max(base - 2, 32);
  const size = (i: number) => p.active() === i ? base + grow : base;
  const left = () => Math.max(0, p.active() - 1) * (base + gap);
  effect(() => { const x = left(); scroll?.scrollTo({x, animated: true}); });
  return (
    <If when={p.count > 1}>
      <View testID="venire_side_detail_thumbnail_strip" class="flex-row items-center rounded-full overflow-hidden"
        style={{paddingHorizontal: @PADX@, paddingVertical: @PADY@, columnGap: 8, maxWidth: "100%",
          backgroundColor: p.scheme().surfaceContainer, borderWidth: 1,
          borderColor: detailHexAlpha(p.scheme().outlineVariant, 0.22)}}>
        <Scroll horizontal scrollbar={false} ref={(ref) => {scroll = ref;}}
          onLayout={() => scroll?.scrollTo({x: left(), animated: false})}
          style={{flexShrink: 1, height: base + grow, width: indices.length * (base + gap) + grow - gap}}>
          <View class="flex-row items-center" style={{columnGap: gap}}>
            {indices.map((i) => (
              <View role="button" testID={"venire_side_detail_thumb_" + i} accessibilityLabel={pageLabel(i)}
                accessibilityState={{selected: p.active() === i}} onPress={() => p.select(i)}
                class="overflow-hidden items-center justify-center"
                style={{width: size(i), height: size(i), borderRadius: p.active() === i ? size(i) / 2 : size(i) * 0.3,
                  backgroundColor: p.active() === i ? p.scheme().primaryContainer : p.scheme().surfaceContainerHigh,
                  borderColor: p.active() === i ? p.scheme().primary : p.scheme().outlineVariant,
                  borderWidth: p.active() === i ? 2 : 1}}>
                <If when={p.image(i)} else={
                  <Text style={{fontFamily: "PingFang SC", fontSize: 11, lineHeight: 16,
                    fontWeight: p.active() === i ? "bold" : "normal",
                    color: p.active() === i ? p.scheme().onPrimaryContainer : p.scheme().onSurfaceVariant}}>{i + 1}</Text>
                }>{(url) => <Image src={url()} class="w-full h-full object-cover" />}</If>
              </View>
            ))}
          </View>
        </Scroll>
        <View role="button" testID="venire_side_detail_strip_indicator" onPress={p.showGrid}
          class="rounded-full items-center justify-center"
          style={{width: dim, height: dim, backgroundColor: p.scheme().primaryContainer,
            borderWidth: 1, borderColor: detailHexAlpha(p.scheme().primary, 0.25)}}>
          <Text style={{numberOfLines: 1, fontFamily: "PingFang SC", fontSize: Math.floor(base * 0.28),
            lineHeight: 16, color: p.scheme().onPrimaryContainer}}>{(p.active() + 1) + "/" + p.count}</Text>
        </View>
      </View>
    </If>
  );
}

export function PtiloDetailMedia(p: DetailMediaProps) {
  const width = signal(0);
  const tabs = () => !p.reader && width() >= @TABS@;
  const count = Math.max(1, Math.min(detailPageLimit, p.count));
  const indices = Array.from({length: count}, (_, i) => i);
  const select = (i: number) => {
    const next = Math.max(0, Math.min(count - 1, i));
    if (next !== p.active()) p.select(next);
  };
  const tile = (i: number) => (
    <View testID={"ptilo_detail_image_" + i} role="button" accessibilityLabel={pageLabel(i)}
      onPress={() => i === p.active() ? p.open() : select(i)}
      class="flex-1 w-full overflow-hidden items-center justify-center"
      style={{borderRadius: p.reader ? 0 : 24, borderWidth: p.reader ? 0 : 1,
        borderColor: detailHexAlpha(p.scheme().outlineVariant, i === p.active() && count > 1 ? 0.26 : 0.14),
        backgroundColor: p.reader ? "#000000" : count > 1
          ? detailHexAlpha(p.scheme().surfaceContainer, 0.78) : detailHexAlpha(p.scheme().surfaceContainerHigh, 0.56)}}>
      <If when={p.image(i)}>{(url) => (
        <Image src={url()} class={count > 1 && !p.reader ? "w-full h-full @MULTI@" : "w-full h-full @SINGLE@"} />
      )}</If>
      <If when={p.failed?.(i) && p.retry} else={
        <If when={!p.image(i)}><Text style={{color: p.scheme().onSurfaceVariant}}>{pageLabel(i)}</Text></If>
      }>
        <View class="absolute px-3 py-2 rounded-full" role="button"
          testID={"detail_retry_" + i} onPress={() => p.retry?.(i)}
          style={{backgroundColor: p.scheme().surfaceContainerHigh}}>
          <Text style={{color: p.scheme().onSurface}}>图片加载失败，重试</Text>
        </View>
      </If>
    </View>
  );
  return (
    <View class="w-full" onLayout={(e) => width.set(e.bounds.size.width)}>
      <View class="relative w-full" style={{height: p.height}}>
        <If when={count > 1} else={tile(0)}>
          <Carousel testID="ptilo_detail_media_pager" class="flex-1" index={p.active()}
            accessibilityLabel="作品图片" onChange={(event) => select(event.index)}>
            <CarouselContent class="flex-1" style={{paddingHorizontal: p.reader ? 0 : width() * 0.1}}>
              {indices.map((i) => (
                <CarouselItem class="w-full h-full" style={{paddingHorizontal: p.reader ? 0 : 5}}>
                  {tile(i)}
                </CarouselItem>
              ))}
            </CarouselContent>
          </Carousel>
          <If when={tabs()}>
            <View class="absolute top-[8px] left-[12px] right-[12px] rounded-full overflow-hidden"
              style={{backgroundColor: detailHexAlpha(p.scheme().surfaceContainerHigh, 0.86)}}>
              <Scroll horizontal scrollbar={false} testID="venire_side_detail_tabs">
                <View class="flex-row">
                  {indices.map((i) => (
                    <View class="h-[34px] px-[12px] justify-center" role="button" onPress={() => select(i)}
                      testID={"detail_tab_" + i} accessibilityState={{selected: p.active() === i}}
                      style={{borderBottomWidth: 2, borderBottomColor: p.active() === i ? p.scheme().primary : "transparent"}}>
                      <Text style={{color: p.active() === i ? p.scheme().primary : p.scheme().onSurface}}>{pageLabel(i)}</Text>
                    </View>
                  ))}
                </View>
              </Scroll>
            </View>
          </If>
        </If>
      </View>
      <If when={!tabs() && count > 1}>
        <View class="items-center mt-[8px]">
          <VenireDetailThumbnailStrip {...p} count={count} select={select} />
        </View>
      </If>
    </View>
  );
}
''';
