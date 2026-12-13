import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart' hide WidgetSpan;
import 'package:flutter/services.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_diagnostics/venire_diagnostics.dart';
import 'package:venire_widget_board/venire_widget_board.dart';
import 'package:venire_widget_grid/venire_widget_grid.dart';

import 'venire_settings_bento_layout.dart';
import 'venire_settings_controls.dart';
import 'venire_settings_live_preview_models.dart';
import 'venire_settings_live_preview_painters.dart';
import 'venire_settings_node_canvas.dart';

export 'venire_settings_bento_layout.dart';
export 'venire_settings_live_preview_models.dart';
export 'venire_settings_node_canvas.dart';

part 'venire_settings_preview_editor_card.dart';
part 'venire_settings_edge_leads.dart';
part 'venire_settings_preview_layout.dart';
part 'venire_settings_preview_target.dart';

/// 在 [VenireSettingsLivePreview.stageBuilder] 内包裹预览元素，使其可点选、可锚定。
class VenirePreviewTarget extends StatelessWidget {
  const VenirePreviewTarget({super.key, required this.id, required this.child});

  final String id;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final anchorScope = VenireSettingAnchorScope.maybeOf(context);
    if (anchorScope != null) {
      return anchorScope.wrapTarget(context, id, child);
    }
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
    this.initialDisplayMode = VenireLivePreviewDisplayMode.auto,
    this.enableCanvasMode = true,
    this.enableLayoutCustomization = true,
    this.narrowBreakpoint,
    this.minStageWidth = 340,
    this.calloutCardWidth = 224,
    this.calloutGap = 24,
    this.popoverWidth = 260,
    this.stageSpacerCells = 0,
    this.initialPlacements,
    this.onPlacementsChanged,
    this.onPinItem,
  });

  final List<VenireLivePreviewItem> items;
  final WidgetBuilder stageBuilder;
  final VenireLivePreviewStrings strings;
  final VenireLivePreviewOverflow overflow;

  /// 初始视图模式：默认按视口响应式切换，支持移动端/桌面端随时切换为自由画布或列表模式。
  final VenireLivePreviewDisplayMode initialDisplayMode;

  /// 是否展示右上角视图模式切换条（支持移动端与桌面端自由切换画布/列表/引线）。
  final bool enableCanvasMode;

  /// 是否启用小组件看板定制布局（拖拽重排、右下角自由缩放、外观检查器与堆叠）。
  final bool enableLayoutCustomization;

  /// 默认：popover 560，callout 760。
  final double? narrowBreakpoint;

  /// 预览舞台作为小组件时的最小保留宽度。
  final double minStageWidth;
  final double calloutCardWidth;
  final double calloutGap;
  final double popoverWidth;

  /// 可选：需要视觉留白时，在舞台后插入的透明占位小组件列数（0 表示紧密填满无留空）。
  final int stageSpacerCells;

  /// 可选：外部持久化的定制布局槽位（复用 `VenireWidgetPlacement`）。
  final List<VenireWidgetPlacement>? initialPlacements;

  /// 可选：用户在看板中拖拽、缩放、堆叠或重置布局时的回调（重置时传入空列表）。
  final ValueChanged<List<VenireWidgetPlacement>>? onPlacementsChanged;

  /// 可选：为每张设置卡片提供「固定到…」回调（ADR-0029）。
  final ValueChanged<VenireLivePreviewItem>? onPinItem;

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
  bool _stageOnly = false;
  late VenireLivePreviewDisplayMode _displayMode = widget.initialDisplayMode;
  VenireLivePreviewLayoutTier _layoutTier =
      VenireLivePreviewLayoutTier.dualCallout;
  bool get _isCanvas =>
      !_stageOnly && _displayMode == VenireLivePreviewDisplayMode.canvas;
  bool get _narrow =>
      !_isCanvas &&
      (_displayMode == VenireLivePreviewDisplayMode.list ||
          _layoutTier == VenireLivePreviewLayoutTier.narrow);
  int _shapeShuffleSeed = 0;
  bool _isEditingLayout = false;
  List<VenireWidgetPlacement>? _customPlacements;
  Map<String, VenireBentoTileMetrics> _bentoMetrics = const {};
  List<VenirePreviewLead> _leads = const [];

  @override
  void initState() {
    super.initState();
    if (widget.initialPlacements != null &&
        widget.initialPlacements!.isNotEmpty) {
      _customPlacements = List<VenireWidgetPlacement>.of(
        widget.initialPlacements!,
      );
    }
  }

  @override
  void didUpdateWidget(covariant VenireSettingsLivePreview oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (!widget.enableLayoutCustomization) _isEditingLayout = false;
    if (!listEquals(oldWidget.initialPlacements, widget.initialPlacements)) {
      _customPlacements =
          widget.initialPlacements == null || widget.initialPlacements!.isEmpty
          ? null
          : List<VenireWidgetPlacement>.of(widget.initialPlacements!);
    }
  }

  void _toggleLayoutEditing() {
    if (!widget.enableLayoutCustomization) return;
    setState(() {
      _isEditingLayout = !_isEditingLayout;
      _selected = null;
      _highlight = null;
    });
    _syncPortal();
  }

  void _setDisplayMode(VenireLivePreviewDisplayMode mode) {
    setState(() {
      _displayMode = mode;
      if (mode == VenireLivePreviewDisplayMode.canvas) _isEditingLayout = false;
    });
    _syncPortal();
  }

  void _shuffleShapes() => setState(() => _shapeShuffleSeed++);

  void _updateBoardPlacements(List<VenireWidgetPlacement> next) {
    setState(() => _customPlacements = List<VenireWidgetPlacement>.of(next));
    widget.onPlacementsChanged?.call(
      List<VenireWidgetPlacement>.unmodifiable(next),
    );
    _scheduleMeasure();
  }

  void _resetBoardLayout() {
    setState(() => _customPlacements = null);
    widget.onPlacementsChanged?.call(const <VenireWidgetPlacement>[]);
    _scheduleMeasure();
  }

  VenireLivePreviewItem? _item(String? id) {
    for (final i in widget.items) {
      if (i.id == id) return i;
    }
    return null;
  }

  bool _isInPlaceDirect(VenireLivePreviewItem item) =>
      item.interaction == VenireLivePreviewInteraction.toggle ||
      item.interaction == VenireLivePreviewInteraction.cycle;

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

  /// 为引线项分配和谐的 Expressive 透色强调色，确保连线、目标框、卡片与编号同色。
  Color _accentFor(BuildContext context, VenireLivePreviewItem item) {
    if (item.accentColor != null) return item.accentColor!;
    final palette = venireExpressiveAccentPalette(
      Theme.of(context).colorScheme,
    );
    var idx = 0;
    for (final i in widget.items) {
      if (i.id == item.id) break;
      if (_isCallout(i)) idx++;
    }
    return palette[idx % palette.length];
  }

  bool _orphanOpen = false;

  int _buildPassId = 0;
  final Set<String> _claimedTargetIds = <String>{};
  final Set<String> _claimedCardIds = <String>{};

  GlobalKey _tk(String id) => _targetKeys.putIfAbsent(id, GlobalKey.new);
  GlobalKey _ck(String id) => _cardKeys.putIfAbsent(id, GlobalKey.new);

  Key _claimCardKey(String id) {
    if (_claimedCardIds.add(id)) {
      return _ck(id);
    }
    return ValueKey('venire-preview-card-dup-$_buildPassId-$id');
  }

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
    if (!_isEditingLayout && _highlight != id) {
      setState(() => _highlight = id);
    }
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
    // 紧凑预览模式、真开关与原位切换项均不生成引线与侧边卡片。
    if (_stageOnly || _isInPlaceDirect(item)) return false;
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
    if (wantOverlay) {
      if (!_portal.isShowing) _portal.show();
    } else if (_portal.isShowing) {
      _portal.hide();
    }
    if (wantOverlay &&
        widget.overflow == VenireLivePreviewOverflow.auto &&
        !_isInPlaceDirect(sel)) {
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
        if (_portal.isShowing) _portal.hide();
        WidgetsBinding.instance.addPostFrameCallback((_) {
          if (mounted) _focusCard(id);
        });
      }
    });
  }

  Widget _buildPopover(BuildContext context, {Widget? body}) {
    final stage = body ?? Builder(builder: widget.stageBuilder);
    final item = _item(_selected);
    // 传入 body（含引线布局）时，窄屏原地卡由 _buildCallout 紧跟预览放置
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
          delegate: VenirePreviewPopoverLayout(anchor: anchor, gap: 8),
          child: KeyedSubtree(
            key: ValueKey('venire-popover-${sel.id}'),
            child: TapRegion(
              groupId: this,
              onTapOutside: (_) => _close(),
              child: SizedBox(
                width: widget.popoverWidth,
                child: Material(
                  key: _popoverKey,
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

  // ---- 共享小组件网格（venire_widget_grid + venire_widget_board）与动态 2D 引线 ----
  double _edgeGutter = 0;
  bool _measurePending = false;

  void _scheduleMeasure() {
    if (_measurePending) return;
    _measurePending = true;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _measurePending = false;
      if (!mounted ||
          (_narrow && _edgeGutter == 0) ||
          _isCanvas ||
          _isEditingLayout)
        return;
      final root = _rootKey.currentContext?.findRenderObject() as RenderBox?;
      if (root == null || !root.hasSize) return;
      Rect? rectOf(GlobalKey k) {
        final box = k.currentContext?.findRenderObject() as RenderBox?;
        if (box == null || !box.hasSize || !box.attached) return null;
        return root.globalToLocal(box.localToGlobal(Offset.zero)) & box.size;
      }

      if (_edgeGutter > 0) {
        final stage = rectOf(_stageKey);
        if (stage == null) return;
        final routed = _routeEdges(root.size, stage, rectOf);
        if (!listEquals(routed, _leads)) setState(() => _leads = routed);
        return;
      }
      final leads = <VenirePreviewLead>[];
      for (final item in widget.items) {
        if (!_isCallout(item)) continue;
        final r = rectOf(_tk(item.id));
        final card = rectOf(_ck(item.id));
        if (r == null || card == null) continue;

        final accent = _accentFor(context, item);
        if (card.left >= r.right - 6) {
          leads.add(
            VenirePreviewLead(
              id: item.id,
              from: Offset(r.right, r.center.dy),
              to: Offset(card.left, card.top + (card.height / 2).clamp(0, 24)),
              color: accent,
              isOrphan: false,
            ),
          );
        } else if (card.right <= r.left + 6) {
          leads.add(
            VenirePreviewLead(
              id: item.id,
              from: Offset(r.left, r.center.dy),
              to: Offset(card.right, card.top + (card.height / 2).clamp(0, 24)),
              color: accent,
              isOrphan: false,
            ),
          );
        } else if (card.top >= r.bottom - 6) {
          leads.add(
            VenirePreviewLead(
              id: item.id,
              from: Offset(r.center.dx, r.bottom),
              to: Offset(card.center.dx, card.top),
              color: accent,
              isOrphan: false,
              isVertical: true,
            ),
          );
        } else {
          leads.add(
            VenirePreviewLead(
              id: item.id,
              from: Offset(r.center.dx, r.top),
              to: Offset(card.center.dx, card.bottom),
              color: accent,
              isOrphan: false,
              isVertical: true,
            ),
          );
        }
      }

      if (!listEquals(leads, _leads)) {
        setState(() => _leads = leads);
      }
    });
  }

  Widget _buildCallout(BuildContext context, {required double availableWidth}) {
    final seenCalloutIds = <String>{};
    final calloutItems = <VenireLivePreviewItem>[
      for (final item in widget.items)
        if (_isCallout(item) && seenCalloutIds.add(item.id)) item,
    ];
    final metricsById = venireBuildBentoMetrics(
      calloutItems,
      shuffleSeed: _shapeShuffleSeed,
    );
    _bentoMetrics = metricsById;
    final modeBar = widget.enableCanvasMode
        ? _buildModeSwitcherBar(context)
        : const SizedBox.shrink();

    if (_isCanvas) {
      final isCompact = _layoutTier == VenireLivePreviewLayoutTier.narrow;
      return Column(
        key: const ValueKey('venire-preview-canvas-view'),
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          modeBar,
          VenireSettingsNodeCanvas(
            items: calloutItems,
            // 勿外包 KeyedSubtree(_stageKey)，由 NodeCanvas 内部唯一挂载，避免 GlobalKey 重复报错。
            stage: Builder(builder: widget.stageBuilder),
            stageKey: _stageKey,
            targetKeyOf: _tk,
            accentFor: _accentFor,
            cardBuilder: (item) =>
                _editorCard(item, metrics: metricsById[item.id]),
            highlightId: _highlight,
            onHighlightChanged: _setHighlight,
            strings: widget.strings,
            cardWidth: widget.calloutCardWidth,
            viewportHeight: isCompact ? 460 : 560,
          ),
        ],
      );
    }

    final stage = KeyedSubtree(
      key: _stageKey,
      child: Builder(builder: widget.stageBuilder),
    );
    final orderedItems = venireSortLivePreviewItems(
      calloutItems,
      knownTargets: _knownTargets,
    );

    final edgeRouting =
        _displayMode == VenireLivePreviewDisplayMode.auto &&
        (availableWidth < 680 || _narrow) &&
        calloutItems.isNotEmpty &&
        (!_narrow || widget.overflow == VenireLivePreviewOverflow.callout);
    _edgeGutter = edgeRouting
        ? (10.0 + (calloutItems.length ~/ 2) * 3).clamp(
            10.0,
            availableWidth < 410 ? 12.0 : 24.0,
          )
        : 0;
    final boardWidth = availableWidth - _edgeGutter * 2;
    if (_narrow) {
      final primaryItems = [
        for (final item in orderedItems)
          if (!(_isOrphan(item) && widget.strings.more != null)) item,
      ];
      final orphans = widget.strings.more != null
          ? orderedItems.where(_isOrphan).toList()
          : const <VenireLivePreviewItem>[];
      final body = Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          VenireWidgetEditBody(isEditing: _isEditingLayout, child: stage),
          // 原地编辑卡 / 切换项长按详情卡紧跟预览
          if (_item(_selected) case final sel? when !_isCallout(sel)) ...[
            const SizedBox(height: 10),
            _editorCard(sel, closable: true),
          ],
          if (primaryItems.isNotEmpty) ...[
            const SizedBox(height: 12),
            // 窄屏与列表模式直接复用小组件网格系统，紧凑 Glyph 按钮并排、富控件自适应满宽。
            _buildWidgetBoardGrid(
              items: primaryItems,
              metricsById: metricsById,
              availableWidth: boardWidth,
              spacing: 8,
            ),
          ],
          if (widget.strings.more case final more?)
            if (orphans.isNotEmpty) ...[
              const SizedBox(height: 10),
              Align(
                alignment: AlignmentDirectional.centerStart,
                child: FilterChip(
                  key: const ValueKey('venire-preview-more'),
                  label: Text('$more ${orphans.length}'),
                  selected: _orphanOpen,
                  onSelected: (v) => setState(() => _orphanOpen = v),
                ),
              ),
              if (_orphanOpen) ...[
                const SizedBox(height: 8),
                _buildWidgetBoardGrid(
                  items: orphans,
                  metricsById: metricsById,
                  availableWidth: boardWidth,
                  spacing: 8,
                ),
              ],
            ],
        ],
      );
      return Column(
        key: const ValueKey('venire-preview-narrow-list'),
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [modeBar, if (edgeRouting) _withLeads(body) else body],
      );
    }

    return Column(
      key: ValueKey(
        _layoutTier == VenireLivePreviewLayoutTier.dualCallout
            ? 'venire-preview-dual-callout'
            : 'venire-preview-single-callout',
      ),
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        modeBar,
        _withLeads(
          _buildWidgetBoardGrid(
            items: orderedItems,
            metricsById: metricsById,
            availableWidth: boardWidth,
            stageItem: stage,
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
    _buildPassId++;
    _claimedTargetIds.clear();
    _claimedCardIds.clear();
    _stageOnly = VenireLivePreviewStageOnlyScope.isStageOnly(context);
    _scheduleTargetSync();
    final hasCallout = !_stageOnly && widget.items.any(_isCallout);
    final breakpoint =
        widget.narrowBreakpoint ??
        (widget.overflow == VenireLivePreviewOverflow.popover ? 560 : 760);
    final revision = Object.hash(
      _highlight,
      _selected,
      _stageOnly,
      _displayMode,
      _layoutTier,
      _shapeShuffleSeed,
      _knownTargets.length,
      Theme.of(context).colorScheme.primary,
      Theme.of(context).brightness,
      Object.hashAll(
        widget.items.map(
          (i) => Object.hash(i.visible, i.interaction, i.accentColor),
        ),
      ),
    );
    return CallbackShortcuts(
      bindings: {const SingleActivator(LogicalKeyboardKey.escape): _close},
      child: VenireSettingAnchorScope(
        revision: revision,
        wrapTarget: _buildTarget,
        isTargetVisible: (id) => _item(id)?.visible ?? true,
        child: _LivePreviewScope(
          state: this,
          revision: revision,
          child: LayoutBuilder(
            builder: (context, constraints) {
              // 三档宽度：双侧引线 -> 单侧引线 -> 窄屏 Bento 网格（ADR-0029）
              final dualRequired = hasCallout
                  ? (widget.calloutCardWidth + widget.calloutGap) * 2 +
                        widget.minStageWidth
                  : 0.0;
              final singleRequired = hasCallout
                  ? widget.calloutCardWidth +
                        widget.calloutGap +
                        widget.minStageWidth
                  : 0.0;
              final singleBreakpoint = widget.narrowBreakpoint ?? 520.0;
              final VenireLivePreviewLayoutTier nextTier;
              if (!hasCallout) {
                nextTier = constraints.maxWidth <= breakpoint
                    ? VenireLivePreviewLayoutTier.narrow
                    : VenireLivePreviewLayoutTier.dualCallout;
              } else if (constraints.maxWidth > breakpoint &&
                  constraints.maxWidth >= dualRequired) {
                nextTier = VenireLivePreviewLayoutTier.dualCallout;
              } else if (constraints.maxWidth > singleBreakpoint &&
                  constraints.maxWidth >= singleRequired) {
                nextTier = VenireLivePreviewLayoutTier.singleCallout;
              } else {
                nextTier = VenireLivePreviewLayoutTier.narrow;
              }
              if (nextTier != _layoutTier) {
                _layoutTier = nextTier;
                WidgetsBinding.instance.addPostFrameCallback((_) {
                  if (mounted) _syncPortal();
                });
              }
              switch (widget.overflow) {
                case VenireLivePreviewOverflow.popover:
                  return _buildPopover(context);
                case VenireLivePreviewOverflow.callout:
                case VenireLivePreviewOverflow.auto:
                  // 外层包裹 OverlayPortal 以支持切换项长按弹出详细说明卡片；有引线项时铺开侧边与底部 Bento 卡片
                  return _buildPopover(
                    context,
                    body: hasCallout
                        ? _buildCallout(
                            context,
                            availableWidth: constraints.maxWidth,
                          )
                        : null,
                  );
              }
            },
          ),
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
