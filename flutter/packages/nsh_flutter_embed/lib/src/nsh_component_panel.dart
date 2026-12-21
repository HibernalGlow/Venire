import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter/gestures.dart';
import 'package:flutter/rendering.dart' show PlatformViewHitTestBehavior;
import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_runtime/venire_runtime.dart';

const _panelType = 'dev.venire/nsh';

/// Generic NSH host for any shared UI component registered under
/// `ui.panel`. Installed once via [install]; adding new NSH components never
/// requires new flags, global hooks, or duplicated PlatformView boilerplate.
abstract final class NshComponentHost {
  static bool get enabled =>
      kDebugMode &&
      !kIsWeb &&
      MigrationFlags.configured.ui &&
      (defaultTargetPlatform == TargetPlatform.android ||
          defaultTargetPlatform == TargetPlatform.macOS);

  /// Installs [open] into [VenireExternalPanelHost.opener].
  static void install() {
    VenireExternalPanelHost.opener = open;
  }

  static Future<VenireExternalPanelResult> open(
    BuildContext context, {
    required String component,
    required Map<String, Object?> payload,
    required String title,
    required String cancel,
    @visibleForTesting bool forceEnable = false,
  }) async {
    if ((!enabled && !forceEnable) || component.isEmpty) {
      return const VenireExternalPanelResult.fallback();
    }
    try {
      if (await const MethodChannel(_panelType)
              .invokeMethod<bool>('available')
              .timeout(const Duration(seconds: 2)) !=
          true) {
        return const VenireExternalPanelResult.fallback();
      }
    } catch (_) {
      return const VenireExternalPanelResult.fallback();
    }
    if (!context.mounted ||
        !TickerMode.valuesOf(context).enabled ||
        ModalRoute.of(context)?.isCurrent == false) {
      return const VenireExternalPanelResult.fallback();
    }
    final navigator = Navigator.of(context);
    final focus = FocusManager.instance.primaryFocus;
    final route = RawDialogRoute<VenireExternalPanelResult>(
      barrierDismissible: false,
      barrierColor: Colors.transparent,
      transitionDuration: Duration.zero,
      pageBuilder: (_, _, _) => NshComponentPanel(
        component: component,
        payload: payload,
        title: title,
        cancel: cancel,
      ),
    );
    try {
      final result = await navigator.push(route);
      await route.completed;
      return result ?? const VenireExternalPanelResult.fallback();
    } finally {
      if (focus?.context != null && focus!.canRequestFocus) {
        focus.requestFocus();
      }
    }
  }
}

class NshComponentPanel extends StatefulWidget {
  const NshComponentPanel({
    super.key,
    required this.component,
    required this.payload,
    required this.title,
    required this.cancel,
  });

  final String component;
  final Map<String, Object?> payload;
  final String title;
  final String cancel;

  @override
  State<NshComponentPanel> createState() => _NshComponentPanelState();
}

