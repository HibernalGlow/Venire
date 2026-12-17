import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'dart:math';

import 'package:path/path.dart' as p;
import 'package:venire_media_player/src/model/video_media_kind.dart';
import 'package:venire_media_player/src/model/web_media_source.dart';

/// A single video exposed to its WebView on a private, same-origin loopback
/// URL. HTML video cannot set per-request authentication or Referer headers.
/// The server is not a general proxy: the destination is fixed at startup, and
/// HLS manifests only register URIs explicitly listed inside that session's
/// fetched playlists.
final class WebViewVideoSession {
  WebViewVideoSession._(
    this._server,
    this._mediaUri,
    this._file,
    this._headers,
    this._mimeType,
    this._onUpstreamError,
  ) : _port = _server.port,
      _client = HttpClient()
        ..autoUncompress = false
        ..connectionTimeout = const Duration(seconds: 15);

  final HttpServer _server;
  final int _port;
  final HttpClient _client;
  final Uri? _mediaUri;
  final File? _file;
  final Map<String, String> _headers;
  final String? _mimeType;
  final void Function(String message)? _onUpstreamError;
  final _token = base64UrlEncode(
    List<int>.generate(24, (_) => _random.nextInt(256)),
  );
  static final _random = Random.secure();
  static const _upstreamHeaders = {
    'accept',
    'accept-language',
    'authorization',
    'cookie',
    'origin',
    'referer',
    'user-agent',
  };
  static const _crossOriginHlsHeaders = {
    'accept',
    'accept-language',
    'origin',
    'referer',
    'user-agent',
  };
  static const _maxHlsAssets = 4096;

  final Map<String, Uri> _hlsAssets = <String, Uri>{};
  final Map<String, String> _hlsUriToPath = <String, String>{};
  int _nextHlsAssetId = 0;
  String? _lastUpstreamError;
  bool _closed = false;

  Uri get pageUri =>
      Uri(scheme: 'http', host: '127.0.0.1', port: _port, path: '/$_token/');

  bool get isClosed => _closed;

  String? get lastUpstreamError => _lastUpstreamError;

  bool get _isInitialHls {
    if (isHlsMimeType(_mimeType)) return true;
    final uri = _mediaUri;
    if (uri != null && _looksLikeHlsPath(uri.path)) return true;
    final file = _file;
    if (file != null && _looksLikeHlsPath(file.path)) return true;
    return false;
  }

  static Future<WebViewVideoSession> start({
    required String source,
    String? downloadedPath,
    Map<String, String> headers = const {},
    String? mimeType,
    required bool autoplay,
    required String playbackError,
    bool useNativeControls = true,
    String objectFit = 'contain',
    void Function(String message)? onUpstreamError,
  }) async {
    File? file;
    if (downloadedPath != null && await File(downloadedPath).exists()) {
      file = File(downloadedPath);
    } else {
      final rejection = detectUntransferableSource(source, mimeType: mimeType);
      if (rejection != null) {
        throw FormatException(untransferableReasonMessage(rejection));
      }
      final parsed = Uri.tryParse(source);
      if (parsed != null && parsed.scheme == 'file') {
        final local = File.fromUri(parsed);
        if (await local.exists()) file = local;
      } else if (!source.startsWith('http://') &&
          !source.startsWith('https://')) {
        final local = File(source);
        if (await local.exists()) file = local;
      }
    }
    final mediaUri = file == null ? Uri.tryParse(source) : null;
    if (file == null &&
        (mediaUri == null ||
            !{'https', 'http'}.contains(mediaUri.scheme) ||
            mediaUri.host.isEmpty ||
            mediaUri.userInfo.isNotEmpty)) {
      throw const FormatException('Invalid video source');
    }
    final sanitizedHeaders = Map<String, String>.of(
      sanitizeMediaRequestHeaders(headers),
    );
    final server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
    final session = WebViewVideoSession._(
      server,
      mediaUri,
      file,
      sanitizedHeaders,
      normalizeMimeType(mimeType),
      onUpstreamError,
    );
    final document = session._document(
      autoplay: autoplay,
      error: playbackError,
      useNativeControls: useNativeControls,
      objectFit: objectFit,
    );
    server.listen((request) => unawaited(session._serve(request, document)));
    return session;
  }

