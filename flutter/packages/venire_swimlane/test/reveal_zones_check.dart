// 悬停唤出区纯 Dart 判据。
// 运行：dart run test/reveal_zones_check.dart
//
// ignore_for_file: avoid_print
import 'package:venire_swimlane/venire_swimlane.dart';

int _passed = 0;

void check(String label, bool condition, [String? detail]) {
  if (!condition) {
    throw StateError('FAIL: $label${detail == null ? '' : ' — $detail'}');
  }
  _passed++;
}

void main() {
  _percentClamping();
  _zoneClamping();
  _mirroring();
  _linking();
  _drawing();
  _cornerResizeAnchorsTheOppositeCorner();
  _hitOrder();
  _authoredGate();
  _jsonRoundTrip();
  _lenientFromJson();
  print('reveal_zones_check: $_passed checks passed');
}

void _percentClamping() {
  check('负数夹到 0', clampRevealPercent(-12) == 0);
  check('超过 99 夹到 99', clampRevealPercent(140) == 99);
  check('保留 0.1 精度', clampRevealPercent(10.74) == 10.7);
  check('NaN 退回 0', clampRevealPercent(double.nan) == 0);
  check('Infinity 夹到 99', clampRevealPercent(double.infinity) == 99);
}

void _zoneClamping() {
  const wide = WorkspaceRevealZone(x: 90, y: 0, width: 50, height: 50);
  check('宽不超过右边界', wide.clamped().width == 10.0);
  const tiny = WorkspaceRevealZone(x: 5, y: 5, width: 0, height: 0);
  check('零面积抬到 1%', tiny.clamped().width == 1.0 && tiny.clamped().height == 1.0);
}

void _mirroring() {
  const zone = WorkspaceRevealZone(x: 4, y: 10, width: 2, height: 80);
  check('水平镜像贴右边', zone.mirrored(horizontal: true).x == 94.0);
  const low = WorkspaceRevealZone(x: 30, y: 5, width: 40, height: 10);
  check('垂直镜像贴下边', low.mirrored(horizontal: false).y == 85.0);
}

void _linking() {
  final zones = WorkspaceRevealZones.defaults;
  final next = updateRevealZonesWithLink(
    zones: zones,
    edge: RevealEdge.left,
    zone: const WorkspaceRevealZone(x: 0, y: 20, width: 3, height: 60),
    horizontalLinked: true,
    verticalLinked: true,
  );
  check('联动改左同步镜像右', next.right.x == 97.0 && next.right.height == 60);
}

void _drawing() {
  final forward = drawnRevealZone(fromX: 10, fromY: 20, toX: 30, toY: 45);
  final backward = drawnRevealZone(fromX: 30, fromY: 45, toX: 10, toY: 20);
  check('反向拖得到同一矩形', backward == forward);
}

void _cornerResizeAnchorsTheOppositeCorner() {
  const zone = WorkspaceRevealZone(x: 10, y: 20, width: 30, height: 40);
  final nw = resizedRevealZone(zone: zone, corner: RevealCorner.nw, xPercent: 25, yPercent: 35);
  check('拖西北角钉住右下角', nw.right == 40 && nw.bottom == 60);
  final past = resizedRevealZone(zone: zone, corner: RevealCorner.nw, xPercent: 90, yPercent: 90);
  check('拖过对角不翻转', past.width == 1.0 && past.height == 1.0);
}

void _hitOrder() {
  const zones = WorkspaceRevealZones(
    left: WorkspaceRevealZone(x: 0, y: 0, width: 20, height: 100),
    right: WorkspaceRevealZone(x: 80, y: 0, width: 20, height: 100),
    top: WorkspaceRevealZone(x: 0, y: 0, width: 100, height: 20),
    bottom: WorkspaceRevealZone(x: 0, y: 80, width: 100, height: 20),
  );
  check('正中不命中', zones.edgeAt(xPercent: 50, yPercent: 50) == null);
  check('重叠角左右优先于上下', zones.edgeAt(xPercent: 5, yPercent: 5) == RevealEdge.left);
}

void _authoredGate() {
  const defaults = WorkspaceRevealZones.defaults;
  check('出厂四边均未编辑', RevealEdge.values.every((e) => !defaults.isAuthored(e)));
  final drawn = defaults.withZone(
    RevealEdge.bottom,
    const WorkspaceRevealZone(x: 10, y: 90, width: 80, height: 10),
  );
  check('修改后标记为已编辑', drawn.isAuthored(RevealEdge.bottom));
}

void _jsonRoundTrip() {
  const zones = WorkspaceRevealZones(
    left: WorkspaceRevealZone(x: 0, y: 12.5, width: 3, height: 70),
    right: WorkspaceRevealZone(x: 97, y: 12.5, width: 3, height: 70),
    top: WorkspaceRevealZone(x: 20, y: 0, width: 60, height: 2.5),
    bottom: WorkspaceRevealZone(x: 20, y: 97.5, width: 60, height: 2.5),
  );
  check('JSON 往返一致', WorkspaceRevealZones.fromJson(zones.toJson()) == zones);
}

void _lenientFromJson() {
  final json = WorkspaceRevealZones.defaults.toJson()
    ..['top'] = {'x': 'bad', 'y': 5, 'width': 90, 'height': 4}
    ..['bottom'] = 'bad';
  final restored = WorkspaceRevealZones.fromJson(json);
  check('坏字段单点回退', restored.top.x == WorkspaceRevealZones.defaults.top.x && restored.top.y == 5);
  check('整条非法退默认', restored.bottom == WorkspaceRevealZones.defaults.bottom);
}
