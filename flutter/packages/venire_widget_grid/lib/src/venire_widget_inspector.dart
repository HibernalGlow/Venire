import 'package:flutter/material.dart' hide WidgetSpan;
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_widget_board/venire_widget_board.dart';

/// 堆叠候选小组件摘要。
typedef VenireStackCandidate = ({String id, String title, String? groupId});

/// Layer 3 · Contextual Inspector（ADR-0027）：
/// 在编辑态下按需弹出单小组件属性检查器，集中配置外观、MD3E 异形轮廓、顶栏显隐、
/// 自由宽高（列数 / 行数 / 自由像素高度）以及小组件堆叠分组。
Future<void> showVenireWidgetInspector(
  BuildContext context, {
  required String title,
  required VenireWidgetPlacement placement,
  required List<WidgetSpan> availableSpans,
  required ValueChanged<VenireWidgetPlacement> onChanged,
  int maxColumns = 4,
  int maxRows = 6,
  double? currentResolvedHeightDp,
  List<VenireStackCandidate> stackCandidates = const [],
  ValueChanged<String>? onStackWith,
  VoidCallback? onUnstack,
  VoidCallback? onRemove,
  String removeLabel = '移除小组件',
}) {
  final isWide = MediaQuery.sizeOf(context).width >= 600;
  Widget buildBody(BuildContext ctx) => _VenireWidgetInspectorContent(
    title: title,
    initialPlacement: placement,
    availableSpans: availableSpans,
    onChanged: onChanged,
    maxColumns: maxColumns.clamp(1, 4),
    maxRows: maxRows.clamp(1, 6),
    currentResolvedHeightDp: currentResolvedHeightDp,
    stackCandidates: stackCandidates,
    onStackWith: onStackWith,
    onUnstack: onUnstack,
    onRemove: onRemove,
    removeLabel: removeLabel,
    onClose: () => Navigator.of(ctx).pop(),
  );

  if (isWide) {
    return showVenireOverlay<void>(
      context: context,
      builder: (ctx) => Dialog(
        shape: RoundedSuperellipseBorder(
          borderRadius: VenireShapes.islandRadius,
        ),
        clipBehavior: Clip.antiAlias,
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 460),
          child: buildBody(ctx),
        ),
      ),
    );
  }
  return VenireAdaptiveSheet.show<void>(
    context: context,
    fitsContent: true,
    builder: (ctx, _) => buildBody(ctx),
  );
}

class _VenireWidgetInspectorContent extends StatefulWidget {
  const _VenireWidgetInspectorContent({
    required this.title,
    required this.initialPlacement,
    required this.availableSpans,
    required this.onChanged,
    required this.maxColumns,
    required this.maxRows,
    required this.currentResolvedHeightDp,
    required this.stackCandidates,
    required this.onStackWith,
    required this.onUnstack,
    required this.onRemove,
    required this.removeLabel,
    required this.onClose,
  });

  final String title;
  final VenireWidgetPlacement initialPlacement;
  final List<WidgetSpan> availableSpans;
  final ValueChanged<VenireWidgetPlacement> onChanged;
  final int maxColumns;
  final int maxRows;
  final double? currentResolvedHeightDp;
  final List<VenireStackCandidate> stackCandidates;
  final ValueChanged<String>? onStackWith;
  final VoidCallback? onUnstack;
  final VoidCallback? onRemove;
  final String removeLabel;
  final VoidCallback onClose;

  @override
  State<_VenireWidgetInspectorContent> createState() =>
      _VenireWidgetInspectorContentState();
}

