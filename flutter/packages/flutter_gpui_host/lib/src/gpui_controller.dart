import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';

/// Default platform view / MethodChannel identifier for [GpuiView].
const kDefaultGpuiViewType = 'flutter_gpui_host/view';

/// Host capability checks for embedded GPUI views.
abstract final class GpuiHost {
  /// Whether the current platform has both rendering and input host support.
  static bool get isSupported =>
      !kIsWeb && defaultTargetPlatform == TargetPlatform.macOS;

  /// Probes the native host to confirm the GPUI dynamic library loaded cleanly.
  static Future<bool> isAvailable({
    String viewType = kDefaultGpuiViewType,
  }) async {
    if (!isSupported) return false;
    try {
      return await MethodChannel(viewType).invokeMethod<bool>('available') ==
          true;
    } on MissingPluginException {
      return false;
    } on PlatformException {
      return false;
    }
  }
}

/// Controller for sending JSON-compatible messages to a mounted [GpuiView].
class GpuiViewController {
  Future<bool> Function(Map<String, Object?> message)? _sender;
  bool _connected = false;

  /// Whether the underlying native GPUI surface is ready to receive commands.
  bool get isConnected => _connected;

  /// Sends a structured JSON command map to the embedded GPUI view.
  ///
  /// Returns `false` if the view is not yet connected or disposed.
  Future<bool> sendCommand(Map<String, Object?> command) async {
    final sender = _sender;
    if (!_connected || sender == null) return false;
    return sender(command);
  }

  /// Internal hook used by [GpuiView] to bind/unbind its active channel.
  void attach({
    required bool connected,
    required Future<bool> Function(Map<String, Object?> message) sender,
  }) {
    _connected = connected;
    _sender = sender;
  }

  /// Internal hook used by [GpuiView] when detaching or recreating the surface.
  void detach() {
    _connected = false;
    _sender = null;
  }
}
