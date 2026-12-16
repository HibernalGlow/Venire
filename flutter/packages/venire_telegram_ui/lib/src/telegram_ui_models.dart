import 'package:flutter/foundation.dart';
import 'package:flutter/painting.dart';

import 'package:venire_design_system/venire_design_system.dart';

/// Semantic kind of a Telegram chat, mapped 1:1 to [VenireAvatarKind].
enum TelegramChatKind {
  saved,
  user,
  group,
  channel,
  forum;

  VenireAvatarKind toAvatarKind() => switch (this) {
    TelegramChatKind.saved => VenireAvatarKind.savedMessages,
    TelegramChatKind.user => VenireAvatarKind.person,
    TelegramChatKind.group => VenireAvatarKind.group,
    TelegramChatKind.channel => VenireAvatarKind.channel,
    TelegramChatKind.forum => VenireAvatarKind.forum,
  };

  static TelegramChatKind fromWire(Object? raw) => switch (raw) {
    'saved' => TelegramChatKind.saved,
    'user' => TelegramChatKind.user,
    'channel' => TelegramChatKind.channel,
    'forum' => TelegramChatKind.forum,
    _ => TelegramChatKind.group,
  };
}

/// Preview media indicator shown inline on a chat list row (Pingogram §6).
enum TelegramPreviewMediaKind { photo, video, file, link, voice }

/// Filter category for the Pingogram-style floating folder tab bar.
enum TelegramChatFilter { all, direct, groups, channels }

/// Visual browsing mode for a Telegram conversation pane.
enum TelegramConversationViewMode {
  /// Pingogram-style M3 Expressive message bubble timeline.
  chat,

  /// Multi-column masonry waterfall gallery for media (images & videos).
  waterfall,

  /// Social stream feed for browsing media posts with full captions and tags.
  feed,
}

/// Typed chat list entry decoupled from any specific backend protocol.
@immutable
class TelegramChatItem {
  const TelegramChatItem({
    required this.id,
    required this.title,
    required this.kind,
    this.username,
    this.subtitle,
    this.lastMessagePreview,
    this.lastMessageTimeLabel,
    this.lastMessageAtMs,
    this.unreadCount = 0,
    this.unreadMentionCount = 0,
    this.pinned = false,
    this.muted = false,
    this.online = false,
    this.verified = false,
    this.scam = false,
    this.secret = false,
    this.typing = false,
    this.typingLabel,
    this.draftText,
    this.lastMessageOutgoing = false,
    this.lastMessageRead = false,
    this.lastMessageFailed = false,
    this.lastMessageMediaKind,
    this.pinnedMessagePreview,
    this.pinnedMessageCount = 0,
    this.pinnedMessageIndex = 0,
    this.archived = false,
    this.onlineCount,
    this.memberCount,
    this.avatarBytes,
    this.raw = const <String, Object?>{},
  });

  final int id;
  final String title;
  final TelegramChatKind kind;
  final String? username;
  final String? subtitle;
  final String? lastMessagePreview;
  final String? lastMessageTimeLabel;
  final int? lastMessageAtMs;
  final int unreadCount;
  final int unreadMentionCount;
  final bool pinned;
  final bool muted;
  final bool online;
  final bool verified;
  final bool scam;
  final bool secret;
  final bool typing;
  final String? typingLabel;
  final String? draftText;
  final bool lastMessageOutgoing;
  final bool lastMessageRead;
  final bool lastMessageFailed;
  final TelegramPreviewMediaKind? lastMessageMediaKind;
  final String? pinnedMessagePreview;
  final int pinnedMessageCount;
  final int pinnedMessageIndex;
  final bool archived;
  final int? onlineCount;
  final int? memberCount;
  final Uint8List? avatarBytes;

  /// Optional host-supplied raw map for zero-loss adapter round-trips.
  final Map<String, Object?> raw;

