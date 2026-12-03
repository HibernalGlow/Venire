// 1:1 校验 Ptilo 便当详情页约束求解器与收藏联体胶囊协调器。
// 运行：dart run test/bento_solver_check.dart
//
// ignore_for_file: avoid_print
import 'package:test/test.dart';
import 'package:venire_bento_detail/venire_bento_detail.dart';

int _passed = 0;

void check(String label, bool condition, [String? detail]) {
  if (!condition) {
    throw StateError('FAIL: $label${detail == null ? '' : ' — $detail'}');
  }
  _passed++;
}

void main() {
  test('便当详情约束求解器与收藏联体胶囊核心判据', () {
    _passed = 0;
    _portraitSidebarChoosesLSplitOrDualRail();
    _wideImageSidebarChoosesFullTopStack();
    _multiPagePortraitPrefersSpread();
    _responsivePlanSplitsOnDesktopAndStacksOnPhone();
    _bookmarkArtistCueSingleActiveInvariant();
    print('bento_solver_check: $_passed checks passed');
  });
}

void _portraitSidebarChoosesLSplitOrDualRail() {
  // 与原版 PtiloDetailResponsiveLayoutTest 竖图基线完全一致 (400x780, 1600x2400)
  final narrow = solveZeroScrollSidebarLayout(
    availableWidthDp: 400,
    availableHeightDp: 780,
    imageAspectRatio: 1600 / 2400,
    pageCount: 1,
  );
  check('窄侧栏竖图命中 L_SPLIT_TOP', narrow.topology == SidebarTopology.lSplitTop, '${narrow.topology}');
  check('填充效率 > 0.9', narrow.fillEfficiency > 0.9, '${narrow.fillEfficiency}');

  final wide = solveZeroScrollSidebarLayout(
    availableWidthDp: 560,
    availableHeightDp: 820,
    imageAspectRatio: 0.70,
    pageCount: 1,
  );
  check('宽侧栏(>=500dp)竖图命中 DUAL_RAIL', wide.topology == SidebarTopology.dualRail, '${wide.topology}');
}

void _wideImageSidebarChoosesFullTopStack() {
  final res = solveZeroScrollSidebarLayout(
    availableWidthDp: 420,
    availableHeightDp: 760,
    imageAspectRatio: 1.78,
    pageCount: 1,
  );
  check('超宽横图命中 FULL_TOP_STACK', res.topology == SidebarTopology.fullTopStack, '${res.topology}');
  check('横图槽位无黑边拉伸', res.fillEfficiency > 0.99, '${res.fillEfficiency}');
}

void _multiPagePortraitPrefersSpread() {
  final res = solveZeroScrollSidebarLayout(
    availableWidthDp: 420,
    availableHeightDp: 760,
    imageAspectRatio: 0.72,
    pageCount: 4,
    preferMultiSpread: true,
  );
  check(
    '多 P 竖图在窄侧栏命中双页拼幅 MULTI_SPREAD_TOP',
    res.topology == SidebarTopology.multiSpreadTop && res.pagesVisible == 2,
    '${res.topology}, pages=${res.pagesVisible}',
  );
}

void _responsivePlanSplitsOnDesktopAndStacksOnPhone() {
  final desktop = computeDetailResponsivePlan(
    availableWidthDp: 1280,
    availableHeightDp: 800,
    imageAspectRatio: 0.75,
    isPhone: false,
    isMultiPage: false,
  );
  check('桌面宽屏竖图走 SPLIT_HORIZONTAL', desktop.mode == DetailResponsiveMode.splitHorizontal);

  final phone = computeDetailResponsivePlan(
    availableWidthDp: 390,
    availableHeightDp: 844,
    imageAspectRatio: 0.75,
    isPhone: true,
    isMultiPage: false,
  );
  check('手机端走 STACKED_HERO', phone.mode == DetailResponsiveMode.stackedHero);
  check('手机端非双栏元信息', !phone.stackedTwoColumnMeta);
}

void _bookmarkArtistCueSingleActiveInvariant() {
  check(
    '仅未收藏->已收藏且有画师目标时触发',
    shouldTriggerBookmarkArtistCue(
      wasBookmarked: false,
      nowBookmarked: true,
      hasArtistTarget: true,
    ),
  );
  check(
    '取消收藏不触发',
    !shouldTriggerBookmarkArtistCue(
      wasBookmarked: true,
      nowBookmarked: false,
      hasArtistTarget: true,
    ),
  );

  final store = BookmarkArtistCueStore();
  store.show(sourceKey: 'feed:1', workId: '101', artistName: '画师 A');
  check('首枚胶囊激活', store.isActive('feed:1', '101'));
  store.show(sourceKey: 'feed:2', workId: '102', artistName: '画师 B');
  check('连续收藏自动顶替旧胶囊', !store.isActive('feed:1', '101') && store.isActive('feed:2', '102'));
}
