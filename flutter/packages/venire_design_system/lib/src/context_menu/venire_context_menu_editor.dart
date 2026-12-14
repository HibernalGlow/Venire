import 'package:flutter/material.dart';

import '../ui/venire_connected_button_group.dart';
import '../venire_prism_motion.dart';
import 'venire_context_menu.dart';

import 'package:venire_design_system/icons.dart';
/// 通用 Venire 上下文菜单自定义面板（基于 [VenireContextMenuDefinition] 与 [VenireContextMenuLayout]）：
/// 支持将每个条目固定到「顶部固定 / 常规 / 底部固定」、切换「仅图标条」、
/// 设置「显示 / 折叠 / 隐藏」以及段内上下排序，改动即时回调持久化。
Future<void> showVenireContextMenuCustomizeSheet({
  required BuildContext context,
  required VenireContextMenuDefinition definition,
  required VenireContextMenuLayout? initialLayout,
  required VenireContextMenuViewOf viewOf,
  required ValueChanged<VenireContextMenuLayout> onChanged,
  String title = '自定义菜单',
  String subtitle = '支持顶部固定、常规列表、底部固定三段布局与独立排序',
  String customizeLabel = 'Customize this menu…',
}) {
  // 与菜单同源：把「自定义此菜单…」也列出来，可置顶 / 置底 / 常规 / 进图标条 / 排序。
  final effectiveDefinition = withVenireContextMenuCustomizeEntry(definition);
  final effectiveViewOf = withVenireContextMenuCustomizeView(
    viewOf,
    label: customizeLabel,
    onPressed: () {},
  );
  return VenireAdaptiveSheet.show<void>(
    context: context,
    detents: const [0.68, 0.92],
    builder: (ctx, scrollController) => _VenireContextMenuEditorBody(
      definition: effectiveDefinition,
      initialLayout: initialLayout ?? const VenireContextMenuLayout(),
      viewOf: effectiveViewOf,
      onChanged: onChanged,
      title: title,
      subtitle: subtitle,
      scrollController: scrollController,
    ),
  );
}

class _VenireContextMenuEditorBody extends StatefulWidget {
  const _VenireContextMenuEditorBody({
    required this.definition,
    required this.initialLayout,
    required this.viewOf,
    required this.onChanged,
    required this.title,
    required this.subtitle,
    required this.scrollController,
  });

  final VenireContextMenuDefinition definition;
  final VenireContextMenuLayout initialLayout;
  final VenireContextMenuViewOf viewOf;
  final ValueChanged<VenireContextMenuLayout> onChanged;
  final String title;
  final String subtitle;
  final ScrollController? scrollController;

  @override
  State<_VenireContextMenuEditorBody> createState() =>
      _VenireContextMenuEditorBodyState();
}

