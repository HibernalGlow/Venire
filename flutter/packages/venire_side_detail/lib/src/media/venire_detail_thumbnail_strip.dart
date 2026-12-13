import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';

import 'package:venire_design_system/venire_design_system.dart';
/// 页码角标位置（对齐 CMP `ThumbnailPageIndicatorPosition`）。
enum VenireThumbnailIndicatorPosition { right, left }

/// 缩略条容器样式（对齐 CMP `ThumbnailStripContainerStyle`）。
enum VenireThumbnailContainerStyle {
  capsule,
  roundedCard,
  translucentGlass,
  seamlessFlat,
}

/// 缩略图形状（对齐 CMP `ThumbnailItemShape`）。
enum VenireThumbnailItemShape { expressiveMorph, circle, roundedSquare }

/// 缩略条外观配置：纯值对象，持久化由宿主负责。
/// 默认值与 CMP `DetailThumbnailBarSettings` 一致。
@immutable
class VenireThumbnailBarSettings {
  const VenireThumbnailBarSettings({
    this.indicatorPosition = VenireThumbnailIndicatorPosition.right,
    this.containerStyle = VenireThumbnailContainerStyle.capsule,
    this.itemShape = VenireThumbnailItemShape.expressiveMorph,
    this.thumbnailSize = 40,
    this.maxVisibleThumbnails = 0,
    this.showPageIndicator = true,
    this.enableSpringMorph = true,
  });

  final VenireThumbnailIndicatorPosition indicatorPosition;
  final VenireThumbnailContainerStyle containerStyle;
  final VenireThumbnailItemShape itemShape;

  /// 逻辑像素；CMP 档位为 32 / 40 / 56。
  final double thumbnailSize;

  /// 0 = 不限；否则围绕当前页截取滑动窗口。
  final int maxVisibleThumbnails;
  final bool showPageIndicator;
  final bool enableSpringMorph;

  VenireThumbnailBarSettings copyWith({
    VenireThumbnailIndicatorPosition? indicatorPosition,
    VenireThumbnailContainerStyle? containerStyle,
    VenireThumbnailItemShape? itemShape,
    double? thumbnailSize,
    int? maxVisibleThumbnails,
    bool? showPageIndicator,
    bool? enableSpringMorph,
  }) => VenireThumbnailBarSettings(
    indicatorPosition: indicatorPosition ?? this.indicatorPosition,
    containerStyle: containerStyle ?? this.containerStyle,
    itemShape: itemShape ?? this.itemShape,
    thumbnailSize: thumbnailSize ?? this.thumbnailSize,
    maxVisibleThumbnails: maxVisibleThumbnails ?? this.maxVisibleThumbnails,
    showPageIndicator: showPageIndicator ?? this.showPageIndicator,
    enableSpringMorph: enableSpringMorph ?? this.enableSpringMorph,
  );

  @override
  bool operator ==(Object other) =>
      other is VenireThumbnailBarSettings &&
      other.indicatorPosition == indicatorPosition &&
      other.containerStyle == containerStyle &&
      other.itemShape == itemShape &&
      other.thumbnailSize == thumbnailSize &&
      other.maxVisibleThumbnails == maxVisibleThumbnails &&
      other.showPageIndicator == showPageIndicator &&
      other.enableSpringMorph == enableSpringMorph;

  @override
  int get hashCode => Object.hash(
    indicatorPosition,
    containerStyle,
    itemShape,
    thumbnailSize,
    maxVisibleThumbnails,
    showPageIndicator,
    enableSpringMorph,
  );
}

/// 可见页索引窗口（纯函数）。算法同 CMP：
/// `start = (active - n ~/ 2).clamp(0, count - n)`。
List<int> venireThumbnailWindow({
  required int count,
  required int active,
  required int maxVisible,
}) {
  if (count <= 0) return const [];
  final safe = active.clamp(0, count - 1);
  if (maxVisible < 1 || maxVisible >= count) {
    return List<int>.generate(count, (i) => i);
  }
  final start = (safe - maxVisible ~/ 2).clamp(0, count - maxVisible);
  return List<int>.generate(maxVisible, (i) => start + i);
}

/// 侧栏详情底部缩略条（移植自 CMP `ExpressiveDetailThumbnailStrip`）。
class VenireDetailThumbnailStrip extends StatefulWidget {
  const VenireDetailThumbnailStrip({
    super.key,
    required this.pageCount,
    required this.activePage,
    required this.onSelectPage,
    this.settings = const VenireThumbnailBarSettings(),
    this.thumbnailBuilder,
    this.pageLabel,
    this.indicatorSemanticsLabel,
    this.customizeTooltip,
    this.onOpenAllPages,
    this.onOpenCustomization,
  });

