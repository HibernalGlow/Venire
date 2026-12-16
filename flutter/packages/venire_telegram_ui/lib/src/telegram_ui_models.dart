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
  bool get isMediaWork => image != null || video != null;

  String get workKey => '$chatId:$id';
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
