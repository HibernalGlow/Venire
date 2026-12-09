import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

const _def = VenireContextMenuDefinition(
  scope: 'card',
  entries: [
    VenireContextMenuEntry(
      id: 'card.bubble',
      defaultPin: VenireContextMenuPin.top,
      defaultIconOnly: true,
    ),
    VenireContextMenuEntry(id: 'card.open'),
    VenireContextMenuEntry(id: 'card.copy', group: 1),
    VenireContextMenuEntry(id: 'card.mute', group: 2, danger: true),
    VenireContextMenuEntry(id: 'card.dyn', persistent: false),
  ],
);

void main() {
  test('出厂：默认 pin 进顶部图标条，动态项追加列表末尾', () {
    final plan = resolveVenireContextMenu(_def, null);
    expect(plan.topStrip.map((e) => e.entry.id), ['card.bubble']);
    expect(plan.list.map((e) => e.entry.id),
        ['card.open', 'card.copy', 'card.mute', 'card.dyn']);
  });

  test('pin 到底部 / 收起 / 隐藏', () {
    var l = setVenireContextMenuPin(
        _def, null, 'card.mute', VenireContextMenuPin.bottom);
    l = setVenireContextMenuVisibility(
        _def, l, 'card.copy', VenireContextMenuVisibility.collapsed);
    l = setVenireContextMenuVisibility(
        _def, l, 'card.open', VenireContextMenuVisibility.hidden);
    final plan = resolveVenireContextMenu(_def, l);
    expect(plan.bottomRows.map((e) => e.entry.id), ['card.mute']);
    expect(plan.collapsed.map((e) => e.entry.id), ['card.copy']);
    expect(plan.hidden, ['card.open']);
  });

  test('恢复出厂 pin 时覆盖项被清掉（保持稀疏）', () {
    var l = setVenireContextMenuPin(
        _def, null, 'card.bubble', VenireContextMenuPin.none);
    l = setVenireContextMenuPin(
        _def, l, 'card.bubble', VenireContextMenuPin.top);
    expect(l.overrides.containsKey('card.bubble'), isFalse);
  });

  test('区段内重排写回 order，JSON 往返不丢', () {
    final l = reorderVenireContextMenuBucket(
        _def, null, VenireContextMenuBucket.list, 0, 1);
    expect(resolveVenireContextMenu(_def, l).list.first.entry.id, 'card.copy');
    final back = VenireContextMenuLayout.fromJson(l.toJson());
    expect(back.order, l.order);
  });

  test('坏数据回出厂', () {
    final l = VenireContextMenuLayout.fromJson({
      'order': [1, '', 'unknown', 'card.open'],
      'overrides': {'card.open': 'x', 'card.copy': {'visibility': 'zzz'}},
    });
    expect(l.overrides, isEmpty);
    expect(materializeVenireContextMenuOrder(_def, l).first, 'card.open');
  });
}
