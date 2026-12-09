import 'package:flutter/material.dart' hide WidgetSpan;
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_widget_board/venire_widget_board.dart';

/// Layer 3 · Contextual Inspector（ADR-0027）：
/// 在编辑态下按需弹出单小组件属性检查器，集中配置外观、MD3E 异形轮廓、顶栏显隐与尺寸跨度，
/// 避免把配置项塞入正常展示态容器。
Future<void> showVenireWidgetInspector(
  BuildContext context, {
  required String title,
  required VenireWidgetPlacement placement,
  required List<WidgetSpan> availableSpans,
  required ValueChanged<VenireWidgetPlacement> onChanged,
}) {
  final isWide = MediaQuery.sizeOf(context).width >= 600;
  Widget buildBody(BuildContext ctx) => _VenireWidgetInspectorContent(
    title: title,
    initialPlacement: placement,
    availableSpans: availableSpans,
    onChanged: onChanged,
    onClose: () => Navigator.of(ctx).pop(),
  );

  if (isWide) {
    return showDialog<void>(
      context: context,
      builder: (ctx) => Dialog(
        shape: RoundedSuperellipseBorder(
          borderRadius: VenireShapes.islandRadius,
        ),
        clipBehavior: Clip.antiAlias,
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 440),
          child: buildBody(ctx),
        ),
      ),
    );
  }
  return showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    showDragHandle: true,
    builder: buildBody,
  );
}

class _VenireWidgetInspectorContent extends StatefulWidget {
  const _VenireWidgetInspectorContent({
    required this.title,
    required this.initialPlacement,
    required this.availableSpans,
    required this.onChanged,
    required this.onClose,
  });

  final String title;
  final VenireWidgetPlacement initialPlacement;
  final List<WidgetSpan> availableSpans;
  final ValueChanged<VenireWidgetPlacement> onChanged;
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
                  child: Icon(
                    Icons.tune_rounded,
                    size: 18,
                    color: scheme.onPrimaryContainer,
                  ),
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
                        '${_current.id} · ${_current.span}',
                        style: textTheme.labelSmall?.copyWith(
                          color: scheme.onSurfaceVariant,
                        ),
                      ),
                    ],
                  ),
                ),
                IconButton(
                  onPressed: widget.onClose,
                  icon: const Icon(Icons.close_rounded, size: 20),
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
                  (WidgetSurfaceStyle.borderless, '无边框', Icons.border_clear_rounded),
                  (WidgetSurfaceStyle.transparent, '透明', Icons.opacity_rounded),
                  (WidgetSurfaceStyle.expressiveShape, '异形', Icons.interests_rounded),
                ])
                  ChoiceChip(
                    avatar: Icon(icon, size: 15),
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
              constraints: const BoxConstraints(maxHeight: 168),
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
                      leading: Icon(
                        Icons.shuffle_rounded,
                        size: 16,
                        color: VenireExpressiveShapes.isRandomToken(
                          _current.shapeToken,
                        )
                            ? scheme.onPrimaryContainer
                            : scheme.primary,
                      ),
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
                  label: Text('无标题'),
                ),
                ConnectedButtonOption(
                  value: WidgetChromeMode.minimal,
                  label: Text('轻眉标'),
                ),
                ConnectedButtonOption(
                  value: WidgetChromeMode.header,
                  label: Text('完整标题'),
                ),
              ],
            ),
            if (widget.availableSpans.isNotEmpty) ...[
              const SizedBox(height: 14),
              Text(
                '尺寸跨度',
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
                  for (final span in widget.availableSpans)
                    ChoiceChip(
                      label: Text('${span.cols}×${span.rows}'),
                      selected: _current.span == span,
                      onSelected: (_) => _emit(_current.copyWith(span: span)),
                    ),
                ],
              ),
            ],
            const SizedBox(height: 18),
            Align(
              alignment: AlignmentDirectional.centerEnd,
              child: FilledButton(
                onPressed: widget.onClose,
                style: FilledButton.styleFrom(shape: const StadiumBorder()),
                child: const Text('完成'),
              ),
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