  TelegramChatItem copyWith({
    int? unreadCount,
    int? unreadMentionCount,
    bool? pinned,
    bool? muted,
    bool? archived,
    String? lastMessagePreview,
    String? lastMessageTimeLabel,
    int? lastMessageAtMs,
    Uint8List? avatarBytes,
  }) => TelegramChatItem(
    id: id,
    title: title,
    kind: kind,
    username: username,
    subtitle: subtitle,
    lastMessagePreview: lastMessagePreview ?? this.lastMessagePreview,
    lastMessageTimeLabel: lastMessageTimeLabel ?? this.lastMessageTimeLabel,
    lastMessageAtMs: lastMessageAtMs ?? this.lastMessageAtMs,
    unreadCount: unreadCount ?? this.unreadCount,
    unreadMentionCount: unreadMentionCount ?? this.unreadMentionCount,
    pinned: pinned ?? this.pinned,
    muted: muted ?? this.muted,
    online: online,
    verified: verified,
    scam: scam,
    secret: secret,
    typing: typing,
    typingLabel: typingLabel,
    draftText: draftText,
    lastMessageOutgoing: lastMessageOutgoing,
    lastMessageRead: lastMessageRead,
    lastMessageFailed: lastMessageFailed,
    lastMessageMediaKind: lastMessageMediaKind,
    pinnedMessagePreview: pinnedMessagePreview,
    pinnedMessageCount: pinnedMessageCount,
    pinnedMessageIndex: pinnedMessageIndex,
    archived: archived ?? this.archived,
    onlineCount: onlineCount,
    memberCount: memberCount,
    avatarBytes: avatarBytes ?? this.avatarBytes,
    raw: raw,
  );
}

/// Host callback for saving a Telegram message query as a workspace bubble.
/// A null [chat] identifies a global search. Channel searches include the chat.
typedef TelegramSaveSearchAsBubble = void Function(
  String query,
  TelegramChatItem? chat,
);

/// Typed media metadata attached to a Telegram message.
@immutable
class TelegramMediaAttachment {
  const TelegramMediaAttachment({
    required this.isVideo,
    this.width,
    this.height,
    this.durationMs,
    this.sizeBytes,
    this.hasSpoiler = false,
    this.hasCover = true,
  });

  final bool isVideo;
  final int? width;
  final int? height;
  final int? durationMs;
  final int? sizeBytes;
  final bool hasSpoiler;
  final bool hasCover;

  double get aspectRatio {
    final w = width ?? 0;
    final h = height ?? 0;
    if (w > 0 && h > 0) return (w / h).clamp(0.55, 2.2);
    return 16 / 9;
  }
}

/// Typed document / file attachment rendered in Pingogram channel/chat file rows.
@immutable
class TelegramDocumentAttachment {
  const TelegramDocumentAttachment({
    required this.fileName,
    this.sizeLabel,
    this.mimeType,
  });

  final String fileName;
  final String? sizeLabel;
  final String? mimeType;
}

/// Typed link preview card inside a message bubble.
@immutable
class TelegramLinkPreview {
  const TelegramLinkPreview({
    required this.siteName,
    required this.title,
    this.description,
    this.url,
  });

  final String siteName;
  final String title;
  final String? description;
  final String? url;
}

/// Server-provided Telegram message text entity kind (UTF-16 offsets).
enum TelegramTextEntityKind {
  url,
  textUrl,
  mention,
  mentionName,
  hashtag,
  cashtag,
  botCommand,
  email,
  phone,
  bold,
  italic,
  underline,
  strike,
  code,
  pre,
  spoiler,
  blockquote;

  static TelegramTextEntityKind? fromWire(Object? raw) => switch (raw) {
    'url' => TelegramTextEntityKind.url,
    'text_url' => TelegramTextEntityKind.textUrl,
    'mention' => TelegramTextEntityKind.mention,
    'mention_name' => TelegramTextEntityKind.mentionName,
    'hashtag' => TelegramTextEntityKind.hashtag,
    'cashtag' => TelegramTextEntityKind.cashtag,
    'bot_command' => TelegramTextEntityKind.botCommand,
    'email' => TelegramTextEntityKind.email,
    'phone' => TelegramTextEntityKind.phone,
    'bold' => TelegramTextEntityKind.bold,
    'italic' => TelegramTextEntityKind.italic,
    'underline' => TelegramTextEntityKind.underline,
    'strike' => TelegramTextEntityKind.strike,
    'code' => TelegramTextEntityKind.code,
    'pre' => TelegramTextEntityKind.pre,
    'spoiler' => TelegramTextEntityKind.spoiler,
    'blockquote' => TelegramTextEntityKind.blockquote,
    _ => null,
  };
}

