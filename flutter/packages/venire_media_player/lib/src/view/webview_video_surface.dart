import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter_inappwebview/flutter_inappwebview.dart';

import 'package:venire_media_player/src/controller/webview_video_transport.dart';
import 'package:venire_media_player/src/service/webview_video_session.dart';

/// Platform WebView video surface.
///
/// Supports two modes:
/// 1. [WebViewVideoSurface.transport] — driven by [WebViewVideoTransport] and
///    controlled by the unified Flutter [VideoControlOverlay].
/// 2. Default constructor — standalone emergency HTML `<video controls>` player.
class WebViewVideoSurface extends StatefulWidget {
  const WebViewVideoSurface({
    super.key,
    required this.source,
    required this.autoplay,
    required this.playbackError,
    this.headers = const {},
    this.findDownloadedPath,
    this.fit = BoxFit.contain,
  }) : transport = null;

  const WebViewVideoSurface.transport({
    super.key,
    required WebViewVideoTransport this.transport,
    required this.autoplay,
    required this.playbackError,
    this.fit = BoxFit.contain,
  }) : source = '',
       headers = const {},
       findDownloadedPath = null;

  final WebViewVideoTransport? transport;
  final String source;
  final bool autoplay;
  final String playbackError;
  final Map<String, String> headers;
  final Future<String?> Function()? findDownloadedPath;
  final BoxFit fit;

  // Platforms with an embedded WebView in the application's current plugin.
  static bool get isSupported =>
      !kIsWeb &&
      switch (defaultTargetPlatform) {
        TargetPlatform.android ||
        TargetPlatform.iOS ||
        TargetPlatform.macOS ||
        TargetPlatform.windows => true,
        _ => false,
      };

  @override
  State<WebViewVideoSurface> createState() => _WebViewVideoSurfaceState();
}

class _WebViewVideoSurfaceState extends State<WebViewVideoSurface> {
  WebViewVideoSession? _standaloneSession;
  InAppWebViewController? _webController;
  WebViewJsExecutor? _attachedExecutor;
  bool _failed = false;

  bool get _isTransportMode => widget.transport != null;

  String get _cssFit => switch (widget.fit) {
    BoxFit.cover => 'cover',
    BoxFit.fill => 'fill',
    _ => 'contain',
  };

  @override
  void initState() {
    super.initState();
    if (!WebViewVideoSurface.isSupported) {
      _failed = true;
      widget.transport?.reportSurfaceFailure(
        'WebView playback is not supported on this platform',
      );
      return;
    }
    if (!_isTransportMode) {
      unawaited(_openStandalone());
    }
  }

