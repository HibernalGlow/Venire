part of 'telegram_conversation_pane.dart';

extension _TelegramConversationHistoryExt on _TelegramConversationPaneState {
  Widget _buildHistory(
    BuildContext context,
    TelegramUiStrings s,
    ColorScheme scheme,
    TextTheme textTheme,
  ) {
    final messages = groupTelegramMediaMessages(widget.messages);
    if (messages.isEmpty) {
      if (widget.busy) return const Center(child: CircularProgressIndicator());
      if (widget.error != null) {
        return Center(
          child: Padding(
            padding: const EdgeInsets.all(20),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  widget.error!,
                  textAlign: TextAlign.center,
                  style: textTheme.bodyMedium?.copyWith(color: scheme.error),
                ),
                const SizedBox(height: 12),
                FilledButton.tonal(
                  onPressed: widget.onRefresh,
                  child: Text(s.retry),
                ),
              ],
            ),
          ),
        );
      }
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Text(
            widget.query.isEmpty ? s.noMessages : s.noResults,
            style: textTheme.bodyMedium?.copyWith(
              color: scheme.onSurfaceVariant,
            ),
          ),
        ),
      );
    }

    final byId = <int, TelegramMessageItem>{
      for (final m in messages) ...{
        m.id: m,
        for (final member in m.groupItems) member.id: m,
      },
    };
    final typingText =
        widget.typingIndicatorLabel ??
        (widget.chat.typing
            ? (widget.chat.typingLabel ?? s.typingLabel)
            : null);
    final hasTyping = typingText != null && typingText.isNotEmpty;
    final totalCount =
        messages.length + (hasTyping ? 1 : 0) + (widget.hasOlder ? 1 : 0);

    final bottomInset = MediaQuery.paddingOf(context).bottom;
    return ListView.builder(
      controller: widget.scrollController,
      reverse: true,
      padding: EdgeInsets.fromLTRB(
        12,
        10,
        12,
        (widget.searching ? 16 : 86) + bottomInset,
      ),
      itemCount: totalCount,
      itemBuilder: (context, rawIndex) {
        if (hasTyping && rawIndex == 0) {
          return _TypingIndicatorRow(
            label: typingText,
            avatarLabel:
                widget.typingIndicatorAvatarLabel ??
                (typingText.split(' ').first),
            seed: typingText.hashCode,
          );
        }
        final index = hasTyping ? rawIndex - 1 : rawIndex;
        if (index >= messages.length) {
          if (widget.busy) {
            return const Padding(
              padding: EdgeInsets.symmetric(vertical: 12),
              child: LinearProgressIndicator(),
            );
          }
          return Padding(
            padding: const EdgeInsets.symmetric(vertical: 8),
            child: Center(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  if (widget.error != null)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 6),
                      child: Text(
                        widget.error!,
                        style: textTheme.bodySmall?.copyWith(
                          color: scheme.error,
                        ),
                      ),
                    ),
                  FilledButton.tonal(
                    onPressed: widget.sending ? null : widget.onLoadOlder,
                    child: Text(
                      widget.error == null ? s.olderMessages : s.retry,
                    ),
                  ),
                ],
              ),
            ),
          );
        }

        final item = messages[index];
        final newer = index > 0 ? messages[index - 1] : null;
        final older = index + 1 < messages.length ? messages[index + 1] : null;

        final sameDayAsOlder =
            older != null && _sameDay(item.sentAtMs, older.sentAtMs);
        final sameSenderAsOlder = sameDayAsOlder && _sameSender(item, older);
        final sameSenderAsNewer =
            newer != null &&
            _sameDay(item.sentAtMs, newer.sentAtMs) &&
            _sameSender(item, newer);

        final position = switch ((sameSenderAsOlder, sameSenderAsNewer)) {
          (false, false) => VenireMessageBubblePosition.solo,
          (false, true) => VenireMessageBubblePosition.first,
          (true, true) => VenireMessageBubblePosition.middle,
          (true, false) => VenireMessageBubblePosition.last,
        };

        final isGroupIncoming =
            !item.outgoing &&
            (widget.chat.kind == TelegramChatKind.group ||
                widget.chat.kind == TelegramChatKind.forum);
        final isChannelPost =
            !item.outgoing && widget.chat.kind == TelegramChatKind.channel;
        final senderSeed = isGroupIncoming
            ? (item.senderId ?? item.senderName?.hashCode ?? item.id)
            : null;
        final bubbleColors = VenireMessageBubbleColors.resolve(
          scheme,
          outgoing: item.outgoing,
          senderHueSeed: senderSeed,
        );
        final senderLabel = _senderLabel(s, item);
        final showSenderHeader =
            isGroupIncoming &&
            (position == VenireMessageBubblePosition.solo ||
                position == VenireMessageBubblePosition.first);
        final showGroupAvatar =
            isGroupIncoming &&
            (position == VenireMessageBubblePosition.solo ||
                position == VenireMessageBubblePosition.last);

        void openWork() {
          if (!item.isMediaWork) return;
          widget.onOpenWork(item, (tag) {
            widget.searchController.text = '#$tag';
            widget.onSubmitSearch();
          });
        }

        final mediaWidget = item.isMediaGroup
            ? _buildMediaGroupCarousels(context, item, openWork)
            : (item.isMediaWork
                  ? widget.mediaBuilder?.call(context, item, openWork)
                  : null);
        final replyTarget = item.replyToId != null
            ? byId[item.replyToId!]
            : null;
        final replyTitle = item.replyToSenderName?.isNotEmpty == true
            ? item.replyToSenderName!
            : (replyTarget != null
                  ? _senderLabel(s, replyTarget)
                  : (item.replyToId != null
                        ? s.replyPrefix(item.replyToId!)
                        : null));
        final replySubtitle = item.replyToPreview?.isNotEmpty == true
            ? item.replyToPreview
            : (replyTarget?.text.isNotEmpty == true ? replyTarget!.text : null);
        final reactions = _reactionsFor(item);

        final isHighlighted =
            widget.highlightedMessageId == item.id ||
            item.groupItems.any((m) => m.id == widget.highlightedMessageId);
        final bubble = GestureDetector(
          onSecondaryTapUp: (_) =>
              _showMessageActions(context, s, item, openWork),
          child: VenireMessageBubble(
            outgoing: item.outgoing,
            position: position,
            colors: bubbleColors,
            maxWidth: isChannelPost
                ? (widget.wide ? 580 : 376)
                : (widget.wide ? 540 : 326),
            highlightBorderColor: isHighlighted
                ? scheme.primary
                : (item.mentionsMe
                      ? scheme.primary.withValues(alpha: 0.72)
                      : null),
            onTap: item.isMediaWork ? openWork : null,
            onLongPress: () => _showMessageActions(context, s, item, openWork),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                if (item.forwardedFromName != null &&
                    item.forwardedFromName!.isNotEmpty)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 4),
                    child: Text(
                      s.forwardedPrefix(item.forwardedFromName!),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: textTheme.labelMedium?.copyWith(
                        color: bubbleColors.accent,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                if (replyTitle != null)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 6),
                    child: VenireMessageQuoteBlock(
                      title: replyTitle,
                      subtitle: replySubtitle,
                      backgroundColor: bubbleColors.blockContainer,
                      titleColor: bubbleColors.accent,
                      subtitleColor: bubbleColors.secondaryContent,
                      accentBarColor: bubbleColors.accent,
                    ),
                  ),
                if (mediaWidget != null) ...[
                  ClipRRect(
                    borderRadius: BorderRadius.circular(
                      VenireShapeTokens.medium,
                    ),
                    child: mediaWidget,
                  ),
                  if (item.text.isNotEmpty || item.document != null)
                    const SizedBox(height: 8),
                ],
                if (item.document != null) ...[
                  _DocumentAttachmentRow(
                    doc: item.document!,
                    colors: bubbleColors,
                    onDownload: () => widget.onDownloadDocument?.call(item),
                  ),
                  if (item.text.isNotEmpty) const SizedBox(height: 8),
                ],
                if (item.text.isNotEmpty)
                  TelegramRichText(
                    text: item.text,
                    entities: item.entities,
                    linkAppearance: widget.linkAppearance,
                    style:
                        (textTheme.bodyLarge ?? const TextStyle(fontSize: 15))
                            .copyWith(
                              color: bubbleColors.onContainer,
                              height: 1.35,
                            ),
                    accentColor: bubbleColors.accent,
                    mentionBackground: bubbleColors.blockContainer,
                    onTapTag: (tag) {
                      widget.searchController.text = '#$tag';
                      widget.onSubmitSearch();
                    },
                    onTapLinkDetailed: (url, {isTextUrl = false, label}) =>
                        _handleLinkTap(
                          context,
                          s,
                          url,
                          isTextUrl: isTextUrl,
                          label: label,
                        ),
                    onSecondaryTapLink: (url) =>
                        _showLinkActionSheet(context, s, url),
                    onTapMention: widget.onTapMention,
                  )
                else if (!item.isMediaWork && item.document == null)
                  SelectableText(
                    s.media,
                    style: textTheme.bodyLarge?.copyWith(
                      color: bubbleColors.secondaryContent,
                    ),
                  ),
                if (item.linkPreview != null &&
                    widget.linkAppearance.previewStyle !=
                        TelegramLinkPreviewStyle.hidden) ...[
                  const SizedBox(height: 8),
                  _LinkPreviewCard(
                    preview: item.linkPreview!,
                    colors: bubbleColors,
                    appearance: widget.linkAppearance,
                    onTap: item.linkPreview!.url == null
                        ? null
                        : () => _handleLinkTap(
                            context,
                            s,
                            item.linkPreview!.url!,
                          ),
                    onSecondaryTap: item.linkPreview!.url == null
                        ? null
                        : () => _showLinkActionSheet(
                            context,
                            s,
                            item.linkPreview!.url!,
                          ),
                  ),
                ],
                const SizedBox(height: 4),
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    if (item.views != null && item.views! > 0) ...[
                      Icon(
                        Icons.visibility_outlined,
                        size: 13,
                        color: bubbleColors.secondaryContent,
                      ),
                      const SizedBox(width: 3),
                      Text(
                        _formatViews(item.views!),
                        style: textTheme.labelSmall?.copyWith(
                          color: bubbleColors.secondaryContent,
                        ),
                      ),
                      const SizedBox(width: 8),
                    ],
                    if (item.edited) ...[
                      Text(
                        s.editedBadge,
                        style: textTheme.labelSmall?.copyWith(
                          color: bubbleColors.secondaryContent,
                          fontStyle: FontStyle.italic,
                        ),
                      ),
                      const SizedBox(width: 5),
                    ],
                    Text(
                      _formatTime(context, item.sentAtMs),
                      style: textTheme.labelSmall?.copyWith(
                        color: bubbleColors.secondaryContent,
                      ),
                    ),
                    if (item.outgoing) ...[
                      const SizedBox(width: 4),
                      Icon(
                        item.read ? Icons.done_all_rounded : Icons.done_rounded,
                        size: 14,
                        color: bubbleColors.accent,
                      ),
                    ],
                    if (_bookmarkedIds.contains(item.id)) ...[
                      const SizedBox(width: 4),
                      Icon(
                        Icons.bookmark_rounded,
                        size: 13,
                        color: bubbleColors.accent,
                      ),
                    ],
                    if (item.isMediaWork) ...[
                      const SizedBox(width: 4),
                      SizedBox(
                        width: 24,
                        height: 24,
                        child: IconButton(
                          key: ValueKey('telegram-details-${item.id}'),
                          padding: EdgeInsets.zero,
                          constraints: const BoxConstraints(),
                          tooltip: s.details,
                          onPressed: openWork,
                          icon: Icon(
                            Icons.info_outline_rounded,
                            size: 16,
                            color: bubbleColors.accent,
                          ),
                        ),
                      ),
                    ],
                  ],
                ),
              ],
            ),
          ),
        );

        final rowBody = Column(
          crossAxisAlignment: item.outgoing
              ? CrossAxisAlignment.end
              : CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          children: [
            if (!sameDayAsOlder)
              VenireDateDividerPill(label: _formatDay(context, item.sentAtMs)),
            if (item.unreadDividerCount != null && item.unreadDividerCount! > 0)
              _UnreadPostsDivider(
                label: s.formatUnreadPosts(item.unreadDividerCount!),
              ),
            if (showSenderHeader)
              Padding(
                padding: EdgeInsets.only(
                  left: isGroupIncoming ? 38 : 6,
                  bottom: 3,
                  top: 4,
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Flexible(
                      child: Text(
                        senderLabel,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: textTheme.labelMedium?.copyWith(
                          color: bubbleColors.accent,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                    if (item.senderRole != null &&
                        item.senderRole!.isNotEmpty) ...[
                      const SizedBox(width: 6),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 6,
                          vertical: 1,
                        ),
                        decoration: BoxDecoration(
                          color: scheme.surfaceContainerHigh,
                          borderRadius: BorderRadius.circular(999),
                        ),
                        child: Text(
                          item.senderRole!,
                          style: textTheme.labelSmall?.copyWith(
                            color: scheme.onSurfaceVariant,
                            fontSize: 10,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            Row(
              mainAxisAlignment: item.outgoing
                  ? MainAxisAlignment.end
                  : MainAxisAlignment.start,
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                if (isGroupIncoming) ...[
                  if (showGroupAvatar)
                    VenireExpressiveAvatar(
                      label: senderLabel,
                      kind: VenireAvatarKind.person,
                      size: 28,
                      seed: senderSeed ?? item.id,
                    )
                  else
                    const SizedBox(width: 28),
                  const SizedBox(width: 8),
                ],
                Flexible(child: bubble),
              ],
            ),
            if (reactions.isNotEmpty)
              Transform.translate(
                offset: const Offset(0, -4),
                child: Padding(
                  padding: EdgeInsets.only(
                    left: isGroupIncoming ? 44 : 8,
                    right: item.outgoing ? 8 : 0,
                  ),
                  child: _ReactionRow(
                    reactions: reactions,
                    outgoing: item.outgoing,
                    onToggle: (emoji) => _toggleReaction(item, emoji),
                  ),
                ),
              ),
          ],
        );

        return Padding(
          key: ValueKey(item.id),
          padding: EdgeInsets.only(bottom: sameSenderAsNewer ? 4 : 10),
          child: rowBody,
        );
      },
    );
  }

  String _formatViews(int views) {
    if (views >= 1000000) return '${(views / 1000000).toStringAsFixed(1)}M';
    if (views >= 1000) return '${(views / 1000).toStringAsFixed(1)}K';
    return '$views';
  }

  bool _sameSender(TelegramMessageItem a, TelegramMessageItem b) {
    if (a.outgoing != b.outgoing) return false;
    if (a.senderId != null && b.senderId != null)
      return a.senderId == b.senderId;
    return a.senderName == b.senderName;
  }

  bool _sameDay(int aMs, int bMs) {
    final a = DateTime.fromMillisecondsSinceEpoch(aMs).toLocal();
    final b = DateTime.fromMillisecondsSinceEpoch(bMs).toLocal();
    return a.year == b.year && a.month == b.month && a.day == b.day;
  }

  String _senderLabel(TelegramUiStrings s, TelegramMessageItem item) {
    if (item.outgoing) {
      return s.youPrefix.replaceAll(':', '').replaceAll('：', '').trim();
    }
    if (item.senderName != null && item.senderName!.isNotEmpty) {
      return item.senderName!;
    }
    if (item.senderId != null) return s.senderIdFallback(item.senderId!);
    return widget.chat.title;
  }

  String _formatDay(BuildContext context, int ms) {
    final dt = DateTime.fromMillisecondsSinceEpoch(ms).toLocal();
    return MaterialLocalizations.of(context).formatMediumDate(dt);
  }

  Widget _buildModeCycleButton(
    BuildContext context,
    TelegramUiStrings s,
    ColorScheme scheme,
  ) {
    final (icon, label) = switch (widget.viewMode) {
      TelegramConversationViewMode.chat => (
        Icons.chat_bubble_outline_rounded,
        s.chatMode,
      ),
      TelegramConversationViewMode.waterfall => (
        Icons.dashboard_rounded,
        s.waterfallMode,
      ),
      TelegramConversationViewMode.feed => (
        Icons.view_agenda_rounded,
        s.feedMode,
      ),
    };
    final nextMode =
        TelegramConversationViewMode.values[(widget.viewMode.index + 1) %
            TelegramConversationViewMode.values.length];
    return Tooltip(
      message: label,
      child: FilledButton.tonalIcon(
        key: const ValueKey('telegram-view-mode-toggle'),
        onPressed: widget.sending
            ? null
            : () => widget.onViewModeChanged?.call(nextMode),
        style: FilledButton.styleFrom(
          backgroundColor: scheme.secondaryContainer.withValues(alpha: 0.72),
          foregroundColor: scheme.onSecondaryContainer,
          shape: VenireShapeTokens.pillShape,
          visualDensity: VisualDensity.compact,
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
        ),
        icon: Icon(icon, size: 17),
        label: Text(label, maxLines: 1),
      ),
    );
  }

  Widget _buildGalleryMode(
    BuildContext context,
    TelegramUiStrings s,
    ColorScheme scheme,
    TextTheme textTheme, {
    required bool waterfall,
  }) {
    final mediaItems = groupTelegramMediaMessages(widget.messages)
        .where((m) => m.isMediaWork)
        .toList();
    void openWork(TelegramMessageItem item) {
      if (!item.isMediaWork) return;
      widget.onOpenWork(item, (tag) {
        widget.searchController.text = '#$tag';
        widget.onSubmitSearch();
      });
    }

    void searchTag(String tag) {
      widget.searchController.text = '#$tag';
      widget.onSubmitSearch();
    }

    if (mediaItems.isEmpty) {
      if (widget.busy) return const Center(child: CircularProgressIndicator());
      if (widget.error != null) {
        return Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                widget.error!,
                style: textTheme.bodyMedium?.copyWith(color: scheme.error),
              ),
              const SizedBox(height: 12),
              FilledButton.tonal(
                onPressed: widget.onRefresh,
                child: Text(s.retry),
              ),
            ],
          ),
        );
      }
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                s.noMediaWorks,
                style: textTheme.bodyMedium?.copyWith(
                  color: scheme.onSurfaceVariant,
                ),
              ),
              if (widget.hasOlder) ...[
                const SizedBox(height: 12),
                FilledButton.tonal(
                  onPressed: widget.sending ? null : widget.onLoadOlder,
                  child: Text(s.olderMessages),
                ),
              ],
            ],
          ),
        ),
      );
    }

    final custom = waterfall ? widget.waterfallBuilder : widget.feedBuilder;
    if (custom != null) {
      return custom(context, mediaItems, openWork, searchTag);
    }

    final bottomInset = MediaQuery.paddingOf(context).bottom;
    if (waterfall) {
      return CustomScrollView(
        key: const ValueKey('telegram-waterfall-scroll'),
        slivers: [
          SliverPadding(
            padding: EdgeInsets.fromLTRB(
              12,
              12,
              12,
              widget.hasOlder ? 12 : 12 + bottomInset,
            ),
            sliver: VenireSliverMasonryGrid<TelegramMessageItem>.adaptive(
              items: mediaItems,
              mainAxisSpacing: 10,
              crossAxisSpacing: 10,
              itemBuilder: (context, item, _) => _buildDefaultWaterfallTile(
                context,
                s,
                scheme,
                textTheme,
                item,
                openWork,
              ),
            ),
          ),
          if (widget.hasOlder)
            SliverPadding(
              padding: EdgeInsets.fromLTRB(12, 4, 12, 24 + bottomInset),
              sliver: SliverToBoxAdapter(
                child: Center(
                  child: FilledButton.tonal(
                    onPressed: widget.busy || widget.sending
                        ? null
                        : widget.onLoadOlder,
                    child: Text(s.olderMessages),
                  ),
                ),
              ),
            ),
        ],
      );
    }

    return ListView.separated(
      key: const ValueKey('telegram-feed-scroll'),
      padding: EdgeInsets.fromLTRB(16, 12, 16, 28 + bottomInset),
      itemCount: mediaItems.length + (widget.hasOlder ? 1 : 0),
      separatorBuilder: (_, _) => const SizedBox(height: 14),
      itemBuilder: (context, index) {
        if (index >= mediaItems.length) {
          return Center(
            child: FilledButton.tonal(
              onPressed: widget.busy || widget.sending
                  ? null
                  : widget.onLoadOlder,
              child: Text(s.olderMessages),
            ),
          );
        }
        return Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 760),
            child: _buildDefaultFeedCard(
              context,
              s,
              scheme,
              textTheme,
              mediaItems[index],
              openWork,
              searchTag,
            ),
          ),
        );
      },
    );
  }

  Widget _buildDefaultWaterfallTile(
    BuildContext context,
    TelegramUiStrings s,
    ColorScheme scheme,
    TextTheme textTheme,
    TelegramMessageItem item,
    void Function(TelegramMessageItem item) openWork,
  ) {
    final media = item.isMediaGroup
        ? _buildMediaGroupCarousels(context, item, () => openWork(item))
        : widget.mediaBuilder?.call(context, item, () => openWork(item));
    final caption = item.text.trim();
    return Material(
      key: ValueKey('telegram-waterfall-card-${item.id}'),
      color: scheme.surfaceContainerHigh,
      shape: VenireShapeTokens.all(VenireShapeTokens.large),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: () => openWork(item),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          mainAxisSize: MainAxisSize.min,
          children: [
            if (media != null)
              item.isMediaGroup
                  ? _wrapMediaCountBadge(media, item.mediaCount)
                  : media,
            Padding(
              padding: const EdgeInsets.fromLTRB(10, 8, 10, 10),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  if (caption.isNotEmpty)
                    Text(
                      caption.split('\n').first,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: textTheme.labelLarge?.copyWith(
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  const SizedBox(height: 4),
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          _senderLabel(s, item),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: textTheme.labelSmall?.copyWith(
                            color: scheme.onSurfaceVariant,
                          ),
                        ),
                      ),
                      Text(
                        _formatTime(context, item.sentAtMs),
                        style: textTheme.labelSmall?.copyWith(
                          color: scheme.onSurfaceVariant,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildDefaultFeedCard(
    BuildContext context,
    TelegramUiStrings s,
    ColorScheme scheme,
    TextTheme textTheme,
    TelegramMessageItem item,
    void Function(TelegramMessageItem item) openWork,
    void Function(String tag) searchTag,
  ) {
    final media = item.isMediaGroup
        ? _buildMediaGroupCarousels(context, item, () => openWork(item))
        : widget.mediaBuilder?.call(context, item, () => openWork(item));
    final sender = _senderLabel(s, item);
    return Material(
      key: ValueKey('telegram-feed-card-${item.id}'),
      color: scheme.surfaceContainerLow,
      shape: VenireShapeTokens.all(VenireShapeTokens.large),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(14, 12, 10, 10),
            child: Row(
              children: [
                VenireExpressiveAvatar(
                  label: sender,
                  kind: widget.chat.kind.toAvatarKind(),
                  size: 36,
                  seed: item.senderId ?? item.id,
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        sender,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: textTheme.titleSmall?.copyWith(
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      Text(
                        '${_formatDay(context, item.sentAtMs)} · ${_formatTime(context, item.sentAtMs)}',
                        style: textTheme.labelSmall?.copyWith(
                          color: scheme.onSurfaceVariant,
                        ),
                      ),
                    ],
                  ),
                ),
                IconButton(
                  tooltip: s.details,
                  onPressed: () => openWork(item),
                  icon: const Icon(Icons.open_in_new_rounded, size: 18),
                ),
              ],
            ),
          ),
          if (media != null)
            InkWell(
              onTap: () => openWork(item),
              child: item.isMediaGroup
                  ? _wrapMediaCountBadge(media, item.mediaCount)
                  : media,
            ),
          if (item.text.isNotEmpty || item.tags.isNotEmpty)
            Padding(
              padding: const EdgeInsets.fromLTRB(14, 10, 14, 14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  if (item.text.isNotEmpty)
                    TelegramRichText(
                      text: item.text,
                      entities: item.entities,
                      linkAppearance: widget.linkAppearance,
                      style:
                          textTheme.bodyMedium ?? const TextStyle(fontSize: 14),
                      accentColor: scheme.primary,
                      mentionBackground: scheme.secondaryContainer.withValues(
                        alpha: 0.65,
                      ),
                      onTapTag: searchTag,
                      onTapLinkDetailed: (url, {isTextUrl = false, label}) =>
                          _handleLinkTap(
                            context,
                            s,
                            url,
                            isTextUrl: isTextUrl,
                            label: label,
                          ),
                      onSecondaryTapLink: (url) =>
                          _showLinkActionSheet(context, s, url),
                      onTapMention: widget.onTapMention,
                    ),
                  if (item.tags.isNotEmpty) ...[
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 6,
                      runSpacing: 6,
                      children: [
                        for (final tag in item.tags)
                          ActionChip(
                            label: Text('#$tag'),
                            visualDensity: VisualDensity.compact,
                            onPressed: () => searchTag(tag),
                          ),
                      ],
                    ),
                  ],
                ],
              ),
            ),
        ],
      ),
    );
  }

  Widget _wrapMediaCountBadge(Widget media, int count) {
    return Stack(
      children: [
        media,
        Positioned(
          top: 8,
          right: 8,
          child: Container(
            key: const ValueKey('telegram-media-group-badge'),
            padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
            decoration: BoxDecoration(
              color: Colors.black.withValues(alpha: 0.66),
              borderRadius: BorderRadius.circular(999),
            ),
            child: Text(
              '${count}P',
              style: const TextStyle(
                color: Colors.white,
                fontSize: 11,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
        ),
      ],
    );
  }

  String _formatTime(BuildContext context, int ms) {
    final dt = DateTime.fromMillisecondsSinceEpoch(ms).toLocal();
    return MaterialLocalizations.of(context)
        .formatTimeOfDay(TimeOfDay.fromDateTime(dt));
  }
}
