import 'dart:ui' show PathMetric;

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'venire_settings_controls.dart';

/// 预览元素的属性编辑器放不下时的溢出策略。
enum VenireLivePreviewOverflow {
  /// 原地优先：每项先在元素旁弹出气泡，实测放不下或预览中不出现时退到引线卡片。
  auto,

  /// 强制原地弹出气泡（窄屏：预览下方原地展开）。
  popover,

  /// 强制引线标注：虚线从元素连到预览两侧的控件卡片（窄屏：编号列表）。
  callout,
}

/// 单项的放置偏好，仅在 [VenireLivePreviewOverflow.auto] 下生效。
enum VenireLivePreviewPlacement {
  /// 先原地气泡，放不下再引线；预览中没有对应 [VenirePreviewTarget] 时引线。
  auto,

  /// 始终原地气泡。
  inline,

  /// 始终引线卡片（用于预览画面中不会出现的项）。
  callout,
}

/// 组件内所有面向用户的文案，由调用方经 slang 传入。
@immutable
class VenireLivePreviewStrings {
  const VenireLivePreviewStrings({
    required this.show,
    required this.hidden,
    required this.close,
    this.more,
  });

  final String show;
  final String hidden;
  final String close;

  /// 窄屏下「画面中不出现的项」收纳入口的文案（如「其他场景」）；为空时退回卡片列表。
  final String? more;
}

/// 预览中一个可直接编辑的元素。
@immutable
class VenireLivePreviewItem {
  const VenireLivePreviewItem({
    required this.id,
    required this.label,
    required this.visible,
    required this.onVisibleChanged,
    required this.editorBuilder,
    this.placement = VenireLivePreviewPlacement.auto,
  });

  final String id;
  final String label;
  final bool visible;
  final ValueChanged<bool> onVisibleChanged;
  final WidgetBuilder editorBuilder;

  /// 仅 [VenireLivePreviewOverflow.auto] 下生效。
  final VenireLivePreviewPlacement placement;
}

/// 在 [VenireSettingsLivePreview.stageBuilder] 内包裹预览元素，使其可点选、可锚定。
class VenirePreviewTarget extends StatelessWidget {
  const VenirePreviewTarget({super.key, required this.id, required this.child});

  final String id;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final scope = context
        .dependOnInheritedWidgetOfExactType<_LivePreviewScope>();
    assert(
      scope != null,
      'VenirePreviewTarget 必须位于 VenireSettingsLivePreview 内',
    );
    return scope!.state._buildTarget(context, id, child);
  }
}

class VenireSettingsLivePreview extends StatefulWidget {
  const VenireSettingsLivePreview({
    super.key,
    required this.items,
    required this.stageBuilder,
    required this.strings,
    this.overflow = VenireLivePreviewOverflow.auto,
    this.narrowBreakpoint,
    this.calloutCardWidth = 230,
    this.calloutGap = 48,
    this.popoverWidth = 260,
  });

  final List<VenireLivePreviewItem> items;
  final WidgetBuilder stageBuilder;
  final VenireLivePreviewStrings strings;
  final VenireLivePreviewOverflow overflow;

  /// 默认：popover 560，callout 760。
  final double? narrowBreakpoint;
  final double calloutCardWidth;
  final double calloutGap;
  final double popoverWidth;

  @override
  State<VenireSettingsLivePreview> createState() =>
      _VenireSettingsLivePreviewState();
}

class _VenireSettingsLivePreviewState extends State<VenireSettingsLivePreview> {
  final _targetKeys = <String, GlobalKey>{};
  final _cardKeys = <String, GlobalKey>{};
  final _links = <String, LayerLink>{};
  final _focus = <String, FocusNode>{};
  final _cardScopes = <String, FocusScopeNode>{};
  final _rootKey = GlobalKey();
  final _portal = OverlayPortalController();

  String? _selected;
  String? _highlight;
  bool _narrow = false;
  Map<String, bool> _leftSide = const {};
  List<String> _order = const [];
  List<_Lead> _leads = const [];

  VenireLivePreviewItem? _item(String? id) {
    for (final i in widget.items) {
      if (i.id == id) return i;
    }
    return null;
  }

  bool _isOrphan(VenireLivePreviewItem i) =>
      _isCallout(i) && _targetsSynced && !_knownTargets.contains(i.id);

