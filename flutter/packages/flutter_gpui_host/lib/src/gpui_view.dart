import 'dart:async';

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import 'gpui_controller.dart';

/// Callback invoked when the embedded GPUI view emits a JSON event map.
typedef GpuiEventCallback = void Function(Map<Object?, Object?> event);

/// Embeds a native GPUI view inside Flutter using zero-copy IOSurface textures
/// paired with a transparent native input surface (AppKitView on macOS).
///
/// If offscreen texture rendering fails repeatedly, the native host emits
/// `{"type": "targetFailed"}` and [GpuiView] automatically recreates the view
/// in direct `CAMetalLayer` presentation mode unless [allowDirectFallback] is
/// set to `false`.
class GpuiView extends StatefulWidget {
  const GpuiView({
    super.key,
    this.viewType = kDefaultGpuiViewType,
    this.controller,
    this.creationParams = const {},
    this.creationParamsBuilder,
    this.direct = false,
    this.allowDirectFallback = true,
    this.fallbackSize = const Size(960, 720),
    this.onConnected,
    this.onEvent,
    this.onFailed,
  });

  /// Registered platform view type identifier.
  final String viewType;

  /// Optional controller for sending commands to the mounted GPUI view.
  final GpuiViewController? controller;

  /// Static creation parameters merged into the platform view payload.
  final Map<String, Object?> creationParams;

  /// Optional dynamic parameter builder invoked on initial mount and direct
  /// fallback rebuilds (useful for preserving the latest path/state across
  /// texture-to-direct recreation).
  final Map<String, Object?> Function()? creationParamsBuilder;

  /// Whether to start directly in `CAMetalLayer` presentation mode instead of
  /// offscreen IOSurface texture composition.
  final bool direct;

  /// Whether to automatically recreate in direct mode on `targetFailed`.
  final bool allowDirectFallback;

  /// Default logical size used when layout constraints are unbounded.
  final Size fallbackSize;

  /// Called once the native surface is created and ready for commands.
  final VoidCallback? onConnected;

  /// Called for all application-level events emitted by the Rust GPUI view.
  final GpuiEventCallback? onEvent;

  /// Called when creation fails or direct mode itself cannot recover.
  final VoidCallback? onFailed;

  @override
  State<GpuiView> createState() => _GpuiViewState();
}

class _GpuiViewState extends State<GpuiView> {
  static int _serial = 0;

  late int _token;
  late MethodChannel _channel;
  late bool _direct;
  bool _connected = false;
  int? _textureId;

  @override
  void initState() {
    super.initState();
    _direct = widget.direct;
    _connect();
  }

  @override
  void didUpdateWidget(GpuiView oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.controller != widget.controller) {
      oldWidget.controller?.detach();
      _syncController();
    }
  }

  void _syncController() {
    final controller = widget.controller;
    if (controller == null) return;
    controller.attach(
      connected: _connected,
      sender: (command) => _send(_channel, 'command', command),
    );
  }

  void _connect() {
    final token = _token = ++_serial;
    _channel = MethodChannel('${widget.viewType}/$token');
    _connected = false;
    _syncController();

    _channel.setMethodCallHandler((call) async {
      if (!mounted || token != _token || call.method != 'event') return;
      final event = call.arguments as Map<Object?, Object?>;
      switch (event['type']) {
        case 'surface':
          final id = event['textureId'] as int;
          _connected = true;
          _syncController();
          setState(() => _textureId = id >= 0 ? id : null);
          widget.onConnected?.call();
        case 'targetFailed':
          if (_direct || !widget.allowDirectFallback) {
            widget.onFailed?.call();
            return;
          }
          _disconnect();
          setState(() {
            _direct = true;
            _textureId = null;
            _connect();
          });
        case 'failed':
          widget.onFailed?.call();
        default:
          widget.onEvent?.call(event);
      }
    });
  }

  void _disconnect() {
    _channel.setMethodCallHandler(null);
    unawaited(_send(_channel, 'release'));
    _connected = false;
    widget.controller?.detach();
  }

  Future<bool> _send(
    MethodChannel channel,
    String method, [
    Object? args,
  ]) async {
    try {
      return await channel.invokeMethod<bool>(method, args) == true;
    } on MissingPluginException {
      // The native view can be disposed first when the host window closes.
      return false;
    } on PlatformException {
      if (mounted && channel == _channel && method == 'command') {
        widget.onFailed?.call();
      }
      return false;
    }
  }

  @override
  void dispose() {
    _disconnect();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => LayoutBuilder(
    builder: (context, constraints) {
      final size = constraints.constrain(
        Size(
          constraints.hasBoundedWidth
              ? constraints.maxWidth
              : widget.fallbackSize.width,
          constraints.hasBoundedHeight
              ? constraints.maxHeight
              : widget.fallbackSize.height,
        ),
      );
      final params = <String, Object?>{
        ...widget.creationParams,
        if (widget.creationParamsBuilder case final builder?) ...builder(),
        'token': _token,
        'direct': _direct,
        'width': size.width,
        'height': size.height,
      };
      return SizedBox.fromSize(
        size: size,
        child: Stack(
          fit: StackFit.expand,
          children: [
            if (_textureId case final id?)
              Texture(textureId: id, filterQuality: FilterQuality.none),
            // Transparent native input plane keeps IME, focus, and pointer
            // events in AppKit. In direct mode its CAMetalLayer also presents.
            AppKitView(
              key: ValueKey(_token),
              viewType: widget.viewType,
              creationParamsCodec: const StandardMessageCodec(),
              creationParams: params,
            ),
          ],
        ),
      );
    },
  );
}
