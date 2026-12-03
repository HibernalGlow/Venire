// 泳道条带宽度分配的纯 Dart 判据（从 Rossi 迁移并补充自定义 elasticLaneId 校验）。
// 运行：dart run test/strip_metrics_check.dart
//
// ignore_for_file: avoid_print
import 'dart:math' as math;

import 'package:venire_swimlane/venire_swimlane.dart';

int _passed = 0;
const double _eps = 1e-9;

void check(String label, bool condition, [String? detail]) {
  if (!condition) {
    throw StateError('FAIL: $label${detail == null ? '' : ' — $detail'}');
  }
  _passed++;
}

void main() {
  _wideWindowGivesSpareToReader();
  _customElasticLaneAbsorbsSpareAndSubPixel();
  _panelLanesAreAbsolute();
  _narrowWindowScrollsWithoutSquashingLanes();
  _subPixelDeficitIsAbsorbed();
  _collapsedMiddleLaneDropsBothHandles();
  _collapsedEdgeLaneKeepsTheRemainingHandle();
  _resizerSlotsCarryTheirPair();
  _missingReaderLaneLeavesSlack();
  _noLaneIsWiderThanTheViewport();
  _soloWithNavigatorRailKeepsStripFitting();
  _soloWithoutNavigatorRailPushesLanesOff();
  _collapsedSoloLaneDoesNotRailOthers();
  _activationNeverChangesWidths();
  _activeLaneIsNeverARail();
  _trailingEdgeResizerAllowsRightExtension();
  print('strip_metrics_check: $_passed checks passed');
}

double _available(double viewportWidth) =>
    math.max(0.0, viewportWidth - WorkspaceStripMetrics.defaultPadding * 2);

WorkspaceStripMetrics _resolve(
  double viewportWidth, {
  WorkspaceLayoutConfig? layout,
  String? elasticLaneId,
  String? soloLaneId,
  String? activeLaneId,
  bool showLaneNavigatorInSolo = false,
}) => WorkspaceStripMetrics.resolve(
  layout: layout ?? WorkspaceLayoutConfig.defaults(),
  viewportWidth: viewportWidth,
  availableWidth: _available(viewportWidth),
  resizerWidth: WorkspaceStripMetrics.defaultResizerWidth,
  elasticLaneId: elasticLaneId,
  soloLaneId: soloLaneId,
  activeLaneId: activeLaneId,
  showLaneNavigatorInSolo: showLaneNavigatorInSolo,
);

double? _laneWidth(WorkspaceStripMetrics m, String laneId) {
  for (final slot in m.slots) {
    if (slot.laneId == laneId) return slot.width;
  }
  return null;
}

List<WorkspaceStripSlot> _resizers(WorkspaceStripMetrics m) =>
    m.slots.where((s) => s.isResizer).toList();

double _slotWidthSum(WorkspaceStripMetrics m) =>
    m.slots.fold(0.0, (sum, slot) => sum + slot.width);

void _invariants(String label, WorkspaceStripMetrics m, double available) {
  check(
    '$label：槽位之和 == contentWidth',
    (_slotWidthSum(m) - m.contentWidth).abs() < _eps,
    '槽位和 ${_slotWidthSum(m)} vs contentWidth ${m.contentWidth}',
  );
  if (!m.needsScroll) {
    check(
      '$label：不滚动就必须装得下',
      m.contentWidth <= available + _eps,
      'content ${m.contentWidth} > available $available',
    );
  }
}

WorkspaceLayoutConfig _withLane(String laneId, {bool? collapsed}) {
  final defaults = WorkspaceLayoutConfig.defaults();
  final lane = defaults.lanes[laneId]!;
  return defaults.copyWith(
    lanes: {
      ...defaults.lanes,
      laneId: collapsed == null ? lane : lane.copyWith(collapsed: collapsed),
    },
  );
}

void _wideWindowGivesSpareToReader() {
  const vw = 1625.0;
  final m = _resolve(vw);
  final available = _available(vw);

  check('宽窗口不滚动', !m.needsScroll);
  check('宽窗口下 contentWidth 精确等于可用宽', (m.contentWidth - available).abs() < _eps);
  check('左泳道保持绝对宽 380', _laneWidth(m, LaneId.left) == 380.0);
  check('右泳道保持绝对宽 360', _laneWidth(m, LaneId.right) == 360.0);
  check('富余全部给阅读器（812.5 + 26.5 = 839）', _laneWidth(m, LaneId.reader) == 839.0);
  _invariants('宽窗口', m, available);
}