  /// 引线卡片编号：仅预览中有对应元素的引线项，从 1 连续编号；0 表示不编号。
  int _numberOf(String id) {
    var n = 0;
    for (final i in widget.items) {
      if (_isCallout(i) && !_isOrphan(i)) n++;
      if (i.id == id) return (_isCallout(i) && !_isOrphan(i)) ? n : 0;
    }
    return 0;
  }

  bool _orphanOpen = false;

  GlobalKey _tk(String id) => _targetKeys.putIfAbsent(id, GlobalKey.new);
  GlobalKey _ck(String id) => _cardKeys.putIfAbsent(id, GlobalKey.new);
  LayerLink _link(String id) => _links.putIfAbsent(id, LayerLink.new);
  FocusNode _fn(String id) =>
      _focus.putIfAbsent(id, () => FocusNode(debugLabel: 'venire-preview-$id'));

  FocusScopeNode _cs(String id) => _cardScopes.putIfAbsent(
    id,
    () => FocusScopeNode(debugLabel: 'venire-preview-card-$id'),
  );

  Rect? _anchorRect(String id, BuildContext overlayContext) {
    final target = _tk(id).currentContext?.findRenderObject() as RenderBox?;
    final overlay =
        Overlay.of(overlayContext).context.findRenderObject() as RenderBox?;
    if (target == null ||
        overlay == null ||
        !target.attached ||
        !target.hasSize ||
        !overlay.hasSize) {
      return null;
    }
    final topLeft = overlay.globalToLocal(target.localToGlobal(Offset.zero));
    return topLeft & target.size;
  }

  ScrollPosition? _scrollPos;

  void _onScroll() {
    // 气泡按锚点实测定位，滚动时需要重算位置
    if (_selected != null && mounted) setState(() {});
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final pos = Scrollable.maybeOf(context)?.position;
    if (!identical(pos, _scrollPos)) {
      _scrollPos?.removeListener(_onScroll);
      _scrollPos = pos?..addListener(_onScroll);
    }
  }

  @override
  void dispose() {
    _scrollPos?.removeListener(_onScroll);
    for (final f in _focus.values) {
      f.dispose();
    }
    for (final s in _cardScopes.values) {
      s.dispose();
    }
    super.dispose();
  }

  void _setHighlight(String? id) {
    if (_highlight != id) setState(() => _highlight = id);
  }

  void _open(String id) {
    setState(() => _selected = _selected == id ? null : id);
    _syncPortal();
  }

  void _close() {
    final id = _selected;
    if (id == null) return;
    setState(() => _selected = null);
    _syncPortal();
    _fn(id).requestFocus();
  }

  /// 当前已挂载的 [VenirePreviewTarget] id（帧后按 GlobalKey 实测），用于判定「预览中不出现」。
  Set<String> _knownTargets = const {};
  bool _targetsSynced = false;

  /// 实测气泡放不下而退到引线的项。
  final _forcedCallout = <String>{};
  final _popoverKey = GlobalKey();
  final _stageKey = GlobalKey();

  bool _isCallout(VenireLivePreviewItem item) {
    switch (widget.overflow) {
      case VenireLivePreviewOverflow.popover:
        return false;
      case VenireLivePreviewOverflow.callout:
        return true;
      case VenireLivePreviewOverflow.auto:
        switch (item.placement) {
          case VenireLivePreviewPlacement.inline:
            return false;
          case VenireLivePreviewPlacement.callout:
            return true;
          case VenireLivePreviewPlacement.auto:
            return _forcedCallout.contains(item.id) ||
                (_targetsSynced && !_knownTargets.contains(item.id));
        }
    }
  }

  void _syncPortal() {
    final sel = _item(_selected);
    final wantOverlay = sel != null && !_narrow && !_isCallout(sel);
    wantOverlay ? _portal.show() : _portal.hide();
    if (wantOverlay && widget.overflow == VenireLivePreviewOverflow.auto) {
      _checkPopoverFits(sel.id);
    }
  }

