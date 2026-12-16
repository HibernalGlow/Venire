import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import '../telegram_link_utils.dart';
import '../telegram_ui_client.dart';
import '../telegram_ui_models.dart';
import '../telegram_ui_strings.dart';
import 'telegram_auth_pane.dart';
import 'telegram_chat_list_pane.dart';
import 'telegram_conversation_pane.dart';

/// Standalone, backend-agnostic Pingogram-replicated Telegram UI widget.
///
/// Hosts can drop this directly into a standalone Flutter Telegram app or
/// embed it inside a multi-site workspace (such as Ptilo) while supplying
/// optional [mediaBuilder] and [onOpenWork] hooks for shared side-detail work
/// presentation.
class VenireTelegramView extends StatefulWidget {
  const VenireTelegramView({
    super.key,
    required this.client,
    this.siteTitle,
    this.showModeSwitcher = true,
    this.messagesMode,
    this.onMessagesModeChanged,
    this.mediaBuilder,
    this.onOpenWork,
    this.onSaveSearchAsBubble,
    this.onOpenLink,
    this.onSessionCleared,
    this.initialSearchOpen = false,
    this.initialSearchQuery,
    this.initialSelectedChatId,
    this.strings,
  });

  final TelegramUiClient client;
  final Widget? siteTitle;
  final bool showModeSwitcher;
  final bool? messagesMode;
  final ValueChanged<bool>? onMessagesModeChanged;
  final TelegramMessageMediaBuilder? mediaBuilder;
  final void Function(
    TelegramMessageItem item,
    ValueChanged<String> onSearchTag,
  )?
  onOpenWork;
  final TelegramSaveSearchAsBubble? onSaveSearchAsBubble;
  final ValueChanged<String>? onOpenLink;
  final VoidCallback? onSessionCleared;
  final bool initialSearchOpen;
  final String? initialSearchQuery;
  final int? initialSelectedChatId;
  final TelegramUiStrings? strings;

  @override
  State<VenireTelegramView> createState() => _VenireTelegramViewState();
}

class _VenireTelegramViewState extends State<VenireTelegramView> {
  final _phoneCtrl = TextEditingController();
  final _codeCtrl = TextEditingController();
  final _passwordCtrl = TextEditingController();
  final _listSearchCtrl = TextEditingController();
  final _threadSearchCtrl = TextEditingController();
  final _draftCtrl = TextEditingController();
  final _threadScrollCtrl = ScrollController();
  final _drafts = <int, String>{};

  TelegramAuthStage _authStage = TelegramAuthStage.checking;
  bool _authBusy = false;
  String? _authError;

  bool _internalMessagesMode = false;
  TelegramChatFilter _chatFilter = TelegramChatFilter.all;
  List<TelegramChatItem> _chats = const [];
  List<TelegramMessageItem> _globalMessages = const [];
  bool _listBusy = false;
  String? _listError;
  String _listQuery = '';
  int _listReq = 0;

  TelegramChatItem? _selectedChat;
  List<TelegramMessageItem> _threadMessages = const [];
  int? _nextBeforeId;
  bool _threadBusy = false;
  bool _threadSearching = false;
  bool _sending = false;
  String? _threadError;
  String? _sendError;
  String _threadQuery = '';
  int _threadReq = 0;
  TelegramConversationViewMode _viewMode = TelegramConversationViewMode.chat;
  double? _listPaneWidth;
  bool _hoveringDivider = false;
  bool _draggingDivider = false;

  bool get _messagesMode => widget.messagesMode ?? _internalMessagesMode;

  @override
  void initState() {
    super.initState();
    if (widget.initialSearchQuery != null &&
        widget.initialSearchQuery!.isNotEmpty) {
      _listSearchCtrl.text = widget.initialSearchQuery!;
    }
    _checkAuth();
  }