class _NshComponentPanelState extends State<NshComponentPanel>
    with WidgetsBindingObserver {
  late final _session = PanelSession('shared', widget.component, 'v1');
  late final _token = _session.owner.generation;
  late final _channel = MethodChannel('$_panelType/$_token');
  late final PanelTicket _ticket;
  late final Timer _timer;
  late Map<String, Object> _theme;
  int _themeRevision = 0;
  bool _created = false, _frame = false, _claiming = false, _released = false;
  ModalRoute<VenireExternalPanelResult>? _route;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _timer = Timer(
      const Duration(seconds: 6),
      () => _finish(const VenireExternalPanelResult.fallback()),
    );
    _ticket = _session.begin(_timer.cancel);
    _channel.setMethodCallHandler(_onCall);
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _route = ModalRoute.of<VenireExternalPanelResult>(context);
    final scheme = Theme.of(context).colorScheme;
    final tokens = context.venireTokens;
    String rgb(Color color) =>
        '#${(color.toARGB32() & 0xFFFFFF).toRadixString(16).padLeft(6, '0')}';
    _theme = {
      'revision': ++_themeRevision,
      'pack': tokens.styleId,
      'radius': tokens.cardRadius.topLeft.x,
      'surface': rgb(scheme.surface),
      'ink': rgb(scheme.onSurface),
      'container': rgb(scheme.surfaceContainerHigh),
      'accent': rgb(scheme.primary),
      'scale': MediaQuery.textScalerOf(context).scale(15) / 15,
      'rtl': Directionality.of(context) == TextDirection.rtl,
      'locale': Localizations.localeOf(context).toLanguageTag(),
      'title': widget.title,
      'cancel': widget.cancel,
    };
    if (_created) unawaited(_syncTheme());
    if (!TickerMode.valuesOf(context).enabled || _route?.isCurrent == false) {
      WidgetsBinding.instance.addPostFrameCallback(
        (_) => _finish(const VenireExternalPanelResult.fallback()),
      );
    }
  }

  Future<bool> _invoke(String method, [Object? data]) async {
    try {
      return await _channel
              .invokeMethod<bool>(method, data)
              .timeout(const Duration(seconds: 2)) ==
          true;
    } catch (_) {
      return false;
    }
  }

  Future<void> _syncTheme() async {
    if (!await _invoke('theme', _theme)) {
      _finish(const VenireExternalPanelResult.fallback());
    }
  }

  Future<void> _onCall(MethodCall call) async {
    if (!mounted || !_session.current(_ticket)) return;
    if (call.method == 'cancel') {
      return _finish(const VenireExternalPanelResult.canceled());
    }
    if (call.method != 'event') {
      return _finish(const VenireExternalPanelResult.fallback());
    }
    final receipt = PanelReceipt.decode(
      call.arguments,
      _ticket,
      const MigrationFlags(ui: true),
      MigrationSlot.ui,
    );
    switch (receipt?.kind) {
      case null:
        return;
      case PanelEvent.failed:
        _finish(const VenireExternalPanelResult.fallback());
      case PanelEvent.back:
        _finish(const VenireExternalPanelResult.canceled());
      case PanelEvent.frame:
        _session.frame(_ticket);
        _frame = true;
        await _claim();
      case PanelEvent.select:
        if (!_session.ready || _route?.isCurrent != true) {
          return _finish(const VenireExternalPanelResult.fallback());
        }
        try {
          final decoded = jsonDecode(receipt!.id!);
          if (decoded is! Map) {
            return _finish(const VenireExternalPanelResult.fallback());
          }
          final map = <String, Object?>{
            for (final entry in decoded.entries)
              entry.key.toString(): entry.value,
          };
          if (_session.complete(_ticket)) {
            _finish(VenireExternalPanelResult.submitted(map));
          }
        } catch (_) {
          _finish(const VenireExternalPanelResult.fallback());
        }
    }
  }

  void _attached(int id) {
    if (!mounted || _session.closed) return;
    _created = true;
    unawaited(_syncTheme());
    unawaited(_claim());
  }

  Future<void> _claim() async {
    if (!_created || !_frame || _claiming || _session.closed) return;
    _claiming = true;
    await WidgetsBinding.instance.endOfFrame;
    if (!mounted || _session.closed) return;
    var focused = await _invoke('focus');
    for (
      var i = 0;
      defaultTargetPlatform == TargetPlatform.macOS && !focused && i < 3;
      i++
    ) {
      await WidgetsBinding.instance.endOfFrame;
      if (!mounted || _session.closed || _route?.isCurrent != true) return;
      focused = await _invoke('focus');
    }
    if (!mounted || _session.closed) return;
    if (!focused || _route?.isCurrent != true) {
      return _finish(const VenireExternalPanelResult.fallback());
    }
    _timer.cancel();
    setState(() => _session.focus(true));
  }

  void _release() {
    if (_released) return;
    _released = true;
    _session.dispose();
    _timer.cancel();
    _channel.setMethodCallHandler(null);
    unawaited(_invoke('release'));
  }

  void _finish(VenireExternalPanelResult result) {
    if (!mounted || !_session.back()) return;
    _release();
    final route = _route;
    if (route != null && route.isActive) {
      route.navigator!.removeRoute(route, result);
    }
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.hidden ||
        state == AppLifecycleState.paused ||
        state == AppLifecycleState.detached) {
      _finish(const VenireExternalPanelResult.canceled());
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _release();
    super.dispose();
  }

  Widget _view() {
    final args = {
      'token': _token,
      'ticket': _ticket.toMap(),
      'theme': _theme,
      'protocolVersion': panelProtocol,
      'capabilities': [MigrationSlot.ui.capability],
      'images': const <Map<String, Object>>[],
      'component': widget.component,
      'payload': widget.payload,
    };
    const codec = StandardMessageCodec();
    if (defaultTargetPlatform == TargetPlatform.macOS) {
      return AppKitView(
        viewType: _panelType,
        creationParams: args,
        creationParamsCodec: codec,
        onPlatformViewCreated: _attached,
      );
    }
    return PlatformViewLink(
      viewType: _panelType,
      surfaceFactory: (_, controller) => AndroidViewSurface(
        controller: controller as AndroidViewController,
        hitTestBehavior: PlatformViewHitTestBehavior.opaque,
        gestureRecognizers: {
          Factory<OneSequenceGestureRecognizer>(EagerGestureRecognizer.new),
        },
      ),
      onCreatePlatformView: (params) {
        final controller = PlatformViewsService.initSurfaceAndroidView(
          id: params.id,
          viewType: _panelType,
          layoutDirection: Directionality.of(context),
          creationParams: args,
          creationParamsCodec: codec,
          onFocus: () => params.onFocusChanged(true),
        );
        controller.addOnPlatformViewCreatedListener(
          params.onPlatformViewCreated,
        );
        controller.addOnPlatformViewCreatedListener(_attached);
        unawaited(
          controller.create().catchError(
            (Object _) => _finish(const VenireExternalPanelResult.fallback()),
          ),
        );
        return controller;
      },
    );
  }

  @override
  Widget build(BuildContext context) => CallbackShortcuts(
    bindings: {
      const SingleActivator(LogicalKeyboardKey.escape): () =>
          _finish(const VenireExternalPanelResult.canceled()),
    },
    child: Focus(
      autofocus: true,
      child: SafeArea(
        child: Center(
          child: FractionallySizedBox(
            widthFactor: .90,
            heightFactor: .84,
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 520, maxHeight: 620),
              child: IgnorePointer(
                ignoring: !_session.ready,
                child: Opacity(
                  opacity: _session.ready ? 1 : .01,
                  child: _view(),
                ),
              ),
            ),
          ),
        ),
      ),
    ),
  );
}
