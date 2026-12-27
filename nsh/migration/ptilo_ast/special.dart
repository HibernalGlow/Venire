part of 'emit.dart';

// Rules for two non-trivial Flutter patterns. Keep the resolved symbol and
// branch checks separate from code emission so upstream changes fail loudly.
extension SpecialWidgets on Emitter {
  List<Statement> begin(String field, String type) {
    require(
      rows('definitions', name).single['base'] == 'StatelessWidget' &&
          fields.single['name'] == field &&
          fields.single['type'] == type,
      fields,
    );
    final build = parseString(content: source).unit.declarations
        .whereType<ClassDeclaration>()
        .singleWhere((c) => c.namePart.toSource() == name)
        .body
        .childEntities
        .whereType<MethodDeclaration>()
        .singleWhere((m) => m.name.lexeme == 'build');
    lines.addAll([
      componentHeader,
      '// $file#$name.build',
      'import { Text, View } from "nsh";',
      'import type { VenireDetailScheme } from "../detail/detail_tokens";',
    ]);
    return (build.body as BlockFunctionBody).block.statements;
  }

  void at(int i, String text) {
    mapped[nodes[i]['id']] = lines.length + 1;
    lines.add(text);
  }

  String rankBadge() {
    final statements = begin('rank', 'int');
    require(
      statements.length == 3 &&
          statements.first.toSource() ==
              'final scheme = Theme.of(context).colorScheme;' &&
          nodes.length == 2 &&
          nodes.first['kind'] == 'Container' &&
          (statements.last as ReturnStatement).expression!.offset ==
              nodes.first['start'] &&
          nodes.last['parent'] == nodes.first['id'] &&
          nodes.last['slot'] == 'child' &&
          nodes.last['kind'] == 'Text',
      name,
    );
    final declaration = statements[1] as PatternVariableDeclarationStatement;
    final pattern = declaration.declaration;
    final expr = pattern.expression as SwitchExpression;
    require(
      pattern.pattern.toSource() == '(Color bg, Color fg)' &&
          expr.expression.toSource() == 'rank' &&
          expr.cases.last.guardedPattern.toSource() == '_',
      pattern,
    );
    lines.addAll([
      '',
      'export function $name(props: { rank: () => number; scheme: () => VenireDetailScheme }) {',
      '  function palette() {',
      '    switch (props.rank()) {',
    ]);
    for (final arm in expr.cases) {
      final key = arm.guardedPattern.toSource();
      final pair = (arm.expression as RecordLiteral).fields;
      require(pair.length == 2, arm);
      if (key == '_') {
        require(
          pair[0].toSource() == 'scheme.secondaryContainer' &&
              pair[1].toSource() == 'scheme.onSecondaryContainer',
          arm,
        );
        lines.add(
          '      default: return { bg: props.scheme().secondaryContainer, fg: props.scheme().onSecondaryContainer };',
        );
      } else {
        require(int.tryParse(key) != null, arm);
        String hex(RecordLiteralField e) {
          final match = RegExp(r'^const Color\(0xFF([0-9A-Fa-f]{6})\)$')
              .firstMatch(e.toSource());
          if (match == null) gap(e);
          return '"#${match[1]}"';
        }

        lines.add(
          '      case $key: return { bg: ${hex(pair[0])}, fg: ${hex(pair[1])} };',
        );
      }
    }
    final box = values(nodes.first, {
      'constraints',
      'padding',
      'decoration',
      'alignment',
      'child',
    });
    final bounds = box['constraints'] as InstanceCreationExpression;
    require(
      bounds.constructorName.toSource() == 'BoxConstraints' &&
          box['decoration'].toString() ==
              'ShapeDecoration(color: bg, shape: VenireShapes.pillShape)' &&
          box['alignment'].toString() == 'Alignment.center',
      box,
    );
    final size = arguments(bounds.argumentList, {'minWidth', 'minHeight'});
    final label = values(nodes.last, {'data', 'style'});
    final style = label['style'] as MethodInvocation;
    require(
      label['data'].toString() == "'#\$rank'" &&
          style.target?.toSource() ==
              'Theme.of(context).textTheme.labelMedium' &&
          style.methodName.name == 'copyWith',
      label,
    );
    final font = arguments(style.argumentList, {'fontWeight', 'color'});
    final weight = font['fontWeight'].toString();
    require(
      RegExp(r'^FontWeight\.w[1-9]00$').hasMatch(weight) &&
          font['color'].toString() == 'fg',
      font,
    );
    lines.addAll(['    }', '  }', '  return (']);
    at(
      0,
      '    <View style={{ minWidth: ${number(size['minWidth'])}, minHeight: ${number(size['minHeight'])}, ${inset(box['padding']!)},',
    );
    lines.add(
      '      alignItems: "center", justifyContent: "center", borderRadius: 999, backgroundColor: palette().bg }}>',
    );
    at(
      1,
      '      <Text style={{ fontFamily: "PingFang SC", fontSize: 12, lineHeight: 16, letterSpacing: 0.5, fontWeight: "${weight.substring(12)}", color: palette().fg }}>{"#" + props.rank()}</Text>',
    );
    lines.addAll(['    </View>', '  );', '}', '']);
    return lines.join('\n');
  }

