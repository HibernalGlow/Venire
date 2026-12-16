import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_telegram_ui/venire_telegram_ui.dart';

void main() {
  const saveBubbleKey = ValueKey('telegram-save-search-bubble');

  testWidgets('global message search saves the query without a chat scope', (
    tester,
  ) async {
    final search = TextEditingController(text: 'release notes');
    addTearDown(search.dispose);
    String? savedQuery;
    TelegramChatItem? savedChat;

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: TelegramChatListPane(
            chats: const [],
            messageResults: const [],
            messagesMode: true,
            activeFilter: TelegramChatFilter.all,
            selectedChatId: null,
            searchController: search,
            searchQuery: search.text,
            busy: false,
            sending: false,
            error: null,
            showModeSwitcher: false,
            onSelectMode: (_) {},
            onSelectFilter: (_) {},
            onSubmitSearch: () {},
            onRefresh: () {},
            onSelectChat: (_) {},
            onOpenMessageWork: (_, _) {},
            onSaveSearchAsBubble: (query, chat) {
              savedQuery = query;
              savedChat = chat;
            },
            initialSearchOpen: true,
          ),
        ),
      ),
    );

    await tester.tap(find.byKey(saveBubbleKey));

    expect(savedQuery, 'release notes');
    expect(savedChat, isNull);
  });

  testWidgets('channel search saves the query with its channel identity', (
    tester,
  ) async {
    final search = TextEditingController(text: 'weekly build');
    final draft = TextEditingController();
    final scroll = ScrollController();
    addTearDown(search.dispose);
    addTearDown(draft.dispose);
    addTearDown(scroll.dispose);
    const channel = TelegramChatItem(
      id: -10042,
      title: 'Release channel',
      kind: TelegramChatKind.channel,
    );
    String? savedQuery;
    TelegramChatItem? savedChat;

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: TelegramConversationPane(
            chat: channel,
            messages: const [],
            wide: false,
            searching: true,
            searchController: search,
            draftController: draft,
            scrollController: scroll,
            busy: false,
            sending: false,
            hasOlder: false,
            error: null,
            sendError: null,
            query: search.text,
            onToggleSearch: () {},
            onSubmitSearch: () {},
            onRefresh: () {},
            onLoadOlder: () {},
            onSend: () {},
            onDraftChanged: (_) {},
            onOpenWork: (_, _) {},
            onSaveSearchAsBubble: (query, chat) {
              savedQuery = query;
              savedChat = chat;
            },
          ),
        ),
      ),
    );

    await tester.tap(find.byKey(saveBubbleKey));

    expect(savedQuery, 'weekly build');
    expect(savedChat?.id, -10042);
    expect(savedChat?.title, 'Release channel');
  });

  testWidgets('forum search exposes and saves the scoped query', (
    tester,
  ) async {
    tester.view.devicePixelRatio = 1;
    tester.view.physicalSize = const Size(550, 770);
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final search = TextEditingController(text: 'cosplay');
    final draft = TextEditingController();
    final scroll = ScrollController();
    addTearDown(search.dispose);
    addTearDown(draft.dispose);
    addTearDown(scroll.dispose);
    const forum = TelegramChatItem(
      id: -10071,
      title: 'Cosplay forum',
      kind: TelegramChatKind.forum,
    );
    String? savedQuery;
    TelegramChatItem? savedChat;

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: TelegramConversationPane(
            chat: forum,
            messages: const [],
            wide: false,
            searching: true,
            searchController: search,
            draftController: draft,
            scrollController: scroll,
            busy: false,
            sending: false,
            hasOlder: false,
            error: null,
            sendError: null,
            query: search.text,
            onToggleSearch: () {},
            onSubmitSearch: () {},
            onRefresh: () {},
            onLoadOlder: () {},
            onSend: () {},
            onDraftChanged: (_) {},
            onOpenWork: (_, _) {},
            onSaveSearchAsBubble: (query, chat) {
              savedQuery = query;
              savedChat = chat;
            },
          ),
        ),
      ),
    );

    expect(find.byKey(saveBubbleKey), findsOneWidget);
    await tester.tap(find.byKey(saveBubbleKey));

    expect(savedQuery, 'cosplay');
    expect(savedChat?.id, -10071);
    expect(savedChat?.kind, TelegramChatKind.forum);
  });

  testWidgets('wide group search shows labeled save-as-bubble button', (
    tester,
  ) async {
    final search = TextEditingController(text: 'kisaki');
    final draft = TextEditingController();
    final scroll = ScrollController();
    addTearDown(search.dispose);
    addTearDown(draft.dispose);
    addTearDown(scroll.dispose);
    const group = TelegramChatItem(
      id: -10088,
      title: 'Discussion group',
      kind: TelegramChatKind.group,
    );
    String? savedQuery;
    TelegramChatItem? savedChat;

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: TelegramConversationPane(
            chat: group,
            messages: const [],
            wide: true,
            searching: true,
            searchController: search,
            draftController: draft,
            scrollController: scroll,
            busy: false,
            sending: false,
            hasOlder: false,
            error: null,
            sendError: null,
            query: search.text,
            onToggleSearch: () {},
            onSubmitSearch: () {},
            onRefresh: () {},
            onLoadOlder: () {},
            onSend: () {},
            onDraftChanged: (_) {},
            onOpenWork: (_, _) {},
            onSaveSearchAsBubble: (query, chat) {
              savedQuery = query;
              savedChat = chat;
            },
          ),
        ),
      ),
    );

    expect(find.byKey(saveBubbleKey), findsOneWidget);
    expect(find.text('Save search as bubble'), findsOneWidget);
    await tester.tap(find.byKey(saveBubbleKey));

    expect(savedQuery, 'kisaki');
    expect(savedChat?.id, -10088);
    expect(savedChat?.kind, TelegramChatKind.group);
  });
}
