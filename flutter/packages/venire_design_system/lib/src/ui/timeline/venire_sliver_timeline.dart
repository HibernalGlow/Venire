import 'package:flutter/material.dart';

import 'venire_timeline_config.dart';
import 'venire_timeline_models.dart';

/// Sliver builder invoked for each visible flat section or sub-group.
///
/// Host modules typically return `PtiloSliverMasonryGrid(..., allowHorizontalMode: false)`
/// or `VenireSliverMasonryGrid(...)` so each timeline section preserves the
/// feed's chosen card layout and density.
typedef VenireTimelineGridSliverBuilder<T> =
    Widget Function(
      BuildContext context,
      List<T> items,
      VenireTimelineSection<T> section,
      VenireTimelineSubGroupBucket<T>? subGroup,
    );

/// Item builder used when [VenireTimelineSubGroupLayout.horizontalSwimlane] is active.
typedef VenireTimelineSwimlaneItemBuilder<T> =
    Widget Function(BuildContext context, T item, int index);

/// Optional custom avatar builder for sub-group headers (e.g. authenticated network avatars).
typedef VenireTimelineSubGroupAvatarBuilder<T> =
    Widget? Function(
      BuildContext context,
      VenireTimelineSubGroupBucket<T> subGroup,
    );

/// Renders time-sliced [sections] as a single composable Sliver built from
/// nested [SliverMainAxisGroup]s with pinned section headers, optional
/// secondary sub-grouping, collapse caps, and horizontal swimlane mode.
class VenireSliverTimeline<T> extends StatefulWidget {
  const VenireSliverTimeline({
    super.key,
    required this.sections,
    required this.config,
    required this.sectionGridBuilder,
    this.swimlaneItemBuilder,
    this.subGroupAvatarBuilder,
    this.labels = VenireTimelineLabels.fallback,
    this.isChronologicalSource = true,
    this.onSelectSection,
    this.onTapSubGroupHeader,
    this.sectionHeaderHeight = 44,
    this.swimlaneHeight = 220,
    this.swimlaneItemWidth = 164,
    this.swimlaneSpacing = 10,
    this.sectionBottomSpacing = 16,
    this.subGroupBottomSpacing = 12,
    this.horizontalPadding = 0,
    this.initialCollapsedSections = const {},
    this.initialExpandedSubGroups = const {},
  });

  final List<VenireTimelineSection<T>> sections;
  final VenireTimelineConfig config;
  final VenireTimelineGridSliverBuilder<T> sectionGridBuilder;
  final VenireTimelineSwimlaneItemBuilder<T>? swimlaneItemBuilder;
  final VenireTimelineSubGroupAvatarBuilder<T>? subGroupAvatarBuilder;
  final VenireTimelineLabels labels;
  final bool isChronologicalSource;
  final ValueChanged<VenireTimelineSection<T>>? onSelectSection;
  final ValueChanged<VenireTimelineSubGroupBucket<T>>? onTapSubGroupHeader;
  final double sectionHeaderHeight;
  final double swimlaneHeight;
  final double swimlaneItemWidth;
  final double swimlaneSpacing;
  final double sectionBottomSpacing;
  final double subGroupBottomSpacing;
  final double horizontalPadding;
  final Set<String> initialCollapsedSections;
  final Set<String> initialExpandedSubGroups;

  @override
  State<VenireSliverTimeline<T>> createState() =>
      _VenireSliverTimelineState<T>();
}

class _VenireSliverTimelineState<T> extends State<VenireSliverTimeline<T>> {
  late final Set<String> _collapsedSections = Set<String>.of(
    widget.initialCollapsedSections,
  );
  late final Set<String> _expandedSubGroups = Set<String>.of(
    widget.initialExpandedSubGroups,
  );

  void _toggleSection(String bucketKey) {
    setState(() {
      if (!_collapsedSections.add(bucketKey)) {
        _collapsedSections.remove(bucketKey);
      }
    });
  }