  Future<void> close() async {
    if (_closed) return;
    _closed = true;
    _headers.clear();
    _hlsAssets.clear();
    _hlsUriToPath.clear();
    _client.close(force: true);
    await _server.close(force: true);
  }

  void _recordUpstreamError(String message) {
    _lastUpstreamError = message;
    _onUpstreamError?.call(message);
  }

  String _document({
    required bool autoplay,
    required String error,
    required bool useNativeControls,
    required String objectFit,
  }) {
    final safeFit = switch (objectFit) {
      'cover' || 'fill' => objectFit,
      _ => 'contain',
    };
    final mediaPath = _isInitialHls ? './media.m3u8' : './media';
    final controlsAttr = useNativeControls ? 'controls ' : '';
    final autoplayAttr = autoplay ? 'autoplay ' : '';
    return '''<!doctype html>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
html,body{margin:0;width:100%;height:100%;background:#000;color:#fff;overflow:hidden}
video{display:block;width:100%;height:100%;object-fit:$safeFit;background:#000}
p{position:absolute;top:0;inset-inline:0;text-align:center;padding:1em;font:1rem system-ui}
</style>
<video ${controlsAttr}playsinline preload="auto" $autoplayAttr></video>
<p hidden role="alert">${htmlEscape.convert(error)}</p>
<script nonce="$_token">
const video = document.querySelector('video');
let buffering = false;
function bufferedEnd() {
  try {
    if (video.buffered && video.buffered.length > 0) {
      return video.buffered.end(video.buffered.length - 1);
    }
  } catch (_) {}
  return 0;
}
function snapshot(type) {
  const err = video.error;
  return {
    type,
    playing: !video.paused && !video.ended,
    currentTime: Number.isFinite(video.currentTime) ? video.currentTime : 0,
    duration: Number.isFinite(video.duration) ? video.duration : 0,
    bufferedEnd: bufferedEnd(),
    buffering,
    ended: !!video.ended,
    volume: Number.isFinite(video.volume) ? video.volume : 1,
    muted: !!video.muted,
    rate: Number.isFinite(video.playbackRate) ? video.playbackRate : 1,
    width: video.videoWidth || 0,
    height: video.videoHeight || 0,
    errorCode: err ? err.code : 0,
    errorMessage: err && err.message ? err.message : ''
  };
}
function emit(type) {
  if (window.flutter_inappwebview && window.flutter_inappwebview.callHandler) {
    try {
      window.flutter_inappwebview.callHandler('venireMediaEvent', snapshot(type));
    } catch (_) {}
  }
}
video.addEventListener('error', () => {
  buffering = false;
  ${useNativeControls ? "document.querySelector('p').hidden = false;" : ''}
  emit('error');
});
video.addEventListener('waiting', () => { buffering = true; emit('waiting'); });
video.addEventListener('stalled', () => { buffering = true; emit('stalled'); });
video.addEventListener('playing', () => { buffering = false; emit('playing'); });
video.addEventListener('canplay', () => { buffering = false; emit('canplay'); });
for (const ev of ['loadedmetadata','pause','timeupdate','durationchange','progress','ended','ratechange','volumechange']) {
  video.addEventListener(ev, () => emit(ev));
}
window.__venirePlayer = {
  play() { const p = video.play(); if (p && p.catch) p.catch(() => {}); },
  pause() { video.pause(); },
  seek(sec) { if (Number.isFinite(sec)) { video.currentTime = Math.max(0, sec); } },
  setRate(rate) { if (Number.isFinite(rate) && rate > 0) { video.playbackRate = rate; } },
  setVolume(vol) { if (Number.isFinite(vol)) { video.volume = Math.max(0, Math.min(1, vol)); } },
  setMuted(m) { video.muted = !!m; },
  setLoop(l) { video.loop = !!l; },
  setFit(fit) { video.style.objectFit = fit; },
  dispose() {
    try {
      video.pause();
      video.removeAttribute('src');
      video.load();
    } catch (_) {}
  },
  getState() { return snapshot('state'); }
};
video.src = '$mediaPath';
</script>''';
  }

