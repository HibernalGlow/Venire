import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'venire_settings_controls.dart';
import 'venire_settings_scroll_spy.dart';

/// 聚焦折叠分区描述：标题、折叠态摘要与展开内容均由调用方提供（本包不持有文案）。
@immutable
class VenireFocusAccordionSection {
  const VenireFocusAccordionSection({
    required this.id,
    required this.title,
    required this.summary,
    required this.builder,
    this.icon,
  });

  final String id;
  final String title;

  /// 折叠态摘要，例如「动态取色 · 深色」；为空时不显示摘要胶囊。
  final String summary;
  final IconData? icon;
  final WidgetBuilder builder;
}

/// 聚焦折叠容器：同一时刻最多展开一个分区，其余收起为摘要行，避免超长瀑布。
///
/// 受控：[expandedId] 由外部持有；未传 [onExpandedChanged] 时内部自管。
/// 外观与动效对齐 [VenireCollapsibleCard]，动效档位遵循 [VenireMotionScope]。
/// 可选传入 [pageId] 以接入全局搜索跳转信箱（[venireSettingSectionJumpRequest]）。
class VenireSettingsFocusAccordion extends StatefulWidget {
  const VenireSettingsFocusAccordion({
    super.key,
    required this.sections,
    this.expandedId,
    this.initialExpandedId,
    this.onExpandedChanged,
    this.spacing = 8,
    this.variant = VenireSurfaceVariant.tonal,
    this.pageId,
    this.onFocusEntry,
  });

  final List<VenireFocusAccordionSection> sections;
  final String? expandedId;
  final String? initialExpandedId;

  /// 传入 null 表示全部收起。
  final ValueChanged<String?>? onExpandedChanged;
  final double spacing;
  final VenireSurfaceVariant variant;
  final String? pageId;
  final ValueChanged<String>? onFocusEntry;

  @override
  State<VenireSettingsFocusAccordion> createState() =>
      _VenireSettingsFocusAccordionState();
}

class _VenireSettingsFocusAccordionState
    extends State<VenireSettingsFocusAccordion> {
  String? _localId;

  bool get _controlled => widget.onExpandedChanged != null;
  String? get _current => _controlled ? widget.expandedId : _localId;

  @override
  void initState() {
    super.initState();
    _localId = widget.expandedId ?? widget.initialExpandedId;
    if (widget.pageId != null) {
      venireSettingSectionJumpRequest.addListener(_maybeClaimJump);
      SchedulerBinding.instance.addPostFrameCallback((_) => _maybeClaimJump());
    }
  }

  @override
  void didUpdateWidget(covariant VenireSettingsFocusAccordion oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.pageId != widget.pageId) {
      if (oldWidget.pageId != null) {
        venireSettingSectionJumpRequest.removeListener(_maybeClaimJump);
      }
      if (widget.pageId != null) {
        venireSettingSectionJumpRequest.addListener(_maybeClaimJump);
      }
    }
  }

  @override
  void dispose() {
    if (widget.pageId != null) {
      venireSettingSectionJumpRequest.removeListener(_maybeClaimJump);
    }
    super.dispose();
  }

  void _maybeClaimJump() {
    final target = venireSettingSectionJumpRequest.value;
    if (target == null || !mounted) return;
    if (target.pageId != null &&
        widget.pageId != null &&
        target.pageId != widget.pageId) {
      return;
    }
    final matched = widget.sections.where((e) => e.id == target.sectionId);
    if (matched.isEmpty && target.pageId != widget.pageId) return;

    venireSettingSectionJumpRequest.value = null;
    if (matched.isNotEmpty) {
      final id = matched.first.id;
      if (_controlled) {
        widget.onExpandedChanged!(id);
      } else {
        setState(() => _localId = id);
      }
    }
    if (target.entryId != null && target.entryId!.isNotEmpty) {
      widget.onFocusEntry?.call(target.entryId!);
    }
  }

  void _toggle(String id) {
    final next = _current == id ? null : id;
    if (_controlled) {
      widget.onExpandedChanged!(next);
    } else {
      setState(() => _localId = next);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (var i = 0; i < widget.sections.length; i++) ...[
          if (i > 0) SizedBox(height: widget.spacing),
          _AccordionTile(
            key: ValueKey('venire-accordion-${widget.sections[i].id}'),
            section: widget.sections[i],
            expanded: _current == widget.sections[i].id,
            variant: widget.variant,
            onToggle: () => _toggle(widget.sections[i].id),
          ),
        ],
      ],
    );
  }
}

class _AccordionTile extends StatelessWidget {
  const _AccordionTile({
    super.key,
    required this.section,
    required this.expanded,
    required this.variant,
    required this.onToggle,
  });

  final VenireFocusAccordionSection section;
  final bool expanded;
  final VenireSurfaceVariant variant;
  final VoidCallback onToggle;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final duration = VenireMotionScope.isOff(context)
        ? Duration.zero
        : context.venireMotionDuration(VenireMotion.defaultEffects);

    return VenireSurfaceCard(
      variant: variant,
      padding: EdgeInsets.zero,
      pressFeedback: false,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Semantics(
            button: true,
            expanded: expanded,
            child: InkWell(
              onTap: onToggle,
              child: Padding(
                padding: const EdgeInsets.symmetric(
                  horizontal: 14,
                  vertical: 12,
                ),
                child: Row(
                  children: [
                    if (section.icon != null) ...[
                      VenireAutoGlyphIcon.fromIconData(
                        section.icon,
                        size: 20,
                        color: scheme.primary,
                      ),
                      const SizedBox(width: 10),
                    ],
                    Expanded(
                      child: Text(
                        section.title,
                        style: textTheme.titleSmall?.copyWith(
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                    if (!expanded && section.summary.isNotEmpty) ...[
                      const SizedBox(width: 8),
                      Flexible(
                        child: VenireSettingSummaryChip(text: section.summary),
                      ),
                    ],
                    const SizedBox(width: 6),
                    AnimatedRotation(
                      turns: expanded ? 0.5 : 0.0,
                      duration: duration,
                      curve: VenireMotion.standardSpatialCurve,
                      child: GlyphIcon(
                        AppGlyphs.chevronDown,
                        size: 20,
                        color: scheme.onSurfaceVariant,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
          AnimatedSize(
            duration: duration,
            curve: VenireMotion.standardSpatialCurve,
            alignment: Alignment.topCenter,
            child: expanded
                ? Padding(
                    padding: const EdgeInsets.fromLTRB(14, 0, 14, 14),
                    child: Builder(builder: section.builder),
                  )
                : const SizedBox(width: double.infinity),
          ),
        ],
      ),
    );
  }
}