  /// 气泡实测上下都放不下（被裁出视口）时，该项退到引线卡片。
  void _checkPopoverFits(String id) {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted || _selected != id) return;
      final box = _popoverKey.currentContext?.findRenderObject() as RenderBox?;
      final overlay = box == null
          ? null
          : Overlay.of(_popoverKey.currentContext!).context.findRenderObject()
                as RenderBox?;
      if (box == null || overlay == null || !box.hasSize) return;
      final r =
          overlay.globalToLocal(box.localToGlobal(Offset.zero)) & box.size;
      final fits =
          r.top >= 0 &&
          r.bottom <= overlay.size.height &&
          r.width <= overlay.size.width;
      if (!fits) {
        setState(() {
          _forcedCallout.add(id);
          _selected = null;
        });
        _portal.hide();
        WidgetsBinding.instance.addPostFrameCallback((_) {
          if (mounted) _focusCard(id);
        });
      }
    });
  }

  void _focusCard(String id) {
    final ctx = _ck(id).currentContext;
    if (ctx == null) return;
    Scrollable.ensureVisible(ctx, alignment: 0.3);
    final scope = _cs(id);
    FocusNode? first;
    for (final n in scope.traversalDescendants) {
      if (n.canRequestFocus && !n.skipTraversal) {
        first = n;
        break;
      }
    }
    (first ?? scope).requestFocus();
  }

  void _onTargetTap(String id) {
    final item = _item(id);
    if (item != null && !_isCallout(item)) {
      _open(id);
    } else {
      // callout：焦点落到对应卡片编辑区的第一个控件
      final ctx = _ck(id).currentContext;
      if (ctx != null) {
        Scrollable.ensureVisible(ctx, alignment: 0.3);
        final scope = _cs(id);
        FocusNode? first;
        for (final n in scope.traversalDescendants) {
          if (n.canRequestFocus && !n.skipTraversal) {
            first = n;
            break;
          }
        }
        (first ?? scope).requestFocus();
      }
    }
  }

  Widget _buildTarget(BuildContext context, String id, Widget child) {
    final item = _item(id);
    final scheme = Theme.of(context).colorScheme;
    final visible = item?.visible ?? true;
    final active = _highlight == id || _selected == id;
    final showNumber = item != null && _narrow && _numberOf(id) > 0;

    Widget body = AnimatedOpacity(
      // 关闭后保留原文字与图标（降透明度 + 虚线描边），一眼认出是哪项、可点开重新启用
      opacity: visible ? 1 : 0.4,
      duration: VenireMotionScope.isOff(context)
          ? Duration.zero
          : const Duration(milliseconds: 180),
      child: child,
    );
    body = DecoratedBox(
      position: DecorationPosition.foreground,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(10),
        border: Border.all(
          width: 2,
          color: active ? scheme.primary : Colors.transparent,
        ),
      ),
      child: body,
    );
    if (!visible) {
      // 隐藏后留虚线占位，便于找回
      body = CustomPaint(
        foregroundPainter: _DashedBorderPainter(color: scheme.outline),
        child: body,
      );
    }
    if (showNumber) {
      body = Badge(
        label: Text('${_numberOf(id)}'),
        alignment: AlignmentDirectional.topStart,
        child: body,
      );
    }
    return CompositedTransformTarget(
      link: _link(id),
      child: KeyedSubtree(
        key: _tk(id),
        child: MouseRegion(
          onEnter: (_) => _setHighlight(id),
          onExit: (_) => _setHighlight(null),
          child: Semantics(
            button: true,
            label: item?.label,
            child: Material(
              type: MaterialType.transparency,
              child: InkWell(
                focusNode: _fn(id),
                borderRadius: BorderRadius.circular(10),
                onFocusChange: (f) => _setHighlight(f ? id : null),
                onTap: () => _onTargetTap(id),
                child: body,
              ),
            ),
          ),
        ),
      ),
    );
  }

  // ---- 属性编辑卡（popover 气泡 / callout 卡片 / 窄屏列表共用） ----
  Widget _editorCard(VenireLivePreviewItem item, {bool closable = false}) {
    final scheme = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;
    // 编号只标引线卡片（与预览元素上的徽标对应），原地编辑卡不编号
    final showNumber = _narrow && _numberOf(item.id) > 0;
    final hi = _highlight == item.id;
    return MouseRegion(
      onEnter: (_) => _setHighlight(item.id),
      onExit: (_) => _setHighlight(null),
      child: M3ECard(
        key: _ck(item.id),
        variant: M3ECardVariant.filled,
        color: scheme.surfaceContainer,
        border: BorderSide(
          color: hi ? scheme.primary : scheme.outlineVariant,
          width: hi ? 2 : 1,
        ),
        borderRadius: BorderRadius.circular(16),
        elevation: 0,
        padding: const EdgeInsets.fromLTRB(12, 8, 8, 10),
        child: Material(
          type: MaterialType.transparency,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  if (showNumber) ...[
                    Badge(label: Text('${_numberOf(item.id)}')),
                    const SizedBox(width: 8),
                  ],
                  Expanded(
                    child: Semantics(
                      header: true,
                      child: Text(
                        item.label,
                        style: tt.labelLarge?.copyWith(
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ),
                  if (!item.visible) ...[
                    VenireSettingSummaryChip(text: widget.strings.hidden),
                    const SizedBox(width: 6),
                  ],
                  Semantics(
                    label: '${widget.strings.show} ${item.label}',
                    child: Switch(
                      value: item.visible,
                      onChanged: item.onVisibleChanged,
                    ),
                  ),
                  if (closable)
                    IconButton(
                      tooltip: widget.strings.close,
                      icon: const GlyphIcon(AppGlyphs.close, size: 18),
                      onPressed: _close,
                    ),
                ],
              ),
              AnimatedOpacity(
                opacity: item.visible ? 1 : 0.5,
                duration: Duration.zero,
                child: FocusScope(
                  node: _cs(item.id),
                  child: Builder(builder: item.editorBuilder),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  // ---- popover ----
  Widget _buildPopover(BuildContext context, {Widget? body}) {
    final stage = body ?? Builder(builder: widget.stageBuilder);
    final item = _item(_selected);
    // 传入 body（auto 且有引线项）时，窄屏原地卡由 _buildCallout 紧跟预览放置
    final inline = _narrow && item != null && body == null;
    final duration = VenireMotionScope.isOff(context)
        ? Duration.zero
        : context.venireMotionDuration(VenireMotion.defaultEffects);
    return OverlayPortal(
      controller: _portal,
      overlayChildBuilder: (overlayContext) {
        final sel = _item(_selected);
        if (sel == null) return const SizedBox.shrink();
        final anchor = _anchorRect(sel.id, overlayContext);
        if (anchor == null) return const SizedBox.shrink();
        // 先测真实尺寸再定位：下方放不下翻到上方，左右碰边收回
        return CustomSingleChildLayout(
          delegate: _PopoverLayout(anchor: anchor, gap: 8),
          child: KeyedSubtree(
            key: ValueKey('venire-popover-${sel.id}'),
            child: TapRegion(
              groupId: this,
              onTapOutside: (_) => _close(),
              child: SizedBox(
                width: widget.popoverWidth,
                child: Material(
                  elevation: 6,
                  borderRadius: BorderRadius.circular(16),
                  clipBehavior: Clip.antiAlias,
                  child: FocusScope(
                    autofocus: true,
                    child: _editorCard(sel, closable: true),
                  ),
                ),
              ),
            ),
          ),
        );
      },
      child: TapRegion(
        groupId: this,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            stage,
            AnimatedSize(
              duration: duration,
              curve: VenireMotion.standardSpatialCurve,
              alignment: Alignment.topCenter,
              child: inline
                  ? Padding(
                      padding: const EdgeInsets.only(top: 8),
                      child: _editorCard(item, closable: true),
                    )
                  : const SizedBox(width: double.infinity),
            ),
          ],
        ),
      ),
    );
  }

  // ---- callout ----
  void _scheduleMeasure() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted || _narrow) return;
      final root = _rootKey.currentContext?.findRenderObject() as RenderBox?;
      if (root == null || !root.hasSize) return;
      Rect? rectOf(GlobalKey k) {
        final box = k.currentContext?.findRenderObject() as RenderBox?;
        if (box == null || !box.hasSize || !box.attached) return null;
        return root.globalToLocal(box.localToGlobal(Offset.zero)) & box.size;
      }

      final mid = root.size.width / 2;
      final side = <String, bool>{};
      final cy = <String, double>{};
      final rects = <String, Rect>{};
      final stageRect = rectOf(_stageKey);
      var orphan = 0;
      for (final i in widget.items.where(_isCallout)) {
        var r = rectOf(_tk(i.id));
        if (r == null && stageRect != null) {
          // 预览中不出现的项：引线锚到预览左右边缘，交替分配
          final left = orphan.isEven;
          final y = (stageRect.top + 24 + (orphan ~/ 2) * 32).clamp(
            stageRect.top,
            stageRect.bottom,
          );
          final x = left ? stageRect.left : stageRect.right;
          r = Rect.fromCenter(center: Offset(x, y), width: 0, height: 0);
          orphan++;
        }
        if (r == null) continue;
        rects[i.id] = r;
        side[i.id] = r.center.dx < mid;
        cy[i.id] = r.center.dy;
      }
      final order = rects.keys.toList()
        ..sort((a, b) => cy[a]!.compareTo(cy[b]!));

      final leads = <_Lead>[];
      for (final id in order) {
        final card = rectOf(_ck(id));
        final r = rects[id]!;
        if (card == null) continue;
        final left = side[id]!;
        leads.add(
          _Lead(
            id: id,
            from: Offset(left ? r.left : r.right, r.center.dy),
            to: Offset(
              left ? card.right : card.left,
              card.top + (card.height / 2).clamp(0, 22),
            ),
          ),
        );
      }
      if (!mapEquals(side, _leftSide) ||
          !listEquals(order, _order) ||
          !listEquals(leads, _leads)) {
        setState(() {
          _leftSide = side;
          _order = order;
          _leads = leads;
        });
      }
    });
  }

  Widget _buildCallout(BuildContext context) {
    final stage = KeyedSubtree(
      key: _stageKey,
      child: Builder(builder: widget.stageBuilder),
    );
    final calloutItems = widget.items.where(_isCallout).toList();
    if (_narrow) {
      return Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          stage,
          // 原地编辑卡紧跟预览，引线卡片排在其后
          if (_item(_selected) case final sel? when !_isCallout(sel)) ...[
            const SizedBox(height: 8),
            _editorCard(sel, closable: true),
          ],
          for (final item in calloutItems)
            if (!(_isOrphan(item) && widget.strings.more != null)) ...[
              const SizedBox(height: 8),
              _editorCard(item),
            ],
          if (widget.strings.more case final more?)
            if (calloutItems.where(_isOrphan).toList() case final orphans
                when orphans.isNotEmpty) ...[
              const SizedBox(height: 8),
              Align(
                alignment: AlignmentDirectional.centerStart,
                child: FilterChip(
                  key: const ValueKey('venire-preview-more'),
                  label: Text('$more ${orphans.length}'),
                  selected: _orphanOpen,
                  onSelected: (v) => setState(() => _orphanOpen = v),
                ),
              ),
              if (_orphanOpen)
                for (final item in orphans) ...[
                  const SizedBox(height: 8),
                  _editorCard(item),
                ],
            ],
        ],
      );
    }
    _scheduleMeasure();
    final ordered = [
      for (final id in _order)
        if (_item(id) case final i? when _isCallout(i)) i,
      for (final i in calloutItems)
        if (!_order.contains(i.id)) i,
    ];
    Widget column(bool left) => SizedBox(
      width: widget.calloutCardWidth,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          for (final i in ordered)
            if ((_leftSide[i.id] ?? false) == left)
              Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: _editorCard(i),
              ),
        ],
      ),
    );
    final scheme = Theme.of(context).colorScheme;
    return Stack(
      key: _rootKey,
      children: [
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            column(true),
            SizedBox(width: widget.calloutGap),
            Expanded(child: stage),
            SizedBox(width: widget.calloutGap),
            column(false),
          ],
        ),
        Positioned.fill(
          child: IgnorePointer(
            child: ExcludeSemantics(
              child: CustomPaint(
                painter: _LeadPainter(
                  leads: _leads,
                  highlight: _highlight,
                  color: scheme.onSurfaceVariant,
                  highlightColor: scheme.primary,
                ),
              ),
            ),
          ),
        ),
      ],
    );
  }

  void _scheduleTargetSync() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      // 不依赖 build 期登记：const 目标在父级重建时不会重建
      final mountedIds = {
        for (final i in widget.items)
          if (_targetKeys[i.id]?.currentContext?.mounted ?? false) i.id,
      };
      if (!_targetsSynced || !setEquals(mountedIds, _knownTargets)) {
        setState(() {
          _targetsSynced = true;
          _knownTargets = mountedIds;
        });
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    _scheduleTargetSync();
    final hasCallout = widget.items.any(_isCallout);
    final breakpoint =
        widget.narrowBreakpoint ??
        (widget.overflow == VenireLivePreviewOverflow.popover ? 560 : 760);
    return CallbackShortcuts(
      bindings: {const SingleActivator(LogicalKeyboardKey.escape): _close},
      child: _LivePreviewScope(
        state: this,
        revision: Object.hash(
          _highlight,
          _selected,
          _narrow,
          _knownTargets.length,
          Object.hashAll(widget.items.map((i) => i.visible)),
        ),
        child: LayoutBuilder(
          builder: (context, constraints) {
            // 两侧卡片排开时，中间舞台至少留 560，否则退回上下叠放
            final sideRequired = hasCallout
                ? (widget.calloutCardWidth + widget.calloutGap) * 2 + 560
                : 0.0;
            final narrow =
                constraints.maxWidth <= breakpoint ||
                constraints.maxWidth < sideRequired;
            if (narrow != _narrow) {
              _narrow = narrow;
              WidgetsBinding.instance.addPostFrameCallback((_) {
                if (mounted) _syncPortal();
              });
            }
            switch (widget.overflow) {
              case VenireLivePreviewOverflow.popover:
                return _buildPopover(context);
              case VenireLivePreviewOverflow.callout:
                return _buildCallout(context);
              case VenireLivePreviewOverflow.auto:
                // 原地气泡优先；仅有引线项时才铺开两侧卡片
                return _buildPopover(
                  context,
                  body: hasCallout ? _buildCallout(context) : null,
                );
            }
          },
        ),
      ),
    );
  }
}