class _VenireWidgetInspectorContentState
    extends State<_VenireWidgetInspectorContent> {
  late VenireWidgetPlacement _current = widget.initialPlacement;

  void _emit(VenireWidgetPlacement next) {
    setState(() => _current = next);
    widget.onChanged(next);
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final hasCustomHeight = _current.customHeightDp != null;
    final sliderHeight =
        (_current.customHeightDp ?? widget.currentResolvedHeightDp ?? 180.0)
            .clamp(108.0, 564.0);
    final currentGroup = _current.groupId;
    final isStacked = currentGroup != null && currentGroup.isNotEmpty;
    final peersInStack = isStacked
        ? widget.stackCandidates
              .where((c) => c.id != _current.id && c.groupId == currentGroup)
              .toList(growable: false)
        : const <VenireStackCandidate>[];
    final stackTargets = widget.stackCandidates
        .where(
          (c) =>
              c.id != _current.id && (!isStacked || c.groupId != currentGroup),
        )
        .toList(growable: false);

    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 18, 20, 20),
      child: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                M3EShapeContainer(
                  kind: M3EShapeKind.clover4Leaf,
                  width: 34,
                  height: 34,
                  color: scheme.primaryContainer,
                  child: GlyphIcon(AppGlyphs.sliders, size: 18, color: scheme.onPrimaryContainer),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        widget.title,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: textTheme.titleMedium?.copyWith(
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      Text(
                        hasCustomHeight
                            ? '${_current.id} · ${_current.span.cols}列 × ${_current.customHeightDp!.round()}dp'
                            : '${_current.id} · ${_current.span}',
                        style: textTheme.labelSmall?.copyWith(
                          color: scheme.onSurfaceVariant,
                        ),
                      ),
                    ],
                  ),
                ),
                IconButton(
                  onPressed: widget.onClose,
                  icon: const GlyphIcon(AppGlyphs.close, size: 20),
                ),
              ],
            ),
            const SizedBox(height: 16),
            Text(
              '容器外观',
              style: textTheme.labelLarge?.copyWith(
                fontWeight: FontWeight.w700,
                color: scheme.onSurfaceVariant,
              ),
            ),
            const SizedBox(height: 8),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (final (style, label, icon) in const [
                  (WidgetSurfaceStyle.card, '卡片', Icons.crop_square_rounded),
                  (WidgetSurfaceStyle.tinted, '柔和色调', Icons.palette_outlined),
                  (
                    WidgetSurfaceStyle.borderless,
                    '无边框',
                    Icons.border_clear_rounded,
                  ),
                  (WidgetSurfaceStyle.transparent, '透明', Icons.opacity_rounded),
                  (
                    WidgetSurfaceStyle.expressiveShape,
                    '异形',
                    Icons.interests_rounded,
                  ),
                ])
                  ChoiceChip(
                    avatar: VenireAutoGlyphIcon.fromIconData(icon, size: 15),
                    label: Text(label),
                    selected: _current.surfaceStyle == style,
                    onSelected: (_) => _emit(
                      _current.copyWith(
                        surfaceStyle: style,
                        shapeToken:
                            style == WidgetSurfaceStyle.expressiveShape &&
                                (_current.shapeToken == null ||
                                    _current.shapeToken!.isEmpty)
                            ? VenireExpressiveShapes.randomToken
                            : _current.shapeToken,
                      ),
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 14),
            Row(
              children: [
                Text(
                  '全局 Expressive 形状',
                  style: textTheme.labelLarge?.copyWith(
                    fontWeight: FontWeight.w700,
                    color: scheme.onSurfaceVariant,
                  ),
                ),
                const Spacer(),
                Text(
                  VenireExpressiveShapes.labelForToken(_current.shapeToken),
                  style: textTheme.labelSmall?.copyWith(
                    color: scheme.primary,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8),
            ConstrainedBox(
              constraints: const BoxConstraints(maxHeight: 156),
              child: SingleChildScrollView(
                child: Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: [
                    _InspectorShapeChip(
                      selected: VenireExpressiveShapes.isRandomToken(
                        _current.shapeToken,
                      ),
                      label: '随机形状',
                      leading: GlyphIcon(AppGlyphs.shuffle, size: 16, color: VenireExpressiveShapes.isRandomToken(
                              _current.shapeToken,
                            )
                            ? scheme.onPrimaryContainer
                            : scheme.primary),
                      onTap: () => _emit(
                        _current.copyWith(
                          shapeToken: VenireExpressiveShapes.randomToken,
                        ),
                      ),
                    ),
                    for (final entry in VenireExpressiveShapes.catalog)
                      _InspectorShapeChip(
                        selected: _current.shapeToken == entry.token,
                        label: entry.label,
                        leading: M3EShapeContainer(
                          kind: entry.kind,
                          width: 20,
                          height: 20,
                          color: _current.shapeToken == entry.token
                              ? scheme.primary
                              : scheme.secondaryContainer,
                          child: const SizedBox.shrink(),
                        ),
                        onTap: () =>
                            _emit(_current.copyWith(shapeToken: entry.token)),
                      ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 14),
            Text(
              '顶栏形态',
              style: textTheme.labelLarge?.copyWith(
                fontWeight: FontWeight.w700,
                color: scheme.onSurfaceVariant,
              ),
            ),
            const SizedBox(height: 8),
            ConnectedButtonGroup.singleSelect<WidgetChromeMode>(
              size: ConnectedButtonSize.xs,
              equalWidth: true,
              selected: _current.chromeMode,
              onChanged: (mode) => _emit(_current.copyWith(chromeMode: mode)),
              options: const [
                ConnectedButtonOption(
                  value: WidgetChromeMode.ambient,
                  icon: GlyphIcon(AppGlyphs.eyeOff, size: 14),
                  label: Text('无标题'),
                ),
                ConnectedButtonOption(
                  value: WidgetChromeMode.minimal,
                  icon: GlyphIcon(AppGlyphs.viewAgenda, size: 14),
                  label: Text('轻眉标'),
                ),
                ConnectedButtonOption(
                  value: WidgetChromeMode.header,
                  icon: GlyphIcon(AppGlyphs.layoutList, size: 14),
                  label: Text('完整标题'),
                ),
              ],
            ),
            if (_current.id.startsWith('setting:')) ...[
              const SizedBox(height: 14),
              Text(
                '展示形态',
                style: textTheme.labelLarge?.copyWith(
                  fontWeight: FontWeight.w700,
                  color: scheme.onSurfaceVariant,
                ),
              ),
              const SizedBox(height: 8),
              ConnectedButtonGroup.singleSelect<WidgetPresentation>(
                size: ConnectedButtonSize.xs,
                equalWidth: true,
                selected: _current.presentation,
                onChanged: (mode) =>
                    _emit(_current.copyWith(presentation: mode)),
                options: const [
                  ConnectedButtonOption(
                    value: WidgetPresentation.widget,
                    icon: GlyphIcon(AppGlyphs.dashboard, size: 14),
                    label: Text('小组件'),
                  ),
                  ConnectedButtonOption(
                    value: WidgetPresentation.native,
                    icon: GlyphIcon(AppGlyphs.sliders, size: 14),
                    label: Text('原样'),
                  ),
                ],
              ),
            ],
            const SizedBox(height: 14),
            Row(
              children: [
                Text(
                  '自由宽高',
                  style: textTheme.labelLarge?.copyWith(
                    fontWeight: FontWeight.w700,
                    color: scheme.onSurfaceVariant,
                  ),
                ),
                const Spacer(),
                if (hasCustomHeight)
                  TextButton(
                    onPressed: () =>
                        _emit(_current.copyWith(clearCustomHeight: true)),
                    style: TextButton.styleFrom(
                      visualDensity: VisualDensity.compact,
                      padding: const EdgeInsets.symmetric(horizontal: 8),
                    ),
                    child: const Text('恢复自动高度'),
                  ),
              ],
            ),
            const SizedBox(height: 6),
            // 自由列宽（1..maxColumns）
            Row(
              children: [
                SizedBox(
                  width: 52,
                  child: Text(
                    '列宽',
                    style: textTheme.labelMedium?.copyWith(
                      color: scheme.onSurfaceVariant,
                    ),
                  ),
                ),
                Expanded(
                  child: Wrap(
                    spacing: 6,
                    runSpacing: 6,
                    children: [
                      for (var col = 1; col <= widget.maxColumns; col++)
                        ChoiceChip(
                          label: Text('$col 列'),
                          selected:
                              _current.span.cols.clamp(1, widget.maxColumns) ==
                              col,
                          onSelected: (_) => _emit(
                            _current.copyWith(
                              span: WidgetSpan(
                                cols: col,
                                rows: _current.span.rows,
                              ),
                            ),
                          ),
                        ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8),
            // 自由行高（1..maxRows）
            Row(
              children: [
                SizedBox(
                  width: 52,
                  child: Text(
                    '行高',
                    style: textTheme.labelMedium?.copyWith(
                      color: scheme.onSurfaceVariant,
                    ),
                  ),
                ),
                Expanded(
                  child: Wrap(
                    spacing: 6,
                    runSpacing: 6,
                    children: [
                      for (var row = 1; row <= widget.maxRows; row++)
                        ChoiceChip(
                          label: Text('$row 行'),
                          selected:
                              !hasCustomHeight && _current.span.rows == row,
                          onSelected: (_) => _emit(
                            _current.copyWith(
                              span: WidgetSpan(
                                cols: _current.span.cols,
                                rows: row,
                              ),
                              clearCustomHeight: true,
                            ),
                          ),
                        ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8),
            // 连续自由高度滑块（108..564dp，12dp 步进）
            Container(
              padding: const EdgeInsets.fromLTRB(12, 8, 12, 4),
              decoration: BoxDecoration(
                color: scheme.surfaceContainerLow,
                borderRadius: BorderRadius.circular(14),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    children: [
                      Text(
                        '精确高度',
                        style: textTheme.labelMedium?.copyWith(
                          color: scheme.onSurfaceVariant,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      const Spacer(),
                      Text(
                        hasCustomHeight
                            ? '${sliderHeight.round()} dp'
                            : '自动 (${sliderHeight.round()} dp)',
                        style: textTheme.labelSmall?.copyWith(
                          color: hasCustomHeight
                              ? scheme.primary
                              : scheme.onSurfaceVariant,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ],
                  ),
                  VenireSlider(
                    value: sliderHeight,
                    min: 108.0,
                    max: 564.0,
                    divisions: 38,
                    onChanged: (v) {
                      final snapped = (v / 12.0).round() * 12.0;
                      _emit(_current.copyWith(customHeightDp: snapped));
                    },
                  ),
                ],
              ),
            ),
            if (widget.availableSpans.isNotEmpty) ...[
              const SizedBox(height: 8),
              Wrap(
                spacing: 6,
                runSpacing: 6,
                children: [
                  for (final span in widget.availableSpans)
                    ActionChip(
                      visualDensity: VisualDensity.compact,
                      label: Text('快捷 ${span.cols}×${span.rows}'),
                      onPressed: () => _emit(
                        _current.copyWith(span: span, clearCustomHeight: true),
                      ),
                    ),
                ],
              ),
            ],
            if (widget.onStackWith != null &&
                (isStacked || stackTargets.isNotEmpty)) ...[
              const SizedBox(height: 14),
              Row(
                children: [
                  Text(
                    '小组件堆叠（手势 / 导航条切换）',
                    style: textTheme.labelLarge?.copyWith(
                      fontWeight: FontWeight.w700,
                      color: scheme.onSurfaceVariant,
                    ),
                  ),
                  const Spacer(),
                  if (isStacked)
                    TextButton.icon(
                      onPressed: () {
                        if (widget.onUnstack != null) {
                          widget.onUnstack!();
                        } else {
                          _emit(_current.copyWith(clearGroupId: true));
                        }
                        widget.onClose();
                      },
                      style: TextButton.styleFrom(
                        visualDensity: VisualDensity.compact,
                      ),
                      icon: const GlyphIcon(AppGlyphs.layersClear, size: 15),
                      label: const Text('移出堆叠'),
                    ),
                ],
              ),
              const SizedBox(height: 6),
              if (isStacked && peersInStack.isNotEmpty) ...[
                Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: scheme.primaryContainer.withValues(alpha: 0.42),
                    borderRadius: BorderRadius.circular(14),
                  ),
                  child: Wrap(
                    spacing: 6,
                    runSpacing: 6,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    children: [
                      GlyphIcon(AppGlyphs.layers, fill: 1.0, size: 16, color: scheme.primary),
                      Text(
                        '当前同组：',
                        style: textTheme.labelSmall?.copyWith(
                          color: scheme.onSurfaceVariant,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      Chip(
                        visualDensity: VisualDensity.compact,
                        label: Text(widget.title),
                      ),
                      for (final peer in peersInStack)
                        Chip(
                          visualDensity: VisualDensity.compact,
                          label: Text(peer.title),
                        ),
                    ],
                  ),
                ),
                const SizedBox(height: 8),
              ],
              if (stackTargets.isNotEmpty) ...[
                Text(
                  isStacked ? '切换到其他堆叠组' : '与以下小组件堆叠到同一槽位',
                  style: textTheme.labelSmall?.copyWith(
                    color: scheme.onSurfaceVariant,
                  ),
                ),
                const SizedBox(height: 6),
                Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: [
                    for (final target in stackTargets)
                      ActionChip(
                        avatar: VenireAutoGlyphIcon.fromIconData(target.groupId != null && target.groupId!.isNotEmpty
                              ? Icons.layers_rounded
                              : Icons.add_to_photos_outlined, size: 15),
                        label: Text(target.title),
                        onPressed: () {
                          widget.onStackWith!(target.id);
                          widget.onClose();
                        },
                      ),
                  ],
                ),
              ],
            ],
            const SizedBox(height: 18),
            Row(
              children: [
                if (widget.onRemove != null)
                  TextButton.icon(
                    key: const ValueKey('widget_inspector_remove_button'),
                    onPressed: () {
                      widget.onRemove!();
                      widget.onClose();
                    },
                    style: TextButton.styleFrom(
                      foregroundColor: scheme.error,
                    ),
                    icon: const GlyphIcon(AppGlyphs.delete, size: 16),
                    label: Text(widget.removeLabel),
                  ),
                const Spacer(),
                FilledButton(
                  onPressed: widget.onClose,
                  style: FilledButton.styleFrom(shape: const StadiumBorder()),
                  child: const Text('完成'),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _InspectorShapeChip extends StatelessWidget {
  const _InspectorShapeChip({
    required this.selected,
    required this.label,
    required this.leading,
    required this.onTap,
  });

  final bool selected;
  final String label;
  final Widget leading;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return InkWell(
      borderRadius: BorderRadius.circular(14),
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
        decoration: BoxDecoration(
          color: selected
              ? scheme.primaryContainer
              : scheme.surfaceContainerHigh,
          borderRadius: BorderRadius.circular(14),
          border: selected
              ? Border.all(color: scheme.primary, width: 1.5)
              : null,
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            leading,
            const SizedBox(width: 6),
            Text(
              label,
              style: Theme.of(context).textTheme.labelMedium?.copyWith(
                color: selected ? scheme.onPrimaryContainer : scheme.onSurface,
                fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
