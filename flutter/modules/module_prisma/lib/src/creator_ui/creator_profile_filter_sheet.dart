import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'creator_profile_filter.dart';

/// 展示当前激活的创作者集合筛选条件胶囊，支持单项清除与一键重置。
class CreatorActiveFilterChips extends StatelessWidget {
  const CreatorActiveFilterChips({
    super.key,
    required this.filter,
    required this.totalCount,
    required this.filteredCount,
    required this.onChanged,
  });

  final CreatorCollectionFilter filter;
  final int totalCount;
  final int filteredCount;
  final ValueChanged<CreatorCollectionFilter> onChanged;

  @override
  Widget build(BuildContext context) {
    final chips = filter.summaryChips;
    if (chips.isEmpty) return const SizedBox.shrink();
    final scheme = Theme.of(context).colorScheme;

    return Wrap(
      spacing: 6,
      runSpacing: 6,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: [
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
          decoration: BoxDecoration(
            color: scheme.secondaryContainer,
            borderRadius: BorderRadius.circular(999),
          ),
          child: Text(
            '$filteredCount / $totalCount',
            style: Theme.of(context).textTheme.labelSmall?.copyWith(
              color: scheme.onSecondaryContainer,
              fontWeight: FontWeight.w700,
            ),
          ),
        ),
        for (final (dimKey, label) in chips)
          VenireSelectablePill(
            key: ValueKey('creator_collection_chip_$dimKey'),
            selected: true,
            label: label,
            selectedColor: scheme.primaryContainer,
            selectedForegroundColor: scheme.onPrimaryContainer,
            trailing: GlyphIcon(
              AppGlyphs.close,
              size: 14,
              color: scheme.onPrimaryContainer,
            ),
            onTap: () => onChanged(filter.clearDimension(dimKey)),
          ),
        VenireSelectablePill(
          key: const ValueKey('creator_collection_reset'),
          selected: false,
          icon: Icons.restart_alt_rounded,
          label: '重置',
          onTap: () => onChanged(CreatorCollectionFilter.empty),
        ),
      ],
    );
  }
}

/// 创作者主页内部集合筛选弹窗（对齐 Ptilo 画师页 `showPtiloCollectionFilterSheet`）。
Future<void> showCreatorCollectionFilterSheet(
  BuildContext context, {
  required CreatorCollectionFilter initialFilter,
  required ValueChanged<CreatorCollectionFilter> onApply,
  String? title,
  int? totalCount,
  List<({String tag, int count})> tagFacets = const [],
}) {
  const sheetKey = ValueKey('creator_collection_filter_sheet');
  final width = MediaQuery.sizeOf(context).width;
  if (width >= 640) {
    return showVenireOverlay<void>(
      context: context,
      builder: (ctx) => Dialog(
        key: sheetKey,
        backgroundColor: Theme.of(ctx).colorScheme.surfaceContainerLow,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(28)),
        insetPadding: const EdgeInsets.symmetric(horizontal: 24, vertical: 24),
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 920, maxHeight: 740),
          child: _CreatorFilterContent(
            initialFilter: initialFilter,
            isDesktopTwoCol: true,
            title: title,
            totalCount: totalCount,
            tagFacets: tagFacets,
            onApply: onApply,
          ),
        ),
      ),
    );
  }
  return VenireAdaptiveSheet.show<void>(
    context: context,
    sideSheetBreakpoint: 640,
    detents: const [0.82, 0.94],
    builder: (ctx, _) => ConstrainedBox(
      key: sheetKey,
      constraints: BoxConstraints(
        maxHeight: MediaQuery.sizeOf(ctx).height * 0.84,
      ),
      child: _CreatorFilterContent(
        initialFilter: initialFilter,
        isDesktopTwoCol: false,
        title: title,
        totalCount: totalCount,
        tagFacets: tagFacets,
        onApply: onApply,
      ),
    ),
  );
}

class _CreatorFilterContent extends StatefulWidget {
  const _CreatorFilterContent({
    required this.initialFilter,
    required this.isDesktopTwoCol,
    required this.onApply,
    this.title,
    this.totalCount,
    this.tagFacets = const [],
  });

