import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_telegram_ui/venire_telegram_ui.dart';

class _FakeTelegramClient implements TelegramUiClient {
  _FakeTelegramClient({required this.chats, required this.historyByChat});

  final List<TelegramChatItem> chats;
  final Map<int, List<TelegramMessageItem>> historyByChat;

  @override
  Future<bool> checkAuthenticated() async => true;

  @override
  Future<void> requestCode(String phone) async {}

  @override
  Future<bool> submitCode(String code) async => false;

  @override
  Future<void> submitPassword(String password) async {}

  @override
  Future<void> logout() async {}

  @override
  Future<List<TelegramChatItem>> listChats() async => chats;

  @override
  Future<List<TelegramChatItem>> searchChats(String query) async => chats
      .where((c) => c.title.toLowerCase().contains(query.toLowerCase()))
      .toList();

  @override
  Future<TelegramMessagePage> loadHistory(
    int chatId, {
    int? beforeMessageId,
  }) async => TelegramMessagePage(items: historyByChat[chatId] ?? const []);

  @override
  Future<List<TelegramMessageItem>> searchMessages(
    String query, {
    int? chatId,
  }) async => const [];

  @override
  Future<TelegramMessageItem> sendText(int chatId, String text) async =>
      TelegramMessageItem(
        id: 999,
        chatId: chatId,
        sentAtMs: DateTime(2026, 12, 14, 10, 30).millisecondsSinceEpoch,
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
  final sampleChats = <TelegramChatItem>[
    const TelegramChatItem(
      id: 1,
      title: 'Saved Messages',
      kind: TelegramChatKind.saved,
      lastMessagePreview: 'Boarding pass, gate B12',
      lastMessageTimeLabel: '9:41 AM',
      pinned: true,
    ),
    const TelegramChatItem(
      id: 2,
      title: 'Ada Lovelace',
      kind: TelegramChatKind.user,
      lastMessagePreview: 'See you at the lab tomorrow',
      lastMessageTimeLabel: '9:38 AM',
      unreadCount: 3,
      pinned: true,
      online: true,
    ),
    const TelegramChatItem(
      id: 3,
      title: 'Compose Developers',
      kind: TelegramChatKind.group,
      subtitle: '1,248 members · 36 online',
      lastMessagePreview: 'Charles: The new punch cards arrived',
      lastMessageTimeLabel: '9:12 AM',
      unreadCount: 12,
      unreadMentionCount: 1,
    ),
    const TelegramChatItem(
      id: 4,
      title: 'Grace Hopper',
      kind: TelegramChatKind.user,
      lastMessagePreview: 'Found the moth in relay 70',
      lastMessageTimeLabel: '8:55 AM',
    ),
    const TelegramChatItem(
      id: 5,
      title: 'Material Design',
      kind: TelegramChatKind.channel,
      subtitle: '12,480 subscribers',
      lastMessagePreview: 'Issue 42: Material 3 Expressive',
      lastMessageTimeLabel: 'Mon',
      unreadCount: 1200,
      muted: true,
    ),
  ];

  final baseMs = DateTime(2026, 12, 14, 10, 12).millisecondsSinceEpoch;
  final groupMessages = <TelegramMessageItem>[
    TelegramMessageItem(
      id: 104,
      chatId: 3,
      sentAtMs: baseMs + 9 * 60 * 1000,
      outgoing: true,
      replyToId: 103,
      text: 'Thanks! Reading it now.',
    ),
    TelegramMessageItem(
      id: 103,
      chatId: 3,
      sentAtMs: baseMs + 8 * 60 * 1000,
      senderId: 202,
      senderName: 'Linus Torvalds',
      text:
          'Here is the write-up on the new lazy layouts:\nhttps://developer.android.com/compose',
    ),
    TelegramMessageItem(
      id: 102,
      chatId: 3,
      sentAtMs: baseMs + 1 * 60 * 1000,
      senderId: 201,
      senderName: 'Grace Hopper',
      replyToId: 101,
      text: '@ada can you add him to Phone reports?',
    ),
    TelegramMessageItem(
      id: 101,
      chatId: 3,
      sentAtMs: baseMs,
      senderId: 201,
      senderName: 'Grace Hopper',
      forwardedFromName: 'Material Design',
      text: 'The springs feel great on the FAB menu.',
    ),
  ];

  final directMessages = <TelegramMessageItem>[
    TelegramMessageItem(
      id: 203,
      chatId: 2,
      sentAtMs: baseMs + 5 * 60 * 1000,
      outgoing: true,
      text: 'See you at the lab tomorrow',
    ),
    TelegramMessageItem(
      id: 202,
      chatId: 2,
      sentAtMs: baseMs - 24 * 60 * 60 * 1000 + 60 * 1000,
      senderId: 2,
      senderName: 'Ada Lovelace',
      text: 'The engine computes Bernoulli numbers',
    ),
    TelegramMessageItem(
      id: 201,
      chatId: 2,
      sentAtMs: baseMs - 24 * 60 * 60 * 1000,
      senderId: 2,
      senderName: 'Ada Lovelace',
      text: 'Did you read my notes on the engine?',
    ),
  ];

  setUpAll(() async {
    final fontPath = Platform.environment['PTILO_TELEGRAM_SAMPLE_FONT'];
    if (fontPath != null && File(fontPath).existsSync()) {
      final bytes = await File(fontPath).readAsBytes();
      final loader = FontLoader('PingogramSample')
        ..addFont(Future.value(ByteData.sublistView(bytes)));
      await loader.load();
    }
    final iconFontPath = Platform.environment['FLUTTER_MATERIAL_ICONS_FONT'];
    if (iconFontPath != null && File(iconFontPath).existsSync()) {
      final bytes = await File(iconFontPath).readAsBytes();
      final loader = FontLoader('MaterialIcons')
        ..addFont(Future.value(ByteData.sublistView(bytes)));
      await loader.load();
    }
  });

  Future<void> capture(
    WidgetTester tester,
    GlobalKey key,
    String fileName,
  ) async {
    final outDir = Platform.environment['VENIRE_TELEGRAM_PARITY_OUT'];
    if (outDir == null || outDir.isEmpty) return;
    final boundary =
        key.currentContext!.findRenderObject()! as RenderRepaintBoundary;
    await tester.runAsync(() async {
      await Directory(outDir).create(recursive: true);
      final image = await boundary.toImage(pixelRatio: 2.0);
      final data = await image.toByteData(format: ui.ImageByteFormat.png);
      image.dispose();
      await File('$outDir/$fileName').writeAsBytes(data!.buffer.asUint8List());
    });
  }

  ThemeData buildTheme(Brightness brightness) {
    final hasFont = Platform.environment.containsKey('PTILO_TELEGRAM_SAMPLE_FONT');
    return ThemeData(
      useMaterial3: true,
      colorScheme: ColorScheme.fromSeed(
        seedColor: const Color(0xFF2563EB),
        brightness: brightness,
      ),
      fontFamily: hasFont ? 'PingogramSample' : null,
    );
  }

  testWidgets('captures Pingogram-parity screenshots for chats, group chat, and tablet', (
    tester,
  ) async {
    final client = _FakeTelegramClient(
      chats: sampleChats,
      historyByChat: {2: directMessages, 3: groupMessages},
    );
    final frameKey = GlobalKey();

    // 1. Phone Chats List (Light)
    tester.view.devicePixelRatio = 1.0;
    tester.view.physicalSize = const Size(412, 860);
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    await tester.pumpWidget(
      RepaintBoundary(
        key: frameKey,
        child: MaterialApp(
          debugShowCheckedModeBanner: false,
          theme: buildTheme(Brightness.light),
          home: Scaffold(body: VenireTelegramView(client: client)),
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Pinned'), findsOneWidget);
    expect(find.text('Ada Lovelace'), findsOneWidget);
    await capture(tester, frameKey, 'pingogram-chats-light.png');

    // 2. Phone Group Chat (Light)
    await tester.tap(find.text('Compose Developers'));
    await tester.pumpAndSettle();
    expect(find.text('The springs feel great on the FAB menu.'), findsOneWidget);
    expect(find.text('Thanks! Reading it now.'), findsOneWidget);
    await capture(tester, frameKey, 'pingogram-chat-light.png');

    // 3. Tablet List-Detail (Light)
    tester.view.physicalSize = const Size(1100, 900);
    await tester.pumpWidget(
      RepaintBoundary(
        key: frameKey,
        child: MaterialApp(
          debugShowCheckedModeBanner: false,
          theme: buildTheme(Brightness.light),
          home: Scaffold(body: VenireTelegramView(client: client)),
        ),
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.text('Ada Lovelace'));
    await tester.pumpAndSettle();
    expect(find.text('Did you read my notes on the engine?'), findsOneWidget);
    await capture(tester, frameKey, 'pingogram-tablet-light.png');

    // 4. Phone Chats List (Dark)
    tester.view.physicalSize = const Size(412, 860);
    await tester.pumpWidget(
      RepaintBoundary(
        key: frameKey,
        child: MaterialApp(
          debugShowCheckedModeBanner: false,
          theme: buildTheme(Brightness.dark),
          home: Scaffold(
            body: VenireTelegramView(
              key: const ValueKey('dark-chats'),
              client: client,
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    await capture(tester, frameKey, 'pingogram-chats-dark.png');
  });
}
