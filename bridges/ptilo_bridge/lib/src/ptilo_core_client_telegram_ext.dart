import 'dart:typed_data';

import 'ptilo_bridge_models.dart';
import 'ptilo_core_client.dart';

/// Signed chat IDs and opaque authentication steps come from the Rust service.
/// Never send secrets via a generic fallback or retry a write in this adapter.
extension PtiloCoreClientTelegramExt on PtiloCoreClient {
  Future<Map<String, Object?>> _telegram(
    String operation, [
    Map<String, Object?> params = const {},
  ]) async {
    final response = await transport.invoke('telegram.$operation', params);
    if (response.result
        case {'ok': true, 'data': final Map<String, Object?> data}
        when response.ok) {
      return data;
    }
    throw response.error ??
        PtiloBridgeError(
          code: operation == 'messages.send'
              ? 'SEND_RESULT_UNKNOWN'
              : 'TELEGRAM_INVALID_RESPONSE',
          message: 'Telegram response unavailable',
        );
  }

  Future<Map<String, Object?>> telegramStatus() => _telegram('auth.status');

  Future<Map<String, Object?>> telegramRequestCode(String phone) =>
      _telegram('auth.request_code', {'phone': phone});

  Future<Map<String, Object?>> telegramSubmitCode(String code) =>
      _telegram('auth.submit_code', {'code': code});

  Future<Map<String, Object?>> telegramSubmitPassword(String password) =>
      _telegram('auth.submit_password', {'password': password});

  Future<Map<String, Object?>> telegramLogout() => _telegram('auth.logout');

  Future<Map<String, Object?>> telegramChats({int? limit}) =>
      _telegram('chats.list', {if (limit != null) 'limit': limit});

  Future<Map<String, Object?>> telegramSearchChats(
    String query, {
    int? limit,
  }) => _telegram('chats.search', {
    'query': query,
    if (limit != null) 'limit': limit,
  });

  Future<Uint8List?> telegramChatPhoto(int chatId) async {
    final data = await _telegram('chats.photo', {'chatId': chatId});
    final bytes = data['bytes'];
    if (bytes == null) return null;
    if (bytes is Uint8List && bytes.isNotEmpty) return bytes;
    throw const PtiloBridgeError(
      code: 'TELEGRAM_INVALID_RESPONSE',
      message: 'Chat photo unavailable',
    );
  }

  Future<Map<String, Object?>> telegramSearchMessages(
    String query, {
    int? chatId,
    int? limit,
  }) => _telegram('messages.search', {
    'query': query,
    if (chatId != null) 'chatId': chatId,
    if (limit != null) 'limit': limit,
  });

  Future<Map<String, Object?>> telegramHistory(
    int chatId, {
    int? beforeMessageId,
    int? limit,
  }) => _telegram('messages.history', {
    'chatId': chatId,
    if (beforeMessageId != null) 'beforeMessageId': beforeMessageId,
    if (limit != null) 'limit': limit,
  });

  Future<Uint8List> telegramMessageImage(
    int chatId,
    int messageId, {
    required bool full,
  }) async {
    final data = await _telegram('messages.image', {
      'chatId': chatId,
      'messageId': messageId,
      'full': full,
    });
    final bytes = data['bytes'];
    if (bytes is Uint8List && bytes.isNotEmpty) return bytes;
    throw const PtiloBridgeError(
      code: 'TELEGRAM_INVALID_RESPONSE',
      message: 'Image unavailable',
    );
  }

  Future<({String id, String url})> telegramOpenVideo(
    int chatId,
    int messageId,
  ) async {
    final data = await _telegram('messages.video', {
      'chatId': chatId,
      'messageId': messageId,
    });
    if (data case {'id': final String id, 'url': final String url}) {
      final uri = Uri.tryParse(url);
      if (uri != null &&
          uri.scheme == 'http' &&
          uri.host == '127.0.0.1' &&
          uri.hasPort &&
          uri.userInfo.isEmpty &&
          !uri.hasQuery &&
          !uri.hasFragment &&
          RegExp(r'^[a-f0-9]{48}$').hasMatch(id) &&
          uri.path == '/$id/media') {
        return (id: id, url: url);
      }
    }
    throw const PtiloBridgeError(
      code: 'TELEGRAM_INVALID_RESPONSE',
      message: 'Video unavailable',
    );
  }

  Future<void> telegramCloseVideo(String id) async {
    await _telegram('messages.video.close', {'id': id});
  }

  Future<Map<String, Object?>> telegramSendText(int chatId, String text) =>
      _telegram('messages.send', {'chatId': chatId, 'text': text});
}
