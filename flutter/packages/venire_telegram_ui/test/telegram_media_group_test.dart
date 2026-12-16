import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_telegram_ui/venire_telegram_ui.dart';

TelegramMessageItem _mediaMsg(
  int id, {
  int chatId = 42,
  int sentAtMs = 1_700_000_000_000,
  int? groupedId,
  bool isVideo = false,
  String text = '',
  String? forwardedFromName,
  int? forwardedFromId,
  List<String> tags = const <String>[],
}) {
  final media = TelegramMediaAttachment(
    isVideo: isVideo,
    width: 1280,
    height: 720,
    durationMs: isVideo ? 15000 : null,
  );
  return TelegramMessageItem(
    id: id,
    chatId: chatId,
    sentAtMs: sentAtMs,
    senderId: 19,
    senderName: 'Me',
    text: text,
    forwardedFromName: forwardedFromName,
    groupedId: groupedId,
    image: isVideo ? null : media,
    video: isVideo ? media : null,
    tags: tags,
    raw: <String, Object?>{
      'id': id,
      'chatId': chatId,
      'sentAtMs': sentAtMs,
      'text': text,
      if (groupedId != null) 'groupedId': groupedId,
      if (forwardedFromName != null) 'forwardedFromName': forwardedFromName,
      if (forwardedFromId != null) 'forwardedFromId': forwardedFromId,
      if (isVideo)
        'video': {'width': 1280, 'height': 720, 'durationMs': 15000}
      else
        'image': {'width': 1280, 'height': 720},
    },
  );
}

