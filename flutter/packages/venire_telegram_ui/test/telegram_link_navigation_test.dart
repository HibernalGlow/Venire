import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_telegram_ui/venire_telegram_ui.dart';

class _LinkTestClient implements TelegramUiClient {
  _LinkTestClient({required this.chats, required this.histories});

  final List<TelegramChatItem> chats;
  final Map<int, List<TelegramMessageItem>> histories;

  @override
  Future<bool> checkAuthenticated() async => true;

  @override
  Future<void> requestCode(String phoneNumber) async {}

  @override
  Future<bool> submitCode(String code) async => false;

  @override
  Future<void> submitPassword(String password) async {}

  @override
  Future<void> logout() async {}

  @override
  Future<List<TelegramChatItem>> listChats() async => chats;

  @override
  Future<List<TelegramChatItem>> searchChats(String query) async {
    final q = query.toLowerCase();
    return chats
        .where(
          (c) =>
              c.title.toLowerCase().contains(q) ||
              (c.username?.toLowerCase().contains(q) ?? false),
        )
        .toList();
  }

  @override
  Future<List<TelegramMessageItem>> searchMessages(
    String query, {
    int? chatId,
  }) async => const [];

  @override
  Future<TelegramMessagePage> loadHistory(
    int chatId, {
    int? beforeMessageId,
  }) async => TelegramMessagePage(
    items: histories[chatId] ?? const <TelegramMessageItem>[],
  );

  @override
  Future<TelegramMessageItem> sendText(int chatId, String text) async =>
      TelegramMessageItem(
        id: 999,
        chatId: chatId,
        sentAtMs: 1,
        outgoing: true,
        text: text,
      );

  @override
  Future<TelegramImagePayload> loadMessageImage(
    int chatId,
    int messageId, {
    bool full = false,
  }) async => TelegramImagePayload(bytes: Uint8List(0));
}