  Future<void> _serve(HttpRequest request, String document) async {
    final response = request.response;
    response.headers
      ..set(HttpHeaders.cacheControlHeader, 'no-store')
      ..set('X-Content-Type-Options', 'nosniff')
      ..set('Referrer-Policy', 'no-referrer')
      ..set('Cross-Origin-Resource-Policy', 'same-origin')
      ..set(
        'Content-Security-Policy',
        "default-src 'none'; media-src 'self' blob:; connect-src 'self'; "
            "style-src 'unsafe-inline'; script-src 'nonce-$_token'; "
            "base-uri 'none'; frame-ancestors 'none'",
      );
    try {
      if (_closed ||
          request.requestedUri.authority != pageUri.authority ||
          request.uri.hasQuery) {
        response.statusCode = HttpStatus.notFound;
      } else if (request.method != 'GET' && request.method != 'HEAD') {
        response.statusCode = HttpStatus.methodNotAllowed;
      } else if (request.uri.path == pageUri.path) {
        final bytes = utf8.encode(document);
        response.headers.contentType = ContentType.html;
        response.contentLength = bytes.length;
        if (request.method == 'GET') response.add(bytes);
      } else if (request.uri.path == '${pageUri.path}media' ||
          request.uri.path == '${pageUri.path}media.m3u8') {
        final file = _file;
        if (file == null) {
          await _streamRemote(request, _mediaUri!, allowCrossOriginHeaders: false);
        } else {
          await _streamFile(request, file);
        }
      } else if (request.uri.path.startsWith('${pageUri.path}hls/')) {
        final assetKey = request.uri.path.substring('${pageUri.path}hls/'.length);
        final assetUri = _hlsAssets[assetKey];
        if (assetUri == null) {
          response.statusCode = HttpStatus.notFound;
        } else {
          final sameOrigin =
              _mediaUri != null && assetUri.origin == _mediaUri.origin;
          await _streamRemote(
            request,
            assetUri,
            allowCrossOriginHeaders: !sameOrigin,
          );
        }
      } else {
        response.statusCode = HttpStatus.notFound;
      }
    } on TimeoutException catch (e) {
      _recordUpstreamError(e.message ?? 'Video request timed out');
      _safeSetStatus(response, HttpStatus.gatewayTimeout);
    } catch (_) {
      // Never expose a signed media URL, headers, or disk path to the page.
      _recordUpstreamError('Upstream media connection failed');
      _safeSetStatus(response, HttpStatus.badGateway);
    } finally {
      try {
        await response.close();
      } catch (_) {
        // Seeking or leaving the page cancels in-flight browser requests.
      }
    }
  }

  void _safeSetStatus(HttpResponse response, int statusCode) {
    try {
      response.statusCode = statusCode;
    } on StateError {
      // Transfer had already started before a peer closed or failed.
    }
  }

