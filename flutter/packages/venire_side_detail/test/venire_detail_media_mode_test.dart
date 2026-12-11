import 'package:flutter_test/flutter_test.dart';
import 'package:venire_side_detail/venire_side_detail.dart';

void main() {
  const ptilo = VenireSideDetailConfig(tabsMinWidth: 640);
  const rossi = VenireSideDetailConfig(tabsMinWidth: 760);

  test('单图不出切换控件（返回 tabs，视图层不画 TabBar）', () {
    expect(
      resolveVenireDetailMediaMode(ptilo, width: 200, count: 1),
      VenireDetailMediaMode.tabs,
    );
  });

  test('auto 在阈值两侧切换，阈值由宿主决定', () {
    expect(
      resolveVenireDetailMediaMode(ptilo, width: 639, count: 3),
      VenireDetailMediaMode.strip,
    );
    expect(
      resolveVenireDetailMediaMode(ptilo, width: 640, count: 3),
      VenireDetailMediaMode.tabs,
    );
    expect(
      resolveVenireDetailMediaMode(rossi, width: 700, count: 3),
      VenireDetailMediaMode.strip,
    );
  });

  test('强制模式忽略宽度', () {
    final s = ptilo.copyWith(mediaMode: VenireDetailMediaMode.strip);
    expect(
      resolveVenireDetailMediaMode(s, width: 2000, count: 3),
      VenireDetailMediaMode.strip,
    );
    final t = ptilo.copyWith(mediaMode: VenireDetailMediaMode.tabs);
    expect(
      resolveVenireDetailMediaMode(t, width: 100, count: 3),
      VenireDetailMediaMode.tabs,
    );
  });
}