/// Venire 新增判据：验证 Ptilo/Fushi 等模块传入自定义 `elasticLaneId`（如 'detail'）时
/// 同样能精确吃掉富余宽度并满足双不变量。
void _customElasticLaneAbsorbsSpareAndSubPixel() {
  final ptiloLayout = WorkspaceLayoutConfig(
    laneOrder: const ['feed', 'detail'],
    elasticLaneId: 'detail',
    lanes: const {
      'feed': LaneConfig(width: 420, minWidth: 300, maxWidth: 640, title: 'Feed'),
      'detail': LaneConfig(
        width: 700,
        widthRatio: 0.55,
        minWidth: 420,
        maxWidth: 2000,
        title: 'Bento Detail',
      ),
    },
  );

  const vw = 1600.0;
  final available = _available(vw); // 1584
  final m = _resolve(vw, layout: ptiloLayout);
  check('自定义弹性泳道不滚动', !m.needsScroll);
  check('feed 保持绝对宽 420', _laneWidth(m, 'feed') == 420.0);
  // 2 个手柄 = 20px；detail 吃掉所有富余 = 1584 - 420 - 20 = 1144
  check(
    'detail 吸收全部富余 → 1144',
    _laneWidth(m, 'detail') == 1144.0,
    '实际 ${_laneWidth(m, 'detail')}',
  );
  _invariants('自定义弹性泳道', m, available);

  // JSON 往返保留自定义 elasticLaneId
  final roundTripped = WorkspaceLayoutConfig.fromJson(
    ptiloLayout.toJson(),
    fallback: ptiloLayout,
  );
  check('JSON 往返保留 elasticLaneId=detail', roundTripped.elasticLaneId == 'detail');
}

void _panelLanesAreAbsolute() {
  final narrow = _resolve(1200);
  final wide = _resolve(2400);

  check('窗口 1200 时左泳道仍是 380', _laneWidth(narrow, LaneId.left) == 380.0);
  check('窗口 2400 时左泳道仍是 380', _laneWidth(wide, LaneId.left) == 380.0);
  check('窗口 1200 时右泳道仍是 360', _laneWidth(narrow, LaneId.right) == 360.0);
  check('窗口 2400 时右泳道仍是 360', _laneWidth(wide, LaneId.right) == 360.0);
  check('窗口 2400 时阅读器标称 1200 + 富余 414', _laneWidth(wide, LaneId.reader) == 1614.0);
  _invariants('窗口 1200', narrow, _available(1200));
  _invariants('窗口 2400', wide, _available(2400));
}

void _narrowWindowScrollsWithoutSquashingLanes() {
  const vw = 900.0;
  final m = _resolve(vw);
  final available = _available(vw);

  check('窄窗口要横向滚动', m.needsScroll);
  check('左泳道没有被压向 minWidth', _laneWidth(m, LaneId.left) == 380.0);
  check('右泳道没有被压向 minWidth', _laneWidth(m, LaneId.right) == 360.0);
  check('阅读器停在标称 450', _laneWidth(m, LaneId.reader) == 450.0);
  check('contentWidth = 380+450+360+30', m.contentWidth == 1220.0);
  _invariants('窄窗口', m, available);
}

void _noLaneIsWiderThanTheViewport() {
  const vw = 369.0;
  final m = _resolve(vw);
  final cap = vw * WorkspaceStripMetrics.maxLaneViewportFactor;

  for (final laneId in const [LaneId.left, LaneId.reader, LaneId.right]) {
    final w = _laneWidth(m, laneId)!;
    check('$laneId 在窄视口上不超过视口宽', w <= vw + _eps);
    check('$laneId 被夹到上限', (w - cap).abs() < _eps);
  }
  _invariants('窄视口夹取', m, _available(vw));

  final solo = _resolve(vw, soloLaneId: LaneId.reader);
  check('独占那条按定义吃满可用宽', _laneWidth(solo, LaneId.reader) == _available(vw));
}

void _subPixelDeficitIsAbsorbed() {
  const vw = 1571.4;
  final m = _resolve(vw);
  final available = _available(vw);

  check('差 0.3px 不触发滚动', !m.needsScroll);
  check('差 0.3px 被弹性泳道吃掉', (m.contentWidth - available).abs() < _eps);
  _invariants('亚像素差', m, available);

  final borderline = _resolve(1570.0);
  check('差 1px 就走滚动', borderline.needsScroll);
  _invariants('1px 差', borderline, _available(1570.0));
}

void _collapsedMiddleLaneDropsBothHandles() {
  final layout = _withLane(LaneId.reader, collapsed: true);
  final m = _resolve(1625.0, layout: layout);
  check('折叠的阅读器只占 44dp', _laneWidth(m, LaneId.reader) == 44.0);
  check('中间不放手柄，最右侧放手柄', _resizers(m).length == 1);
  check('contentWidth = 380+44+360+10', m.contentWidth == 794.0);
  _invariants('折叠中间泳道', m, _available(1625.0));
}

void _collapsedEdgeLaneKeepsTheRemainingHandle() {
  final layout = _withLane(LaneId.left, collapsed: true);
  final m = _resolve(1625.0, layout: layout);
  final available = _available(1625.0);

  check('左侧折叠轨 44dp', _laneWidth(m, LaneId.left) == 44.0);
  check('剩下两个手柄', _resizers(m).length == 2);
  check('阅读器吃掉富余 → 1185', _laneWidth(m, LaneId.reader) == 1185.0);
  _invariants('折叠最左', m, available);
}

