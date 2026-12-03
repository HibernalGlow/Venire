import 'package:flutter_test/flutter_test.dart';
import 'package:venire_bento_detail/venire_bento_detail.dart';

void main() {
  test('窄侧栏瘦长竖图命中 lSplitTop，宽侧栏命中 dualRail', () {
    final narrow = solveZeroScrollSidebarLayout(
      availableWidthDp: 420,
      availableHeightDp: 760,
      imageAspectRatio: 0.56,
      pageCount: 1,
    );
    expect(narrow.topology, SidebarTopology.lSplitTop);
    expect(narrow.fillEfficiency, greaterThan(0.9));

    final wide = solveZeroScrollSidebarLayout(
      availableWidthDp: 560,
      availableHeightDp: 820,
      imageAspectRatio: 0.70,
      pageCount: 1,
    );
    expect(wide.topology, SidebarTopology.dualRail);
  });

  test('超宽横图命中 fullTopStack 且多 P 竖图命中 multiSpreadTop', () {
    final wideImg = solveZeroScrollSidebarLayout(
      availableWidthDp: 420,
      availableHeightDp: 760,
      imageAspectRatio: 1.78,
      pageCount: 1,
    );
    expect(wideImg.topology, SidebarTopology.fullTopStack);
    expect(wideImg.fillEfficiency, greaterThan(0.99));

    final spread = solveZeroScrollSidebarLayout(
      availableWidthDp: 420,
      availableHeightDp: 760,
      imageAspectRatio: 0.72,
      pageCount: 4,
      preferMultiSpread: true,
    );
    expect(spread.topology, SidebarTopology.multiSpreadTop);
    expect(spread.pagesVisible, 2);
  });

  test('桌面/手机响应式详情规划与收藏联体胶囊单活跃不变量', () {
    final desktop = computeDetailResponsivePlan(
      availableWidthDp: 1280,
      availableHeightDp: 800,
      imageAspectRatio: 0.75,
      isPhone: false,
      isMultiPage: false,
    );
    expect(desktop.mode, DetailResponsiveMode.splitHorizontal);

    final phone = computeDetailResponsivePlan(
      availableWidthDp: 390,
      availableHeightDp: 844,
      imageAspectRatio: 0.75,
      isPhone: true,
      isMultiPage: false,
    );
    expect(phone.mode, DetailResponsiveMode.stackedHero);
    expect(phone.stackedTwoColumnMeta, isFalse);

    expect(
      shouldTriggerBookmarkArtistCue(
        wasBookmarked: false,
        nowBookmarked: true,
        hasArtistTarget: true,
      ),
      isTrue,
    );
    expect(
      shouldTriggerBookmarkArtistCue(
        wasBookmarked: true,
        nowBookmarked: false,
        hasArtistTarget: true,
      ),
      isFalse,
    );

    final store = BookmarkArtistCueStore();
    store.show(sourceKey: 'feed:1', workId: '101', artistName: '画师 A');
    expect(store.isActive('feed:1', '101'), isTrue);
    store.show(sourceKey: 'feed:2', workId: '102', artistName: '画师 B');
    expect(store.isActive('feed:1', '101'), isFalse);
    expect(store.isActive('feed:2', '102'), isTrue);
    store.dispose();
  });
}
