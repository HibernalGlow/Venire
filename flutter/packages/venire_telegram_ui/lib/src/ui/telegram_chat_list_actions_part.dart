part of 'telegram_chat_list_pane.dart';

extension _TelegramChatListActionsExt on _TelegramChatListPaneState {
  Widget _buildArchivedBannerRow(
    BuildContext context,
    TelegramUiStrings s,
    ColorScheme scheme,
    TextTheme textTheme,
    List<TelegramChatItem> archived,
  ) {
    final unreadTotal = archived.fold<int>(
      0,
      (sum, c) => sum + _effectiveUnread(c),
    );
    final previewNames = archived
        .take(4)
        .map((c) => c.title.isEmpty ? s.chatIdFallback(c.id) : c.title)
        .join(', ');
    return VenireSegmentedListTile(
      key: const ValueKey('telegram-archived-banner'),
      position: VenireSegmentedListPosition.single,
      backgroundColor: scheme.surfaceContainer,
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      onTap: () => _updateState(() => _showArchived = true),
      child: Row(
        children: [
          Container(
            width: 48,
            height: 48,
            decoration: BoxDecoration(
              color: scheme.surfaceContainerHighest,
              shape: BoxShape.circle,
            ),
            child: Icon(
              Icons.archive_outlined,
              color: scheme.onSurfaceVariant,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  s.archivedChats,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.w600,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  previewNames,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: textTheme.bodyMedium?.copyWith(
                    color: scheme.onSurfaceVariant,
                  ),
                ),
              ],
            ),
          ),
          if (unreadTotal > 0) ...[
            const SizedBox(width: 8),
            Container(
              constraints: const BoxConstraints(minWidth: 22),
              padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2.5),
              alignment: Alignment.center,
              decoration: ShapeDecoration(
                color: scheme.surfaceContainerHighest,
                shape: VenireShapeTokens.pillShape,
              ),
              child: Text(
                unreadTotal > 999 ? '999+' : '$unreadTotal',
                style: textTheme.labelSmall?.copyWith(
                  color: scheme.onSurfaceVariant,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildPreviewLine(
    TelegramUiStrings s,
    ColorScheme scheme,
    TextTheme textTheme,
    TelegramChatItem chat, {
    required String kindLabel,
    required Color subColor,
    required Color accentColor,
  }) {
    if (chat.typing) {
      return Text(
        chat.typingLabel ?? s.typingLabel,
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        style: textTheme.bodyMedium?.copyWith(
          color: accentColor,
          fontWeight: FontWeight.w500,
        ),
      );
    }
    if (chat.draftText != null && chat.draftText!.isNotEmpty) {
      return Text.rich(
        TextSpan(
          children: [
            TextSpan(
              text: '${s.draftPrefix} ',
              style: textTheme.bodyMedium?.copyWith(
                color: scheme.error,
                fontWeight: FontWeight.w600,
              ),
            ),
            TextSpan(
              text: chat.draftText!,
              style: textTheme.bodyMedium?.copyWith(color: subColor),
            ),
          ],
        ),
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
      );
    }

    final previewText = chat.lastMessagePreview?.isNotEmpty == true
        ? chat.lastMessagePreview!
        : chat.kind == TelegramChatKind.saved
        ? kindLabel
        : (chat.username != null && chat.username!.isNotEmpty
              ? '$kindLabel · @${chat.username}'
              : kindLabel);

    final mediaIcon = switch (chat.lastMessageMediaKind) {
      TelegramPreviewMediaKind.photo => Icons.image_outlined,
      TelegramPreviewMediaKind.video => Icons.videocam_outlined,
      TelegramPreviewMediaKind.file => Icons.description_outlined,
      TelegramPreviewMediaKind.link => Icons.link_rounded,
      TelegramPreviewMediaKind.voice => Icons.mic_none_rounded,
      null => null,
    };

    return Row(
      children: [
        if (mediaIcon != null) ...[
          Icon(mediaIcon, size: 15, color: subColor),
          const SizedBox(width: 4),
        ],
        Expanded(
          child: chat.lastMessageOutgoing
              ? Text.rich(
                  TextSpan(
                    children: [
                      TextSpan(
                        text: '${s.youPrefix} ',
                        style: textTheme.bodyMedium?.copyWith(
                          color: scheme.onSurface,
                        ),
                      ),
                      TextSpan(
                        text: previewText,
                        style: textTheme.bodyMedium?.copyWith(
                          color: chat.lastMessageFailed
                              ? scheme.error
                              : subColor,
                        ),
                      ),
                    ],
                  ),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                )
              : Text(
                  previewText,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: textTheme.bodyMedium?.copyWith(
                    color: chat.lastMessageFailed ? scheme.error : subColor,
                  ),
                ),
        ),
      ],
    );
  }

  Future<void> _showChatRowMenu(
    BuildContext context,
    TelegramUiStrings s,
    TelegramChatItem chat,
  ) async {
    final pinned = _isPinned(chat);
    final muted = _isMuted(chat);
    final unread = _effectiveUnread(chat);
    await showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(12, 0, 12, 16),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (unread > 0)
                ListTile(
                  leading: const Icon(Icons.done_all_rounded),
                  title: Text(s.markReadAction),
                  onTap: () {
                    _updateState(() => _localReadIds.add(chat.id));
                    Navigator.of(ctx).pop();
                    widget.onMarkChatRead?.call(chat);
                  },
                ),
              ListTile(
                leading: Icon(
                  pinned ? Icons.push_pin_rounded : Icons.push_pin_outlined,
                ),
                title: Text(pinned ? s.unpinAction : s.pinAction),
                onTap: () {
                  final nextPinned = !pinned;
                  _updateState(() => _pinnedOverrides[chat.id] = nextPinned);
                  Navigator.of(ctx).pop();
                  widget.onPinChat?.call(chat, nextPinned);
                },
              ),
              ListTile(
                leading: Icon(
                  muted
                      ? Icons.notifications_active_outlined
                      : Icons.notifications_off_outlined,
                ),
                title: Text(muted ? s.unmuteAction : s.muteAction),
                onTap: () {
                  final nextMuted = !muted;
                  _updateState(() => _mutedOverrides[chat.id] = nextMuted);
                  Navigator.of(ctx).pop();
                  widget.onMuteChat?.call(chat, nextMuted);
                },
              ),
            ],
          ),
        ),
      ),
    );
  }
}