/// Formatted text entity carried by a Telegram message (UTF-16 code units).
@immutable
class TelegramTextEntity {
  const TelegramTextEntity({
    required this.kind,
    required this.offset,
    required this.length,
    this.url,
    this.userId,
  });

  final TelegramTextEntityKind kind;
  final int offset;
  final int length;
  final String? url;
  final int? userId;
}

/// Visual style for inline links inside message bubbles (Pingogram-inspired).
enum TelegramLinkDisplayStyle {
  /// Colored text with underline (Pingogram default for a11y).
  underline,

  /// Expressive M3 tonal pill chip.
  pill,

  /// Semi-bold accent color without underline.
  bold,

  /// Dotted subtle underline.
  subtle,
}

/// Presentation style for link preview cards attached to messages.
enum TelegramLinkPreviewStyle {
  /// Full Pingogram accent-bar card with site, title, and description.
  card,

  /// Compact single-row link preview banner.
  compact,

  /// Hide link preview cards inside message bubbles.
  hidden,
}

/// Customizable styling and safety behavior for links in Telegram messages.
@immutable
class TelegramLinkAppearance {
  const TelegramLinkAppearance({
    this.linkStyle = TelegramLinkDisplayStyle.underline,
    this.previewStyle = TelegramLinkPreviewStyle.card,
    this.confirmExternalLinks = false,
    this.linkColor,
    this.accentBarWidth = 3.5,
  });

  final TelegramLinkDisplayStyle linkStyle;
  final TelegramLinkPreviewStyle previewStyle;
  final bool confirmExternalLinks;
  final Color? linkColor;
  final double accentBarWidth;

  TelegramLinkAppearance copyWith({
    TelegramLinkDisplayStyle? linkStyle,
    TelegramLinkPreviewStyle? previewStyle,
    bool? confirmExternalLinks,
    Color? linkColor,
    double? accentBarWidth,
  }) => TelegramLinkAppearance(
    linkStyle: linkStyle ?? this.linkStyle,
    previewStyle: previewStyle ?? this.previewStyle,
    confirmExternalLinks: confirmExternalLinks ?? this.confirmExternalLinks,
    linkColor: linkColor ?? this.linkColor,
    accentBarWidth: accentBarWidth ?? this.accentBarWidth,
  );
}

/// Reaction badge attached to a message bubble.
@immutable
class TelegramMessageReaction {
  const TelegramMessageReaction({
    required this.emoji,
    required this.count,
    this.chosen = false,
  });

  final String emoji;
  final int count;
  final bool chosen;

  TelegramMessageReaction copyWith({int? count, bool? chosen}) =>
      TelegramMessageReaction(
        emoji: emoji,
        count: count ?? this.count,
        chosen: chosen ?? this.chosen,
      );
}

/// Typed Telegram message item for conversation threads and global search.
@immutable
class TelegramMessageItem {
  const TelegramMessageItem({
    required this.id,
    required this.chatId,
    required this.sentAtMs,
    this.senderId,
    this.senderName,
    this.senderRole,
    this.outgoing = false,
    this.text = '',
    this.replyToId,
    this.replyToSenderName,
    this.replyToPreview,
    this.forwardedFromName,
    this.views,
    this.groupedId,
    this.groupItems = const <TelegramMessageItem>[],
    this.image,
    this.video,
    this.document,
    this.linkPreview,
    this.entities = const <TelegramTextEntity>[],
    this.reactions = const <TelegramMessageReaction>[],
    this.edited = false,
    this.read = true,
    this.pinned = false,
    this.mentionsMe = false,
    this.unreadDividerCount,
    this.tags = const <String>[],
    this.raw = const <String, Object?>{},
  });

  final int id;
  final int chatId;
  final int sentAtMs;
  final int? senderId;
  final String? senderName;
  final String? senderRole;
  final bool outgoing;
  final String text;
  final int? replyToId;
  final String? replyToSenderName;
  final String? replyToPreview;
  final String? forwardedFromName;
  final int? views;
  final int? groupedId;
  final List<TelegramMessageItem> groupItems;
  final TelegramMediaAttachment? image;
  final TelegramMediaAttachment? video;
  final TelegramDocumentAttachment? document;
  final TelegramLinkPreview? linkPreview;
  final List<TelegramTextEntity> entities;
  final List<TelegramMessageReaction> reactions;
  final bool edited;
  final bool read;
  final bool pinned;
  final bool mentionsMe;
  final int? unreadDividerCount;
  final List<String> tags;
  final Map<String, Object?> raw;