class _VenireContextMenuEditorBodyState
    extends State<_VenireContextMenuEditorBody> {
  late VenireContextMenuLayout _layout = widget.initialLayout;

  void _apply(VenireContextMenuLayout next) {
    setState(() => _layout = next);
    widget.onChanged(next);
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;
    final plan = resolveVenireContextMenu(
      widget.definition,
      _layout,
      maxStripItems: 1 << 20,
    );

    final sections =
        <(String, VenireContextMenuBucket, List<VenireContextMenuPlannedEntry>)>[
          ('顶部固定', VenireContextMenuBucket.top, [
            ...plan.topStrip,
            ...plan.topRows,
          ]),
          ('常规列表', VenireContextMenuBucket.list, plan.list),
          ('折叠到子菜单', VenireContextMenuBucket.collapsed, plan.collapsed),
          ('底部固定', VenireContextMenuBucket.bottom, [
            ...plan.bottomRows,
            ...plan.bottomStrip,
          ]),
        ];

    return Material(
      key: const ValueKey('venire_context_menu_customize_sheet'),
      color: scheme.surfaceContainerLow,
      child: ListView(
        controller: widget.scrollController,
        padding: const EdgeInsets.fromLTRB(18, 12, 18, 32),
        children: [
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      widget.title,
                      style: tt.titleMedium?.copyWith(
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      widget.subtitle,
                      style: tt.bodySmall?.copyWith(
                        color: scheme.onSurfaceVariant,
                      ),
                    ),
                  ],
                ),
              ),
              TextButton.icon(
                key: const ValueKey('venire_ctx_editor_reset'),
                onPressed: () => _apply(const VenireContextMenuLayout()),
                icon: const GlyphIcon(AppGlyphs.reset, size: 16),
                label: const Text('恢复默认'),
              ),
              IconButton.filledTonal(
                onPressed: () => Navigator.of(context).pop(),
                icon: const GlyphIcon(AppGlyphs.close, size: 18),
                tooltip: '完成',
              ),
            ],
          ),
          const SizedBox(height: 12),
          for (final (sectionTitle, bucket, entries) in sections)
            if (entries.isNotEmpty) ...[
              Padding(
                padding: const EdgeInsets.fromLTRB(4, 8, 4, 6),
                child: Text(
                  sectionTitle,
                  style: tt.labelLarge?.copyWith(
                    color: scheme.primary,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
              Container(
                decoration: BoxDecoration(
                  color: scheme.surface,
                  borderRadius: BorderRadius.circular(18),
                  border: Border.all(
                    color: scheme.outlineVariant.withValues(alpha: 0.25),
                  ),
                ),
                child: Column(
                  children: [
                    for (var i = 0; i < entries.length; i++) ...[
                      if (i > 0)
                        Divider(
                          height: 1,
                          color: scheme.outlineVariant.withValues(alpha: 0.2),
                        ),
                      _buildEntryRow(
                        context,
                        planned: entries[i],
                        bucket: bucket,
                        index: i,
                        total: entries.length,
                      ),
                    ],
                  ],
                ),
              ),
            ],
          if (plan.hidden.isNotEmpty) ...[
            Padding(
              padding: const EdgeInsets.fromLTRB(4, 12, 4, 6),
              child: Text(
                '已隐藏',
                style: tt.labelLarge?.copyWith(
                  color: scheme.onSurfaceVariant,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
            Container(
              decoration: BoxDecoration(
                color: scheme.surface,
                borderRadius: BorderRadius.circular(18),
                border: Border.all(
                  color: scheme.outlineVariant.withValues(alpha: 0.25),
                ),
              ),
              child: Column(
                children: [
                  for (var i = 0; i < plan.hidden.length; i++) ...[
                    if (i > 0)
                      Divider(
                        height: 1,
                        color: scheme.outlineVariant.withValues(alpha: 0.2),
                      ),
                    _buildHiddenRow(context, plan.hidden[i]),
                  ],
                ],
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildEntryRow(
    BuildContext context, {
    required VenireContextMenuPlannedEntry planned,
    required VenireContextMenuBucket bucket,
    required int index,
    required int total,
  }) {
    final scheme = Theme.of(context).colorScheme;
    final entry = planned.entry;
    final view = widget.viewOf(entry);
    final isPinned = planned.pin != VenireContextMenuPin.none;

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              SizedBox(
                width: 24,
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    InkWell(
                      borderRadius: BorderRadius.circular(6),
                      onTap: index > 0
                          ? () => _apply(
                              reorderVenireContextMenuBucket(
                                widget.definition,
                                _layout,
                                bucket,
                                index,
                                index - 1,
                              ),
                            )
                          : null,
                      child: GlyphIcon(AppGlyphs.chevronUp, size: 16, color: index > 0
                            ? scheme.onSurfaceVariant
                            : scheme.onSurface.withValues(alpha: 0.2)),
                    ),
                    InkWell(
                      borderRadius: BorderRadius.circular(6),
                      onTap: index < total - 1
                          ? () => _apply(
                              reorderVenireContextMenuBucket(
                                widget.definition,
                                _layout,
                                bucket,
                                index,
                                index + 1,
                              ),
                            )
                          : null,
                      child: GlyphIcon(AppGlyphs.chevronDown, size: 16, color: index < total - 1
                            ? scheme.onSurfaceVariant
                            : scheme.onSurface.withValues(alpha: 0.2)),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 6),
              if (view.icon != null) ...[
                VenireAutoGlyphIcon.fromIconData(view.icon, size: 17, color: scheme.onSurfaceVariant),
                const SizedBox(width: 8),
              ],
              Expanded(
                child: Text(
                  view.label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(
                    context,
                  ).textTheme.bodyMedium?.copyWith(fontWeight: FontWeight.w600),
                ),
              ),
              if (entry.capabilities.canHide)
                IconButton(
                  visualDensity: VisualDensity.compact,
                  tooltip: '隐藏此项',
                  icon: GlyphIcon(AppGlyphs.eyeOff, size: 16, color: scheme.onSurfaceVariant),
                  onPressed: () => _apply(
                    setVenireContextMenuVisibility(
                      widget.definition,
                      _layout,
                      entry.id,
                      VenireContextMenuVisibility.hidden,
                    ),
                  ),
                ),
            ],
          ),
          if (entry.capabilities.canPin ||
              (isPinned &&
                  widget.definition.supportsIconStrip &&
                  entry.capabilities.canIconOnly)) ...[
            const SizedBox(height: 6),
            Wrap(
              spacing: 8,
              runSpacing: 6,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: [
                if (entry.capabilities.canPin)
                  ConnectedButtonGroup.singleSelect<VenireContextMenuPin>(
                    key: ValueKey('venire_ctx_pin_${entry.id}'),
                    size: ConnectedButtonSize.xs,
                    height: 26,
                    selected: planned.pin,
                    options: const [
                      ConnectedButtonOption(
                        value: VenireContextMenuPin.top,
                        icon: GlyphIcon(AppGlyphs.vAlignTop, size: 13),
                        label: Text('置顶'),
                      ),
                      ConnectedButtonOption(
                        value: VenireContextMenuPin.none,
                        icon: GlyphIcon(AppGlyphs.alignVerticalCenter, size: 13),
                        label: Text('常规'),
                      ),
                      ConnectedButtonOption(
                        value: VenireContextMenuPin.bottom,
                        icon: GlyphIcon(AppGlyphs.vAlignBottom, size: 13),
                        label: Text('置底'),
                      ),
                    ],
                    onChanged: (nextPin) => _apply(
                      setVenireContextMenuPin(
                        widget.definition,
                        _layout,
                        entry.id,
                        nextPin,
                      ),
                    ),
                  ),
                if (isPinned &&
                    widget.definition.supportsIconStrip &&
                    entry.capabilities.canIconOnly)
                  FilterChip(
                    key: ValueKey('venire_ctx_icon_only_${entry.id}'),
                    visualDensity: VisualDensity.compact,
                    label: const Text('图标条'),
                    selected: planned.iconOnly,
                    onSelected: (v) => _apply(
                      setVenireContextMenuIconOnly(
                        widget.definition,
                        _layout,
                        entry.id,
                        v,
                      ),
                    ),
                  ),
                if (!isPinned && entry.capabilities.canCollapse)
                  FilterChip(
                    key: ValueKey('venire_ctx_collapse_${entry.id}'),
                    visualDensity: VisualDensity.compact,
                    label: const Text('折叠'),
                    selected: bucket == VenireContextMenuBucket.collapsed,
                    onSelected: (v) => _apply(
                      setVenireContextMenuVisibility(
                        widget.definition,
                        _layout,
                        entry.id,
                        v
                            ? VenireContextMenuVisibility.collapsed
                            : VenireContextMenuVisibility.normal,
                      ),
                    ),
                  ),
              ],
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildHiddenRow(BuildContext context, String id) {
    final entry = widget.definition.entryById(id);
    if (entry == null) return const SizedBox.shrink();
    final view = widget.viewOf(entry);
    final scheme = Theme.of(context).colorScheme;
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      child: Row(
        children: [
          if (view.icon != null) ...[
            VenireAutoGlyphIcon.fromIconData(view.icon, size: 17, color: scheme.onSurface.withValues(alpha: 0.4)),
            const SizedBox(width: 8),
          ],
          Expanded(
            child: Text(
              view.label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                color: scheme.onSurface.withValues(alpha: 0.5),
              ),
            ),
          ),
          TextButton(
            onPressed: () => _apply(
              setVenireContextMenuVisibility(
                widget.definition,
                _layout,
                entry.id,
                VenireContextMenuVisibility.normal,
              ),
            ),
            child: const Text('恢复显示'),
          ),
        ],
      ),
    );
  }
}