  @override
  void didUpdateWidget(covariant VenireTelegramView oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.messagesMode != widget.messagesMode &&
        _authStage == TelegramAuthStage.authenticated) {
      _selectedChat = null;
      widget.onSessionCleared?.call();
      _loadList();
    }
  }

  @override
  void dispose() {
    _phoneCtrl.dispose();
    _codeCtrl.dispose();
    _passwordCtrl.dispose();
    _listSearchCtrl.dispose();
    _threadSearchCtrl.dispose();
    _draftCtrl.dispose();
    _threadScrollCtrl.dispose();
    super.dispose();
  }

  Future<void> _checkAuth() async {
    setState(() {
      _authStage = TelegramAuthStage.checking;
      _authError = null;
    });
    try {
      final ok = await widget.client.checkAuthenticated();
      if (!mounted) return;
      if (ok) {
        setState(() => _authStage = TelegramAuthStage.authenticated);
        await _loadList();
      } else {
        setState(() => _authStage = TelegramAuthStage.signedOut);
      }
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _authStage = TelegramAuthStage.signedOut;
        _authError = _errorCode(e);
      });
    }
  }

  Future<void> _requestCode() async {
    final phone = _phoneCtrl.text.trim();
    if (phone.isEmpty || _authBusy) return;
    setState(() {
      _authBusy = true;
      _authError = null;
    });
    try {
      await widget.client.requestCode(phone);
      if (!mounted) return;
      setState(() => _authStage = TelegramAuthStage.codeRequired);
    } catch (e) {
      if (!mounted) return;
      setState(() => _authError = _errorCode(e));
    } finally {
      if (mounted) setState(() => _authBusy = false);
    }
  }

  Future<void> _submitCode() async {
    final code = _codeCtrl.text.trim();
    if (code.isEmpty || _authBusy) return;
    setState(() {
      _authBusy = true;
      _authError = null;
    });
    try {
      final needsPassword = await widget.client.submitCode(code);
      if (!mounted) return;
      if (needsPassword) {
        setState(() => _authStage = TelegramAuthStage.passwordRequired);
      } else {
        setState(() => _authStage = TelegramAuthStage.authenticated);
        await _loadList();
      }
    } catch (e) {
      if (!mounted) return;
      setState(() => _authError = _errorCode(e));
    } finally {
      if (mounted) setState(() => _authBusy = false);
    }
  }

  Future<void> _submitPassword() async {
    final pwd = _passwordCtrl.text;
    if (pwd.isEmpty || _authBusy) return;
    setState(() {
      _authBusy = true;
      _authError = null;
    });
    try {
      await widget.client.submitPassword(pwd);
      if (!mounted) return;
      setState(() => _authStage = TelegramAuthStage.authenticated);
      await _loadList();
    } catch (e) {
      if (!mounted) return;
      setState(() => _authError = _errorCode(e));
    } finally {
      if (mounted) setState(() => _authBusy = false);
    }
  }

  Future<void> _logout() async {
    final s = widget.strings ?? TelegramUiStrings.of(context);
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(s.logoutConfirmTitle),
        content: Text(s.logoutConfirmBody),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: Text(s.cancel),
          ),
          FilledButton(
            onPressed: () => Navigator.of(ctx).pop(true),
            child: Text(s.logout),
          ),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;
    try {
      await widget.client.logout();
    } catch (_) {
      // Clear local session state even if remote logout fails.
    }
    if (!mounted) return;
    _handleAuthExpired();
  }

  void _handleAuthExpired() {
    widget.onSessionCleared?.call();
    setState(() {
      _authStage = TelegramAuthStage.signedOut;
      _selectedChat = null;
      _chats = const [];
      _globalMessages = const [];
      _threadMessages = const [];
      _drafts.clear();
    });
  }

  Future<void> _loadList() async {
    final req = ++_listReq;
    final query = _listSearchCtrl.text.trim();
    setState(() {
      _listBusy = !_messagesMode || query.isNotEmpty;
      _listQuery = query;
      _listError = null;
      if (_messagesMode) {
        _globalMessages = const [];
      } else {
        _chats = const [];
      }
    });
    if (!_listBusy) return;
    try {
      if (_messagesMode) {
        final items = await widget.client.searchMessages(query);
        if (!mounted || req != _listReq) return;
        setState(() => _globalMessages = items);
      } else {
        final items = query.isEmpty
            ? await widget.client.listChats()
            : await widget.client.searchChats(query);
        final msgItems = query.isNotEmpty
            ? await widget.client.searchMessages(query)
            : const <TelegramMessageItem>[];
        if (!mounted || req != _listReq) return;
        setState(() {
          _chats = items;
          if (query.isNotEmpty) _globalMessages = msgItems;
        });
        if (_selectedChat == null && widget.initialSelectedChatId != null) {
          for (final c in items) {
            if (c.id == widget.initialSelectedChatId) {
              _selectChat(c);
              break;
            }
          }
        }
      }
    } catch (e) {
      if (!mounted || req != _listReq) return;
      final code = _errorCode(e);
      if (code == 'AUTHENTICATION_REQUIRED') {
        _handleAuthExpired();
      } else {
        setState(() => _listError = code);
      }
    } finally {
      if (mounted && req == _listReq) setState(() => _listBusy = false);
    }
  }

  void _selectMode(bool messages) {
    if (_sending) return;
    widget.onSessionCleared?.call();
    if (widget.onMessagesModeChanged != null) {
      widget.onMessagesModeChanged!(messages);
    } else {
      setState(() {
        _internalMessagesMode = messages;
        _selectedChat = null;
      });
      _loadList();
    }
  }

  void _selectChat(TelegramChatItem chat) {
    FocusScope.of(context).unfocus();
    final changed = _selectedChat?.id != chat.id;
    if (changed) widget.onSessionCleared?.call();
    setState(() {
      _selectedChat = chat;
      _threadSearching = false;
      _threadSearchCtrl.clear();
      _threadQuery = '';
      _sendError = null;
      _draftCtrl.text = _drafts[chat.id] ?? '';
    });
    _loadThread();
  }

  Future<void> _loadThread({bool older = false}) async {
    final chat = _selectedChat;
    if (chat == null) return;
    if (_sending || (older && (_threadBusy || _nextBeforeId == null))) return;
    final req = ++_threadReq;
    final query = _threadSearchCtrl.text.trim();
    setState(() {
      _threadBusy = true;
      _threadError = null;
      if (!older) {
        _threadMessages = const [];
        _nextBeforeId = null;
        _threadQuery = query;
      }
    });
    try {
      if (query.isEmpty) {
        final page = await widget.client.loadHistory(
          chat.id,
          beforeMessageId: older ? _nextBeforeId : null,
        );
        if (!mounted || req != _threadReq) return;
        final existing = older
            ? _threadMessages
            : const <TelegramMessageItem>[];
        final seen = {for (final m in existing) m.id};
        final merged = [
          ...existing,
          ...page.items.where((m) => m.chatId == chat.id && seen.add(m.id)),
        ];
        setState(() {
          _threadMessages = merged;
          _nextBeforeId = page.nextBeforeMessageId == _nextBeforeId
              ? null
              : page.nextBeforeMessageId;
        });
      } else {
        final found = await widget.client.searchMessages(
          query,
          chatId: chat.id,
        );
        if (!mounted || req != _threadReq) return;
        setState(() {
          _threadMessages = found.where((m) => m.chatId == chat.id).toList();
          _nextBeforeId = null;
        });
      }
    } catch (e) {
      if (!mounted || req != _threadReq) return;
      final code = _errorCode(e);
      if (code == 'AUTHENTICATION_REQUIRED') {
        _handleAuthExpired();
      } else {
        setState(() => _threadError = code);
      }
    } finally {
      if (mounted && req == _threadReq) setState(() => _threadBusy = false);
    }
  }

  Future<void> _sendText() async {
    final chat = _selectedChat;
    final text = _draftCtrl.text;
    if (chat == null ||
        _sending ||
        _threadBusy ||
        _threadSearching ||
        text.trim().isEmpty) {
      return;
    }
    setState(() {
      _sending = true;
      _sendError = null;
    });
    try {
      final created = await widget.client.sendText(chat.id, text);
      if (!mounted) return;
      _draftCtrl.clear();
      _drafts.remove(chat.id);
      setState(() {
        _threadMessages = [
          created,
          ..._threadMessages.where((m) => m.id != created.id),
        ];
      });
      if (_threadScrollCtrl.hasClients) _threadScrollCtrl.jumpTo(0);
    } catch (e) {
      if (!mounted) return;
      final code = _errorCode(e);
      if (code == 'AUTHENTICATION_REQUIRED') {
        _handleAuthExpired();
      } else {
        setState(() => _sendError = code);
      }
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  Future<void> _handleOpenLink(String rawUrl) async {
    final target = TelegramLinkParser.parse(rawUrl);
    if (target.isTelegramInternal) {
      TelegramChatItem? matched;
      if (target.telegramChatId != null) {
        for (final c in _chats) {
          if (c.id == target.telegramChatId) {
            matched = c;
            break;
          }
        }
      }
      final username = target.telegramUsername;
      if (matched == null && username != null) {
        final lower = username.toLowerCase();
        for (final c in _chats) {
          if (c.username?.toLowerCase() == lower) {
            matched = c;
            break;
          }
        }
        if (matched == null) {
          try {
            final found = await widget.client.searchChats(username);
            if (!mounted) return;
            for (final c in found) {
              if (c.username?.toLowerCase() == lower) {
                matched = c;
                break;
              }
            }
          } catch (_) {
            // Fall through to external link handler.
          }
        }
      }
      if (matched != null && mounted) {
        _selectChat(matched);
        return;
      }
    }
    final url = target.externalUrl ?? rawUrl;
    if (url.isNotEmpty) {
      widget.onOpenLink?.call(url);
    }
  }

  String _errorCode(Object e) =>
      e is TelegramUiException ? e.code : e.toString();

  @override
  Widget build(BuildContext context) {
    final s = widget.strings ?? TelegramUiStrings.of(context);
    final scheme = Theme.of(context).colorScheme;

    if (_authStage != TelegramAuthStage.authenticated) {
      return ColoredBox(
        color: scheme.surfaceContainer,
        child: TelegramAuthPane(
          stage: _authStage,
          phoneController: _phoneCtrl,
          codeController: _codeCtrl,
          passwordController: _passwordCtrl,
          busy: _authBusy,
          error: _authError,
          onRequestCode: _requestCode,
          onSubmitCode: _submitCode,
          onSubmitPassword: _submitPassword,
          onBackToPhone: () => setState(() {
            _authStage = TelegramAuthStage.signedOut;
            _authError = null;
          }),
          strings: s,
        ),
      );
    }

    return LayoutBuilder(
      builder: (context, constraints) {
        final wide = constraints.maxWidth >= 760;
        final chat = _selectedChat;
        final detailOnly = !wide && chat != null;

        final listPane = TelegramChatListPane(
          chats: _chats,
          messageResults: _globalMessages,
          messagesMode: _messagesMode,
          activeFilter: _chatFilter,
          selectedChatId: chat?.id,
          searchController: _listSearchCtrl,
          searchQuery: _listQuery,
          busy: _listBusy,
          sending: _sending,
          error: _listError,
          showModeSwitcher: widget.showModeSwitcher,
          onSelectMode: _selectMode,
          onSelectFilter: (f) => setState(() => _chatFilter = f),
          onSubmitSearch: _loadList,
          onRefresh: _loadList,
          onSelectChat: _selectChat,
          onOpenMessageWork: (item, onSearchTag) =>
              widget.onOpenWork?.call(item, onSearchTag),
          onSaveSearchAsBubble: widget.onSaveSearchAsBubble,
          initialSearchOpen: widget.initialSearchOpen,
          siteTitle: widget.siteTitle,
          onLogout: _logout,
          strings: s,
        );

        final threadPane = chat == null
            ? ColoredBox(
                color: scheme.surfaceContainer,
                child: VenireContentSheet(
                  margin: const EdgeInsets.only(top: 56, right: 8, bottom: 8),
                  bottomRadius: 28,
                  child: Center(
                    child: Text(
                      s.chooseChat,
                      style: Theme.of(context).textTheme.bodyLarge
                          ?.copyWith(color: scheme.onSurfaceVariant),
                    ),
                  ),
                ),
              )
            : TelegramConversationPane(
                key: ValueKey(chat.id),
                chat: chat,
                messages: _threadMessages,
                wide: wide,
                searching: _threadSearching,
                searchController: _threadSearchCtrl,
                draftController: _draftCtrl,
                scrollController: _threadScrollCtrl,
                busy: _threadBusy,
                sending: _sending,
                hasOlder: _nextBeforeId != null,
                error: _threadError,
                sendError: _sendError,
                query: _threadQuery,
                viewMode: _viewMode,
                onViewModeChanged: (mode) => setState(() => _viewMode = mode),
                onBack: () {
                  widget.onSessionCleared?.call();
                  setState(() => _selectedChat = null);
                },
                onToggleSearch: () {
                  setState(() => _threadSearching = !_threadSearching);
                  if (!_threadSearching) {
                    _threadSearchCtrl.clear();
                    _loadThread();
                  }
                },
                onSubmitSearch: _loadThread,
                onRefresh: _loadThread,
                onLoadOlder: () => _loadThread(older: true),
                onSend: _sendText,
                onDraftChanged: (text) => _drafts[chat.id] = text,
                onOpenWork: (item, _) {
                  widget.onOpenWork?.call(item, (tag) {
                    if (_sending || !mounted) return;
                    setState(() => _threadSearching = true);
                    _threadSearchCtrl.text = '#$tag';
                    _loadThread();
                  });
                },
                onOpenLink: _handleOpenLink,
                onSaveSearchAsBubble: chat.kind == TelegramChatKind.channel
                    ? widget.onSaveSearchAsBubble
                    : null,
                mediaBuilder: widget.mediaBuilder,
                strings: s,
              );

        final minListWidth = 260.0;
        final maxListWidth = (constraints.maxWidth - 340.0).clamp(
          minListWidth,
          560.0,
        );
        final effectiveListWidth = wide
            ? (_listPaneWidth ?? (constraints.maxWidth * 0.36)).clamp(
                minListWidth,
                maxListWidth,
              )
            : constraints.maxWidth;

        return ColoredBox(
          color: scheme.surfaceContainer,
          child: Row(
            children: [
              if (!detailOnly)
                SizedBox(width: effectiveListWidth, child: listPane),
              if (wide)
                MouseRegion(
                  cursor: SystemMouseCursors.resizeColumn,
                  onEnter: (_) => setState(() => _hoveringDivider = true),
                  onExit: (_) => setState(() => _hoveringDivider = false),
                  child: GestureDetector(
                    key: const ValueKey('telegram-split-divider'),
                    behavior: HitTestBehavior.opaque,
                    onHorizontalDragStart: (_) =>
                        setState(() => _draggingDivider = true),
                    onHorizontalDragUpdate: (details) => setState(() {
                      _listPaneWidth = (effectiveListWidth + details.delta.dx)
                          .clamp(minListWidth, maxListWidth);
                    }),
                    onHorizontalDragEnd: (_) =>
                        setState(() => _draggingDivider = false),
                    onHorizontalDragCancel: () =>
                        setState(() => _draggingDivider = false),
                    onDoubleTap: () => setState(() => _listPaneWidth = null),
                    child: SizedBox(
                      width: 12,
                      height: double.infinity,
                      child: Center(
                        child: AnimatedContainer(
                          duration: const Duration(milliseconds: 140),
                          width: _draggingDivider || _hoveringDivider ? 5 : 4,
                          height: _draggingDivider
                              ? 64
                              : (_hoveringDivider ? 54 : 44),
                          decoration: BoxDecoration(
                            color: _draggingDivider
                                ? scheme.primary
                                : (_hoveringDivider
                                      ? scheme.primary.withValues(alpha: 0.72)
                                      : scheme.outlineVariant.withValues(
                                          alpha: 0.7,
                                        )),
                            borderRadius: BorderRadius.circular(999),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              if (wide || chat != null)
                Expanded(
                  key: const ValueKey('telegram-thread-pane'),
                  child: threadPane,
                ),
            ],
          ),
        );
      },
    );
  }
}
