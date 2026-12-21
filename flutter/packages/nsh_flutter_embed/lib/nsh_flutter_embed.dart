import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/gestures.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/rendering.dart' show PlatformViewHitTestBehavior;
import 'package:flutter/services.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_runtime/venire_runtime.dart';

export 'src/nsh_component_panel.dart'
    show NshComponentHost, NshComponentPanel;

const _type = 'dev.venire/nsh';

/// Optional overlay on a live file card. Its navigator is the only back owner.
abstract final class NshImagePicker {
  static bool get enabled =>
      kDebugMode &&
      !kIsWeb &&
      MigrationFlags.configured.picker &&
      (defaultTargetPlatform == TargetPlatform.android ||
          defaultTargetPlatform == TargetPlatform.macOS);

  static Future<int?> open(
    BuildContext context, {
    required Map<int, String> images,
    Future<bool> Function(int)? checkAccess,
    required String revision,
    required String title,
    required String cancel,
  }) async {
    if (!enabled || images.isEmpty) return null;
    debugPrint('NSH opening panel');
    try {
      if (await const MethodChannel(_type)
              .invokeMethod<bool>('available')
              .timeout(const Duration(seconds: 2)) !=
          true) {
        debugPrint('NSH host missing');
        return null;
      }
    } catch (error) {
      debugPrint('NSH unavailable: $error');
      return null;
    }
    if (!context.mounted ||
        !TickerMode.valuesOf(context).enabled ||
        ModalRoute.of(context)?.isCurrent == false)
      return null;
    final navigator = Navigator.of(context);
    final focus = FocusManager.instance.primaryFocus;
    final route = RawDialogRoute<int>(
      barrierDismissible: false,
      barrierColor: Colors.transparent,
      transitionDuration: Duration.zero,
      pageBuilder: (_, _, _) => ImagePanel(
        images: images,
        checkAccess: checkAccess,
        revision: revision,
        title: title,
        cancel: cancel,
      ),
    );
    try {
      final result = await navigator.push(route);
      await route.completed;
      return result;
    } finally {
      if (focus?.context != null && focus!.canRequestFocus)
        focus.requestFocus();
    }
  }
}

class ImagePanel extends StatefulWidget {
  const ImagePanel({
    super.key,
    required this.images,
    this.checkAccess,
    required this.revision,
    required this.title,
    required this.cancel,
  });
  final Map<int, String> images;
  final Future<bool> Function(int)? checkAccess;
  final String revision, title, cancel;

  @override
  State<ImagePanel> createState() => _ImagePanelState();
}