  final CreatorCollectionFilter initialFilter;
  final bool isDesktopTwoCol;
  final ValueChanged<CreatorCollectionFilter> onApply;
  final String? title;
  final int? totalCount;
  final List<({String tag, int count})> tagFacets;

  @override
  State<_CreatorFilterContent> createState() => _CreatorFilterContentState();
}

class _CreatorFilterContentState extends State<_CreatorFilterContent> {
  late CreatorCollectionFilter _filter = widget.initialFilter;
  late final TextEditingController _queryController = TextEditingController(
    text: widget.initialFilter.query,
  );

  @override
  void dispose() {
    _queryController.dispose();
    super.dispose();
  }

  void _resetAll() {
    _queryController.clear();
    setState(() => _filter = CreatorCollectionFilter.empty);
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;
    final activeCount = _filter.activeCount;
    final activeTagLower = _filter.tag?.trim().toLowerCase();

    Widget bentoCard(Widget content) => Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: scheme.surfaceContainer,
        borderRadius: BorderRadius.circular(18),
      ),
      child: content,
    );

    Widget pillRow<T>(
      List<(T value, String label, IconData? icon)> options,
      T current,
      ValueChanged<T> onSelect, {
      T? toggleOffValue,
    }) {
      return Wrap(
        spacing: 6,
        runSpacing: 6,
        children: [
          for (final opt in options)
            VenireAnimatedPill(
              label: opt.$2,
              icon: opt.$3,
              selected: current == opt.$1,
              onTap: () {
                final next =
                    toggleOffValue != null && current == opt.$1
                        ? toggleOffValue
                        : opt.$1;
                onSelect(next);
              },
            ),
        ],
      );
    }

    final leftCol = Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (widget.tagFacets.isNotEmpty)
          bentoCard(
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        '标签筛选',
                        style: tt.labelLarge?.copyWith(
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ),
                    if (activeTagLower != null && activeTagLower.isNotEmpty)
                      TextButton(
                        style: TextButton.styleFrom(
                          visualDensity: VisualDensity.compact,
                          padding: const EdgeInsets.symmetric(horizontal: 8),
                        ),
                        onPressed: () => setState(
                          () => _filter = _filter.copyWith(clearTag: true),
                        ),
                        child: const Text('全部'),
                      ),
                  ],
                ),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: [
                    VenireAnimatedPill(
                      key: const ValueKey('creator_tag_filter_all'),
                      label: '全部',
                      selected:
                          activeTagLower == null || activeTagLower.isEmpty,
                      onTap: () => setState(
                        () => _filter = _filter.copyWith(clearTag: true),
                      ),
                    ),
                    for (final facet in widget.tagFacets.take(24))
                      VenireAnimatedPill(
                        key: ValueKey('creator_tag_filter_${facet.tag}'),
                        label: '#${facet.tag} (${facet.count})',
                        selected: activeTagLower == facet.tag.toLowerCase(),
                        onTap: () {
                          final selected =
                              activeTagLower == facet.tag.toLowerCase();
                          setState(() {
                            _filter = selected
                                ? _filter.copyWith(clearTag: true)
                                : _filter.copyWith(tag: facet.tag);
                          });
                        },
                      ),
                  ],
                ),
              ],
            ),
          ),
        bentoCard(
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                '排序方式',
                style: tt.labelLarge?.copyWith(fontWeight: FontWeight.w800),
              ),
              const SizedBox(height: 8),
              pillRow<CreatorCollectionSort>(
                [
                  for (final s in CreatorCollectionSort.values)
                    (s, s.label, null),
                ],
                _filter.sort,
                (v) => setState(() => _filter = _filter.copyWith(sort: v)),
              ),
            ],
          ),
        ),
        bentoCard(
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                '发布时间',
                style: tt.labelLarge?.copyWith(fontWeight: FontWeight.w800),
              ),
              const SizedBox(height: 8),
              pillRow<CreatorTimeRangeFilter>(
                [
                  for (final tr in CreatorTimeRangeFilter.values)
                    (tr, tr.label, null),
                ],
                _filter.timeRange,
                (v) =>
                    setState(() => _filter = _filter.copyWith(timeRange: v)),
              ),
            ],
          ),
        ),
      ],
    );

    final rightCol = Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        bentoCard(
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                '内容形态',
                style: tt.labelLarge?.copyWith(fontWeight: FontWeight.w800),
              ),
              const SizedBox(height: 8),
              pillRow<CreatorMediaFilter>(
                [
                  for (final m in CreatorMediaFilter.values)
                    (m, m.label, null),
                ],
                _filter.media,
                (v) => setState(() => _filter = _filter.copyWith(media: v)),
              ),
            ],
          ),
        ),
        bentoCard(
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                '画幅比例',
                style: tt.labelLarge?.copyWith(fontWeight: FontWeight.w800),
              ),
              const SizedBox(height: 8),
              pillRow<CreatorRatioFilter>(
                const [
                  (
                    CreatorRatioFilter.landscape,
                    '横图',
                    Icons.crop_landscape_rounded,
                  ),
                  (
                    CreatorRatioFilter.portrait,
                    '竖图',
                    Icons.crop_portrait_rounded,
                  ),
                  (
                    CreatorRatioFilter.square,
                    '方形',
                    Icons.crop_square_rounded,
                  ),
                ],
                _filter.ratio,
                (v) => setState(() => _filter = _filter.copyWith(ratio: v)),
                toggleOffValue: CreatorRatioFilter.all,
              ),
            ],
          ),
        ),
      ],
    );

    return VenireExpressiveThemeBridge(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(20, 16, 20, 16),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Wrap(
                    spacing: 8,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    children: [
                      Text(
                        widget.title != null && widget.title!.isNotEmpty
                            ? '${widget.title} · 集合筛选'
                            : '集合筛选',
                        style: tt.titleLarge?.copyWith(
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 3,
                        ),
                        decoration: BoxDecoration(
                          color: activeCount > 0
                              ? scheme.primaryContainer
                              : scheme.surfaceContainerHigh,
                          borderRadius: BorderRadius.circular(999),
                        ),
                        child: Text(
                          activeCount > 0
                              ? '已启用 $activeCount 项'
                              : '未启用筛选',
                          style: tt.labelSmall?.copyWith(
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                      if (widget.totalCount != null)
                        Text(
                          '已加载 ${widget.totalCount} 项',
                          style: tt.labelSmall?.copyWith(
                            color: scheme.onSurfaceVariant,
                          ),
                        ),
                    ],
                  ),
                ),
                if (widget.isDesktopTwoCol)
                  IconButton.filledTonal(
                    onPressed: () => Navigator.of(context).pop(),
                    icon: const GlyphIcon(AppGlyphs.close, size: 18),
                  ),
              ],
            ),
            const SizedBox(height: 10),
            TextField(
              key: const ValueKey('creator_collection_filter_query_input'),
              controller: _queryController,
              onChanged: (v) =>
                  setState(() => _filter = _filter.copyWith(query: v)),
              decoration: InputDecoration(
                isDense: true,
                hintText: '集合内检索（支持标题、描述、标签、附件名、-排除、OR）',
                prefixIcon: const GlyphIcon(AppGlyphs.search, size: 18),
                suffixIcon: _queryController.text.isEmpty
                    ? null
                    : IconButton(
                        icon: const GlyphIcon(AppGlyphs.close, size: 16),
                        onPressed: () {
                          _queryController.clear();
                          setState(() => _filter = _filter.copyWith(query: ''));
                        },
                      ),
              ),
            ),
            const SizedBox(height: 12),
            Flexible(
              child: SingleChildScrollView(
                child: widget.isDesktopTwoCol
                    ? Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Expanded(child: leftCol),
                          const SizedBox(width: 14),
                          Expanded(child: rightCol),
                        ],
                      )
                    : Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [leftCol, rightCol],
                      ),
              ),
            ),
            const SizedBox(height: 10),
            Row(
              children: [
                TextButton(
                  key: const ValueKey('creator_collection_filter_reset_btn'),
                  onPressed: activeCount == 0 ? null : _resetAll,
                  child: const Text('重置'),
                ),
                const Spacer(),
                OutlinedButton(
                  onPressed: () => Navigator.of(context).pop(),
                  child: const Text('关闭'),
                ),
                const SizedBox(width: 8),
                FilledButton(
                  key: const ValueKey('creator_collection_filter_apply_btn'),
                  onPressed: () {
                    Navigator.of(context).pop();
                    widget.onApply(_filter);
                  },
                  child: const Text('应用筛选'),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
