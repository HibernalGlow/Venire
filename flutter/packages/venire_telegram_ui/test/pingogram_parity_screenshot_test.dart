import 'dart:io';
import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_telegram_ui/venire_telegram_ui.dart';

class _PingogramFixtureClient implements TelegramUiClient {
  _PingogramFixtureClient({
    required this.chats,
    required this.histories,
    this.globalMessages = const [],
  });

  final List<TelegramChatItem> chats;
  final Map<int, List<TelegramMessageItem>> histories;
  final List<TelegramMessageItem> globalMessages;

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
              (c.lastMessagePreview?.toLowerCase().contains(q) ?? false) ||
              (c.subtitle?.toLowerCase().contains(q) ?? false),
        )
        .toList();
  }

  @override
  Future<List<TelegramMessageItem>> searchMessages(
    String query, {
    int? chatId,
  }) async {
    final q = query.toLowerCase();
    final pool = chatId != null
        ? (histories[chatId] ?? const <TelegramMessageItem>[])
        : globalMessages;
    return pool.where((m) => m.text.toLowerCase().contains(q)).toList();
  }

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
        id: 9999,
        chatId: chatId,
        sentAtMs: DateTime.utc(2026, 4, 15, 10, 45).millisecondsSinceEpoch,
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

Future<void> _loadRealFonts() async {
  Future<void> tryLoadFont(String family, List<String> candidates) async {
    for (final path in candidates) {
      final f = File(path);
      if (f.existsSync()) {
        final loader = FontLoader(family);
        final bytes = f.readAsBytesSync();
        loader.addFont(Future.value(ByteData.sublistView(bytes)));
        await loader.load();
        return;
      }
    }
  }

  await tryLoadFont('MaterialIcons', [
    '/opt/homebrew/share/flutter/bin/cache/artifacts/material_fonts/MaterialIcons-Regular.otf',
    '/tmp/flutter_sdk/bin/cache/artifacts/material_fonts/MaterialIcons-Regular.otf',
  ]);
  await tryLoadFont('GoogleSansFlex', [
    '/Users/glow/Base/Code/Freya/Venire/ref/pingogram-android/core/ui/src/main/res/font/google_sans_flex.ttf',
    '/opt/homebrew/share/flutter/bin/cache/artifacts/material_fonts/Roboto-Regular.ttf',
  ]);
}