void main() {
  group('groupTelegramMediaMessages', () {
    test('merges multi-video/photo album sharing groupedId into one work', () {
      // Reverse-chronological order (newest first), as returned by Telegram history.
      final raw = [
        _mediaMsg(
          103,
          groupedId: 777,
          isVideo: true,
          forwardedFromName: 'Studio',
        ),
        _mediaMsg(
          102,
          groupedId: 777,
          isVideo: true,
          forwardedFromName: 'Studio',
        ),
        _mediaMsg(
          101,
          groupedId: 777,
          isVideo: false,
          text: 'Album caption #art',
          tags: const ['art'],
          forwardedFromName: 'Studio',
        ),
        const TelegramMessageItem(
          id: 100,
          chatId: 42,
          sentAtMs: 1_699_999_900_000,
          text: 'Plain text',
        ),
      ];

      final grouped = groupTelegramMediaMessages(raw);
      expect(grouped.length, 2);
      final album = grouped.first;
      expect(album.isMediaGroup, isTrue);
      expect(album.mediaCount, 3);
      expect(album.id, 101);
      expect(album.text, 'Album caption #art');
      expect(album.tags, ['art']);
      expect(album.groupItems.map((m) => m.id).toList(), [101, 102, 103]);
      expect(album.raw['groupItems'], isA<List<Object?>>());
      expect((album.raw['groupItems'] as List).length, 3);
      expect(grouped.last.id, 100);
    });

    test('is idempotent and merges albums split across pagination pages', () {
      final page1 = groupTelegramMediaMessages([
        _mediaMsg(203, groupedId: 888, isVideo: true),
        _mediaMsg(202, groupedId: 888, isVideo: true),
      ]);
      expect(page1.length, 1);
      expect(page1.first.mediaCount, 2);

      // Older page arrives containing message 201 of the same groupedId.
      final combined = groupTelegramMediaMessages([
        ...page1,
        _mediaMsg(201, groupedId: 888, text: 'First page caption'),
      ]);
      expect(combined.length, 1);
      expect(combined.first.mediaCount, 3);
      expect(combined.first.id, 201);
      expect(combined.first.text, 'First page caption');
      expect(combined.first.groupItems.map((m) => m.id).toList(), [
        201,
        202,
        203,
      ]);
    });

    test('merges batch-forwarded media without groupedId when at most one has caption', () {
      final raw = [
        _mediaMsg(
          303,
          sentAtMs: 1_700_000_001_000,
          isVideo: true,
          forwardedFromId: -1001,
          forwardedFromName: 'ChannelA',
        ),
        _mediaMsg(
          302,
          sentAtMs: 1_700_000_000_500,
          isVideo: true,
          forwardedFromId: -1001,
          forwardedFromName: 'ChannelA',
        ),
        _mediaMsg(
          301,
          sentAtMs: 1_700_000_000_000,
          isVideo: false,
          text: 'Forwarded set',
          forwardedFromId: -1001,
          forwardedFromName: 'ChannelA',
        ),
      ];

      final grouped = groupTelegramMediaMessages(raw);
      expect(grouped.length, 1);
      expect(grouped.first.isMediaGroup, isTrue);
      expect(grouped.first.mediaCount, 3);
      expect(grouped.first.text, 'Forwarded set');
    });

    test('keeps separately captioned forwarded media apart when groupedId is absent', () {
      final raw = [
        _mediaMsg(
          402,
          sentAtMs: 1_700_000_000_000,
          text: 'Post two',
          forwardedFromName: 'Studio',
        ),
        _mediaMsg(
          401,
          sentAtMs: 1_700_000_000_000,
          isVideo: true,
          text: 'Post one',
          forwardedFromName: 'Studio',
        ),
      ];

      final grouped = groupTelegramMediaMessages(raw);
      expect(grouped.length, 2);
      expect(grouped.every((m) => !m.isMediaGroup), isTrue);
    });
  });

  testWidgets(
    'TelegramConversationPane renders grouped album as a single bubble and single waterfall card with count badge',
    (tester) async {
      TelegramMessageItem? openedWork;
      final builtMediaIds = <int>[];
      final messages = [
        _mediaMsg(
          503,
          groupedId: 999,
          isVideo: true,
          forwardedFromName: 'Studio',
        ),
        _mediaMsg(
          502,
          groupedId: 999,
          isVideo: true,
          forwardedFromName: 'Studio',
        ),
        _mediaMsg(
          501,
          groupedId: 999,
          isVideo: false,
          text: 'Mixed-media post',
          forwardedFromName: 'Studio',
        ),
      ];
      const chat = TelegramChatItem(
        id: 42,
        title: 'Saved',
        kind: TelegramChatKind.saved,
      );
      final searchCtrl = TextEditingController();
      final draftCtrl = TextEditingController();
      final scrollCtrl = ScrollController();
      addTearDown(searchCtrl.dispose);
      addTearDown(draftCtrl.dispose);
      addTearDown(scrollCtrl.dispose);

      Widget buildPane(TelegramConversationViewMode mode) => MaterialApp(
        home: Scaffold(
          body: TelegramConversationPane(
            chat: chat,
            messages: messages,
            wide: true,
            searching: false,
            searchController: searchCtrl,
            draftController: draftCtrl,
            scrollController: scrollCtrl,
            busy: false,
            sending: false,
            hasOlder: false,
            error: null,
            sendError: null,
            query: '',
            viewMode: mode,
            onToggleSearch: () {},
            onSubmitSearch: () {},
            onRefresh: () {},
            onLoadOlder: () {},
            onSend: () {},
            onDraftChanged: (_) {},
            onOpenWork: (item, _) => openedWork = item,
            mediaBuilder: (_, item, open) {
              builtMediaIds.add(item.id);
              return GestureDetector(
                onTap: open,
                child: SizedBox(
                  height: 120,
                  child: Center(child: Text('media:${item.id}')),
                ),
              );
            },
          ),
        ),
      );

      // Chat mode: 3 sub-messages collapse into 1 bubble with 1 details button.
      await tester.pumpWidget(buildPane(TelegramConversationViewMode.chat));
      await tester.pumpAndSettle();
      expect(
        find.byKey(const ValueKey('telegram-details-501')),
        findsOneWidget,
      );
      expect(find.byKey(const ValueKey('telegram-details-502')), findsNothing);
      expect(find.byKey(const ValueKey('telegram-details-503')), findsNothing);
      expect(find.text('media:501'), findsOneWidget);
      expect(find.text('media:502'), findsOneWidget);
      expect(find.text('media:503'), findsOneWidget);
      expect(
        find.byKey(const ValueKey('telegram-media-image-carousel')),
        findsOneWidget,
      );
      expect(
        find.byKey(const ValueKey('telegram-media-video-carousel')),
        findsOneWidget,
      );
      expect(find.text('Photo'), findsOneWidget);
      expect(find.text('Video'), findsOneWidget);
      expect(builtMediaIds.toSet(), containsAll([501, 502, 503]));
      expect(
        find.descendant(
          of: find.byKey(const ValueKey('telegram-media-image-carousel')),
          matching: find.text('media:501'),
        ),
        findsOneWidget,
      );
      expect(
        find.descendant(
          of: find.byKey(const ValueKey('telegram-media-image-carousel')),
          matching: find.text('media:502'),
        ),
        findsNothing,
      );
      expect(
        find.descendant(
          of: find.byKey(const ValueKey('telegram-media-video-carousel')),
          matching: find.text('media:502'),
        ),
        findsOneWidget,
      );

      await tester.tap(find.byKey(const ValueKey('telegram-details-501')));
      await tester.pump();
      expect(openedWork, isNotNull);
      expect(openedWork!.isMediaGroup, isTrue);
      expect(openedWork!.mediaCount, 3);
      expect(openedWork!.effectiveMediaItems.map((m) => m.id), [501, 502, 503]);

      // Waterfall mode: 1 card with 3P badge.
      await tester.pumpWidget(
        buildPane(TelegramConversationViewMode.waterfall),
      );
      await tester.pumpAndSettle();
      expect(
        find.byKey(const ValueKey('telegram-waterfall-card-501')),
        findsOneWidget,
      );
      expect(
        find.byKey(const ValueKey('telegram-waterfall-card-502')),
        findsNothing,
      );
      expect(find.text('3P'), findsOneWidget);
      expect(
        find.byKey(const ValueKey('telegram-media-image-carousel')),
        findsOneWidget,
      );
      expect(
        find.byKey(const ValueKey('telegram-media-video-carousel')),
        findsOneWidget,
      );
    },
  );

  testWidgets('video thumbnail image attachment stays in the video carousel', (
    tester,
  ) async {
    final videoWithThumbnail = TelegramMessageItem(
      id: 601,
      chatId: 42,
      sentAtMs: 1_700_000_000_000,
      groupedId: 1001,
      image: const TelegramMediaAttachment(
        isVideo: false,
        width: 1280,
        height: 720,
      ),
      video: const TelegramMediaAttachment(
        isVideo: true,
        width: 1280,
        height: 720,
        durationMs: 15000,
      ),
      raw: const {
        'id': 601,
        'image': {'width': 1280, 'height': 720},
        'video': {'width': 1280, 'height': 720, 'durationMs': 15000},
      },
    );
    final image = _mediaMsg(602, groupedId: 1001);
    final searchCtrl = TextEditingController();
    final draftCtrl = TextEditingController();
    final scrollCtrl = ScrollController();
    addTearDown(searchCtrl.dispose);
    addTearDown(draftCtrl.dispose);
    addTearDown(scrollCtrl.dispose);

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: TelegramConversationPane(
            chat: const TelegramChatItem(
              id: 42,
              title: 'Saved',
              kind: TelegramChatKind.saved,
            ),
            messages: [videoWithThumbnail, image],
            wide: true,
            searching: false,
            searchController: searchCtrl,
            draftController: draftCtrl,
            scrollController: scrollCtrl,
            busy: false,
            sending: false,
            hasOlder: false,
            error: null,
            sendError: null,
            query: '',
            viewMode: TelegramConversationViewMode.chat,
            onToggleSearch: () {},
            onSubmitSearch: () {},
            onRefresh: () {},
            onLoadOlder: () {},
            onSend: () {},
            onDraftChanged: (_) {},
            onOpenWork: (_, _) {},
            mediaBuilder: (_, item, _) =>
                SizedBox(height: 80, child: Text('media:${item.id}')),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    final imageCarousel = find.byKey(
      const ValueKey('telegram-media-image-carousel'),
    );
    final videoCarousel = find.byKey(
      const ValueKey('telegram-media-video-carousel'),
    );
    expect(
      find.descendant(of: imageCarousel, matching: find.text('media:602')),
      findsOneWidget,
    );
    expect(
      find.descendant(of: imageCarousel, matching: find.text('media:601')),
      findsNothing,
    );
    expect(
      find.descendant(of: videoCarousel, matching: find.text('media:601')),
      findsOneWidget,
    );
  });
}
