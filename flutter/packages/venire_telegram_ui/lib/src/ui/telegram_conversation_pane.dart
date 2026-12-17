import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:venire_bento_detail/venire_bento_detail.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_shapes/venire_shapes.dart';

import '../telegram_link_utils.dart';
import '../telegram_ui_models.dart';
import '../telegram_ui_strings.dart';

part 'telegram_conversation_widgets_part.dart';
part 'telegram_rich_text_part.dart';
part 'telegram_conversation_history_part.dart';
part 'telegram_conversation_media_group_part.dart';
part 'telegram_conversation_actions_part.dart';

/// Builder for custom inline media preview inside a message bubble (e.g. host
/// image cache / spoiler / video poster renderer).
typedef TelegramMessageMediaBuilder = Widget? Function(
  BuildContext context,
  TelegramMessageItem item,
  VoidCallback openWork,
);

/// Custom body builder for Waterfall or Feed browsing modes over media works.
typedef TelegramMediaGalleryBuilder = Widget Function(
  BuildContext context,
  List<TelegramMessageItem> mediaItems,
  void Function(TelegramMessageItem item) openWork,
  void Function(String tag) searchTag,
);

/// Pingogram-replicated Material 3 Expressive conversation pane.
class TelegramConversationPane extends StatefulWidget {
  const TelegramConversationPane({
    super.key,
    required this.chat,
    required this.messages,
    required this.wide,
    required this.searching,
    required this.searchController,
    required this.draftController,
    required this.scrollController,
    required this.busy,
    required this.sending,
    required this.hasOlder,
    required this.error,
    required this.sendError,
    required this.query,
    required this.onToggleSearch,
    required this.onSubmitSearch,
    required this.onRefresh,
    required this.onLoadOlder,
    required this.onSend,
    required this.onDraftChanged,
    required this.onOpenWork,
    this.viewMode = TelegramConversationViewMode.chat,
    this.onViewModeChanged,
    this.topBarOverride,
    this.waterfallBuilder,
    this.feedBuilder,
    this.onBack,
    this.mediaBuilder,
    this.onSendReply,
    this.onEditMessage,
    this.onDeleteMessage,
    this.onForwardMessage,
    this.availableChats = const <TelegramChatItem>[],
    this.onToggleReaction,
    this.onBookmarkMessage,
    this.onDownloadDocument,
    this.onVoiceAction,
    this.onAttachAction,
    this.onOpenLink,
    this.onOpenProfile,
    this.onTapMention,
    this.onSaveSearchAsBubble,
    this.typingIndicatorLabel,
    this.typingIndicatorAvatarLabel,
    this.showJumpToBottomOverride,
    this.linkAppearance = const TelegramLinkAppearance(),
    this.highlightedMessageId,
    this.strings,
  });

  final TelegramChatItem chat;
  final List<TelegramMessageItem> messages;
  final bool wide;
  final bool searching;
  final TextEditingController searchController;
  final TextEditingController draftController;
  final ScrollController scrollController;
  final bool busy;
  final bool sending;
  final bool hasOlder;
  final String? error;
  final String? sendError;
  final String query;
  final VoidCallback onToggleSearch;
  final VoidCallback onSubmitSearch;
  final VoidCallback onRefresh;
  final VoidCallback onLoadOlder;
  final VoidCallback onSend;
  final ValueChanged<String> onDraftChanged;
  final void Function(
    TelegramMessageItem item,
    ValueChanged<String> onSearchTag,
  )
  onOpenWork;
  final TelegramConversationViewMode viewMode;
  final ValueChanged<TelegramConversationViewMode>? onViewModeChanged;
  final Widget? topBarOverride;
  final TelegramMediaGalleryBuilder? waterfallBuilder;
  final TelegramMediaGalleryBuilder? feedBuilder;
  final VoidCallback? onBack;
  final TelegramMessageMediaBuilder? mediaBuilder;
  final void Function(int? replyToId)? onSendReply;
  final Future<void> Function(TelegramMessageItem item, String newText)?
  onEditMessage;
  final Future<void> Function(TelegramMessageItem item)? onDeleteMessage;
  final Future<void> Function(
    TelegramMessageItem item,
    TelegramChatItem targetChat,
  )?
  onForwardMessage;
  final List<TelegramChatItem> availableChats;
  final void Function(TelegramMessageItem item, String emoji)? onToggleReaction;
  final ValueChanged<TelegramMessageItem>? onBookmarkMessage;
  final ValueChanged<TelegramMessageItem>? onDownloadDocument;
  final VoidCallback? onVoiceAction;
  final VoidCallback? onAttachAction;
  final ValueChanged<String>? onOpenLink;
  final VoidCallback? onOpenProfile;
  final ValueChanged<String>? onTapMention;
  final TelegramSaveSearchAsBubble? onSaveSearchAsBubble;
  final String? typingIndicatorLabel;
  final String? typingIndicatorAvatarLabel;
  final bool? showJumpToBottomOverride;
  final TelegramLinkAppearance linkAppearance;
  final int? highlightedMessageId;
  final TelegramUiStrings? strings;

