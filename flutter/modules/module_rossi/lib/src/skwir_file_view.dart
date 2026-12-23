import 'dart:async';

import 'package:flutter_gpui_host/flutter_gpui_host.dart';
import 'package:material_ui/material_ui.dart';

const _type = 'dev.venire/skwir';

/// Only advertise a platform after its input and rendering hosts both exist.
bool get supportsSkwir => GpuiHost.isSupported;

Future<bool> probeSkwir() => GpuiHost.isAvailable(viewType: _type);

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
  final _controller = GpuiViewController();
  String? _location;
  ColorScheme? _scheme;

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
    if (_controller.isConnected) {
      unawaited(
        _controller.sendCommand({'cmd': 'setOptions', ..._options}),
      );
    }
  }

  void _handleEvent(Map<Object?, Object?> event) {
    switch (event['type']) {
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
      case 'close':
        widget.close();
    }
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
  Widget build(BuildContext context) => GpuiView(
    viewType: _type,
    controller: _controller,
    direct: const bool.fromEnvironment('VENIRE_SKWIR_DIRECT'),
    creationParamsBuilder: () => {
      'path': _location ?? widget.path,
      ..._options,
    },
    onConnected: _sendOptions,
    onEvent: _handleEvent,
    onFailed: widget.failed,
  );
}