void _resizerSlotsCarryTheirPair() {
  final m = _resolve(1625.0);
  final shape = m.slots.map((s) => s.laneId ?? '|').join(',');
  check('槽位顺序 = left,|,reader,|,right,|', shape == 'left,|,reader,|,right,|');
}

void _missingReaderLaneLeavesSlack() {
  final defaults = WorkspaceLayoutConfig.defaults();
  final layout = defaults.copyWith(
    lanes: Map<String, LaneConfig>.from(defaults.lanes)..remove(LaneId.reader),
  );
  final m = _resolve(1625.0, layout: layout);
  check('没有弹性泳道时不滚动', !m.needsScroll);
  check('contentWidth = 760', m.contentWidth == 760.0);
  _invariants('无阅读器泳道', m, _available(1625.0));
}

void _soloWithNavigatorRailKeepsStripFitting() {
  const rail = WorkspaceLayoutConfig.collapsedLaneWidth;
  final available = _available(1625.0);
  final m = _resolve(
    1625.0,
    soloLaneId: LaneId.reader,
    showLaneNavigatorInSolo: true,
  );
  check('切换栏：左泳道收成紧凑轨', _laneWidth(m, LaneId.left) == rail);
  check('切换栏：右泳道收成紧凑轨', _laneWidth(m, LaneId.right) == rail);
  check('切换栏：Reader 吃掉扣掉两条轨之后的宽度', _laneWidth(m, LaneId.reader) == available - rail * 2);
  check('切换栏：不滚动', !m.needsScroll);
  check('切换栏：无拖宽度手柄', _resizers(m).isEmpty);
  _invariants('独占 + 切换栏', m, available);
}

void _soloWithoutNavigatorRailPushesLanesOff() {
  final m = _resolve(1625.0, soloLaneId: LaneId.reader);
  check('不显示切换栏：左泳道仍是常规宽', _laneWidth(m, LaneId.left) == 380.0);
  check('不显示切换栏：条带要滚', m.needsScroll);
  _invariants('独占 + 不显示切换栏', m, _available(1625.0));
}

void _collapsedSoloLaneDoesNotRailOthers() {
  final defaults = WorkspaceLayoutConfig.defaults();
  final layout = defaults.copyWith(
    lanes: Map<String, LaneConfig>.from(defaults.lanes)
      ..update(LaneId.reader, (lane) => lane.copyWith(collapsed: true)),
  );
  final m = _resolve(
    1625.0,
    layout: layout,
    soloLaneId: LaneId.reader,
    showLaneNavigatorInSolo: true,
  );
  check('独占者自己被折叠时，左泳道不被挤成轨', _laneWidth(m, LaneId.left) == 380.0);
  check('独占者自己被折叠时，右泳道不被挤成轨', _laneWidth(m, LaneId.right) == 360.0);
  _invariants('折叠的独占者 + 切换栏', m, _available(1625.0));
}

void _activationNeverChangesWidths() {
  const viewport = 1625.0;
  for (final soloLaneId in <String?>[null, LaneId.reader]) {
    final baseline = _resolve(viewport, soloLaneId: soloLaneId);
    for (final active in <String?>[null, LaneId.left, LaneId.reader, LaneId.right]) {
      final m = _resolve(viewport, soloLaneId: soloLaneId, activeLaneId: active);
      for (final laneId in const [LaneId.left, LaneId.reader, LaneId.right]) {
        check(
          '激活不改宽度 ($soloLaneId / $active / $laneId)',
          (_laneWidth(m, laneId)! - _laneWidth(baseline, laneId)!).abs() < _eps,
        );
      }
    }
  }
}

void _activeLaneIsNeverARail() {
  const rail = WorkspaceLayoutConfig.collapsedLaneWidth;
  final available = _available(1625.0);
  final m = _resolve(
    1625.0,
    soloLaneId: LaneId.reader,
    activeLaneId: LaneId.left,
    showLaneNavigatorInSolo: true,
  );
  check('激活左泳道展开成自己的宽度', _laneWidth(m, LaneId.left)! > rail);
  check('右泳道仍是轨', _laneWidth(m, LaneId.right) == rail);
  check('Reader 只被轨扣宽度', _laneWidth(m, LaneId.reader) == available - rail);
  _invariants('独占 + 切换栏 + 左被激活', m, available);
}

void _trailingEdgeResizerAllowsRightExtension() {
  final defaults = WorkspaceLayoutConfig.defaults();
  final m = _resolve(1625.0, layout: defaults);
  check('最后一个槽位是边缘手柄', m.slots.last.isEdgeResizer);
  check('手柄绑定 right', m.slots.last.beforeLaneId == LaneId.right);
}