void main() {
  final sampleExternalUrl = Uri(
    scheme: 'https',
    host: 'example.com',
    path: '/docs/motion',
  ).toString();
  final sampleWikiUrl = Uri(
    scheme: 'https',
    host: 'example.com',
    path: '/wiki/Spring_(physics)',
  ).toString();
  final sampleTmeUserUrl = TelegramLinkParser.buildUsernameUrl('mayachen');
  final sampleTmePostUrl = TelegramLinkParser.buildUsernameUrl(
    'mayachen',
    messageId: 42,
  );
  final samplePrivateUrl = Uri(
    scheme: 'https',
    host: 't.me',
    pathSegments: const ['c', '123456', '78'],
  ).toString();
  final sampleJoinUrl = Uri(
    scheme: 'https',
    host: 't.me',
    pathSegments: const ['joinchat', 'AbCdEf'],
  ).toString();
  final sampleTgResolve = Uri(
    scheme: 'tg',
    host: 'resolve',
    queryParameters: const {'domain': 'mayachen', 'post': '42'},
  ).toString();

  group('TelegramLinkParser', () {
    test('strips trailing punctuation while preserving balanced parens', () {
      expect(
        TelegramLinkParser.stripTrailingPunctuation('$sampleExternalUrl.'),
        sampleExternalUrl,
      );
      expect(
        TelegramLinkParser.stripTrailingPunctuation('$sampleExternalUrl)'),
        sampleExternalUrl,
      );
      expect(
        TelegramLinkParser.stripTrailingPunctuation('$sampleWikiUrl.'),
        sampleWikiUrl,
      );
    });

    test('normalizes bare www and t.me links', () {
      expect(
        TelegramLinkParser.normalizeUrl('www.example.com/a.'),
        Uri(scheme: 'https', host: 'www.example.com', path: '/a').toString(),
      );
      expect(
        TelegramLinkParser.normalizeUrl('t.me/mayachen,'),
        sampleTmeUserUrl,
      );
    });

    test('parses Telegram internal targets and leaves reserved paths external', () {
      final userTarget = TelegramLinkParser.parse(sampleTmePostUrl);
      expect(userTarget.isTelegramInternal, isTrue);
      expect(userTarget.telegramUsername, 'mayachen');
      expect(userTarget.telegramMessageId, 42);

      final mentionTarget = TelegramLinkParser.parse('@mayachen');
      expect(mentionTarget.isTelegramInternal, isTrue);
      expect(mentionTarget.telegramUsername, 'mayachen');
      expect(mentionTarget.externalUrl, sampleTmeUserUrl);

      final tgTarget = TelegramLinkParser.parse(sampleTgResolve);
      expect(tgTarget.isTelegramInternal, isTrue);
      expect(tgTarget.telegramUsername, 'mayachen');
      expect(tgTarget.telegramMessageId, 42);

      final privateTarget = TelegramLinkParser.parse(samplePrivateUrl);
      expect(privateTarget.isTelegramInternal, isTrue);
      expect(privateTarget.telegramChatId, -100123456);
      expect(privateTarget.telegramMessageId, 78);

      final joinTarget = TelegramLinkParser.parse(sampleJoinUrl);
      expect(joinTarget.isTelegramInternal, isFalse);
      expect(joinTarget.externalUrl, sampleJoinUrl);
    });
  });

  group('VenireTelegramView link navigation', () {
    testWidgets(
      'opens external inline URL, preview card, and jumps to @mention chat',
      (tester) async {
        final openedUrls = <String>[];
        final chats = const [
          TelegramChatItem(
            id: 2,
            title: 'Compose Developers',
            kind: TelegramChatKind.group,
          ),
          TelegramChatItem(
            id: 4,
            title: 'Maya Chen',
            kind: TelegramChatKind.user,
            username: 'mayachen',
          ),
        ];
        final histories = <int, List<TelegramMessageItem>>{
          2: [
            TelegramMessageItem(
              id: 201,
              chatId: 2,
              sentAtMs: DateTime.utc(2026, 4, 15, 10, 0).millisecondsSinceEpoch,
              senderId: 9,
              senderName: 'Grace Hopper',
              text: 'Ping @mayachen and read $sampleExternalUrl.',
              linkPreview: TelegramLinkPreview(
                siteName: 'Example Docs',
                title: 'Motion Guide',
                url: sampleWikiUrl,
              ),
            ),
          ],
          4: [
            TelegramMessageItem(
              id: 401,
              chatId: 4,
              sentAtMs: DateTime.utc(2026, 4, 15, 10, 5).millisecondsSinceEpoch,
              senderId: 4,
              senderName: 'Maya Chen',
              text: 'Welcome to Maya chat!',
            ),
          ],
        };

        await tester.pumpWidget(
          MaterialApp(
            home: Scaffold(
              body: VenireTelegramView(
                client: _LinkTestClient(chats: chats, histories: histories),
                initialSelectedChatId: 2,
                onOpenLink: openedUrls.add,
              ),
            ),
          ),
        );
        await tester.pumpAndSettle();

        // 1. Tap inline external URL (with trailing period stripped).
        await tester.tap(find.text(sampleExternalUrl));
        await tester.pump();
        expect(openedUrls, [sampleExternalUrl]);

        // 2. Tap link preview card.
        await tester.tap(find.text('Motion Guide'));
        await tester.pump();
        expect(openedUrls, [sampleExternalUrl, sampleWikiUrl]);

        // 3. Tap @mayachen mention -> jumps directly to Maya Chen chat.
        await tester.tap(find.text('@mayachen'));
        await tester.pumpAndSettle();
        expect(find.text('Welcome to Maya chat!'), findsOneWidget);
        expect(openedUrls.length, 2);
      },
    );

    testWidgets(
      'disguised text_url opens Pingogram confirmation dialog & custom pill/hidden style works',
      (tester) async {
        final openedUrls = <String>[];
        final chat = const TelegramChatItem(
          id: 7,
          title: 'Design Channel',
          kind: TelegramChatKind.channel,
        );
        final msg = TelegramMessageItem(
          id: 701,
          chatId: 7,
          sentAtMs: DateTime.utc(2026, 4, 15, 11, 0).millisecondsSinceEpoch,
          text: 'Read release notes now',
          entities: [
            TelegramTextEntity(
              kind: TelegramTextEntityKind.textUrl,
              offset: 5,
              length: 13,
              url: sampleExternalUrl,
            ),
          ],
          linkPreview: TelegramLinkPreview(
            siteName: 'Example Docs',
            title: 'Hidden Preview Title',
            url: sampleWikiUrl,
          ),
        );

        await tester.pumpWidget(
          MaterialApp(
            home: Scaffold(
              body: TelegramConversationPane(
                chat: chat,
                messages: [msg],
                wide: true,
                searching: false,
                searchController: TextEditingController(),
                draftController: TextEditingController(),
                scrollController: ScrollController(),
                busy: false,
                sending: false,
                hasOlder: false,
                error: null,
                sendError: null,
                query: '',
                onToggleSearch: () {},
                onSubmitSearch: () {},
                onRefresh: () {},
                onLoadOlder: () {},
                onSend: () {},
                onDraftChanged: (_) {},
                onOpenWork: (_, _) {},
                onOpenLink: openedUrls.add,
                highlightedMessageId: 701,
                linkAppearance: const TelegramLinkAppearance(
                  linkStyle: TelegramLinkDisplayStyle.pill,
                  previewStyle: TelegramLinkPreviewStyle.hidden,
                ),
              ),
            ),
          ),
        );
        await tester.pumpAndSettle();

        // Pill style renders inline link icon and preview card is hidden.
        expect(find.byIcon(Icons.link_rounded), findsOneWidget);
        expect(find.text('Hidden Preview Title'), findsNothing);

        // Tapping disguised text_url opens confirmation dialog with full URL.
        await tester.tap(find.text('release notes'));
        await tester.pumpAndSettle();
        expect(find.text(sampleExternalUrl), findsOneWidget);
        expect(openedUrls, isEmpty);

        // Confirming in dialog triggers onOpenLink with the real URL.
        await tester.tap(find.text('Open link'));
        await tester.pumpAndSettle();
        expect(openedUrls, [sampleExternalUrl]);
      },
    );
  });
}
