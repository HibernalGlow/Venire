import 'telegram_ui_models.dart';

/// Backend-agnostic contract consumed by `venire_telegram_ui`.
///
/// Any host application (Ptilo via Rust FRB, a standalone TDLib client, or a
/// synthetic test harness) implements this interface without leaking host
/// types into the UI package.
abstract interface class TelegramUiClient {
  /// Returns `true` if the user is currently authenticated.
  Future<bool> checkAuthenticated();

  /// Requests a login verification code for [phone].
  Future<void> requestCode(String phone);

  /// Submits the verification [code]. Returns `true` if a 2FA password is
  /// still required, or `false` when authentication is complete.
  Future<bool> submitCode(String code);

  /// Submits the 2FA cloud [password].
  Future<void> submitPassword(String password);

  /// Logs out of the current Telegram session.
  Future<void> logout();

  /// Lists the user's chats.
  Future<List<TelegramChatItem>> listChats();

  /// Searches chats by [query].
  Future<List<TelegramChatItem>> searchChats(String query);

  /// Fetches message history for [chatId], optionally older than
  /// [beforeMessageId].
  Future<TelegramMessagePage> loadHistory(
    int chatId, {
    int? beforeMessageId,
  });

  /// Searches messages globally or inside [chatId].
  Future<List<TelegramMessageItem>> searchMessages(
    String query, {
    int? chatId,
  });

  /// Sends a single text message to [chatId] and returns the created message.
  Future<TelegramMessageItem> sendText(int chatId, String text);

  /// Loads preview or full image bytes for a message media attachment.
  Future<TelegramImagePayload> loadMessageImage(
    int chatId,
    int messageId, {
    bool full = false,
  });
}