class _LivePreviewScope extends InheritedWidget {
  const _LivePreviewScope({
    required this.state,
    required this.revision,
    required super.child,
  });

  final _VenireSettingsLivePreviewState state;
  final int revision;

  @override
  bool updateShouldNotify(_LivePreviewScope old) => old.revision != revision;
}

@immutable
class _Lead {
  const _Lead({required this.id, required this.from, required this.to});
  final String id;
  final Offset from;
  final Offset to;

  @override
  bool operator ==(Object other) =>
      other is _Lead && other.id == id && other.from == from && other.to == to;

  @override
  int get hashCode => Object.hash(id, from, to);
}

class _LeadPainter extends CustomPainter {
  _LeadPainter({
    required this.leads,
    required this.highlight,
    required this.color,
    required this.highlightColor,
  });

  final List<_Lead> leads;
  final String? highlight;
  final Color color;
  final Color highlightColor;

  @override
  void paint(Canvas canvas, Size size) {
    for (final l in leads) {
      final hi = l.id == highlight;
      final paint = Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = hi ? 2.5 : 1.5
        ..color = hi ? highlightColor : color.withValues(alpha: 0.7);
      final dx = (l.to.dx - l.from.dx) / 2;
      final path = Path()
        ..moveTo(l.from.dx, l.from.dy)
        ..cubicTo(
          l.from.dx + dx,
          l.from.dy,
          l.to.dx - dx,
          l.to.dy,
          l.to.dx,
          l.to.dy,
        );
      for (final PathMetric m in path.computeMetrics()) {
        for (double d = 0; d < m.length; d += 9) {
          canvas.drawPath(m.extractPath(d, d + 5), paint);
        }
      }
      canvas.drawCircle(l.from, 3.5, Paint()..color = paint.color);
    }
  }