  Future<void> _streamRemote(
    HttpRequest request,
    Uri targetUri, {
    required bool allowCrossOriginHeaders,
  }) async {
    var uri = targetUri;
    final origin = uri.origin;
    final allowedHeaders = allowCrossOriginHeaders
        ? _crossOriginHlsHeaders
        : _upstreamHeaders;
    for (var redirects = 0; redirects <= 5; redirects++) {
      final upstream = await _client.openUrl(request.method, uri);
      upstream.followRedirects = false;
      for (final entry in _headers.entries) {
        if (allowedHeaders.contains(entry.key.toLowerCase())) {
          upstream.headers.set(entry.key, entry.value);
        }
      }
      upstream.headers.set(HttpHeaders.acceptEncodingHeader, 'identity');
      final range = request.headers.value(HttpHeaders.rangeHeader);
      if (range != null) upstream.headers.set(HttpHeaders.rangeHeader, range);
      final incoming = await upstream.close().timeout(
        const Duration(seconds: 20),
        onTimeout: () {
          upstream.abort();
          throw TimeoutException('Video request timed out');
        },
      );
      if (incoming.isRedirect) {
        final location = incoming.headers.value(HttpHeaders.locationHeader);
        final next = location == null ? null : uri.resolve(location);
        // Never send site headers to a different origin (including downgrades).
        await incoming.listen(null).cancel();
        final crossOriginAllowed =
            _headers.isEmpty &&
            next != null &&
            (next.scheme == 'https' ||
                (uri.scheme == 'http' && next.scheme == 'http')) &&
            next.host.isNotEmpty &&
            next.userInfo.isEmpty;
        final sameOriginAllowed =
            next != null &&
            next.scheme == uri.scheme &&
            next.userInfo.isEmpty &&
            next.origin == origin;
        if (!sameOriginAllowed && !crossOriginAllowed) {
          break;
        }
        uri = next;
        continue;
      }
      final response = request.response;
      response.statusCode = incoming.statusCode;
      if (incoming.statusCode >= 400) {
        _recordUpstreamError(
          'HTTP ${incoming.statusCode} ${incoming.reasonPhrase}'.trim(),
        );
      }
      final isHls =
          incoming.statusCode >= 200 &&
          incoming.statusCode < 300 &&
          _isHlsResponse(
            uri.path,
            incoming.headers.contentType,
            fallbackMime: _mimeType,
          );
      if (isHls) {
        final body = await utf8.decoder.bind(incoming).join();
        if (isDrmHlsPlaylist(body)) {
          _recordUpstreamError(
            'DRM-protected HLS stream cannot be played or handed off',
          );
          response.statusCode = HttpStatus.unprocessableEntity;
          return;
        }
        final rewritten = _rewriteHlsPlaylist(body, baseUri: uri);
        final bytes = utf8.encode(rewritten);
        response.headers.contentType = ContentType(
          'application',
          'vnd.apple.mpegurl',
          charset: 'utf-8',
        );
        response.contentLength = bytes.length;
        if (request.method == 'GET') response.add(bytes);
        return;
      }
      final type = incoming.headers.contentType;
      response.headers.contentType =
          type != null &&
              (type.primaryType == 'video' || type.primaryType == 'audio')
          ? type
          : _videoType(uri.path, fallbackMime: _mimeType);
      for (final name in [
        HttpHeaders.acceptRangesHeader,
        HttpHeaders.contentRangeHeader,
        HttpHeaders.contentEncodingHeader,
      ]) {
        final value = incoming.headers.value(name);
        if (value != null) response.headers.set(name, value);
      }
      response.contentLength = incoming.contentLength;
      if (request.method == 'GET') {
        await response.addStream(incoming);
      } else {
        await incoming.drain<void>();
      }
      return;
    }
    _recordUpstreamError('Upstream redirect blocked');
    request.response.statusCode = HttpStatus.badGateway;
  }

  static final RegExp _uriAttrPattern = RegExp(r'URI="([^"]+)"');

  String _rewriteHlsPlaylist(String playlist, {required Uri baseUri}) {
    final lines = const LineSplitter().convert(playlist);
    final out = StringBuffer();
    for (var i = 0; i < lines.length; i++) {
      final line = lines[i];
      final trimmed = line.trim();
      if (trimmed.isEmpty) {
        out.writeln();
      } else if (trimmed.startsWith('#')) {
        final rewrittenTag = line.replaceAllMapped(_uriAttrPattern, (match) {
          final rawRef = match.group(1)!;
          final local = _registerHlsAsset(baseUri, rawRef);
          return local == null ? match.group(0)! : 'URI="$local"';
        });
        out.writeln(rewrittenTag);
      } else {
        final local = _registerHlsAsset(baseUri, trimmed);
        out.writeln(local ?? line);
      }
    }
    return out.toString();
  }

  String? _registerHlsAsset(Uri baseUri, String rawRef) {
    final resolved = baseUri.resolve(rawRef);
    if (!{'http', 'https'}.contains(resolved.scheme) ||
        resolved.host.isEmpty ||
        resolved.userInfo.isNotEmpty) {
      return null;
    }
    final key = resolved.toString();
    final existing = _hlsUriToPath[key];
    if (existing != null) return existing;
    if (_hlsAssets.length >= _maxHlsAssets) return null;
    final ext = _safeHlsExtension(resolved.path);
    final assetKey = 'a${_nextHlsAssetId++}$ext';
    _hlsAssets[assetKey] = resolved;
    final localPath = '${pageUri.path}hls/$assetKey';
    _hlsUriToPath[key] = localPath;
    return localPath;
  }