  /// Only messages containing an image or video are treated as visual works.
  bool get isMediaWork =>
      image != null ||
      video != null ||
      groupItems.any((m) => m.image != null || m.video != null);

  /// Whether this message represents a merged multi-media album/work.
  bool get isMediaGroup => groupItems.length > 1;

  /// Total number of media items in this message or album.
  int get mediaCount =>
      groupItems.isNotEmpty ? groupItems.length : (isMediaWork ? 1 : 0);

  /// Chronological list of media items contained in this work.
  List<TelegramMessageItem> get effectiveMediaItems => groupItems.isNotEmpty
      ? groupItems
      : (isMediaWork ? <TelegramMessageItem>[this] : const []);

  String get workKey => '$chatId:$id';
}

/// Groups multi-media Telegram messages (albums with a shared [groupedId] or
/// batch-forwarded media messages sent together from the same forward source)
/// into single multi-media [TelegramMessageItem] works.
///
/// Expects [messages] in reverse-chronological order (newest first) and
/// preserves that ordering while sorting each group's [groupItems] in
/// chronological ascending order by message ID. Idempotent if called repeatedly.
List<TelegramMessageItem> groupTelegramMediaMessages(
  List<TelegramMessageItem> messages,
) {
  if (messages.length <= 1) return List<TelegramMessageItem>.of(messages);

  // Flatten any previously grouped items so incremental pagination merges
  // albums split across page boundaries cleanly.
  final flat = <TelegramMessageItem>[];
  for (final item in messages) {
    if (item.groupItems.length > 1) {
      flat.addAll(item.groupItems.reversed);
    } else {
      flat.add(item);
    }
  }

  // Pass 1: authoritative MTProto groupedId merging within the same chat.
  final byGroupKey = <(int, int), List<TelegramMessageItem>>{};
  for (final item in flat) {
    final gid = item.groupedId;
    if (gid != null && item.isMediaWork) {
      byGroupKey.putIfAbsent((item.chatId, gid), () => []).add(item);
    }
  }

  final pass1 = <TelegramMessageItem>[];
  final emittedGroupKeys = <(int, int)>{};
  for (final item in flat) {
    final gid = item.groupedId;
    if (gid != null && item.isMediaWork) {
      final key = (item.chatId, gid);
      if (!emittedGroupKeys.add(key)) continue;
      final members = byGroupKey[key]!;
      pass1.add(
        members.length > 1 ? _mergeTelegramMediaGroup(members) : members.first,
      );
    } else {
      pass1.add(item);
    }
  }

  // Pass 2: batch-forwarded media without groupedId (e.g. forwarding multiple
  // individual videos/photos in a single forward action).
  final result = <TelegramMessageItem>[];
  var i = 0;
  while (i < pass1.length) {
    final anchor = pass1[i];
    if (!anchor.isMediaWork ||
        anchor.groupedId != null ||
        anchor.isMediaGroup) {
      result.add(anchor);
      i++;
      continue;
    }
    final anchorForward = _telegramForwardSourceKey(anchor);
    if (anchorForward == null) {
      result.add(anchor);
      i++;
      continue;
    }

    final batch = <TelegramMessageItem>[anchor];
    var batchHasCaption = anchor.text.trim().isNotEmpty;
    var j = i + 1;
    while (j < pass1.length) {
      final next = pass1[j];
      if (!next.isMediaWork ||
          next.groupedId != null ||
          next.isMediaGroup ||
          next.chatId != anchor.chatId ||
          next.outgoing != anchor.outgoing ||
          !_sameTelegramSender(anchor, next) ||
          _telegramForwardSourceKey(next) != anchorForward) {
        break;
      }
      final prev = batch.last;
      if ((prev.sentAtMs - next.sentAtMs).abs() > 2000) break;
      final nextHasCaption = next.text.trim().isNotEmpty;
      if (batchHasCaption && nextHasCaption) break;
      batch.add(next);
      if (nextHasCaption) batchHasCaption = true;
      j++;
    }

    result.add(batch.length > 1 ? _mergeTelegramMediaGroup(batch) : anchor);
    i = j;
  }

  return result;
}