class _ImagePanelState extends State<ImagePanel> with WidgetsBindingObserver {
  late final _session = PanelSession('rossi', 'file-picker', widget.revision);
  late final _token = _session.owner.generation;
  late final _channel = MethodChannel('$_type/$_token');
  late final PanelTicket _ticket;
  late final Timer _timer;
  late Map<String, Object> _theme;
  int _themeRevision = 0;
  bool _created = false, _frame = false, _claiming = false;
  final _panelKey = GlobalKey();
  bool _released = false;
  int _request = 0;
  int? _approvedId, _deniedId;
  bool _checking = false;
  static const _probe = kDebugMode && bool.fromEnvironment('VENIRE_NSH_E2E');
  ModalRoute<int>? _route;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _timer = Timer(const Duration(seconds: 6), _finish);
    _ticket = _session.begin(_timer.cancel);
    _channel.setMethodCallHandler(_onCall);
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _route = ModalRoute.of<int>(context);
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
      WidgetsBinding.instance.addPostFrameCallback((_) => _finish());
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
      debugPrint('NSH theme failed');
      _finish();
    }
  }

  Future<void> _control(Map data) async {
    if (!_ticket.matches(data['ticket'])) return;
    if (data['protocolVersion'] != panelProtocol) return _finish();
    if (_probe && data['control'] == 'target') {
      final name = data['target'];
      final x = data['x'], y = data['y'];
      if (name is String &&
          RegExp(
            r'^(list-\d+|grid-\d+|mode-grid|preview-toggle|confirm-selection|picker-filter|empty-clear-filter|permission-retry)$',
          ).hasMatch(name) &&
          x is num &&
          x.isFinite &&
          y is num &&
          y.isFinite) {
        debugPrint('NSH probe hit=$_token,$name,$x,$y');
      }
      return;
    }
    final check = widget.checkAccess;
    final id = data['id'] is String ? int.tryParse(data['id']) : null;
    final request = data['request'];
    final retry = data['retry'];
    if (data['control'] != 'access' ||
        check == null ||
        !_session.ready ||
        _route?.isCurrent != true ||
        id == null ||
        id.toString() != data['id'] ||
        !widget.images.containsKey(id) ||
        request is! int ||
        retry is! bool ||
        (retry ? _deniedId != id : _deniedId != null))
      return _finish();
    if (_checking || request <= _request) return;
    _request = request;
    _approvedId = null;
    _checking = true;
    var allowed = false;
    try {
      allowed = await check(id).timeout(const Duration(seconds: 3));
    } catch (_) {
      // Deny on missing platform implementation, timeout or read failure.
    }
    _checking = false;
    if (!mounted || !_session.current(_ticket) || _route?.isCurrent != true)
      return;
    _deniedId = allowed ? null : id;
    if (allowed && !retry) _approvedId = id;
    if (_probe) debugPrint('NSH probe access=$_token,$id,$allowed');
    if (!await _invoke('permission', {
      'request': request,
      'denied': !allowed,
    })) {
      _finish();
    }
  }

  Future<void> _onCall(MethodCall call) async {
    if (!mounted || !_session.current(_ticket)) return;
    debugPrint('NSH callback ${call.method}');
    if (call.method != 'event') return _finish();
    final data = call.arguments;
    if (data is Map && data.containsKey('control')) return _control(data);
    final receipt = PanelReceipt.decode(
      call.arguments,
      _ticket,
      const MigrationFlags(picker: true),
      MigrationSlot.picker,
    );
    switch (receipt?.kind) {
      case null:
        return; // Prior mount or stale revision.
      case PanelEvent.failed:
      case PanelEvent.back:
        _finish();
      case PanelEvent.frame:
        _session.frame(_ticket);
        _frame = true;
        await _claim();
      case PanelEvent.select:
        final id = int.tryParse(receipt!.id!);
        if (_session.ready &&
            id != null &&
            id.toString() == receipt.id &&
            widget.images.containsKey(id) &&
            (widget.checkAccess == null || _approvedId == id) &&
            _route?.isCurrent == true &&
            _session.complete(_ticket)) {
          _finish(id);
        } else {
          _finish();
        }
    }
  }

  void _attached(int id) {
    if (!mounted || _session.closed) return;
    debugPrint('NSH view attached id=$id');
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
    // AppKit can publish the platform view before assigning its NSWindow.
    // Give composition a bounded chance to finish, never reclaim a stale route.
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
    if (!focused) debugPrint('NSH focus failed');
    if (!focused || _route?.isCurrent != true) return _finish();
    _timer.cancel();
    setState(() => _session.focus(true));
    debugPrint('NSH panel ready generation=$_token');
    if (kDebugMode && const bool.fromEnvironment('VENIRE_NSH_E2E')) {
      final box = _panelKey.currentContext?.findRenderObject() as RenderBox?;
      if (box != null) {
        final pos = box.localToGlobal(Offset.zero);
        debugPrint(
          'NSH probe panel=${pos.dx},${pos.dy},${box.size.width},${box.size.height}',
        );
      }
    }
  }

  void _release() {
    if (_released) return;
    _released = true;
    debugPrint('NSH panel released generation=$_token');
    _session.dispose();
    _timer.cancel();
    _channel.setMethodCallHandler(null);
    unawaited(_invoke('release'));
  }

  void _finish([int? result]) {
    if (!mounted || !_session.back()) return;
    _release();
    final route = _route;
    if (route != null && route.isActive) {
      route.navigator!.removeRoute(route, result);
    }
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    // Selection has no durable draft. Backgrounding restores the live file card.
    if (state == AppLifecycleState.hidden ||
        state == AppLifecycleState.paused ||
        state == AppLifecycleState.detached)
      _finish();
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
      if (_probe) 'probe': true,
      if (widget.checkAccess != null) 'checkAccess': true,
      'ticket': _ticket.toMap(),
      'theme': _theme,
      'protocolVersion': panelProtocol,
      'capabilities': [MigrationSlot.picker.capability],
      'images': [
        for (final e in widget.images.entries)
          {'id': e.key.toString(), 'name': e.value},
      ],
    };
    const codec = StandardMessageCodec();
    if (defaultTargetPlatform == TargetPlatform.macOS) {
      return AppKitView(
        viewType: _type,
        creationParams: args,
        creationParamsCodec: codec,
        onPlatformViewCreated: _attached,
      );
    }
    return PlatformViewLink(
      viewType: _type,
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
          viewType: _type,
          layoutDirection: Directionality.of(context),
          creationParams: args,
          creationParamsCodec: codec,
          onFocus: () => params.onFocusChanged(true),
        );
        controller.addOnPlatformViewCreatedListener(
          params.onPlatformViewCreated,
        );
        controller.addOnPlatformViewCreatedListener(_attached);
        unawaited(controller.create().catchError((Object _) => _finish()));
        return controller;
      },
    );
  }

  @override
  Widget build(BuildContext context) => CallbackShortcuts(
    bindings: {const SingleActivator(LogicalKeyboardKey.escape): _finish},
    child: Focus(
      autofocus: true,
      child: SafeArea(
        child: Center(
          child: FractionallySizedBox(
            widthFactor: .92,
            heightFactor: .86,
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 640),
              child: IgnorePointer(
                key: _panelKey,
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