List<TelegramChatItem> _sampleChats() => const [
  TelegramChatItem(
    id: 1,
    title: 'Saved Messages',
    kind: TelegramChatKind.saved,
    lastMessagePreview: 'M3 Expressive token checklist & color ramps',
    lastMessageTimeLabel: '09:42',
    pinned: true,
    lastMessageOutgoing: true,
    lastMessageRead: true,
  ),
  TelegramChatItem(
    id: 2,
    title: 'Compose Developers',
    kind: TelegramChatKind.group,
    subtitle: '1,248 members · 36 online',
    lastMessagePreview: 'Grace: Shipping the new floating tab bar today',
    lastMessageTimeLabel: '10:38',
    unreadCount: 3,
    unreadMentionCount: 2,
    pinned: true,
    typing: true,
    typingLabel: 'Grace is typing...',
    pinnedMessagePreview:
        'Design review Friday 10:00 — bring M3E motion prototypes',
    pinnedMessageCount: 2,
    memberCount: 1248,
    onlineCount: 36,
  ),
  TelegramChatItem(
    id: 3,
    title: 'Android Design',
    kind: TelegramChatKind.channel,
    subtitle: '84.2K subscribers',
    lastMessagePreview: 'New M3 Expressive motion specs are live',
    lastMessageTimeLabel: '10:15',
    unreadCount: 5,
    pinned: true,
    verified: true,
    lastMessageMediaKind: TelegramPreviewMediaKind.photo,
  ),
  TelegramChatItem(
    id: 4,
    title: 'Maya Chen',
    kind: TelegramChatKind.user,
    username: 'mayachen',
    subtitle: 'online',
    lastMessagePreview: 'Can we check the bubble corner radii?',
    lastMessageTimeLabel: '09:58',
    online: true,
    draftText: 'Let us ship the pill tabs tonight!',
  ),
  TelegramChatItem(
    id: 5,
    title: 'Pingogram Releases',
    kind: TelegramChatKind.channel,
    subtitle: '42.8K subscribers',
    lastMessagePreview: 'pingogram-2.4.0-universal.apk',
    lastMessageTimeLabel: '09:12',
    unreadCount: 4,
    verified: true,
    lastMessageMediaKind: TelegramPreviewMediaKind.file,
  ),
  TelegramChatItem(
    id: 6,
    title: 'Liam Patel',
    kind: TelegramChatKind.user,
    username: 'liamp',
    subtitle: 'online',
    lastMessagePreview: 'Looks super crisp on tablet split view too!',
    lastMessageTimeLabel: 'Yesterday',
    online: true,
    lastMessageOutgoing: true,
    lastMessageRead: true,
  ),
  TelegramChatItem(
    id: 7,
    title: 'Security Vault',
    kind: TelegramChatKind.user,
    subtitle: 'Secret chat',
    lastMessagePreview: 'Verified end-to-end key fingerprint',
    lastMessageTimeLabel: 'Yesterday',
    secret: true,
    muted: true,
  ),
  TelegramChatItem(
    id: 8,
    title: 'Airdrop Alerts',
    kind: TelegramChatKind.channel,
    lastMessagePreview: 'Claim free tokens now',
    lastMessageTimeLabel: 'Mon',
    scam: true,
    muted: true,
  ),
];

Map<int, List<TelegramMessageItem>> _sampleHistories() {
  final base = DateTime.utc(2026, 4, 15, 10, 0).millisecondsSinceEpoch;
  return {
    2: [
      TelegramMessageItem(
        id: 205,
        chatId: 2,
        sentAtMs: base + 38 * 60000,
        senderId: 42,
        senderName: 'Grace Hopper',
        senderRole: 'Admin',
        text:
            '@alex check out the updated motion spring curves at https://m3.material.io/styles/motion #m3e',
        replyToId: 204,
        mentionsMe: true,
        linkPreview: const TelegramLinkPreview(
          siteName: 'Material Design 3',
          title: 'Expressive Motion & Spring Physics',
          description:
              'Spatial and effects spring tokens for fluid, playful transitions.',
          url: 'https://m3.material.io/styles/motion',
        ),
        reactions: const [
          TelegramMessageReaction(emoji: '🔥', count: 5, chosen: true),
          TelegramMessageReaction(emoji: '❤️', count: 2),
        ],
      ),
      TelegramMessageItem(
        id: 204,
        chatId: 2,
        sentAtMs: base + 31 * 60000,
        outgoing: true,
        text:
            'Just pushed the harmonized 8-hue sender bubbles and floating pill folder bar. Testing light & dark contrast now.',
        read: true,
        reactions: const [
          TelegramMessageReaction(emoji: '👍', count: 4, chosen: true),
        ],
      ),
      TelegramMessageItem(
        id: 203,
        chatId: 2,
        sentAtMs: base + 24 * 60000,
        senderId: 17,
        senderName: 'Elena Rostova',
        text:
            'The rounded 28dp ContentSheet over surfaceContainer makes the header breathe so much better.',
      ),
      TelegramMessageItem(
        id: 202,
        chatId: 2,
        sentAtMs: base + 22 * 60000,
        senderId: 17,
        senderName: 'Elena Rostova',
        text: 'Also love that online counts highlight in harmonized green.',
      ),
      TelegramMessageItem(
        id: 201,
        chatId: 2,
        sentAtMs: base + 10 * 60000,
        senderId: 42,
        senderName: 'Grace Hopper',
        senderRole: 'Admin',
        pinned: true,
        text: 'Design review Friday 10:00 — bring M3E motion prototypes',
      ),
    ],
    5: [
      TelegramMessageItem(
        id: 503,
        chatId: 5,
        sentAtMs: base + 12 * 60000,
        senderName: 'Pingogram Releases',
        views: 12480,
        document: const TelegramDocumentAttachment(
          fileName: 'pingogram-2.4.0-universal.apk',
          sizeLabel: '18.4 MB',
          mimeType: 'APK',
        ),
        text:
            'Pingogram 2.4 Beta is out! Includes Expressive motion springs, scalloped download actions, and tablet split-pane polish. #release',
        reactions: const [
          TelegramMessageReaction(emoji: '🔥', count: 148, chosen: true),
          TelegramMessageReaction(emoji: '🎉', count: 64),
          TelegramMessageReaction(emoji: '❤️', count: 39),
        ],
      ),
      TelegramMessageItem(
        id: 502,
        chatId: 5,
        sentAtMs: base + 5 * 60000,
        senderName: 'Pingogram Releases',
        views: 18900,
        unreadDividerCount: 4,
        text:
            'Full changelog and Material 3 Expressive design tokens are published at https://github.com/kyra-labs/pingogram-android',
        linkPreview: const TelegramLinkPreview(
          siteName: 'GitHub',
          title: 'kyra-labs/pingogram-android',
          description: 'Material 3 Expressive Telegram client for Android.',
          url: 'https://github.com/kyra-labs/pingogram-android',
        ),
        reactions: const [
          TelegramMessageReaction(emoji: '👏', count: 92),
        ],
      ),
    ],
  };
}

