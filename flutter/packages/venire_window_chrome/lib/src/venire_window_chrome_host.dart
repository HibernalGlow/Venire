import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';

import 'venire_title_bar_style.dart';
import 'venire_window_chrome.dart';
import 'venire_window_chrome_scope.dart';

/// 把标题栏档位应用到真实窗口，并把几何下发给子树。
///
/// 放在 `MaterialApp` 之上（或任一需要窗口外观的子树之上）：
///
/// ```dart
/// VenireWindowChromeHost(
///   style: VenireTitleBarStyle.fused,
///   child: MaterialApp(...),
/// );
/// ```
///
/// 档位变化时会重新应用到窗口，不需要重启应用。
class VenireWindowChromeHost extends StatefulWidget {
  const VenireWindowChromeHost({
    super.key,
    required this.style,
    required this.child,
    this.applyToWindow = true,
  });

  /// 目标标题栏档位。
  final VenireTitleBarStyle style;

  /// 是否真的去改窗口。测试或纯预览场景可关掉，只保留几何下发。
  final bool applyToWindow;

  final Widget child;

  @override
  State<VenireWindowChromeHost> createState() => _VenireWindowChromeHostState();
}

class _VenireWindowChromeHostState extends State<VenireWindowChromeHost> {
  @override
  void initState() {
    super.initState();
    _apply();
  }

  @override
  void didUpdateWidget(VenireWindowChromeHost oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.style != widget.style ||
        oldWidget.applyToWindow != widget.applyToWindow) {
      _apply();
    }
  }

  void _apply() {
    if (!widget.applyToWindow) return;
    // 窗口可能还没就绪（首帧之前），失败不阻塞 UI。
    VenireWindowChrome.apply(widget.style).catchError((Object error) {
      debugPrint('VenireWindowChrome apply skipped: $error');
    });
  }

  @override
  Widget build(BuildContext context) {
    return buildVenireWindowChromeScope(
      style: widget.style,
      platform: defaultTargetPlatform,
      child: widget.child,
    );
  }
}