  @override
  void didUpdateWidget(WebViewVideoSurface oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.fit != widget.fit && _webController != null) {
      unawaited(
        _safeEval("window.__venirePlayer?.setFit('$_cssFit');"),
      );
    }
    if (oldWidget.transport != widget.transport) {
      final executor = _attachedExecutor;
      if (executor != null) {
        oldWidget.transport?.detachBridge(executor);
        widget.transport?.attachBridge(executor);
      }
    }
  }

  Future<void> _openStandalone() async {
    try {
      String? path;
      try {
        path = await widget.findDownloadedPath?.call();
      } catch (_) {
        // A failing cache lookup must not prevent network playback.
      }
      if (!mounted) return;
      final session = await WebViewVideoSession.start(
        source: widget.source,
        headers: widget.headers,
        downloadedPath: path,
        autoplay: widget.autoplay,
        playbackError: widget.playbackError,
        objectFit: _cssFit,
      );
      if (!mounted) {
        await session.close();
        return;
      }
      setState(() => _standaloneSession = session);
    } catch (_) {
      _failStandalone();
    }
  }

  void _failStandalone() {
    if (!mounted || _failed) return;
    final session = _standaloneSession;
    setState(() {
      _failed = true;
      _standaloneSession = null;
    });
    if (session != null) unawaited(session.close());
  }

  Future<void> _safeEval(String script) async {
    final controller = _webController;
    if (controller == null) return;
    try {
      await controller.evaluateJavascript(source: script);
    } catch (_) {}
  }

  @override
  void dispose() {
    final executor = _attachedExecutor;
    if (executor != null) {
      widget.transport?.detachBridge(executor);
      _attachedExecutor = null;
    }
    final web = _webController;
    _webController = null;
    if (web != null) {
      unawaited(
        web
            .evaluateJavascript(source: 'window.__venirePlayer?.dispose();')
            .catchError((_) => null),
      );
    }
    final session = _standaloneSession;
    _standaloneSession = null;
    if (session != null) unawaited(session.close());
    super.dispose();
  }

  Widget _buildWebView(Uri pageUri) {
    final url = pageUri.toString();
    final webView = InAppWebView(
      key: ValueKey(url),
      initialUrlRequest: URLRequest(url: WebUri(url)),
      initialSettings: InAppWebViewSettings(
        transparentBackground: true,
        useShouldOverrideUrlLoading: true,
        allowsInlineMediaPlayback: true,
        mediaPlaybackRequiresUserGesture: !widget.autoplay,
        allowFileAccess: false,
        allowContentAccess: false,
        disableContextMenu: true,
        useOnRenderProcessGone: true,
        allowsAirPlayForMediaPlayback: false,
        allowsLinkPreview: false,
        isInspectable: kDebugMode,
      ),
      onWebViewCreated: (controller) {
        _webController = controller;
        final transport = widget.transport;
        if (transport == null) return;
        controller.addJavaScriptHandler(
          handlerName: 'venireMediaEvent',
          callback: (args) {
            if (args.isNotEmpty && args.first is Map) {
              final raw = args.first as Map;
              transport.handleJsEvent(<String, Object?>{
                for (final entry in raw.entries)
                  if (entry.key is String) entry.key as String: entry.value,
              });
            }
            return null;
          },
        );
        final executor = _attachedExecutor = (String script) async {
          await _safeEval(script);
        };
        transport.attachBridge(executor);
      },
      onLoadStop: (_, _) {
        if (_isTransportMode) {
          unawaited(_safeEval("window.__venirePlayer?.setFit('$_cssFit');"));
        }
      },
      shouldOverrideUrlLoading: (_, action) async =>
          action.request.url?.toString() == url
          ? NavigationActionPolicy.ALLOW
          : NavigationActionPolicy.CANCEL,
      onReceivedError: (_, request, error) {
        if (request.isForMainFrame == true) {
          if (_isTransportMode) {
            widget.transport?.reportSurfaceFailure(error.description);
          } else {
            _failStandalone();
          }
        }
      },
      onReceivedHttpError: (_, request, response) {
        if (request.isForMainFrame == true) {
          final status = response.statusCode ?? 0;
          if (_isTransportMode) {
            widget.transport?.reportSurfaceFailure(
              status > 0 ? 'HTTP $status' : widget.playbackError,
            );
          } else {
            _failStandalone();
          }
        }
      },
      onRenderProcessGone: (_, _) {
        if (_isTransportMode) {
          widget.transport?.reportSurfaceFailure(
            'WebView renderer process terminated',
          );
        } else {
          _failStandalone();
        }
      },
      onWebContentProcessDidTerminate: (_) {
        if (_isTransportMode) {
          widget.transport?.reportSurfaceFailure(
            'WebView content process terminated',
          );
        } else {
          _failStandalone();
        }
      },
    );
    return ColoredBox(
      color: Colors.black,
      child: _isTransportMode ? IgnorePointer(child: webView) : webView,
    );
  }

  @override
  Widget build(BuildContext context) {
    final transport = widget.transport;
    if (transport != null) {
      if (_failed) return const ColoredBox(color: Colors.black);
      return ValueListenableBuilder<Uri?>(
        valueListenable: transport.pageUriListenable,
        builder: (context, uri, _) {
          if (uri == null) return const ColoredBox(color: Colors.black);
          return _buildWebView(uri);
        },
      );
    }
    final session = _standaloneSession;
    if (_failed) {
      return ColoredBox(
        color: Colors.black,
        child: Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Text(widget.playbackError, textAlign: TextAlign.center),
          ),
        ),
      );
    }
    if (session == null) {
      return const ColoredBox(
        color: Colors.black,
        child: Center(child: CircularProgressIndicator()),
      );
    }
    return _buildWebView(session.pageUri);
  }
}