  @override
  State<TelegramConversationPane> createState() =>
      _TelegramConversationPaneState();
}

class _TelegramConversationPaneState extends State<TelegramConversationPane> {
  bool _pinnedDismissed = false;
  int _pinnedCursor = 0;
  bool _showEmojiBar = false;
  bool _showJumpToBottom = false;
  bool _topBarCollapsed = false;
  double _lastScrollOffset = 0;
  TelegramMessageItem? _replyingTo;
  TelegramMessageItem? _editingMessage;
  final Map<int, List<TelegramMessageReaction>> _localReactions = {};
  final Set<int> _bookmarkedIds = {};

  @override
  void initState() {
    super.initState();
    widget.scrollController.addListener(_onScroll);
  }

  @override
  void didUpdateWidget(covariant TelegramConversationPane oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.scrollController != widget.scrollController) {
      oldWidget.scrollController.removeListener(_onScroll);
      widget.scrollController.addListener(_onScroll);
    }
    if (oldWidget.chat.id != widget.chat.id) {
      _pinnedDismissed = false;
      _pinnedCursor = 0;
      _showEmojiBar = false;
      _topBarCollapsed = false;
      _lastScrollOffset = 0;
      _replyingTo = null;
      _editingMessage = null;
      _localReactions.clear();
    }
  }

  @override
  void dispose() {
    widget.scrollController.removeListener(_onScroll);
    super.dispose();
  }

  void _onScroll() {
    if (!widget.scrollController.hasClients) return;
    final offset = widget.scrollController.offset;
    final delta = offset - _lastScrollOffset;
    _lastScrollOffset = offset;
    final show = offset > 220;
    var nextCollapsed = _topBarCollapsed;
    if (widget.searching || offset <= 16) {
      nextCollapsed = false;
    } else if (!widget.wide && offset > 48 && delta > 6) {
      nextCollapsed = true;
    } else if (delta < -6) {
      nextCollapsed = false;
    }
    if (show != _showJumpToBottom || nextCollapsed != _topBarCollapsed) {
      setState(() {
        _showJumpToBottom = show;
        _topBarCollapsed = nextCollapsed;
      });
    }
  }

  List<TelegramMessageReaction> _reactionsFor(TelegramMessageItem item) =>
      _localReactions[item.id] ?? item.reactions;

  void _toggleReaction(TelegramMessageItem item, String emoji) {
    final current = List<TelegramMessageReaction>.from(_reactionsFor(item));
    final idx = current.indexWhere((r) => r.emoji == emoji);
    if (idx >= 0) {
      final r = current[idx];
      final nextCount = r.chosen ? r.count - 1 : r.count + 1;
      if (nextCount <= 0) {
        current.removeAt(idx);
      } else {
        current[idx] = TelegramMessageReaction(
          emoji: r.emoji,
          count: nextCount,
          chosen: !r.chosen,
        );
      }
    } else {
      current.add(
        TelegramMessageReaction(emoji: emoji, count: 1, chosen: true),
      );
    }
    setState(() => _localReactions[item.id] = current);
    widget.onToggleReaction?.call(item, emoji);
  }

  void _insertEmoji(String emoji) {
    final text = widget.draftController.text;
    final sel = widget.draftController.selection;
    final start = sel.isValid ? sel.start : text.length;
    final end = sel.isValid ? sel.end : text.length;
    final updated = text.replaceRange(start, end, emoji);
    widget.draftController.value = TextEditingValue(
      text: updated,
      selection: TextSelection.collapsed(offset: start + emoji.length),
    );
    widget.onDraftChanged(updated);
  }

  void _handleSend() {
    if (widget.busy || widget.sending) return;
    final editing = _editingMessage;
    if (editing != null && widget.onEditMessage != null) {
      final nextText = widget.draftController.text.trim();
      if (nextText.isEmpty) return;
      setState(() {
        _editingMessage = null;
        _showEmojiBar = false;
      });
      widget.draftController.clear();
      widget.onEditMessage!(editing, nextText);
      return;
    }
    final replyToId = _replyingTo?.id;
    setState(() {
      _replyingTo = null;
      _showEmojiBar = false;
    });
    if (widget.onSendReply != null) {
      widget.onSendReply!(replyToId);
    } else {
      widget.onSend();
    }
  }

  void _updatePaneState(VoidCallback fn) => setState(fn);

  @override
  Widget build(BuildContext context) {
    final s = widget.strings ?? TelegramUiStrings.of(context);
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final showComposer =
        !widget.searching &&
        widget.viewMode == TelegramConversationViewMode.chat;

    final pinnedItems = widget.messages.where((m) => m.pinned).toList();
    final hasPinnedBar =
        !_pinnedDismissed &&
        !widget.searching &&
        widget.viewMode == TelegramConversationViewMode.chat &&
        (pinnedItems.isNotEmpty ||
            (widget.chat.pinnedMessagePreview?.isNotEmpty == true));

    final pinnedTotal = pinnedItems.isNotEmpty
        ? pinnedItems.length
        : (widget.chat.pinnedMessageCount > 0
              ? widget.chat.pinnedMessageCount
              : 1);
    final pinnedIndex = pinnedItems.isNotEmpty
        ? (_pinnedCursor % pinnedItems.length)
        : widget.chat.pinnedMessageIndex;
    final pinnedPreview = pinnedItems.isNotEmpty
        ? pinnedItems[pinnedIndex].text
        : (widget.chat.pinnedMessagePreview ?? '');

    final showJump =
        (widget.showJumpToBottomOverride ?? _showJumpToBottom) &&
        widget.viewMode == TelegramConversationViewMode.chat &&
        !widget.searching;

    final Widget? composerBanner = _editingMessage != null
        ? _buildEditBanner(context, s, scheme, textTheme, _editingMessage!)
        : (_replyingTo != null
              ? _buildReplyBanner(context, s, scheme, textTheme, _replyingTo!)
              : null);

    final mq = MediaQuery.of(context);
    final bottomInset = math.max(mq.padding.bottom, mq.viewInsets.bottom);
    final collapseTopBar = !widget.wide && !widget.searching && _topBarCollapsed;

    return ColoredBox(
      color: scheme.surfaceContainer,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          ClipRect(
            child: AnimatedAlign(
              duration: const Duration(milliseconds: 220),
              curve: Curves.easeOutCubic,
              alignment: Alignment.topCenter,
              heightFactor: collapseTopBar ? 0.0 : 1.0,
              child: AnimatedOpacity(
                duration: const Duration(milliseconds: 180),
                opacity: collapseTopBar ? 0.0 : 1.0,
                child:
                    widget.topBarOverride ??
                    _buildTopBar(context, s, scheme, textTheme),
              ),
            ),
          ),
          Expanded(
            child: VenireContentSheet(
              child: Stack(
                children: [
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      if (widget.searching)
                        Padding(
                          padding: const EdgeInsets.fromLTRB(12, 12, 12, 6),
                          child: Row(
                            children: [
                              Expanded(
                                child: VenireSearchField(
                                  controller: widget.searchController,
                                  onSubmit: widget.onSubmitSearch,
                                  hintText: s.findInChat,
                                  submitLabel: s.search,
                                ),
                              ),
                              if (widget.onSaveSearchAsBubble != null)
                                ValueListenableBuilder<TextEditingValue>(
                                  valueListenable: widget.searchController,
                                  builder: (context, value, _) {
                                    final searchQuery = value.text.trim();
                                    if (searchQuery.isEmpty) {
                                      return const SizedBox.shrink();
                                    }
                                    if (widget.wide) {
                                      return Padding(
                                        padding: const EdgeInsets.only(left: 8),
                                        child: FilledButton.tonalIcon(
                                          key: const ValueKey(
                                            'telegram-save-search-bubble',
                                          ),
                                          onPressed: () =>
                                              widget.onSaveSearchAsBubble!(
                                                searchQuery,
                                                widget.chat,
                                              ),
                                          style: FilledButton.styleFrom(
                                            shape: VenireShapeTokens.pillShape,
                                            padding: const EdgeInsets.symmetric(
                                              horizontal: 14,
                                              vertical: 10,
                                            ),
                                          ),
                                          icon: const Icon(
                                            Icons.bookmark_add_outlined,
                                            size: 18,
                                          ),
                                          label: Text(s.saveSearchAsBubble),
                                        ),
                                      );
                                    }
                                    return Padding(
                                      padding: const EdgeInsets.only(left: 4),
                                      child: IconButton.filledTonal(
                                        key: const ValueKey(
                                          'telegram-save-search-bubble',
                                        ),
                                        tooltip: s.saveSearchAsBubble,
                                        onPressed: () =>
                                            widget.onSaveSearchAsBubble!(
                                              searchQuery,
                                              widget.chat,
                                            ),
                                        icon: const Icon(
                                          Icons.bookmark_add_outlined,
                                          size: 20,
                                        ),
                                      ),
                                    );
                                  },
                                ),
                            ],
                          ),
                        ),
                      if (hasPinnedBar)
                        _PinnedMessageCard(
                          title: s.pinnedBarTitle,
                          preview: pinnedPreview,
                          totalCount: pinnedTotal,
                          currentIndex: pinnedIndex,
                          onTap: () {
                            if (pinnedItems.length > 1) {
                              setState(() => _pinnedCursor++);
                            }
                          },
                          onDismiss: () =>
                              setState(() => _pinnedDismissed = true),
                        ),
                      Expanded(
                        child: switch (widget.viewMode) {
                          TelegramConversationViewMode.chat => _buildHistory(
                            context,
                            s,
                            scheme,
                            textTheme,
                          ),
                          TelegramConversationViewMode.waterfall =>
                            _buildGalleryMode(
                              context,
                              s,
                              scheme,
                              textTheme,
                              waterfall: true,
                            ),
                          TelegramConversationViewMode.feed =>
                            _buildGalleryMode(
                              context,
                              s,
                              scheme,
                              textTheme,
                              waterfall: false,
                            ),
                        },
                      ),
                    ],
                  ),
                  if (showJump)
                    AnimatedPositioned(
                      duration: const Duration(milliseconds: 180),
                      curve: Curves.easeOutCubic,
                      right: 16,
                      bottom: bottomInset + (showComposer ? 84 : 18),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          if (widget.chat.unreadMentionCount > 0) ...[
                            Badge(
                              label: Text('${widget.chat.unreadMentionCount}'),
                              backgroundColor: scheme.primary,
                              textColor: scheme.onPrimary,
                              child: IconButton.filledTonal(
                                tooltip: s.mentionsAndReplies,
                                onPressed: () {},
                                style: IconButton.styleFrom(
                                  backgroundColor: scheme.surfaceContainerHigh,
                                  foregroundColor: scheme.onSurface,
                                  shape: const CircleBorder(),
                                ),
                                icon: const Icon(
                                  Icons.alternate_email_rounded,
                                  size: 20,
                                ),
                              ),
                            ),
                            const SizedBox(height: 8),
                          ],
                          IconButton.filledTonal(
                            tooltip: s.jumpToBottom,
                            onPressed: () {
                              if (widget.scrollController.hasClients) {
                                widget.scrollController.animateTo(
                                  0,
                                  duration: const Duration(milliseconds: 260),
                                  curve: Curves.easeOutCubic,
                                );
                              }
                            },
                            style: IconButton.styleFrom(
                              backgroundColor: scheme.surfaceContainerHigh,
                              foregroundColor: scheme.onSurface,
                              shape: const CircleBorder(),
                            ),
                            icon: const Icon(
                              Icons.keyboard_arrow_down_rounded,
                              size: 22,
                            ),
                          ),
                        ],
                      ),
                    ),
                  if (showComposer)
                    AnimatedPositioned(
                      duration: const Duration(milliseconds: 180),
                      curve: Curves.easeOutCubic,
                      left: 0,
                      right: 0,
                      bottom: bottomInset,
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          if (widget.sendError != null)
                            Padding(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 16,
                                vertical: 4,
                              ),
                              child: Material(
                                color: scheme.errorContainer,
                                shape: VenireShapeTokens.pillShape,
                                child: Padding(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 12,
                                    vertical: 6,
                                  ),
                                  child: Text(
                                    widget.sendError!,
                                    style: textTheme.labelMedium?.copyWith(
                                      color: scheme.onErrorContainer,
                                    ),
                                  ),
                                ),
                              ),
                            ),
                          if (_showEmojiBar)
                            _EmojiPickerBar(onSelected: _insertEmoji),
                          VenireFloatingComposer(
                            fieldKey: const ValueKey('telegram-compose'),
                            controller: widget.draftController,
                            hintText: s.composeHint,
                            sendTooltip: s.send,
                            enabled: !widget.sending,
                            busy: widget.sending,
                            onChanged: widget.onDraftChanged,
                            onSend: widget.busy || widget.sending
                                ? null
                                : _handleSend,
                            leading: IconButton(
                              tooltip: s.emojiTooltip,
                              onPressed: widget.sending
                                  ? null
                                  : () => setState(
                                      () => _showEmojiBar = !_showEmojiBar,
                                    ),
                              icon: Icon(
                                _showEmojiBar
                                    ? Icons.keyboard_rounded
                                    : Icons.sentiment_satisfied_alt_rounded,
                                size: 22,
                                color: _showEmojiBar
                                    ? scheme.primary
                                    : scheme.onSurfaceVariant,
                              ),
                            ),
                            trailing: IconButton(
                              tooltip: s.attachTooltip,
                              onPressed: widget.sending
                                  ? null
                                  : (widget.onAttachAction ?? () {}),
                              icon: Icon(
                                Icons.add_circle_outline_rounded,
                                size: 22,
                                color: scheme.onSurfaceVariant,
                              ),
                            ),
                            emptyActionIcon: Icons.mic_none_rounded,
                            emptyActionTooltip: s.voiceTooltip,
                            onEmptyAction: widget.onVoiceAction ?? () {},
                            topBanner: composerBanner,
                          ),
                        ],
                      ),
                    ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildTopBar(
    BuildContext context,
    TelegramUiStrings s,
    ColorScheme scheme,
    TextTheme textTheme,
  ) {
    final chat = widget.chat;
    final displayTitle = chat.kind == TelegramChatKind.saved
        ? s.savedMessages
        : (chat.title.isEmpty ? s.chatIdFallback(chat.id) : chat.title);
    final rawSubtitle = chat.subtitle?.isNotEmpty == true
        ? chat.subtitle!
        : switch (chat.kind) {
            TelegramChatKind.saved =>
              chat.title.isNotEmpty ? chat.title : s.savedMessages,
            TelegramChatKind.user =>
              chat.username != null ? '@${chat.username}' : s.userKind,
            TelegramChatKind.group =>
              chat.memberCount != null && chat.memberCount! > 0
                  ? s.formatMembers(chat.memberCount!)
                  : s.groupKind,
            TelegramChatKind.channel =>
              chat.memberCount != null && chat.memberCount! > 0
                  ? s.formatMembers(chat.memberCount!)
                  : s.channelKind,
            TelegramChatKind.forum =>
              chat.memberCount != null && chat.memberCount! > 0
                  ? s.formatMembers(chat.memberCount!)
                  : s.forumKind,
          };

    return Padding(
      padding: const EdgeInsets.fromLTRB(12, 8, 12, 8),
      child: Row(
        children: [
          if (!widget.wide && widget.onBack != null) ...[
            IconButton.filledTonal(
              tooltip: MaterialLocalizations.of(context).backButtonTooltip,
              onPressed: widget.sending ? null : widget.onBack,
              style: IconButton.styleFrom(
                backgroundColor: scheme.secondaryContainer.withValues(
                  alpha: 0.72,
                ),
                foregroundColor: scheme.onSecondaryContainer,
                shape: const CircleBorder(),
              ),
              icon: const BackButtonIcon(),
            ),
            const SizedBox(width: 8),
          ],
          Expanded(
            child: InkWell(
              key: const ValueKey('telegram-chat-header-info'),
              borderRadius: BorderRadius.circular(14),
              onTap:
                  widget.onOpenProfile ?? () => _showChatInfoSheet(context, s),
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: 2, horizontal: 2),
                child: Row(
                  children: [
                    VenireExpressiveAvatar(
                      label: displayTitle,
                      kind: chat.kind.toAvatarKind(),
                      size: 40,
                      seed: chat.id,
                      online: chat.online,
                      image: chat.avatarBytes == null
                          ? null
                          : Image.memory(chat.avatarBytes!, fit: BoxFit.cover),
                      icon: chat.kind == TelegramChatKind.saved
                          ? Icons.bookmark_rounded
                          : null,
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Row(
                            children: [
                              if (chat.secret) ...[
                                Icon(
                                  Icons.lock_rounded,
                                  size: 15,
                                  color: _pingogramOnlineGreen(scheme),
                                ),
                                const SizedBox(width: 4),
                              ],
                              Flexible(
                                child: Text(
                                  displayTitle,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: textTheme.titleMedium?.copyWith(
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ),
                              if (chat.verified) ...[
                                const SizedBox(width: 4),
                                Icon(
                                  Icons.verified_rounded,
                                  size: 16,
                                  color: scheme.primary,
                                ),
                              ],
                            ],
                          ),
                          _buildSubtitleLine(rawSubtitle, scheme, textTheme),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
          if (widget.wide) ...[
            if (widget.onViewModeChanged != null) ...[
              _buildModeCycleButton(context, s, scheme),
              const SizedBox(width: 6),
            ],
            ConnectedButtonGroup(
              size: ConnectedButtonSize.s,
              style: ConnectedButtonStyle.tonal,
              items: [
                ConnectedButtonItem(
                  tooltip: widget.searching
                      ? MaterialLocalizations.of(context).closeButtonTooltip
                      : s.findInChat,
                  selected: widget.searching,
                  enabled: !widget.sending,
                  onPressed: widget.sending ? null : widget.onToggleSearch,
                  icon: GlyphIcon(
                    widget.searching ? AppGlyphs.close : AppGlyphs.search,
                    size: 18,
                  ),
                ),
                ConnectedButtonItem(
                  key: const ValueKey('telegram-thread-refresh'),
                  tooltip: s.refresh,
                  enabled: !widget.sending,
                  onPressed: widget.sending ? null : widget.onRefresh,
                  icon: const GlyphIcon(AppGlyphs.refresh, size: 18),
                ),
              ],
            ),
          ] else if (widget.searching) ...[
            IconButton.filledTonal(
              tooltip: MaterialLocalizations.of(context).closeButtonTooltip,
              onPressed: widget.sending ? null : widget.onToggleSearch,
              style: IconButton.styleFrom(
                backgroundColor: scheme.secondaryContainer.withValues(
                  alpha: 0.72,
                ),
                foregroundColor: scheme.onSecondaryContainer,
                shape: const CircleBorder(),
              ),
              icon: const Icon(Icons.close_rounded, size: 20),
            ),
          ] else ...[
            _buildNarrowMoreMenu(context, s, scheme),
          ],
        ],
      ),
    );
  }

  Widget _buildSubtitleLine(
    String rawSubtitle,
    ColorScheme scheme,
    TextTheme textTheme,
  ) {
    final baseStyle = textTheme.bodySmall?.copyWith(
      color: scheme.onSurfaceVariant,
    );
    final green = _pingogramOnlineGreen(scheme);
    if (rawSubtitle.contains('·') &&
        rawSubtitle.toLowerCase().contains('online')) {
      final parts = rawSubtitle.split('·');
      return Text.rich(
        TextSpan(
          style: baseStyle,
          children: [
            TextSpan(text: '${parts.first.trim()} · '),
            TextSpan(
              text: parts.sublist(1).join('·').trim(),
              style: baseStyle?.copyWith(
                color: green,
                fontWeight: FontWeight.w600,
              ),
            ),
          ],
        ),
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
      );
    }
    if (widget.chat.online && rawSubtitle.toLowerCase() == 'online') {
      return Text(
        rawSubtitle,
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        style: baseStyle?.copyWith(color: green, fontWeight: FontWeight.w600),
      );
    }
    return Text(
      rawSubtitle,
      maxLines: 1,
      overflow: TextOverflow.ellipsis,
      style: baseStyle,
    );
  }

  Widget _buildNarrowMoreMenu(
    BuildContext context,
    TelegramUiStrings s,
    ColorScheme scheme,
  ) {
    return PopupMenuButton<String>(
      tooltip: s.moreOptions,
      enabled: !widget.sending,
      onSelected: (value) {
        switch (value) {
          case 'search':
            widget.onToggleSearch();
          case 'refresh':
            widget.onRefresh();
          case 'mode':
            final nextMode =
                TelegramConversationViewMode.values[(widget.viewMode.index +
                        1) %
                    TelegramConversationViewMode.values.length];
            widget.onViewModeChanged?.call(nextMode);
        }
      },
      itemBuilder: (_) => [
        PopupMenuItem(
          value: 'search',
          child: Row(
            children: [
              const Icon(Icons.search_rounded, size: 18),
              const SizedBox(width: 10),
              Text(s.findInChat),
            ],
          ),
        ),
        PopupMenuItem(
          value: 'refresh',
          child: Row(
            children: [
              const Icon(Icons.refresh_rounded, size: 18),
              const SizedBox(width: 10),
              Text(s.refresh),
            ],
          ),
        ),
        if (widget.onViewModeChanged != null)
          PopupMenuItem(
            value: 'mode',
            child: Row(
              children: [
                const Icon(Icons.dashboard_rounded, size: 18),
                const SizedBox(width: 10),
                Text(switch (widget.viewMode) {
                  TelegramConversationViewMode.chat => s.waterfallMode,
                  TelegramConversationViewMode.waterfall => s.feedMode,
                  TelegramConversationViewMode.feed => s.chatMode,
                }),
              ],
            ),
          ),
      ],
      child: Container(
        width: 40,
        height: 40,
        decoration: BoxDecoration(
          color: scheme.secondaryContainer.withValues(alpha: 0.72),
          shape: BoxShape.circle,
        ),
        alignment: Alignment.center,
        child: Icon(
          Icons.more_vert_rounded,
          size: 20,
          color: scheme.onSecondaryContainer,
        ),
      ),
    );
  }
}
