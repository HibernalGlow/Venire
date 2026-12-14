import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_bento_detail/venire_bento_detail.dart';
import 'package:venire_design_system/venire_design_system.dart';

void main() {
  testWidgets('short tap preserves bookmark + artist cue; hold-drag triggers reaction & suppresses cue; scroll does not conflict', (tester) async {
    final cueStore = BookmarkArtistCueStore();
    addTearDown(cueStore.dispose);

    var bookmarked = false;
    var holdStarted = 0;
    var dragUpdates = 0;
    var dragEnded = 0;
    final scrollCtrl = ScrollController();
    addTearDown(scrollCtrl.dispose);

    await tester.pumpWidget(
      MaterialApp(
        theme: const ExpressiveThemePack().buildTheme(brightness: Brightness.light),
        home: Scaffold(
          body: ListView(
            controller: scrollCtrl,
            children: [
              const SizedBox(height: 120),
              Center(
                child: StatefulBuilder(
                  builder: (context, setState) => BookmarkArtistAnchor(
                    store: cueStore,
                    sourceKey: 'pixiv:101',
                    workId: '101',
                    artistName: 'TestArtist',
                    bookmarked: bookmarked,
                    onToggleBookmark: () => setState(() => bookmarked = !bookmarked),
                    onOpenArtist: () {},
                    onReactionHoldStart: (_, _) => holdStarted++,
                    onReactionDragUpdate: (_) => dragUpdates++,
                    onReactionDragEnd: () => dragEnded++,
                  ),
                ),
              ),
              const SizedBox(height: 900),
            ],
          ),
        ),
      ),
    );

    // 1. Short tap toggles bookmark and triggers the 3.2s artist cue.
    await tester.tap(find.byType(IconButton));
    await tester.pump();
    await tester.pump();
    expect(bookmarked, isTrue);
    expect(cueStore.isActive('pixiv:101', '101'), isTrue);
    expect(find.text('TestArtist'), findsOneWidget);
    expect(holdStarted, 0);

    // 2. Fast vertical drag starting on the heart button scrolls parent without triggering reaction or bookmark.
    final center = tester.getCenter(find.byType(IconButton));
    await tester.dragFrom(center, const Offset(0, -180));
    await tester.pump();
    expect(scrollCtrl.offset, greaterThan(40));
    expect(holdStarted, 0);
    expect(bookmarked, isTrue);

    // Reset scroll so anchor is cleanly centered again.
    scrollCtrl.jumpTo(0);
    await tester.pump();

    // 3. Hold past 160ms + drag fires reaction callbacks, dismisses cue, and leaves bookmark untouched.
    final nextCenter = tester.getCenter(find.byType(IconButton));
    final g = await tester.startGesture(nextCenter);
    await tester.pump(const Duration(milliseconds: 220));
    expect(holdStarted, 1);
    expect(cueStore.isActive('pixiv:101', '101'), isFalse);
    expect(find.text('TestArtist'), findsNothing);
    await g.moveTo(nextCenter + const Offset(0, -70));
    await tester.pump();
    expect(dragUpdates, greaterThanOrEqualTo(1));
    await g.up();
    await tester.pumpAndSettle();
    expect(dragEnded, 1);
    expect(bookmarked, isTrue);
  });
}