  String artistBar() {
    final statements = begin('controller', 'PtiloWorkspaceController');
    require(
      statements.length == 4 &&
          nodes.length == 6 &&
          statements[0].toSource() ==
              'final filters = controller.searchArtistFilters;' &&
          statements[1].toSource() ==
              'if (filters.isEmpty) return const SizedBox.shrink();' &&
          statements[2].toSource() ==
              'final scheme = Theme.of(context).colorScheme;' &&
          (statements[3] as ReturnStatement).expression!.offset ==
              nodes[1]['start'],
      name,
    );
    Map<String, Row> check(
      int i,
      String symbol,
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
        n['symbol'] == 'package:$symbol' &&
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

    check(0, 'flutter/src/widgets/basic.dart#SizedBox#shrink', null, 'root', [
      'if filters.isEmpty',
    ], {});
    final wrap = check(
      1,
      'flutter/src/widgets/basic.dart#Wrap#new',
      null,
      'root',
      [],
      {
        'spacing': null,
        'runSpacing': null,
        'crossAxisAlignment': 'WrapCrossAlignment.center',
        'children': null,
      },
    );
    final list = wrap['children']!;
    final children =
        parseExpr(source.substring(list['start'], list['end'])) as ListLiteral;
    require(
      children.elements.length == 2 &&
          children.elements.first is ForElement &&
          children.elements.last is IfElement,
      children,
    );
    check(
      2,
      'venire_design_system/src/ui/venire_chips_and_badges.dart#VenireSelectablePill#new',
      1,
      'children',
      ['for final artist in filters'],
      {
        'selected': 'false',
        'icon': 'Icons.person_rounded',
        'label': 'artist.name',
        'unselectedColor': 'scheme.secondaryContainer',
        'unselectedForegroundColor': 'scheme.onSecondaryContainer',
        'trailing': null,
        'onTap': '() => controller.removeSearchArtistFilter(artist.id)',
      },
    );
    final glyph = check(
      3,
      'prism_ui/icons/glyph_icon.dart#GlyphIcon#new',
      2,
      'trailing',
      [],
      {
        'glyph': 'AppGlyphs.close',
        'size': null,
        'color': 'scheme.onSecondaryContainer',
      },
    );
    check(
      4,
      'flutter/src/material/text_button.dart#TextButton#new',
      1,
      'children',
      ['if filters.length >= 2'],
      {'onPressed': 'controller.clearSearchArtistFilters', 'child': null},
    );
    final clear = check(
      5,
      'flutter/src/widgets/text.dart#Text#new',
      4,
      'child',
      [],
      {'data': null},
    )['data']!['literal'];
    require(clear is String, name);
    String dimension(Row a) => number(parseExpr(a['expr']));
    lines.addAll([
      'import { ArtistGlyph } from "./ArtistGlyph";',
      '',
      'export interface ArtistFilters {',
      '  searchArtistFilters: () => readonly { id: string; name: string }[];',
      '  removeSearchArtistFilter: (id: string) => void;',
      '  clearSearchArtistFilters: () => void;',
      '}',
      '',
      'export function $name(props: { controller: ArtistFilters; scheme: () => VenireDetailScheme }) {',
      '  const filters = () => props.controller.searchArtistFilters();',
      '  const fg = () => props.scheme().onSecondaryContainer;',
      '  return (',
    ]);
    at(
      0,
      '    <If when={filters().length > 0} else={<View style={{ width: 0, height: 0 }} />}>',
    );
    at(
      1,
      '      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: ${dimension(wrap['spacing']!)}, rowGap: ${dimension(wrap['runSpacing']!)} }}>',
    );
    lines.add(
      '        <Each of={filters()} key={(artist) => artist.id}>{(artist) => (',
    );
    at(
      2,
      '          <View role="button" accessibilityLabel={artist().name} testID={"artist-" + artist().id}',
    );
    lines.addAll([
      '            onPress={() => props.controller.removeSearchArtistFilter(artist().id)}',
      '            style={{ flexDirection: "row", alignItems: "center", columnGap: 6, backgroundColor: props.scheme().secondaryContainer,',
      '              paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, cursor: "pointer" }} activeStyle={{ borderRadius: 8 }}>',
      '            <ArtistGlyph size={16} color={fg} name="person" />',
      '            <Text style={{ numberOfLines: 1, color: fg(), flexShrink: 1, fontSize: 14, lineHeight: 20, fontWeight: "500" }}>{artist().name}</Text>',
    ]);
    at(
      3,
      '            <ArtistGlyph size={${dimension(glyph['size']!)}} color={fg} name="close" />',
    );
    lines.addAll([
      '          </View>',
      '        )}</Each>',
      '        <If when={filters().length >= 2}>',
    ]);
    at(
      4,
      '          <View role="button" testID="clear-artists" onPress={() => props.controller.clearSearchArtistFilters()} style={{ padding: 8, cursor: "pointer" }}>',
    );
    at(
      5,
      '            <Text style={{ color: props.scheme().primary, fontSize: 14, fontWeight: "500" }}>{${jsonEncode(clear)}}</Text>',
    );
    lines.addAll([
      '          </View>',
      '        </If>',
      '      </View>',
      '    </If>',
      '  );',
      '}',
      '',
    ]);
    return lines.join('\n');
  }
}