String? _telegramForwardSourceKey(TelegramMessageItem item) {
  final rawId = item.raw['forwardedFromId'];
  if (rawId != null) return 'id:$rawId';
  final name = item.forwardedFromName?.trim();
  if (name != null && name.isNotEmpty) return 'name:$name';
  return null;
}

bool _sameTelegramSender(TelegramMessageItem a, TelegramMessageItem b) {
  if (a.senderId != null && b.senderId != null) return a.senderId == b.senderId;
  return a.senderName == b.senderName;
}

TelegramMessageItem _mergeTelegramMediaGroup(
  List<TelegramMessageItem> rawMembers,
) {
  final members = List<TelegramMessageItem>.of(rawMembers)
    ..sort((a, b) => a.id.compareTo(b.id));
  final primary = members.first;
  final captionSource = members.firstWhere(
    (m) => m.text.trim().isNotEmpty,
    orElse: () => primary,
  );
  final replySource = members.firstWhere(
    (m) => m.replyToId != null,
    orElse: () => primary,
  );
  final linkSource = members.firstWhere(
    (m) => m.linkPreview != null,
    orElse: () => primary,
  );
  final reactionsSource = members.firstWhere(
    (m) => m.reactions.isNotEmpty,
    orElse: () => primary,
  );

  final mergedTags = <String>[];
  final seenTags = <String>{};
  int? maxViews;
  int? unreadDivider;
  var edited = false;
  var read = true;
  var pinned = false;
  var mentionsMe = false;
  for (final m in members) {
    for (final tag in m.tags) {
      if (seenTags.add(tag)) mergedTags.add(tag);
    }
    if (m.views != null && (maxViews == null || m.views! > maxViews)) {
      maxViews = m.views;
    }
    unreadDivider ??= m.unreadDividerCount;
    if (m.edited) edited = true;
    if (!m.read) read = false;
    if (m.pinned) pinned = true;
    if (m.mentionsMe) mentionsMe = true;
  }

  final mergedRaw = <String, Object?>{
    ...primary.raw,
    'text': captionSource.text,
    if (captionSource.raw['work'] != null) 'work': captionSource.raw['work'],
    if (primary.groupedId != null) 'groupedId': primary.groupedId,
    if (maxViews != null) 'views': maxViews,
    'groupItems': <Map<String, Object?>>[
      for (final m in members) m.raw,
    ],
  };

  return TelegramMessageItem(
    id: primary.id,
    chatId: primary.chatId,
    sentAtMs: members.last.sentAtMs,
    senderId: primary.senderId,
    senderName: primary.senderName,
    senderRole: primary.senderRole,
    outgoing: primary.outgoing,
    text: captionSource.text,
    replyToId: replySource.replyToId,
    replyToSenderName: replySource.replyToSenderName,
    replyToPreview: replySource.replyToPreview,
    forwardedFromName: primary.forwardedFromName,
    views: maxViews,
    groupedId: primary.groupedId,
    groupItems: List<TelegramMessageItem>.unmodifiable(members),
    image: primary.image,
    video: primary.video,
    document: primary.document,
    linkPreview: linkSource.linkPreview,
    entities: captionSource.entities,
    reactions: reactionsSource.reactions,
    edited: edited,
    read: read,
    pinned: pinned,
    mentionsMe: mentionsMe,
    unreadDividerCount: unreadDivider,
    tags: List<String>.unmodifiable(mergedTags),
    raw: mergedRaw,
  );
}

/// Paged message history result returned by [TelegramUiClient].
@immutable
class TelegramMessagePage {
  const TelegramMessagePage({required this.items, this.nextBeforeMessageId});

  final List<TelegramMessageItem> items;
  final int? nextBeforeMessageId;
}

/// Auth step state returned by [TelegramUiClient].
enum TelegramAuthStage {
  checking,
  signedOut,
  codeRequired,
  passwordRequired,
  authenticated,
}

/// Image payload returned by [TelegramUiClient.loadMessageImage].
@immutable
class TelegramImagePayload {
  const TelegramImagePayload({required this.bytes});

  final Uint8List bytes;
}

/// Typed exception for surfacing public error codes from any backend adapter.
class TelegramUiException implements Exception {
  const TelegramUiException(this.code, [this.message]);

  final String code;
  final String? message;

  @override
  String toString() => message == null
      ? 'TelegramUiException($code)'
      : 'TelegramUiException($code: $message)';
}
