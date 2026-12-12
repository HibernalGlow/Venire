import 'dart:convert';
import 'dart:io';

import 'package:fushi_cli/fushi_cli.dart';

/// Opens the installed Fushi desktop player using its public control CLI.
/// The desktop app owns its playback window, library, and native services.
class FushiDesktopPlayer {
  const FushiDesktopPlayer({this.environment});

  final Map<String, String>? environment;

  bool get isSupported =>
      Platform.isMacOS || Platform.isWindows || Platform.isLinux;

  Future<void> open({
    required String source,
    required Duration? position,
    Map<String, String> headers = const {},
  }) async {
    if (!isSupported) throw const FushiDesktopOpenException();
    final Uri? uri = Uri.tryParse(source);
    final isHttp =
        uri != null &&
        (uri.scheme == 'http' || uri.scheme == 'https') &&
        uri.host.isNotEmpty;
    final normalizedHeaders = <String, String>{
      for (final header in headers.entries)
        header.key.toLowerCase(): header.value,
    };
    if (normalizedHeaders.keys.any(
      (key) => !isHttp || (key != 'referer' && key != 'user-agent'),
    )) {
      throw const FushiDesktopOpenException(unsupportedHeaders: true);
    }
    final String? key;
    if (isHttp) {
      final result = await _command([
        'url',
        'import',
        if (normalizedHeaders['referer'] case final referer?)
          '--referer=$referer',
        if (normalizedHeaders['user-agent'] case final userAgent?)
          '--user-agent=$userAgent',
        '--',
        source,
      ]);
      key = switch (result['key']) {
        final String videoKey => videoKey,
        _ => null,
      };
    } else {
      if (uri != null &&
          uri.hasScheme &&
          uri.scheme != 'file' &&
          !(Platform.isWindows && uri.scheme.length == 1)) {
        throw const FushiDesktopOpenException();
      }
      final file = uri?.scheme == 'file' ? File.fromUri(uri!) : File(source);
      if (!await file.exists()) throw const FushiDesktopOpenException();
      final result = await _command([
        'library',
        'import',
        '--kind=video',
        '--',
        file.absolute.path,
      ]);
      key = switch (result['results']) {
        [{'keys': [final String videoKey]}] => videoKey,
        _ => null,
      };
    }
    if (key == null || !key.startsWith('video:')) {
      throw const FushiDesktopOpenException();
    }
    final opened = await _command([
      'library',
      'open',
      if (position != null && position >= Duration.zero)
        '--at=${(position.inMilliseconds / 1000).toStringAsFixed(3)}',
      '--',
      key,
    ]);
    if (opened['opened'] != true || opened['key'] != key) {
      throw const FushiDesktopOpenException();
    }
  }

  Future<Map<String, Object?>> _command(List<String> command) async {
    final output = StringBuffer();
    final status = await runFushiCli(
      ['--json', '--timeout=20', ...command],
      environment: environment,
      out: output,
      err: StringBuffer(),
    );
    if (status != 0) throw const FushiDesktopOpenException();
    try {
      if (jsonDecode(output.toString()) case final Map<String, Object?> body) {
        return body;
      }
    } on FormatException {
      throw const FushiDesktopOpenException();
    }
    throw const FushiDesktopOpenException();
  }
}

class FushiDesktopOpenException implements Exception {
  const FushiDesktopOpenException({this.unsupportedHeaders = false});

  final bool unsupportedHeaders;
}