List<TelegramMessageItem> _sampleSearchMessages() {
  final base = DateTime.utc(2026, 4, 15, 10, 0).millisecondsSinceEpoch;
  return [
    TelegramMessageItem(
      id: 901,
      chatId: 2,
      sentAtMs: base + 38 * 60000,
      senderName: 'Grace Hopper',
      text: 'Check out the updated motion spring curves for floating tabs.',
    ),
    TelegramMessageItem(
      id: 902,
      chatId: 3,
      sentAtMs: base + 15 * 60000,
      senderName: 'Android Design',
      text: 'New M3 Expressive motion specs are live in the token catalog.',
    ),
    TelegramMessageItem(
      id: 903,
      chatId: 5,
      sentAtMs: base + 12 * 60000,
      senderName: 'Pingogram Releases',
      text: 'Includes Expressive motion springs and tablet split-pane polish.',
    ),
  ];
}

Future<void> _captureScreen(
  WidgetTester tester, {
  required String fileName,
  required Size logicalSize,
  required Brightness brightness,
  required Widget child,
}) async {
  tester.view.physicalSize = logicalSize * 2.0;
  tester.view.devicePixelRatio = 2.0;
  addTearDown(tester.view.reset);

  final scheme = ColorScheme.fromSeed(
    seedColor: const Color(0xFF35618E),
    brightness: brightness,
  );
  final boundaryKey = GlobalKey();

  await tester.pumpWidget(
    MaterialApp(
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        colorScheme: scheme,
        fontFamily: 'GoogleSansFlex',
        fontFamilyFallback: const ['Apple Color Emoji', 'Noto Color Emoji'],
      ),
      home: RepaintBoundary(
        key: boundaryKey,
        child: Scaffold(
          backgroundColor: scheme.surfaceContainer,
          body: SafeArea(child: child),
        ),
      ),
    ),
  );
  await tester.pumpAndSettle();

  final outDir = Platform.environment['VENIRE_TELEGRAM_PARITY_OUT'];
  if (outDir == null || outDir.isEmpty) return;

  final boundary =
      boundaryKey.currentContext!.findRenderObject()! as RenderRepaintBoundary;
  final image = await tester.runAsync(() => boundary.toImage(pixelRatio: 2.0));
  final byteData = await tester.runAsync(
    () => image!.toByteData(format: ui.ImageByteFormat.png),
  );
  final dir = Directory(outDir);
  if (!dir.existsSync()) dir.createSync(recursive: true);
  final outFile = File('${dir.path}/$fileName');
  outFile.writeAsBytesSync(byteData!.buffer.asUint8List());
}

