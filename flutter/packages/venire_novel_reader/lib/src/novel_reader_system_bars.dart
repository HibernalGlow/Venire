import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

/// Window policy stays with the Venire host UI. An embedded/floating reader
/// cannot hide the status bar of another workspace.
class NovelReaderSystemBars extends StatefulWidget {
  const NovelReaderSystemBars({
    super.key,
    required this.fullScreen,
    required this.hideStatusBar,
    required this.paper,
    required this.child,
  });

  final bool fullScreen;
  final bool hideStatusBar;
  final Color paper;
  final Widget child;

  @override
  State<NovelReaderSystemBars> createState() => _NovelReaderSystemBarsState();
}

class _NovelReaderSystemBarsState extends State<NovelReaderSystemBars> {
  static const _channel = MethodChannel('venire_novel_reader/system_bars');
  static _NovelReaderSystemBarsState? _owner;
  bool _routeCurrent = false;
  bool _scheduled = false;

  bool get _mobile =>
      !kIsWeb &&
      (defaultTargetPlatform == TargetPlatform.android ||
          defaultTargetPlatform == TargetPlatform.iOS);

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    // Honor route/dialog lifecycle and restore before a different page takes over.
    _routeCurrent = ModalRoute.isCurrentOf(context) ?? false;
    _schedule();
  }

  @override
  void didUpdateWidget(NovelReaderSystemBars oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.fullScreen != oldWidget.fullScreen ||
        widget.hideStatusBar != oldWidget.hideStatusBar) {
      _schedule();
    }
  }

  void _schedule() {
    if (!_mobile || _scheduled) return;
    _scheduled = true;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _scheduled = false;
      if (!mounted) return;
      if (_routeCurrent && widget.fullScreen && widget.hideStatusBar) {
        if (_owner != this) {
          _owner = this;
          unawaited(_apply(true));
        }
      } else {
        _release();
      }
    });
  }

  void _release() {
    if (_owner != this) return;
    _owner = null;
    unawaited(_apply(false));
  }

  static Future<void> _apply(bool hide) async {
    if (defaultTargetPlatform == TargetPlatform.android) {
      try {
        await _channel.invokeMethod<void>('setStatusBarHidden', hide);
        return;
      } on MissingPluginException {
        // Older hosts can at least use Flutter's overlay mode where supported.
        if (hide != (_owner != null)) return;
      } on PlatformException {
        return;
      }
    }
    if (hide) {
      await SystemChrome.setEnabledSystemUIMode(
        SystemUiMode.manual,
        overlays: const [SystemUiOverlay.bottom],
      );
    } else {
      await SystemChrome.setEnabledSystemUIMode(SystemUiMode.edgeToEdge);
    }
  }

  @override
  void dispose() {
    _release();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (!_mobile || !widget.fullScreen) return widget.child;
    final dark = widget.paper.computeLuminance() < 0.179;
    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle(
        statusBarColor: const Color(0x00000000),
        statusBarBrightness: dark ? Brightness.dark : Brightness.light,
        statusBarIconBrightness: dark ? Brightness.light : Brightness.dark,
      ),
      child: widget.child,
    );
  }
}