  final int pageCount;
  final int activePage;
  final ValueChanged<int> onSelectPage;
  final VenireThumbnailBarSettings settings;

  /// 缩略图内容；为空时回退为页码数字。
  final Widget Function(BuildContext context, int index)? thumbnailBuilder;

  /// 单项语义标签（宿主走 slang）。
  final String Function(int index)? pageLabel;

  /// 角标语义标签，例如「第 n 页，共 m 页。点击展开全部，长按自定义」。
  final String Function(int active, int total)? indicatorSemanticsLabel;
  final String? customizeTooltip;
  final VoidCallback? onOpenAllPages;
  final VoidCallback? onOpenCustomization;

  @override
  State<VenireDetailThumbnailStrip> createState() =>
      _VenireDetailThumbnailStripState();
}

class _VenireDetailThumbnailStripState
    extends State<VenireDetailThumbnailStrip> {
  static const double _gap = 6;
  final ScrollController _scroll = ScrollController();

  int get _safe =>
      widget.activePage.clamp(0, math.max(0, widget.pageCount - 1));

  List<int> get _window => venireThumbnailWindow(
    count: widget.pageCount,
    active: _safe,
    maxVisible: widget.settings.maxVisibleThumbnails,
  );

  @override
  void didUpdateWidget(covariant VenireDetailThumbnailStrip oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.activePage != widget.activePage ||
        oldWidget.pageCount != widget.pageCount ||
        oldWidget.settings != widget.settings) {
      WidgetsBinding.instance.addPostFrameCallback((_) => _scrollToActive());
    }
  }

  void _scrollToActive() {
    if (!mounted || !_scroll.hasClients) return;
    final target = _window.indexOf(_safe);
    if (target < 0) return;
    // 同 CMP：滚到 target - 1，让当前页左侧仍露出一张。
    final offset =
        (math.max(0, target - 1) * (widget.settings.thumbnailSize + _gap))
            .clamp(0.0, _scroll.position.maxScrollExtent);
    final spec = context.venireMotionRole(VenireMotionRole.mediaChrome);
    if (spec.isInstant) {
      _scroll.jumpTo(offset);
    } else {
      _scroll.animateTo(
        offset,
        duration: spec.duration,
        curve: spec.curve,
      );
    }
  }

  @override
  void dispose() {
    _scroll.dispose();
    super.dispose();
  }

  ShapeBorder _containerShape(BorderSide side) =>
      switch (widget.settings.containerStyle) {
        VenireThumbnailContainerStyle.capsule ||
        VenireThumbnailContainerStyle.translucentGlass => StadiumBorder(
          side: side,
        ),
        VenireThumbnailContainerStyle.roundedCard => RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(18),
          side: side,
        ),
        VenireThumbnailContainerStyle.seamlessFlat => RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12),
          side: side,
        ),
      };

  (Color, BorderSide) _containerPaint(ColorScheme s) =>
      switch (widget.settings.containerStyle) {
        VenireThumbnailContainerStyle.capsule => (
          s.surfaceContainer,
          BorderSide(color: s.outlineVariant.withValues(alpha: 0.22)),
        ),
        VenireThumbnailContainerStyle.roundedCard => (
          s.surfaceContainerHigh,
          BorderSide(color: s.outline.withValues(alpha: 0.15)),
        ),
        VenireThumbnailContainerStyle.translucentGlass => (
          s.surfaceContainer.withValues(alpha: 0.78),
          BorderSide(
            color: s.outlineVariant.withValues(alpha: 0.40),
            width: 1.5,
          ),
        ),
        VenireThumbnailContainerStyle.seamlessFlat => (
          Colors.transparent,
          BorderSide.none,
        ),
      };

  double _itemRadius(double size, bool selected) =>
      switch (widget.settings.itemShape) {
        // 选中时形变为圆，未选中为超椭圆近似的圆角方块。
        VenireThumbnailItemShape.expressiveMorph =>
          selected ? size / 2 : size * 0.3,
        VenireThumbnailItemShape.circle => size / 2,
        VenireThumbnailItemShape.roundedSquare => 10,
      };

  Widget _item(BuildContext context, int idx, Duration morph) {
    final s = Theme.of(context).colorScheme;
    final base = widget.settings.thumbnailSize;
    final selected = idx == _safe;
    final size = selected ? base + 4 : base;
    final radius = BorderRadius.circular(_itemRadius(size, selected));
    final content =
        widget.thumbnailBuilder?.call(context, idx) ??
        Center(
          child: Text(
            '${idx + 1}',
            style: Theme.of(context).textTheme.labelSmall?.copyWith(
              fontWeight: selected ? FontWeight.bold : FontWeight.normal,
              color: selected ? s.onPrimaryContainer : s.onSurfaceVariant,
            ),
          ),
        );
    return Semantics(
      button: true,
      selected: selected,
      label: widget.pageLabel?.call(idx),
      child: InkWell(
        key: ValueKey('venire_side_detail_thumb_$idx'),
        borderRadius: radius,
        onTap: () => widget.onSelectPage(idx),
        child: AnimatedContainer(
          duration: morph,
          curve: context.venireMotionRole(VenireMotionRole.mediaChrome).curve,
          width: size,
          height: size,
          clipBehavior: Clip.antiAlias,
          decoration: BoxDecoration(
            color: selected ? s.primaryContainer : s.surfaceContainerHigh,
            borderRadius: radius,
            border: Border.all(
              color: selected ? s.primary : s.outlineVariant,
              width: selected ? 2 : 1,
            ),
          ),
          child: content,
        ),
      ),
    );
  }

  Widget? _indicator(BuildContext context) {
    final cfg = widget.settings;
    final s = Theme.of(context).colorScheme;
    final customize = widget.onOpenCustomization == null
        ? null
        : IconButton(
            key: const ValueKey('venire_side_detail_strip_customize'),
            tooltip: widget.customizeTooltip,
            iconSize: 16,
            visualDensity: VisualDensity.compact,
            onPressed: widget.onOpenCustomization,
            icon: VenireAutoGlyphIcon.fromIconData(Icons.style_outlined, color: s.onSurfaceVariant.withValues(alpha: 0.75)),
          );
    if (!cfg.showPageIndicator) return customize;
    final dim = math.max(cfg.thumbnailSize - 2, 32.0);
    final fontSize = (cfg.thumbnailSize * 0.28).floorToDouble().clamp(
      9.0,
      13.0,
    );
    final badge = Semantics(
      button: true,
      label: widget.indicatorSemanticsLabel?.call(_safe + 1, widget.pageCount),
      excludeSemantics: true,
      child: Material(
        color: s.primaryContainer,
        shape: CircleBorder(
          side: BorderSide(color: s.primary.withValues(alpha: 0.25)),
        ),
        child: InkWell(
          key: const ValueKey('venire_side_detail_strip_indicator'),
          customBorder: const CircleBorder(),
          onTap: widget.onOpenAllPages,
          onLongPress: widget.onOpenCustomization,
          child: SizedBox.square(
            dimension: dim,
            child: Center(
              child: Text(
                '${_safe + 1}/${widget.pageCount}',
                maxLines: 1,
                style: Theme.of(context).textTheme.labelSmall
                    ?.copyWith(fontSize: fontSize, color: s.onPrimaryContainer),
              ),
            ),
          ),
        ),
      ),
    );
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        badge,
        if (customize != null) ...[const SizedBox(width: 4), customize],
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    if (widget.pageCount <= 1) return const SizedBox.shrink();
    final cfg = widget.settings;
    final mediaChromeSpec = context.venireMotionRole(
      VenireMotionRole.mediaChrome,
    );
    final morph = !cfg.enableSpringMorph
        ? Duration.zero
        : mediaChromeSpec.duration;
    final (color, side) = _containerPaint(Theme.of(context).colorScheme);
    final window = _window;
    final indicator = _indicator(context);
    final list = Flexible(
      child: SizedBox(
        height: cfg.thumbnailSize + 4,
        child: ListView.separated(
          controller: _scroll,
          scrollDirection: Axis.horizontal,
          shrinkWrap: true,
          itemCount: window.length,
          separatorBuilder: (_, _) => const SizedBox(width: _gap),
          itemBuilder: (ctx, i) => Center(child: _item(ctx, window[i], morph)),
        ),
      ),
    );
    final left = cfg.indicatorPosition == VenireThumbnailIndicatorPosition.left;
    return Material(
      key: const ValueKey('venire_side_detail_thumbnail_strip'),
      color: color,
      shape: _containerShape(side),
      clipBehavior: Clip.antiAlias,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (left && indicator != null) ...[
              indicator,
              const SizedBox(width: 8),
            ],
            list,
            if (!left && indicator != null) ...[
              const SizedBox(width: 8),
              indicator,
            ],
          ],
        ),
      ),
    );
  }
}
