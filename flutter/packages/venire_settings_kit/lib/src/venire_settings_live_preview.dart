import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart' hide WidgetSpan;
import 'package:flutter/services.dart';
import 'package:venire_design_system/venire_design_system.dart';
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
    if (!listEquals(oldWidget.initialPlacements, widget.initialPlacements)) {
      _customPlacements =
          widget.initialPlacements == null || widget.initialPlacements!.isEmpty
          ? null
          : List<VenireWidgetPlacement>.of(widget.initialPlacements!);
    }
  }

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

  // ---- Expressive Bento 属性编辑卡（接入随机形状系统 + 专属 Glyph 图标 + 紧凑触控按钮） ----
  Widget _editorCard(
    VenireLivePreviewItem item, {
    bool closable = false,
    VenireBentoTileMetrics? metrics,
  }) {
    final scheme = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;
    final isCallout = _isCallout(item);
    final showNumber = _narrow && _numberOf(item.id) > 0;
    final hi = _highlight == item.id;
    final tileMetrics =
        metrics ??
        _bentoMetrics[item.id] ??
        VenireBentoTileMetrics(
          weight: venireEstimateBentoWeight(item),
          emblemShape: VenireExpressiveShapes.pickRandom(
            seedKey: item.id,
            shuffleSeed: _shapeShuffleSeed,
          ),
          borderRadius: BorderRadius.circular(20),
          highlightRadius: BorderRadius.circular(26),
          isCompactPill: false,
        );
    final accent = isCallout
        ? _accentFor(context, item)
        : (item.interaction == VenireLivePreviewInteraction.cycle
              ? scheme.tertiary
              : scheme.primary);
    final resolvedIcon = venireResolveSettingIcon(item);

    // 轻量开关：升级为 Material 3 Expressive 紧凑 Glyph 触控按钮（整块可点切换，去掉宽大的 52dp Switch）
    if (tileMetrics.isCompactPill &&
        item.onVisibleChanged != null &&
        !closable) {
      final active = item.visible;
      final btnBg = active
          ? Color.alphaBlend(
              accent.withValues(alpha: hi ? 0.28 : 0.19),
              scheme.surfaceContainerHigh,
            )
          : (hi
                ? Color.alphaBlend(
                    accent.withValues(alpha: 0.10),
                    scheme.surfaceContainerHigh,
                  )
                : scheme.surfaceContainerLow);
      final btnBorder = hi
          ? accent
          : (active
                ? accent.withValues(alpha: 0.62)
                : scheme.outlineVariant.withValues(alpha: 0.48));
      final btnRadius = (active || hi)
          ? tileMetrics.highlightRadius
          : tileMetrics.borderRadius;

      return MouseRegion(
        onEnter: (_) => _setHighlight(item.id),
        onExit: (_) => _setHighlight(null),
        child: Semantics(
          button: true,
          toggled: active,
          label: '${widget.strings.show} ${item.label}',
          child: M3ECard(
            key: _claimCardKey(item.id),
            variant: M3ECardVariant.filled,
            color: btnBg,
            border: BorderSide(color: btnBorder, width: active || hi ? 1.5 : 1),
            borderRadius: btnRadius,
            elevation: 0,
            padding: const EdgeInsets.fromLTRB(10, 8, 10, 8),
            onPressed: () => item.onVisibleChanged!(!active),
            child: Material(
              type: MaterialType.transparency,
              child: Row(
                children: [
                  if (showNumber) ...[
                    M3EShapeContainer(
                      kind: tileMetrics.emblemShape,
                      width: 24,
                      height: 24,
                      color: accent,
                      child: Center(
                        child: Text(
                          '${_numberOf(item.id)}',
                          style: tt.labelSmall?.copyWith(
                            color: venireContrastOn(accent),
                            fontWeight: FontWeight.w800,
                            fontSize: 10,
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 6),
                    VenireAutoGlyphIcon.fromIconData(
                      resolvedIcon,
                      filled: active,
                      animated: true,
                      size: 17,
                      color: active ? accent : scheme.onSurfaceVariant,
                    ),
                  ] else
                    M3EShapeContainer(
                      kind: tileMetrics.emblemShape,
                      width: 32,
                      height: 32,
                      color: active
                          ? accent
                          : accent.withValues(alpha: hi ? 0.24 : 0.14),
                      child: Center(
                        child: VenireAutoGlyphIcon.fromIconData(
                          resolvedIcon,
                          filled: active,
                          animated: true,
                          size: 17,
                          color: active ? venireContrastOn(accent) : accent,
                        ),
                      ),
                    ),
                  const SizedBox(width: 9),
                  Expanded(
                    child: Text(
                      item.label,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: tt.labelMedium?.copyWith(
                        fontWeight: active ? FontWeight.w700 : FontWeight.w600,
                        color: active
                            ? scheme.onSurface
                            : scheme.onSurfaceVariant,
                        height: 1.2,
                      ),
                    ),
                  ),
                  if (active) ...[
                    const SizedBox(width: 6),
                    Container(
                      width: 20,
                      height: 20,
                      decoration: BoxDecoration(
                        color: accent.withValues(alpha: 0.20),
                        shape: BoxShape.circle,
                      ),
                      child: VenireAutoGlyphIcon.fromIconData(
                        Icons.check_rounded,
                        size: 13,
                        color: accent,
                      ),
                    ),
                  ],
                  if (widget.onPinItem != null) ...[
                    const SizedBox(width: 2),
                    IconButton(
                      key: ValueKey('venire-preview-pin-${item.id}'),
                      visualDensity: VisualDensity.compact,
                      padding: EdgeInsets.zero,
                      constraints: const BoxConstraints.tightFor(
                        width: 24,
                        height: 24,
                      ),
                      tooltip: widget.strings.pin ?? 'Pin',
                      icon: GlyphIcon(
                        AppGlyphs.pin,
                        size: 14,
                        color: scheme.onSurfaceVariant.withValues(alpha: 0.72),
                      ),
                      onPressed: () => widget.onPinItem!(item),
                    ),
                  ],
                ],
              ),
            ),
          ),
        ),
      );
    }

    final borderColor = hi
        ? accent
        : (isCallout
              ? accent.withValues(alpha: 0.30)
              : scheme.outlineVariant.withValues(alpha: 0.55));
    final baseTint = isCallout
        ? Color.alphaBlend(
            accent.withValues(alpha: 0.035),
            scheme.surfaceContainerLow,
          )
        : scheme.surfaceContainerLow;
    final cardColor = hi
        ? Color.alphaBlend(
            accent.withValues(alpha: 0.12),
            scheme.surfaceContainerHigh,
          )
        : baseTint;
    final emblemActive = item.onVisibleChanged == null || item.visible;

    return MouseRegion(
      onEnter: (_) => _setHighlight(item.id),
      onExit: (_) => _setHighlight(null),
      child: M3ECard(
        key: closable
            ? ValueKey('venire-preview-popover-card-${item.id}')
            : _claimCardKey(item.id),
        variant: M3ECardVariant.filled,
        color: cardColor,
        border: BorderSide(color: borderColor, width: hi ? 1.8 : 1),
        borderRadius: hi
            ? tileMetrics.highlightRadius
            : tileMetrics.borderRadius,
        elevation: 0,
        padding: const EdgeInsets.fromLTRB(12, 8, 10, 10),
        child: Material(
          type: MaterialType.transparency,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  if (showNumber) ...[
                    M3EShapeContainer(
                      kind: tileMetrics.emblemShape,
                      width: 24,
                      height: 24,
                      color: accent,
                      child: Center(
                        child: Text(
                          '${_numberOf(item.id)}',
                          style: tt.labelSmall?.copyWith(
                            color: venireContrastOn(accent),
                            fontWeight: FontWeight.w800,
                            fontSize: 10,
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 6),
                    VenireAutoGlyphIcon.fromIconData(
                      resolvedIcon,
                      filled: emblemActive,
                      animated: true,
                      size: 16,
                      color: emblemActive ? accent : scheme.onSurfaceVariant,
                    ),
                    const SizedBox(width: 6),
                  ] else if (isCallout) ...[
                    M3EShapeContainer(
                      kind: tileMetrics.emblemShape,
                      width: 28,
                      height: 28,
                      color: emblemActive
                          ? accent.withValues(alpha: hi ? 0.34 : 0.22)
                          : accent.withValues(alpha: 0.10),
                      child: Center(
                        child: VenireAutoGlyphIcon.fromIconData(
                          resolvedIcon,
                          filled: emblemActive,
                          animated: true,
                          size: 15,
                          color: emblemActive
                              ? accent
                              : scheme.onSurfaceVariant,
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                  ],
                  Expanded(
                    child: Semantics(
                      header: true,
                      child: Text(
                        item.label,
                        maxLines: 3,
                        overflow: TextOverflow.ellipsis,
                        style: tt.labelLarge?.copyWith(
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ),
                  if (!item.visible && item.onVisibleChanged != null) ...[
                    VenireSettingSummaryChip(text: widget.strings.hidden),
                    const SizedBox(width: 6),
                  ],
                  if (widget.onPinItem != null)
                    IconButton(
                      key: ValueKey('venire-preview-pin-${item.id}'),
                      visualDensity: VisualDensity.compact,
                      padding: EdgeInsets.zero,
                      constraints: const BoxConstraints.tightFor(
                        width: 28,
                        height: 28,
                      ),
                      tooltip: widget.strings.pin ?? 'Pin',
                      icon: const GlyphIcon(AppGlyphs.pin, size: 16),
                      onPressed: () => widget.onPinItem!(item),
                    ),
                  if (item.onVisibleChanged != null)
                    Semantics(
                      label: '${widget.strings.show} ${item.label}',
                      child: VenireSwitch(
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
              if (item.description != null &&
                  item.description!.trim().isNotEmpty) ...[
                const SizedBox(height: 4),
                Text(
                  item.description!,
                  style: tt.bodySmall?.copyWith(
                    color: scheme.onSurfaceVariant,
                    height: 1.35,
                  ),
                ),
              ],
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
  void _scheduleMeasure() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted || _narrow || _isCanvas) return;
      final root = _rootKey.currentContext?.findRenderObject() as RenderBox?;
      if (root == null || !root.hasSize) return;
      Rect? rectOf(GlobalKey k) {
        final box = k.currentContext?.findRenderObject() as RenderBox?;
        if (box == null || !box.hasSize || !box.attached) return null;
        return root.globalToLocal(box.localToGlobal(Offset.zero)) & box.size;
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

  static const List<WidgetSpan> _boardCycleSpans = [
    WidgetSpan.compact1x1,
    WidgetSpan.wide2x1,
    WidgetSpan.medium2x2,
    WidgetSpan(cols: 2, rows: 3),
    WidgetSpan.full4x1,
    WidgetSpan.expanded4x2,
  ];

  /// 将单个舞台或设置项包装为支持 `VenireWidgetBoard` 拖拽排序、右下角自由缩放与外观检查器的小组件槽位。
  Widget _wrapBoardSlot({
    required BuildContext context,
    required String title,
    required Widget child,
    required Widget editControls,
    required bool isEditing,
    bool centerCompact = false,
  }) {
    final scheme = Theme.of(context).colorScheme;
    final layoutScope = CardLayoutScope.maybeOf(context);
    final onInspect = VenireWidgetInspectScope.maybeOf(context);
    final scrollableChild = SingleChildScrollView(
      primary: false,
      physics: isEditing
          ? const NeverScrollableScrollPhysics()
          : const ClampingScrollPhysics(),
      child: child,
    );
    final body = centerCompact
        ? Center(child: scrollableChild)
        : scrollableChild;

    if (!isEditing) {
      if (onInspect != null && widget.enableLayoutCustomization) {
        return GestureDetector(
          behavior: HitTestBehavior.translucent,
          onSecondaryTap: onInspect,
          child: body,
        );
      }
      return body;
    }

    Widget surface = DecoratedBox(
      decoration: ShapeDecoration(
        color: scheme.primaryContainer.withValues(alpha: 0.08),
        shape: RoundedSuperellipseBorder(
          borderRadius: BorderRadius.circular(22),
          side: BorderSide(
            color: scheme.primary.withValues(alpha: 0.72),
            width: 1.5,
          ),
        ),
      ),
      child: Padding(
        padding: const EdgeInsets.only(top: 30, left: 2, right: 2, bottom: 2),
        child: IgnorePointer(child: body),
      ),
    );

    if (layoutScope != null) {
      surface = layoutScope.wrapHeader(surface);
    }

    Widget topPill = Material(
      color: scheme.surfaceContainerHighest.withValues(alpha: 0.94),
      shape: const StadiumBorder(),
      elevation: 1,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            GlyphIcon(AppGlyphs.dragHandle, size: 13, color: scheme.primary),
            const SizedBox(width: 4),
            Flexible(
              child: Text(
                title,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: Theme.of(context).textTheme.labelSmall
                    ?.copyWith(fontWeight: FontWeight.w700),
              ),
            ),
            const SizedBox(width: 4),
            Flexible(fit: FlexFit.loose, child: editControls),
          ],
        ),
      ),
    );
    if (layoutScope != null) {
      topPill = layoutScope.wrapHeader(topPill);
    }

    return Stack(
      fit: StackFit.expand,
      children: [
        surface,
        Positioned(
          left: 6,
          right: 6,
          top: 4,
          child: Align(alignment: Alignment.topLeft, child: topPill),
        ),
        if (layoutScope?.resizeHandle != null)
          Positioned(right: 4, bottom: 4, child: layoutScope!.resizeHandle!),
      ],
    );
  }

  /// 完整复用 `VenireWidgetBoard` 定制布局系统（`SuperGrid` + `CardLayoutScope` + `CardResizeHandle`）：
  /// 舞台、留白占位与所有设置小组件均可自由拖拽排序、右下角拖拽缩放宽高、外观检查与堆叠。
  Widget _buildWidgetBoardGrid({
    required List<VenireLivePreviewItem> items,
    required Map<String, VenireBentoTileMetrics> metricsById,
    required double availableWidth,
    Widget? stageItem,
    double spacing = 10,
  }) {
    final includeStage = stageItem != null;
    final placements = venireSyncPreviewBoardPlacements(
      orderedItems: items,
      metricsById: metricsById,
      includeStage: includeStage,
      stageSpacerCells: includeStage ? widget.stageSpacerCells : 0,
      existing: _customPlacements,
    );
    final itemById = {for (final item in items) item.id: item};
    final columns = availableWidth < 680 ? 2 : (availableWidth >= 1020 ? 6 : 4);

    return VenireWidgetBoard(
      slotKeyPrefix: 'venire-preview-slot-',
      placements: placements,
      isEditing: widget.enableLayoutCustomization && _isEditingLayout,
      columns: columns,
      cellHeight: 86,
      minCellHeight: 80,
      maxCellHeight: 96,
      spacing: spacing,
      cycleSpans: _boardCycleSpans,
      maxHeightSpan: 6,
      shapeShuffleSeed: _shapeShuffleSeed,
      canRemoveCard: (id) => id != venirePreviewStageWidgetId,
      titleResolver: (id) {
        if (id == venirePreviewStageWidgetId) {
          return widget.strings.stageWidgetTitle;
        }
        if (id == venirePreviewSpacerWidgetId) {
          return '留白占位';
        }
        return itemById[id]?.label ?? id;
      },
      onUpdatePlacements: _updateBoardPlacements,
      onToggleEditing: () {
        if (!widget.enableLayoutCustomization) return;
        setState(() => _isEditingLayout = !_isEditingLayout);
        _scheduleMeasure();
      },
      itemBuilder: (context, scope, editControls) {
        if (scope.id == venirePreviewStageWidgetId) {
          return KeyedSubtree(
            key: const ValueKey('venire-preview-stage-grid-item'),
            child: _wrapBoardSlot(
              context: context,
              title: widget.strings.stageWidgetTitle,
              editControls: editControls,
              isEditing: scope.isEditing,
              child: stageItem ?? const SizedBox.shrink(),
            ),
          );
        }
        if (scope.id == venirePreviewSpacerWidgetId) {
          final scheme = Theme.of(context).colorScheme;
          return KeyedSubtree(
            key: const ValueKey('venire-preview-stage-spacer'),
            child: _wrapBoardSlot(
              context: context,
              title: '留白占位',
              editControls: editControls,
              isEditing: scope.isEditing,
              child: scope.isEditing
                  ? Center(
                      child: Text(
                        '留白占位',
                        style: Theme.of(context).textTheme.labelSmall
                            ?.copyWith(color: scheme.onSurfaceVariant),
                      ),
                    )
                  : const SizedBox.shrink(),
            ),
          );
        }
        final item = itemById[scope.id];
        if (item == null) return const SizedBox.shrink();
        final metrics = metricsById[item.id];
        return KeyedSubtree(
          key: ValueKey('venire-preview-grid-item-${item.id}'),
          child: _wrapBoardSlot(
            context: context,
            title: item.label,
            editControls: editControls,
            isEditing: scope.isEditing,
            centerCompact: metrics?.isCompactPill ?? false,
            child: _editorCard(item, metrics: metrics),
          ),
        );
      },
    );
  }

  Widget _buildModeSwitcherBar(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;
    final isCompact = _layoutTier == VenireLivePreviewLayoutTier.narrow;

    Widget chip({
      required Key key,
      required bool selected,
      required IconData icon,
      required String label,
      required VoidCallback onTap,
      bool emphasizePrimary = false,
    }) {
      final bg = selected
          ? (emphasizePrimary
                ? scheme.primaryContainer
                : scheme.secondaryContainer)
          : Colors.transparent;
      final fg = selected
          ? (emphasizePrimary
                ? scheme.onPrimaryContainer
                : scheme.onSecondaryContainer)
          : scheme.onSurfaceVariant;
      return InkWell(
        key: key,
        borderRadius: BorderRadius.circular(999),
        onTap: onTap,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 160),
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
          decoration: BoxDecoration(
            color: bg,
            borderRadius: BorderRadius.circular(999),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(icon, size: 14, color: fg),
              const SizedBox(width: 4),
              Text(
                label,
                style: tt.labelSmall?.copyWith(
                  fontWeight: selected ? FontWeight.w700 : FontWeight.w600,
                  color: fg,
                ),
              ),
            ],
          ),
        ),
      );
    }

    return Align(
      alignment: AlignmentDirectional.centerEnd,
      child: Padding(
        padding: const EdgeInsets.only(bottom: 10),
        child: Wrap(
          spacing: 8,
          runSpacing: 6,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            if (widget.enableLayoutCustomization && !_isCanvas)
              DecoratedBox(
                decoration: ShapeDecoration(
                  color: scheme.surfaceContainerLow,
                  shape: RoundedSuperellipseBorder(
                    borderRadius: BorderRadius.circular(999),
                    side: BorderSide(
                      color: _isEditingLayout
                          ? scheme.primary.withValues(alpha: 0.65)
                          : scheme.outlineVariant.withValues(alpha: 0.45),
                    ),
                  ),
                ),
                child: Padding(
                  padding: const EdgeInsets.all(3),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      if (_isEditingLayout)
                        chip(
                          key: const ValueKey('venire-preview-reset-layout'),
                          selected: false,
                          icon: Icons.restart_alt_rounded,
                          label: widget.strings.resetLayout,
                          onTap: _resetBoardLayout,
                        ),
                      chip(
                        key: const ValueKey('venire-preview-edit-layout'),
                        selected: _isEditingLayout,
                        emphasizePrimary: true,
                        icon: _isEditingLayout
                            ? Icons.check_rounded
                            : Icons.tune_rounded,
                        label: _isEditingLayout
                            ? widget.strings.doneLayout
                            : widget.strings.editLayout,
                        onTap: () {
                          setState(() => _isEditingLayout = !_isEditingLayout);
                          _scheduleMeasure();
                        },
                      ),
                    ],
                  ),
                ),
              ),
            DecoratedBox(
              decoration: ShapeDecoration(
                color: scheme.surfaceContainerLow,
                shape: RoundedSuperellipseBorder(
                  borderRadius: BorderRadius.circular(999),
                  side: BorderSide(
                    color: scheme.outlineVariant.withValues(alpha: 0.45),
                  ),
                ),
              ),
              child: Padding(
                padding: const EdgeInsets.all(3),
                child: chip(
                  key: const ValueKey('venire-preview-shuffle-shapes'),
                  selected: false,
                  icon: Icons.auto_awesome_mosaic_outlined,
                  label: widget.strings.shuffleShapes,
                  onTap: () => setState(() => _shapeShuffleSeed++),
                ),
              ),
            ),
            DecoratedBox(
              decoration: ShapeDecoration(
                color: scheme.surfaceContainerLow,
                shape: RoundedSuperellipseBorder(
                  borderRadius: BorderRadius.circular(999),
                  side: BorderSide(
                    color: scheme.outlineVariant.withValues(alpha: 0.45),
                  ),
                ),
              ),
              child: Padding(
                padding: const EdgeInsets.all(3),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    if (!isCompact)
                      chip(
                        key: const ValueKey('venire-preview-mode-callout'),
                        selected:
                            _displayMode == VenireLivePreviewDisplayMode.auto,
                        icon: Icons.hub_outlined,
                        label: widget.strings.modeCallout,
                        onTap: () {
                          setState(
                            () => _displayMode =
                                VenireLivePreviewDisplayMode.auto,
                          );
                          _syncPortal();
                        },
                      ),
                    chip(
                      key: const ValueKey('venire-preview-mode-canvas'),
                      selected:
                          _displayMode == VenireLivePreviewDisplayMode.canvas,
                      icon: Icons.dashboard_customize_outlined,
                      label: widget.strings.modeCanvas,
                      onTap: () {
                        setState(
                          () => _displayMode =
                              VenireLivePreviewDisplayMode.canvas,
                        );
                        _syncPortal();
                      },
                    ),
                    chip(
                      key: const ValueKey('venire-preview-mode-list'),
                      selected: isCompact
                          ? _displayMode != VenireLivePreviewDisplayMode.canvas
                          : _displayMode == VenireLivePreviewDisplayMode.list,
                      icon: Icons.view_agenda_outlined,
                      label: widget.strings.modeList,
                      onTap: () {
                        setState(
                          () => _displayMode = isCompact
                              ? VenireLivePreviewDisplayMode.auto
                              : VenireLivePreviewDisplayMode.list,
                        );
                        _syncPortal();
                      },
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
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

    if (_narrow) {
      final primaryItems = [
        for (final item in orderedItems)
          if (!(_isOrphan(item) && widget.strings.more != null)) item,
      ];
      final orphans = widget.strings.more != null
          ? orderedItems.where(_isOrphan).toList()
          : const <VenireLivePreviewItem>[];
      return Column(
        key: const ValueKey('venire-preview-narrow-list'),
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          modeBar,
          stage,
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
              availableWidth: availableWidth,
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
                  availableWidth: availableWidth,
                  spacing: 8,
                ),
              ],
            ],
        ],
      );
    }

    _scheduleMeasure();
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        modeBar,
        Stack(
          key: _rootKey,
          children: [
            // 舞台与所有设置卡片全部作为小组件进入同一张二维贪心 Grid，自动填满每一寸垂直空隙。
            _buildWidgetBoardGrid(
              items: orderedItems,
              metricsById: metricsById,
              availableWidth: availableWidth,
              stageItem: stage,
              spacing: 12,
            ),
            Positioned.fill(
              child: IgnorePointer(
                child: ExcludeSemantics(
                  child: CustomPaint(
                    key: const ValueKey('venire-preview-leads'),
                    painter: VenirePreviewLeadPainter(
                      leads: _leads,
                      highlight: _highlight,
                    ),
                  ),
                ),
              ),
            ),
          ],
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
