// 驻留计时（悬停聚焦 / 边缘揭示 / 揭示后恢复）纯 Dart 判据。
// 运行：dart run test/dwell_check.dart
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
  _firesOnlyAfterTheDelay();
  _firesExactlyOnce();
  _leaveOnlyCancelsItself();
  _switchingTargetRestartsTheClock();
  _suppressionCancelsAndBlocks();
  _motionPushesTheDeadlineBack();
  _sweepNeverFires();
  _armedIsTheSettleBoundary();
  _nonPositiveDelayBecomesOneMillisecond();
  print('dwell_check: $_passed checks passed');
}

void _firesOnlyAfterTheDelay() {
  const settle = WorkspaceDwell.settleMs;
  final dwell = WorkspaceDwell();
  dwell.enter('reader', nowMs: 1000, delayMs: 420);

  check('刚进入时还没到点', !dwell.isDue(1000));
  check('静置窗口里还没到点', !dwell.isDue(1000 + settle));
  check('差 1ms 时还没到点', !dwell.isDue(1000 + settle + 419));
  check('恰好在 settle+delay 处到点', dwell.isDue(1000 + settle + 420));
  check('剩余时间是 settle+delay 的全部', dwell.remainingMs(1000) == settle + 420);
}

void _firesExactlyOnce() {
  final dwell = WorkspaceDwell();
  dwell.enter('reader', nowMs: 0, delayMs: 300);

  check('到点发一次', dwell.takeDue(WorkspaceDwell.settleMs + 300) == 'reader');
  check('再问一次不再发', dwell.takeDue(300) == null);
  check('发完之后不再处于计时中', !dwell.isPending);
}

void _leaveOnlyCancelsItself() {
  final dwell = WorkspaceDwell();
  dwell.enter('left', nowMs: 0, delayMs: 200);
  dwell.enter('right', nowMs: 50, delayMs: 200);

  dwell.leave('left');
  check('迟到的离开不会抹掉新目标', dwell.pendingId == 'right');
  check('按新目标到点触发', dwell.takeDue(50 + WorkspaceDwell.settleMs + 200) == 'right');
}

void _switchingTargetRestartsTheClock() {
  const settle = WorkspaceDwell.settleMs;
  final dwell = WorkspaceDwell();
  dwell.enter('left', nowMs: 0, delayMs: 400);
  dwell.enter('right', nowMs: 390, delayMs: 400);
  check('换目标重新计时', dwell.remainingMs(390) == settle + 400);
  check('B 按自己的到点触发', dwell.takeDue(390 + settle + 400) == 'right');
}

void _suppressionCancelsAndBlocks() {
  final dwell = WorkspaceDwell();
  dwell.enter('reader', nowMs: 0, delayMs: 100);
  dwell.setSuppressed(true);
  check('进入抑制立刻作废待发项', !dwell.isPending);
  check('抑制期间不发', dwell.takeDue(5000) == null);

  final blocked = WorkspaceDwell()..setSuppressed(true);
  blocked.enter('reader', nowMs: 0, delayMs: 100);
  check('抑制期间新排也不发', blocked.takeDue(5000) == null);
  blocked.setSuppressed(false);
  check('解除抑制后可发', blocked.takeDue(5001) == 'reader');
}

void _motionPushesTheDeadlineBack() {
  const settle = WorkspaceDwell.settleMs;
  final dwell = WorkspaceDwell();
  dwell.enter('left', nowMs: 0, delayMs: 150);
  dwell.noteMotion(100);
  check('原来的到期点不再到点', !dwell.isDue(settle + 150));
  check('新的到期点 = 100 + settle + delay', dwell.isDue(100 + settle + 150));
}

void _sweepNeverFires() {
  final dwell = WorkspaceDwell();
  dwell.enter('left', nowMs: 0, delayMs: 150);
  for (final t in [40, 80, 120]) {
    dwell.noteMotion(t);
    check('运动到 $t 既未到点也未进预备态', !dwell.isDue(t) && !dwell.isArmed(t));
  }
  dwell.leave('left');
  check('离开后彻底清空', !dwell.isPending);
}

void _armedIsTheSettleBoundary() {
  const settle = WorkspaceDwell.settleMs;
  final dwell = WorkspaceDwell();
  dwell.enter('right', nowMs: 1000, delayMs: 150);
  check('差 1ms 不进预备态', !dwell.isArmed(1000 + settle - 1));
  check('静够 settle 进预备态', dwell.isArmed(1000 + settle));
  check('预备态时尚未交出交互', !dwell.isDue(1000 + settle));
}

void _nonPositiveDelayBecomesOneMillisecond() {
  for (final delay in [0, -1, -1000]) {
    final dwell = WorkspaceDwell();
    dwell.enter('reader', nowMs: 0, delayMs: delay);
    check('delay=$delay 按 1ms 处理', !dwell.isDue(WorkspaceDwell.settleMs) && dwell.isDue(WorkspaceDwell.settleMs + 1));
  }
}
