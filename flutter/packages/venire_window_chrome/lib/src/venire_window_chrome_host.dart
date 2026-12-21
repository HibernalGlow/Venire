import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:window_manager/window_manager.dart' as wm;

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
    this.windowNumberForView,
    this.sidebarMaterialEnabled = false,
    this.sidebarMaterialTint = const Color(0x00000000),
    this.brightness,
  });

  /// 目标标题栏档位。
  final VenireTitleBarStyle style;

  /// 是否真的去改窗口。测试或纯预览场景可关掉，只保留几何下发。
  final bool applyToWindow;

  /// Resolve once per view. A missing view must never fall back to a sibling.
  final Future<int?> Function(int viewId)? windowNumberForView;

  final Widget child;

  final bool sidebarMaterialEnabled;
  final Color sidebarMaterialTint;
  final Brightness? brightness;

  @override
  State<VenireWindowChromeHost> createState() => _VenireWindowChromeHostState();
}

class _VenireWindowChromeHostState extends State<VenireWindowChromeHost> {
  late VenireTitleBarStyle _style = widget.style;
  Future<wm.Window?>? _target;
  wm.Window? _resolved;
  bool _materialRequested = false;

  Future<wm.Window?> _resolve() async {
    final resolver = widget.windowNumberForView;
    if (resolver == null) return null;
    final number = await resolver(View.of(context).viewId);
    if (!mounted || number == null) return null;
    // nativeapi allocates its own WindowId, distinct from NSWindow.windowNumber.
    return _resolved = wm.WindowManager.instance
        .getAll()
        .where((window) => window.nativeNumber == number)
        .firstOrNull;
  }

  Future<wm.Window?> _resolveWindow() async {
    if (_resolved != null) return _resolved;
    final future = _target ??= _resolve();
    final target = await future;
    if (target == null && identical(_target, future)) {
      _target = null;
    }
    return target;
  }

  bool _applyScheduled = false;
  bool _materialApplyScheduled = false;

  @override
  void initState() {
    super.initState();
    _scheduleApply();
    if (widget.sidebarMaterialEnabled) _scheduleMaterialApply();
  }

  @override
  void didUpdateWidget(VenireWindowChromeHost oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.style != widget.style) {
      _style = widget.style;
      _scheduleApply();
    } else if (oldWidget.applyToWindow != widget.applyToWindow) {
      _scheduleApply();
    }
    if (oldWidget.applyToWindow != widget.applyToWindow ||
        oldWidget.sidebarMaterialEnabled != widget.sidebarMaterialEnabled ||
        oldWidget.sidebarMaterialTint != widget.sidebarMaterialTint ||
        oldWidget.brightness != widget.brightness) {
      _scheduleMaterialApply();
    }
  }

  Future<void> _setStyle(VenireTitleBarStyle style) async {
    if (_style != style && mounted) {
      setState(() => _style = style);
    }
    await _applyAsync(style);
  }

  /// macOS 的 `native_window_set_title_bar_style` 会同步触发 AppKit 窗口布局与
  /// `PlatformDispatcher._updateWindowMetrics`，若在 `initState`/`didUpdateWidget`
  /// 构建阶段同步调用，会导致 `_MediaQueryFromView` 触发 `setState() called during build`。
  /// 统一延后至当前帧结束后再落到原生窗口，并合并同帧内的多次变更。
  void _scheduleApply() {
    if (!widget.applyToWindow || _applyScheduled) return;
    _applyScheduled = true;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _applyScheduled = false;
      if (!mounted || !widget.applyToWindow) return;
      _applyAsync(_style);
    });
  }

  void _scheduleMaterialApply() {
    if (!widget.applyToWindow || _materialApplyScheduled) return;
    _materialApplyScheduled = true;
    WidgetsBinding.instance.addPostFrameCallback((_) async {
      _materialApplyScheduled = false;
      if (!mounted || !widget.applyToWindow) return;
      if (!widget.sidebarMaterialEnabled && !_materialRequested) return;
      final target = await _resolveWindow();
      if (!mounted ||
          !widget.applyToWindow ||
          (widget.windowNumberForView != null && target == null))
        return;
      _materialRequested = widget.sidebarMaterialEnabled;
      final effectiveBrightness =
          widget.brightness ??
          MediaQuery.maybePlatformBrightnessOf(context) ??
          WidgetsBinding.instance.platformDispatcher.platformBrightness;
      final applied = await VenireWindowChrome.applySidebarMaterial(
        window: target,
        enabled: widget.sidebarMaterialEnabled,
        tint: widget.sidebarMaterialTint,
        brightness: effectiveBrightness,
      );
      if (mounted &&
          widget.sidebarMaterialEnabled &&
          venireWindowMaterialSupported &&
          !applied) {
        debugPrint('The requested native sidebar material was not applied.');
      }
    });
  }

  Future<void> _applyAsync(VenireTitleBarStyle style) async {
    if (!widget.applyToWindow) return;
    // 窗口可能还没就绪（首帧之前），失败不阻塞 UI。
    try {
      final target = await _resolveWindow();
      if (!mounted ||
          !widget.applyToWindow ||
          _style != style ||
          (widget.windowNumberForView != null && target == null))
        return;
      await VenireWindowChrome.apply(style, window: target);
    } catch (error) {
      debugPrint('VenireWindowChrome apply skipped: $error');
    }
  }

  @override
  Widget build(BuildContext context) {
    return buildVenireWindowChromeScope(
      style: _style,
      platform: defaultTargetPlatform,
      sidebarMaterialEnabled:
          widget.sidebarMaterialEnabled && venireWindowMaterialSupported,
      onStyleChanged: _setStyle,
      resolveWindow: widget.windowNumberForView == null
          ? null
          : () => _resolved,
      child: widget.child,
    );
  }
}