  void _toggleSubGroup(String groupKey) {
    setState(() {
      if (!_expandedSubGroups.add(groupKey)) {
        _expandedSubGroups.remove(groupKey);
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    if (widget.sections.isEmpty) {
      return const SliverToBoxAdapter(child: SizedBox.shrink());
    }

    final totalItems = widget.sections.fold<int>(
      0,
      (sum, section) => sum + section.itemCount,
    );

    final slivers = <Widget>[
      if (!widget.isChronologicalSource)
        SliverToBoxAdapter(
          child: Padding(
            padding: EdgeInsets.fromLTRB(
              widget.horizontalPadding,
              0,
              widget.horizontalPadding,
              8,
            ),
            child: _NonChronologicalBanner(
              text: widget.labels.formatCount(
                widget.labels.nonChronologicalNotice,
                totalItems,
              ),
            ),
          ),
        ),
      for (final section in widget.sections) _buildSectionGroup(context, section),
    ];

    return SliverMainAxisGroup(slivers: slivers);
  }

  Widget _buildSectionGroup(
    BuildContext context,
    VenireTimelineSection<T> section,
  ) {
    final isCollapsed = _collapsedSections.contains(section.bucketKey);
    final hasSubGroups =
        widget.config.subGroup != VenireTimelineSubGroup.none &&
        section.subGroups.isNotEmpty;

    final innerSlivers = <Widget>[
      SliverPersistentHeader(
        pinned: true,
        delegate: _VenireTimelineSectionHeaderDelegate(
          height: widget.sectionHeaderHeight,
          bucketKey: section.bucketKey,
          title: section.title,
          itemCountLabel: widget.labels.formatCount(
            widget.labels.itemCount,
            section.itemCount,
          ),
          groupCountLabel: hasSubGroups
              ? widget.labels.formatCount(
                  widget.labels.groupCount,
                  section.subGroupCount,
                )
              : null,
          collapsed: isCollapsed,
          horizontalPadding: widget.horizontalPadding,
          selectTooltip: widget.labels.selectSection,
          onToggleCollapse: () => _toggleSection(section.bucketKey),
          onSelectSection: widget.onSelectSection == null
              ? null
              : () => widget.onSelectSection!(section),
        ),
      ),
    ];

    if (!isCollapsed) {
      if (!hasSubGroups) {
        innerSlivers.add(
          SliverPadding(
            padding: EdgeInsets.fromLTRB(
              widget.horizontalPadding,
              4,
              widget.horizontalPadding,
              widget.sectionBottomSpacing,
            ),
            sliver: widget.sectionGridBuilder(
              context,
              section.items,
              section,
              null,
            ),
          ),
        );
      } else {
        for (var i = 0; i < section.subGroups.length; i++) {
          final group = section.subGroups[i];
          final isLast = i == section.subGroups.length - 1;
          innerSlivers.addAll(
            _buildSubGroupSlivers(
              context,
              section: section,
              group: group,
              bottomSpacing: isLast
                  ? widget.sectionBottomSpacing
                  : widget.subGroupBottomSpacing,
            ),
          );
        }
      }
    } else if (widget.sectionBottomSpacing > 0) {
      innerSlivers.add(
        SliverToBoxAdapter(
          child: SizedBox(height: widget.sectionBottomSpacing / 2),
        ),
      );
    }

    return SliverMainAxisGroup(
      key: ValueKey<String>('venire_timeline_section_${section.bucketKey}'),
      slivers: innerSlivers,
    );
  }

  List<Widget> _buildSubGroupSlivers(
    BuildContext context, {
    required VenireTimelineSection<T> section,
    required VenireTimelineSubGroupBucket<T> group,
    required double bottomSpacing,
  }) {
    final cap = widget.config.collapseAfter;
    final isExpanded = _expandedSubGroups.contains(group.groupKey);
    final hiddenCount = (cap != null && !isExpanded && group.items.length > cap)
        ? group.items.length - cap
        : 0;
    final visibleItems = hiddenCount > 0
        ? group.items.sublist(0, cap!)
        : group.items;

    final useSwimlane =
        widget.config.subGroupLayout ==
            VenireTimelineSubGroupLayout.horizontalSwimlane &&
        widget.swimlaneItemBuilder != null;

    final header = SliverToBoxAdapter(
      child: Padding(
        padding: EdgeInsets.fromLTRB(
          widget.horizontalPadding,
          6,
          widget.horizontalPadding,
          6,
        ),
        child: _VenireTimelineSubGroupHeader<T>(
          group: group,
          avatar: widget.subGroupAvatarBuilder?.call(context, group),
          hiddenCount: hiddenCount,
          canCollapse: cap != null && isExpanded && group.items.length > cap,
          labels: widget.labels,
          onTapHeader: widget.onTapSubGroupHeader == null
              ? null
              : () => widget.onTapSubGroupHeader!(group),
          onToggleExpand: () => _toggleSubGroup(group.groupKey),
        ),
      ),
    );

    final body = useSwimlane
        ? SliverToBoxAdapter(
            child: Padding(
              padding: EdgeInsets.only(bottom: bottomSpacing),
              child: SizedBox(
                height: widget.swimlaneHeight,
                child: ListView.separated(
                  key: ValueKey<String>(
                    'venire_timeline_swimlane_${group.groupKey}',
                  ),
                  scrollDirection: Axis.horizontal,
                  padding: EdgeInsets.symmetric(
                    horizontal: widget.horizontalPadding,
                  ),
                  itemCount: visibleItems.length,
                  separatorBuilder: (_, _) =>
                      SizedBox(width: widget.swimlaneSpacing),
                  itemBuilder: (ctx, index) => SizedBox(
                    width: widget.swimlaneItemWidth,
                    child: widget.swimlaneItemBuilder!(
                      ctx,
                      visibleItems[index],
                      index,
                    ),
                  ),
                ),
              ),
            ),
          )
        : SliverPadding(
            padding: EdgeInsets.fromLTRB(
              widget.horizontalPadding,
              0,
              widget.horizontalPadding,
              bottomSpacing,
            ),
            sliver: widget.sectionGridBuilder(
              context,
              visibleItems,
              section,
              group,
            ),
          );

    return [header, body];
  }
}

class _NonChronologicalBanner extends StatelessWidget {
  const _NonChronologicalBanner({required this.text});

  final String text;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    return DecoratedBox(
      decoration: BoxDecoration(
        color: scheme.secondaryContainer.withValues(alpha: 0.45),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
        child: Row(
          children: [
            Icon(
              Icons.schedule_rounded,
              size: 16,
              color: scheme.onSecondaryContainer,
            ),
            const SizedBox(width: 8),
            Expanded(
              child: Text(
                text,
                style: textTheme.labelMedium?.copyWith(
                  color: scheme.onSecondaryContainer,
                ),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _VenireTimelineSectionHeaderDelegate
    extends SliverPersistentHeaderDelegate {
  const _VenireTimelineSectionHeaderDelegate({
    required this.height,
    required this.bucketKey,
    required this.title,
    required this.itemCountLabel,
    required this.groupCountLabel,
    required this.collapsed,
    required this.horizontalPadding,
    required this.selectTooltip,
    required this.onToggleCollapse,
    required this.onSelectSection,
  });

  final double height;
  final String bucketKey;
  final String title;
  final String itemCountLabel;
  final String? groupCountLabel;
  final bool collapsed;
  final double horizontalPadding;
  final String selectTooltip;
  final VoidCallback onToggleCollapse;
  final VoidCallback? onSelectSection;

  @override
  double get minExtent => height;

  @override
  double get maxExtent => height;

  @override
  Widget build(
    BuildContext context,
    double shrinkOffset,
    bool overlapsContent,
  ) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final pinned = shrinkOffset > 0 || overlapsContent;

    return Material(
      color: pinned
          ? scheme.surface.withValues(alpha: 0.94)
          : scheme.surface.withValues(alpha: 0.0),
      surfaceTintColor: Colors.transparent,
      child: Padding(
        padding: EdgeInsets.symmetric(horizontal: horizontalPadding),
        child: Row(
          children: [
            InkWell(
              key: ValueKey<String>('venire_timeline_toggle_$bucketKey'),
              borderRadius: BorderRadius.circular(12),
              onTap: onToggleCollapse,
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 6),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(
                      collapsed
                          ? Icons.chevron_right_rounded
                          : Icons.expand_more_rounded,
                      size: 18,
                      color: scheme.onSurfaceVariant,
                    ),
                    const SizedBox(width: 4),
                    Text(
                      title,
                      style: textTheme.titleSmall?.copyWith(
                        fontWeight: FontWeight.w700,
                        color: scheme.onSurface,
                      ),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(width: 8),
            DecoratedBox(
              decoration: BoxDecoration(
                color: scheme.surfaceContainerHigh,
                borderRadius: BorderRadius.circular(999),
              ),
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                child: Text(
                  groupCountLabel == null
                      ? itemCountLabel
                      : '$itemCountLabel · $groupCountLabel',
                  style: textTheme.labelSmall?.copyWith(
                    color: scheme.onSurfaceVariant,
                  ),
                ),
              ),
            ),
            const Spacer(),
            if (onSelectSection != null)
              IconButton(
                key: ValueKey<String>('venire_timeline_select_$bucketKey'),
                tooltip: selectTooltip,
                visualDensity: VisualDensity.compact,
                iconSize: 18,
                onPressed: onSelectSection,
                icon: Icon(
                  Icons.checklist_rounded,
                  color: scheme.onSurfaceVariant,
                ),
              ),
          ],
        ),
      ),
    );
  }

  @override
  bool shouldRebuild(
    covariant _VenireTimelineSectionHeaderDelegate oldDelegate,
  ) =>
      oldDelegate.height != height ||
      oldDelegate.bucketKey != bucketKey ||
      oldDelegate.title != title ||
      oldDelegate.itemCountLabel != itemCountLabel ||
      oldDelegate.groupCountLabel != groupCountLabel ||
      oldDelegate.collapsed != collapsed ||
      oldDelegate.horizontalPadding != horizontalPadding ||
      oldDelegate.selectTooltip != selectTooltip ||
      oldDelegate.onSelectSection != onSelectSection;
}

class _VenireTimelineSubGroupHeader<T> extends StatelessWidget {
  const _VenireTimelineSubGroupHeader({
    required this.group,
    required this.avatar,
    required this.hiddenCount,
    required this.canCollapse,
    required this.labels,
    required this.onTapHeader,
    required this.onToggleExpand,
  });

  final VenireTimelineSubGroupBucket<T> group;
  final Widget? avatar;
  final int hiddenCount;
  final bool canCollapse;
  final VenireTimelineLabels labels;
  final VoidCallback? onTapHeader;
  final VoidCallback onToggleExpand;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;

    return Row(
      children: [
        Expanded(
          child: InkWell(
            borderRadius: BorderRadius.circular(10),
            onTap: onTapHeader,
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 3),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  if (avatar != null) ...[
                    avatar!,
                    const SizedBox(width: 8),
                  ] else ...[
                    CircleAvatar(
                      radius: 10,
                      backgroundColor: scheme.secondaryContainer,
                      child: Text(
                        group.title.isNotEmpty
                            ? group.title.characters.first.toUpperCase()
                            : '?',
                        style: textTheme.labelSmall?.copyWith(
                          color: scheme.onSecondaryContainer,
                          fontSize: 10,
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                  ],
                  Flexible(
                    child: Text(
                      group.title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: textTheme.labelLarge?.copyWith(
                        fontWeight: FontWeight.w600,
                        color: scheme.onSurface,
                      ),
                    ),
                  ),
                  const SizedBox(width: 6),
                  Text(
                    '×${group.itemCount}',
                    style: textTheme.labelSmall?.copyWith(
                      color: scheme.onSurfaceVariant,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
        if (hiddenCount > 0)
          TextButton(
            key: ValueKey<String>('venire_timeline_expand_${group.groupKey}'),
            style: TextButton.styleFrom(
              visualDensity: VisualDensity.compact,
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
              minimumSize: Size.zero,
              tapTargetSize: MaterialTapTargetSize.shrinkWrap,
            ),
            onPressed: onToggleExpand,
            child: Text(labels.formatCount(labels.expandMore, hiddenCount)),
          )
        else if (canCollapse)
          TextButton(
            key: ValueKey<String>('venire_timeline_collapse_${group.groupKey}'),
            style: TextButton.styleFrom(
              visualDensity: VisualDensity.compact,
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
              minimumSize: Size.zero,
              tapTargetSize: MaterialTapTargetSize.shrinkWrap,
            ),
            onPressed: onToggleExpand,
            child: Text(labels.collapse),
          ),
      ],
    );
  }
}