  @override
  bool shouldRepaint(_LeadPainter old) =>
      !listEquals(old.leads, leads) ||
      old.highlight != highlight ||
      old.color != color ||
      old.highlightColor != highlightColor;
}

class _PopoverLayout extends SingleChildLayoutDelegate {
  _PopoverLayout({required this.anchor, required this.gap});

  final Rect anchor;
  final double gap;

  @override
  BoxConstraints getConstraintsForChild(BoxConstraints constraints) =>
      constraints.loosen();

  @override
  Offset getPositionForChild(Size size, Size childSize) {
    final fitsBelow = anchor.bottom + gap + childSize.height <= size.height;
    final fitsAbove = anchor.top - gap - childSize.height >= 0;
    final below = fitsBelow || !fitsAbove;
    final top = below
        ? anchor.bottom + gap
        : anchor.top - gap - childSize.height;
    final maxLeft = size.width - childSize.width - 8;
    final left = (anchor.center.dx - childSize.width / 2).clamp(
      8.0,
      maxLeft < 8 ? 8.0 : maxLeft,
    );
    return Offset(left, top);
  }

  @override
  bool shouldRelayout(_PopoverLayout old) =>
      old.anchor != anchor || old.gap != gap;
}

class _DashedBorderPainter extends CustomPainter {
  _DashedBorderPainter({required this.color});

  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.5
      ..color = color;
    final path = Path()
      ..addRRect(
        RRect.fromRectAndRadius(Offset.zero & size, const Radius.circular(10)),
      );
    for (final PathMetric m in path.computeMetrics()) {
      for (double d = 0; d < m.length; d += 8) {
        canvas.drawPath(m.extractPath(d, d + 4), paint);
      }
    }
  }

  @override
  bool shouldRepaint(_DashedBorderPainter old) => old.color != color;
}
