import 'package:flutter/foundation.dart';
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

/// Filter category for the Pingogram-style folder tab bar in the chat list.
enum TelegramChatFilter {
  all,
  direct,
  groups,
  channels,
}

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
    this.unreadCount = 0,
    this.unreadMentionCount = 0,
    this.pinned = false,
    this.muted = false,
    this.online = false,
    this.raw = const <String, Object?>{},
  });

  final int id;
  final String title;
  final TelegramChatKind kind;
  final String? username;
  final String? subtitle;
  final String? lastMessagePreview;
  final String? lastMessageTimeLabel;
  final int unreadCount;
  final int unreadMentionCount;
  final bool pinned;
  final bool muted;
  final bool online;

  /// Optional host-supplied raw map for zero-loss adapter round-trips.
  final Map<String, Object?> raw;
}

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

/// Typed Telegram message item for conversation threads and global search.
@immutable
class TelegramMessageItem {
  const TelegramMessageItem({
    required this.id,
    required this.chatId,
    required this.sentAtMs,
    this.senderId,
    this.senderName,
    this.outgoing = false,
    this.text = '',
    this.replyToId,
    this.forwardedFromName,
    this.views,
    this.image,
    this.video,
    this.tags = const <String>[],
    this.raw = const <String, Object?>{},
  });

  final int id;
  final int chatId;
  final int sentAtMs;
  final int? senderId;
  final String? senderName;
  final bool outgoing;
  final String text;
  final int? replyToId;
  final String? forwardedFromName;
  final int? views;
  final TelegramMediaAttachment? image;
  final TelegramMediaAttachment? video;
  final List<String> tags;
  final Map<String, Object?> raw;

  /// Only messages containing an image or video are treated as visual works.
  bool get isMediaWork => image != null || video != null;

  String get workKey => '$chatId:$id';
}

/// Paged message history result returned by [TelegramUiClient].
@immutable
class TelegramMessagePage {
  const TelegramMessagePage({
    required this.items,
    this.nextBeforeMessageId,
  });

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
  String toString() =>
      message == null ? 'TelegramUiException($code)' : 'TelegramUiException($code: $message)';
}