void main() {
  setUpAll(() async {
    await _loadRealFonts();
  });

  testWidgets('Pingogram parity: chats light & dark', (tester) async {
    final client = _PingogramFixtureClient(
      chats: _sampleChats(),
      histories: _sampleHistories(),
      globalMessages: _sampleSearchMessages(),
    );

    await _captureScreen(
      tester,
      fileName: 'pingogram-chats-light.png',
      logicalSize: const Size(412, 915),
      brightness: Brightness.light,
      child: VenireTelegramView(client: client),
    );
    expect(find.text('Compose Developers'), findsOneWidget);
    expect(find.text('All chats'), findsOneWidget);

    await _captureScreen(
      tester,
      fileName: 'pingogram-chats-dark.png',
      logicalSize: const Size(412, 915),
      brightness: Brightness.dark,
      child: VenireTelegramView(client: client),
    );
    expect(find.text('Android Design'), findsOneWidget);
  });

  testWidgets('Pingogram parity: group chat light', (tester) async {
    final client = _PingogramFixtureClient(
      chats: _sampleChats(),
      histories: _sampleHistories(),
      globalMessages: _sampleSearchMessages(),
    );

    await _captureScreen(
      tester,
      fileName: 'pingogram-chat-light.png',
      logicalSize: const Size(412, 915),
      brightness: Brightness.light,
      child: VenireTelegramView(
        client: client,
        initialSelectedChatId: 2,
      ),
    );
    expect(find.text('Compose Developers'), findsOneWidget);
    expect(find.text('Admin'), findsWidgets);
    expect(find.text('Grace is typing...'), findsOneWidget);
  });

  testWidgets('Pingogram parity: channel light', (tester) async {
    final client = _PingogramFixtureClient(
      chats: _sampleChats(),
      histories: _sampleHistories(),
      globalMessages: _sampleSearchMessages(),
    );

    await _captureScreen(
      tester,
      fileName: 'pingogram-channel-light.png',
      logicalSize: const Size(412, 915),
      brightness: Brightness.light,
      child: VenireTelegramView(
        client: client,
        initialSelectedChatId: 5,
      ),
    );
    expect(find.text('Pingogram Releases'), findsOneWidget);
    expect(find.text('pingogram-2.4.0-universal.apk'), findsOneWidget);
    expect(find.text('4 unread posts'), findsOneWidget);
  });

  testWidgets('Pingogram parity: search light', (tester) async {
    final client = _PingogramFixtureClient(
      chats: _sampleChats(),
      histories: _sampleHistories(),
      globalMessages: _sampleSearchMessages(),
    );

    await _captureScreen(
      tester,
      fileName: 'pingogram-search-light.png',
      logicalSize: const Size(412, 915),
      brightness: Brightness.light,
      child: VenireTelegramView(
        client: client,
        initialSearchOpen: true,
        initialSearchQuery: 'motion',
      ),
    );
    expect(find.text('Messages'), findsWidgets);
  });

  testWidgets('Pingogram parity: tablet split-pane light', (tester) async {
    final client = _PingogramFixtureClient(
      chats: _sampleChats(),
      histories: _sampleHistories(),
      globalMessages: _sampleSearchMessages(),
    );

    await _captureScreen(
      tester,
      fileName: 'pingogram-tablet-light.png',
      logicalSize: const Size(1024, 768),
      brightness: Brightness.light,
      child: VenireTelegramView(
        client: client,
        initialSelectedChatId: 2,
      ),
    );
    expect(find.text('Compose Developers'), findsWidgets);
    expect(find.text('All chats'), findsOneWidget);
  });
}
