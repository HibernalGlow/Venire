part of 'telegram_conversation_pane.dart';

extension _TelegramConversationActionsExt on _TelegramConversationPaneState {
  Future<void> _showForwardSheet(
    BuildContext context,
    TelegramUiStrings s,
    TelegramMessageItem item,
  ) async {
    final scheme = Theme.of(context).colorScheme;
    final chats = widget.availableChats;
    final target = await showModalBottomSheet<TelegramChatItem>(
      context: context,
      showDragHandle: true,
      backgroundColor: scheme.surfaceContainerLow,
      builder: (ctx) => SafeArea(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxHeight: 440),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(20, 0, 20, 8),
                child: Text(
                  s.forwardToTitle,
                  style: Theme.of(context).textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
              Flexible(
                child: ListView.builder(
                  shrinkWrap: true,
                  itemCount: chats.length,
                  itemBuilder: (_, i) {
                    final chat = chats[i];
                    final label = chat.kind == TelegramChatKind.saved
                        ? s.savedMessages
                        : (chat.title.isEmpty
                              ? s.chatIdFallback(chat.id)
                              : chat.title);
                    return ListTile(
                      leading: VenireExpressiveAvatar(
                        label: label,
                        kind: chat.kind.toAvatarKind(),
                        size: 36,
                        seed: chat.id,
                        image: chat.avatarBytes == null
                            ? null
                            : Image.memory(
                                chat.avatarBytes!,
                                fit: BoxFit.cover,
                              ),
                        icon: chat.kind == TelegramChatKind.saved
                            ? Icons.bookmark_rounded
                            : null,
                      ),
                      title: Text(
                        label,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                      subtitle: chat.username != null
                          ? Text('@${chat.username}')
                          : null,
                      onTap: () => Navigator.of(ctx).pop(chat),
                    );
                  },
                ),
              ),
            ],
          ),
        ),
      ),
    );
    if (target == null || !context.mounted) return;
    await widget.onForwardMessage?.call(item, target);
    if (!context.mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(s.forwardedNotice),
        duration: const Duration(seconds: 2),
      ),
    );
  }

  Future<void> _showChatInfoSheet(
    BuildContext context,
    TelegramUiStrings s,
  ) async {
    final chat = widget.chat;
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final displayTitle = chat.kind == TelegramChatKind.saved
        ? s.savedMessages
        : (chat.title.isEmpty ? s.chatIdFallback(chat.id) : chat.title);
    final kindLabel = switch (chat.kind) {
      TelegramChatKind.saved => s.savedMessages,
      TelegramChatKind.user => s.userKind,
      TelegramChatKind.group => s.groupKind,
      TelegramChatKind.channel => s.channelKind,
      TelegramChatKind.forum => s.forumKind,
    };
    await showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      backgroundColor: scheme.surfaceContainerLow,
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 4, 20, 20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              VenireExpressiveAvatar(
                label: displayTitle,
                kind: chat.kind.toAvatarKind(),
                size: 72,
                seed: chat.id,
                online: chat.online,
                image: chat.avatarBytes == null
                    ? null
                    : Image.memory(chat.avatarBytes!, fit: BoxFit.cover),
                icon: chat.kind == TelegramChatKind.saved
                    ? Icons.bookmark_rounded
                    : null,
              ),
              const SizedBox(height: 12),
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Flexible(
                    child: Text(
                      displayTitle,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      textAlign: TextAlign.center,
                      style: textTheme.titleLarge?.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                  if (chat.verified) ...[
                    const SizedBox(width: 6),
                    Icon(
                      Icons.verified_rounded,
                      size: 20,
                      color: scheme.primary,
                    ),
                  ],
                ],
              ),
              if (chat.memberCount != null && chat.memberCount! > 0) ...[
                const SizedBox(height: 4),
                Text(
                  s.formatMembers(chat.memberCount!),
                  style: textTheme.bodyMedium?.copyWith(
                    color: scheme.onSurfaceVariant,
                  ),
                ),
              ],
              const SizedBox(height: 16),
              Material(
                color: scheme.surfaceContainer,
                shape: VenireShapeTokens.all(VenireShapeTokens.large),
                clipBehavior: Clip.antiAlias,
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    ListTile(
                      leading: const Icon(Icons.category_outlined),
                      title: Text(kindLabel),
                      subtitle: Text(s.chatTypeLabel),
                    ),
                    if (chat.username != null && chat.username!.isNotEmpty)
                      ListTile(
                        leading: const Icon(Icons.alternate_email_rounded),
                        title: Text('@${chat.username}'),
                        subtitle: Text(s.usernameLabel),
                        trailing: IconButton(
                          tooltip: s.copyTextAction,
                          icon: const Icon(Icons.copy_rounded, size: 18),
                          onPressed: () {
                            Clipboard.setData(
                              ClipboardData(text: '@${chat.username}'),
                            );
                            Navigator.of(ctx).pop();
                            ScaffoldMessenger.of(context).showSnackBar(
                              SnackBar(
                                content: Text(s.copiedNotice),
                                duration: const Duration(seconds: 2),
                              ),
                            );
                          },
                        ),
                      ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _showMessageActions(
    BuildContext context,
    TelegramUiStrings s,
    TelegramMessageItem item,
    VoidCallback openWork,
  ) async {
    final scheme = Theme.of(context).colorScheme;
    await showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      backgroundColor: scheme.surfaceContainerLow,
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                children: [
                  for (final emoji in const ['👍', '❤️', '🔥', '😂', '🎉'])
                    InkWell(
                      borderRadius: BorderRadius.circular(999),
                      onTap: () {
                        Navigator.of(ctx).pop();
                        _toggleReaction(item, emoji);
                      },
                      child: Container(
                        padding: const EdgeInsets.all(10),
                        decoration: BoxDecoration(
                          color: scheme.surfaceContainerHigh,
                          shape: BoxShape.circle,
                        ),
                        child: Text(
                          emoji,
                          style: const TextStyle(fontSize: 22),
                        ),
                      ),
                    ),
                ],
              ),
              const SizedBox(height: 12),
              ListTile(
                leading: const Icon(Icons.reply_rounded),
                title: Text(s.replyAction),
                onTap: () {
                  Navigator.of(ctx).pop();
                  _updatePaneState(() {
                    _editingMessage = null;
                    _replyingTo = item;
                  });
                },
              ),
              if (item.outgoing &&
                  widget.onEditMessage != null &&
                  item.text.isNotEmpty)
                ListTile(
                  leading: const Icon(Icons.edit_outlined),
                  title: Text(s.editAction),
                  onTap: () {
                    Navigator.of(ctx).pop();
                    _updatePaneState(() {
                      _replyingTo = null;
                      _editingMessage = item;
                    });
                    widget.draftController.text = item.text;
                    widget.draftController.selection = TextSelection.collapsed(
                      offset: item.text.length,
                    );
                  },
                ),
              if (widget.onForwardMessage != null &&
                  widget.availableChats.isNotEmpty)
                ListTile(
                  leading: const Icon(Icons.forward_rounded),
                  title: Text(s.forwardAction),
                  onTap: () {
                    Navigator.of(ctx).pop();
                    _showForwardSheet(context, s, item);
                  },
                ),
              if (item.text.isNotEmpty)
                ListTile(
                  leading: const Icon(Icons.copy_rounded),
                  title: Text(s.copyTextAction),
                  onTap: () {
                    Navigator.of(ctx).pop();
                    Clipboard.setData(ClipboardData(text: item.text));
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(
                        content: Text(s.copiedNotice),
                        duration: const Duration(seconds: 2),
                      ),
                    );
                  },
                ),
              ListTile(
                leading: Icon(
                  _bookmarkedIds.contains(item.id)
                      ? Icons.bookmark_rounded
                      : Icons.bookmark_border_rounded,
                ),
                title: Text(s.bookmarkAction),
                onTap: () {
                  Navigator.of(ctx).pop();
                  if (widget.onBookmarkMessage != null) {
                    widget.onBookmarkMessage!(item);
                  } else {
                    _updatePaneState(() {
                      if (!_bookmarkedIds.add(item.id)) {
                        _bookmarkedIds.remove(item.id);
                      }
                    });
                  }
                },
              ),
              if (item.isMediaWork)
                ListTile(
                  leading: const Icon(Icons.info_outline_rounded),
                  title: Text(s.details),
                  onTap: () {
                    Navigator.of(ctx).pop();
                    openWork();
                  },
                ),
              if (item.outgoing && widget.onDeleteMessage != null)
                ListTile(
                  leading: Icon(
                    Icons.delete_outline_rounded,
                    color: scheme.error,
                  ),
                  title: Text(
                    s.deleteAction,
                    style: TextStyle(color: scheme.error),
                  ),
                  onTap: () async {
                    Navigator.of(ctx).pop();
                    final confirmed = await showDialog<bool>(
                      context: context,
                      builder: (dCtx) => AlertDialog(
                        title: Text(s.deleteConfirmTitle),
                        content: Text(s.deleteConfirmBody),
                        actions: [
                          TextButton(
                            onPressed: () => Navigator.of(dCtx).pop(false),
                            child: Text(s.cancel),
                          ),
                          FilledButton(
                            style: FilledButton.styleFrom(
                              backgroundColor: scheme.error,
                              foregroundColor: scheme.onError,
                            ),
                            onPressed: () => Navigator.of(dCtx).pop(true),
                            child: Text(s.deleteAction),
                          ),
                        ],
                      ),
                    );
                    if (confirmed == true) {
                      await widget.onDeleteMessage!(item);
                    }
                  },
                ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildEditBanner(
    BuildContext context,
    TelegramUiStrings s,
    ColorScheme scheme,
    TextTheme textTheme,
    TelegramMessageItem target,
  ) {
    return Material(
      color: scheme.surfaceContainerHigh,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
      child: Padding(
        padding: const EdgeInsets.fromLTRB(12, 8, 8, 8),
        child: Row(
          children: [
            Icon(Icons.edit_outlined, size: 18, color: scheme.primary),
            const SizedBox(width: 8),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    s.editingLabel,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: textTheme.labelMedium?.copyWith(
                      color: scheme.primary,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  Text(
                    target.text,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: textTheme.bodySmall?.copyWith(
                      color: scheme.onSurfaceVariant,
                    ),
                  ),
                ],
              ),
            ),
            IconButton(
              padding: EdgeInsets.zero,
              constraints: const BoxConstraints(minWidth: 28, minHeight: 28),
              iconSize: 18,
              onPressed: () {
                _updatePaneState(() => _editingMessage = null);
                widget.draftController.clear();
              },
              icon: const Icon(Icons.close_rounded),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildReplyBanner(
    BuildContext context,
    TelegramUiStrings s,
    ColorScheme scheme,
    TextTheme textTheme,
    TelegramMessageItem target,
  ) {
    final sender = _senderLabel(s, target);
    return Material(
      color: scheme.surfaceContainerHigh,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
      child: Padding(
        padding: const EdgeInsets.fromLTRB(12, 8, 8, 8),
        child: Row(
          children: [
            Icon(Icons.reply_rounded, size: 18, color: scheme.primary),
            const SizedBox(width: 8),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    s.formatReplyingTo(sender),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: textTheme.labelMedium?.copyWith(
                      color: scheme.primary,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  Text(
                    target.text.isNotEmpty ? target.text : s.media,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: textTheme.bodySmall?.copyWith(
                      color: scheme.onSurfaceVariant,
                    ),
                  ),
                ],
              ),
            ),
            IconButton(
              padding: EdgeInsets.zero,
              constraints: const BoxConstraints(minWidth: 28, minHeight: 28),
              iconSize: 18,
              onPressed: () => _updatePaneState(() => _replyingTo = null),
              icon: const Icon(Icons.close_rounded),
            ),
          ],
        ),
      ),
    );
  }
}
