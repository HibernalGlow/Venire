import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

const _type = 'dev.venire/skwir';

/// Only advertise a platform after its input and rendering hosts both exist.
bool get supportsSkwir =>
    !kIsWeb && defaultTargetPlatform == TargetPlatform.macOS;

Future<bool> probeSkwir() async {
  if (!supportsSkwir) return false;
  try {
    return await const MethodChannel(_type).invokeMethod<bool>('available') ==
        true;
  } on MissingPluginException {
    return false;
  } on PlatformException {
    return false;
  }
}

Widget buildSkwirFileView({
  required String? initialPath,
  required bool penetrationEnabled,
  required void Function(String, String?) onOpenEntry,
  required ValueChanged<String> onLocationChanged,
  required VoidCallback onFailed,
  required VoidCallback onClose,
}) => _SkwirView(
  path: initialPath,
  penetration: penetrationEnabled,
  open: onOpenEntry,
  location: onLocationChanged,
  failed: onFailed,
  close: onClose,
);

class _SkwirView extends StatefulWidget {
  const _SkwirView({
    required this.path,
    required this.penetration,
    required this.open,
    required this.location,
    required this.failed,
    required this.close,
  });
  final String? path;
  final bool penetration;
  final void Function(String, String?) open;
  final ValueChanged<String> location;
  final VoidCallback failed;
  final VoidCallback close;

  @override
  State<_SkwirView> createState() => _SkwirViewState();
}

class _SkwirViewState extends State<_SkwirView> {
  static int _serial = 0;
  late int _token;
  late MethodChannel _channel;
  bool _direct = const bool.fromEnvironment('VENIRE_SKWIR_DIRECT');
  bool _connected = false;
  int? _texture;
  String? _location;
  ColorScheme? _scheme;

  @override
  void initState() {
    super.initState();
    _connect();
  }

  void _connect() {
    final token = _token = ++_serial;
    _channel = MethodChannel('$_type/$token');
    _channel.setMethodCallHandler((call) async {
      if (!mounted || token != _token || call.method != 'event') return;
      final event = call.arguments as Map;
      switch (event['type']) {
        case 'surface':
          final id = event['textureId'] as int;
          _connected = true;
          setState(() => _texture = id >= 0 ? id : null);
          _sendOptions();
        case 'ready':
        case 'location':
          final path = event['location'] as String?;
          if (path != null && path.isNotEmpty) {
            _location = path;
            widget.location(path);
          }
        case 'open':
          final path = event['source'] as String?;
          if (path != null && path.isNotEmpty) {
            widget.open(path, event['initialPageName'] as String?);
          }
        case 'targetFailed':
          if (_direct) return widget.failed();
          _disconnect();
          setState(() {
            _direct = true;
            _texture = null;
            _connect();
          });
        case 'close':
          widget.close();
        case 'failed':
          widget.failed();
      }
    });
  }

  void _disconnect() {
    _channel.setMethodCallHandler(null);
    unawaited(_send(_channel, 'release'));
    _connected = false;
  }

  Future<void> _send(
    MethodChannel channel,
    String method, [
    Object? args,
  ]) async {
    try {
      await channel.invokeMethod<bool>(method, args);
    } on MissingPluginException {
      // The native view can be disposed first when the window closes.
    } on PlatformException {
      if (mounted && channel == _channel && method == 'command')
        widget.failed();
    }
  }

  Map<String, Object> get _options {
    final s = _scheme!;
    return {
      'penetrationEnabled': widget.penetration,
      'theme': {
        'dark': s.brightness == Brightness.dark,
        'bg': s.surface.toARGB32(),
        'surface': s.surfaceContainer.toARGB32(),
        'sidebar': s.surfaceContainerLow.toARGB32(),
        'text': s.onSurface.toARGB32(),
        'textMuted': s.onSurfaceVariant.toARGB32(),
        'border': s.outlineVariant.toARGB32(),
        'outline': s.outline.toARGB32(),
        'accent': s.primary.toARGB32(),
        'accentInk': s.onPrimary.toARGB32(),
        'selection': s.secondaryContainer.toARGB32(),
        'selectionText': s.onSecondaryContainer.toARGB32(),
        'error': s.error.toARGB32(),
      },
    };
  }

  void _sendOptions() {
    if (_connected)
      unawaited(_send(_channel, 'command', {'cmd': 'setOptions', ..._options}));
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final next = Theme.of(context).colorScheme;
    if (next != _scheme) {
      _scheme = next;
      _sendOptions();
    }
  }

  @override
  void didUpdateWidget(_SkwirView oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.penetration != widget.penetration) _sendOptions();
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
          constraints.hasBoundedWidth ? constraints.maxWidth : 960,
          constraints.hasBoundedHeight ? constraints.maxHeight : 720,
        ),
      );
      return SizedBox.fromSize(
        size: size,
        child: Stack(
          fit: StackFit.expand,
          children: [
            if (_texture case final id?)
              Texture(textureId: id, filterQuality: FilterQuality.none),
            // Transparent native input plane keeps IME, focus and mouse events
            // in AppKit. In direct mode its CAMetalLayer also presents the scene.
            AppKitView(
              key: ValueKey(_token),
              viewType: _type,
              creationParamsCodec: const StandardMessageCodec(),
              creationParams: {
                'token': _token,
                'direct': _direct,
                'width': size.width,
                'height': size.height,
                'path': _location ?? widget.path,
                ..._options,
              },
            ),
          ],
        ),
      );
    },
  );
}