  static String _safeHlsExtension(String path) {
    final ext = p.extension(path).toLowerCase();
    return switch (ext) {
      '.m3u8' ||
      '.ts' ||
      '.m4s' ||
      '.mp4' ||
      '.m4a' ||
      '.mp3' ||
      '.webm' ||
      '.aac' ||
      '.key' ||
      '.vtt' => ext,
      _ => '',
    };
  }

  static bool _looksLikeHlsPath(String path) =>
      p.extension(path).toLowerCase() == '.m3u8';

  static bool _isHlsResponse(
    String path,
    ContentType? contentType, {
    String? fallbackMime,
  }) {
    if (_looksLikeHlsPath(path)) return true;
    return isHlsMimeType(contentType?.mimeType) || isHlsMimeType(fallbackMime);
  }

  Future<void> _streamFile(HttpRequest request, File file) async {
    final response = request.response;
    final length = await file.length();
    final range = request.headers.value(HttpHeaders.rangeHeader);
    final selected = range == null ? (0, length) : _fileRange(range, length);
    response.headers.set(HttpHeaders.acceptRangesHeader, 'bytes');
    if (selected == null) {
      response.statusCode = HttpStatus.requestedRangeNotSatisfiable;
      response.headers.set(HttpHeaders.contentRangeHeader, 'bytes */$length');
      return;
    }
    final (start, end) = selected;
    if (range != null) {
      response.statusCode = HttpStatus.partialContent;
      response.headers.set(
        HttpHeaders.contentRangeHeader,
        'bytes $start-${end - 1}/$length',
      );
    }
    response.headers.contentType = _videoType(file.path);
    response.contentLength = end - start;
    if (request.method == 'GET' && start < end) {
      await response.addStream(file.openRead(start, end));
    }
  }

  static final _range = RegExp(r'^bytes=(\d*)-(\d*)$');

  static (int, int)? _fileRange(String range, int length) {
    final match = _range.firstMatch(range);
    if (match == null || length == 0) return null;
    final first = match[1]!;
    final last = match[2]!;
    if (first.isEmpty) {
      final suffix = int.tryParse(last);
      return suffix == null || suffix == 0
          ? null
          : (max(0, length - suffix), length);
    }
    final start = int.tryParse(first);
    final end = last.isEmpty ? length - 1 : int.tryParse(last);
    if (start == null || end == null || start >= length || start > end) {
      return null;
    }
    return (start, min(end, length - 1) + 1);
  }

  static ContentType _videoType(String path, {String? fallbackMime}) {
    final ext = extensionLower(path);
    if (ext != null) {
      final guessed = mimeTypeForExtension(ext);
      if (guessed != 'application/octet-stream') {
        return ContentType.parse(guessed);
      }
    }
    final fromSwitch = switch (p.extension(path).toLowerCase()) {
      '.mp4' || '.m4v' || '.nov' => ContentType('video', 'mp4'),
      '.webm' => ContentType('video', 'webm'),
      '.mov' => ContentType('video', 'quicktime'),
      '.ogv' => ContentType('video', 'ogg'),
      '.m3u8' => ContentType('application', 'vnd.apple.mpegurl'),
      '.ts' => ContentType('video', 'mp2t'),
      '.m4s' => ContentType('video', 'iso.segment'),
      '.m4a' => ContentType('audio', 'mp4'),
      '.aac' => ContentType('audio', 'aac'),
      '.mp3' => ContentType('audio', 'mpeg'),
      _ => null,
    };
    if (fromSwitch != null) return fromSwitch;
    final cleanFallback = normalizeMimeType(fallbackMime);
    if (cleanFallback != null &&
        (cleanFallback.startsWith('video/') ||
            cleanFallback.startsWith('audio/') ||
            isHlsMimeType(cleanFallback))) {
      try {
        return ContentType.parse(cleanFallback);
      } on FormatException {
        // Ignore malformed caller hint and fall back to binary.
      }
    }
    return ContentType.binary;
  }
}
