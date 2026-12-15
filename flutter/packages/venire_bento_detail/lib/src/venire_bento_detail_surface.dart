import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'bento_surfaces.dart';

/// 统一 Bento 详情面呈现模式：
/// - [inline]：原地展开模式（如 Rossi 展墙 / 文件管理器，带超椭圆外框、顶部栏与底部收起区）；
/// - [panel]：内嵌面板模式（如 Ptilo 侧栏 / 浮窗详情页，不重复套外框，直接排布 Bento 模块）。
enum VenireBentoDetailMode { inline, panel }

/// 统一 Expressive 收起胶囊（Ptilo 详情页与 Rossi 原地展开共用）。
class VenireDetailCollapsePill extends StatelessWidget {
  const VenireDetailCollapsePill({
    super.key,
    required this.label,
    required this.onPressed,
    this.icon = Icons.keyboard_arrow_up_rounded,
    this.elevated = false,
  });

  final String label;
  final VoidCallback onPressed;
  final IconData icon;
  final bool elevated;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    if (elevated) {
      return Material(
        color: scheme.primaryContainer,
        shape: StadiumBorder(
          side: BorderSide(color: scheme.primary.withValues(alpha: 0.24)),
        ),
        elevation: 6,
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onPressed,
          child: ConstrainedBox(
            constraints: const BoxConstraints(minHeight: 40),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 10),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  VenireAutoGlyphIcon.fromIconData(
                    icon,
                    size: 16,
                    color: scheme.onPrimaryContainer,
                  ),
                  const SizedBox(width: 6),
                  Text(
                    label,
                    style: Theme.of(context).textTheme.labelLarge?.copyWith(
                      color: scheme.onPrimaryContainer,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      );
    }
    return FilledButton.tonalIcon(
      onPressed: onPressed,
      style: FilledButton.styleFrom(
        shape: const StadiumBorder(),
        minimumSize: const Size(0, 44),
        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 10),
      ),
      icon: VenireAutoGlyphIcon.fromIconData(icon, size: 18),
      label: Text(label),
    );
  }
}

/// 统一 Bento 详情模块卡：
/// 复用 [DetailBentoSurface] 的非对称超椭圆轮廓、[DetailBentoSectionHeader] 与可选折叠能力。
class VenireBentoDetailModuleCard extends StatefulWidget {
  const VenireBentoDetailModuleCard({
    super.key,
    required this.child,
    this.variant = DetailBentoVariant.standard,
    this.title,
    this.countText,
    this.accentColor,
    this.leadingShape,
    this.leadingIcon,
    this.trailing = const [],
    this.padding = const EdgeInsets.all(14),
    this.collapsible = false,
    this.initiallyCollapsed = false,
    this.expandLabel = '展开',
    this.collapseLabel = '收起',
  });

  final Widget child;
  final DetailBentoVariant variant;
  final String? title;
  final String? countText;
  final Color? accentColor;
  final M3EShapeKind? leadingShape;
  final IconData? leadingIcon;
  final List<Widget> trailing;
  final EdgeInsetsGeometry padding;
  final bool collapsible;
  final bool initiallyCollapsed;
  final String expandLabel;
  final String collapseLabel;

  @override
  State<VenireBentoDetailModuleCard> createState() =>
      _VenireBentoDetailModuleCardState();
}

class _VenireBentoDetailModuleCardState
    extends State<VenireBentoDetailModuleCard> {
  late bool _collapsed = widget.initiallyCollapsed;

  @override
  Widget build(BuildContext context) {
    final reduceMotion = MediaQuery.disableAnimationsOf(context);
    final hasHeader = widget.title != null && widget.title!.isNotEmpty;
    final headerTrailing = <Widget>[
      ...widget.trailing,
      if (widget.collapsible)
        DetailMiniPill(
          label: _collapsed ? widget.expandLabel : widget.collapseLabel,
          trailingIcon: _collapsed
              ? Icons.keyboard_arrow_down_rounded
              : Icons.keyboard_arrow_up_rounded,
          highlighted: !_collapsed,
          onTap: () => setState(() => _collapsed = !_collapsed),
        ),
    ];

    return DetailBentoSurface(
      variant: widget.variant,
      padding: widget.padding,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        children: [
          if (hasHeader)
            DetailBentoSectionHeader(
              title: widget.title!,
              countText: widget.countText,
              accentColor: widget.accentColor,
              leadingShape: widget.leadingShape,
              leadingIcon: widget.leadingIcon,
              trailing: headerTrailing,
            ),
          AnimatedSize(
            duration: reduceMotion
                ? Duration.zero
                : VenireMotion.defaultEffects,
            curve: VenireMotion.fastSpatialCurve,
            alignment: Alignment.topCenter,
            child: _collapsed
                ? const SizedBox.shrink()
                : Padding(
                    padding: EdgeInsets.only(top: hasHeader ? 10 : 0),
                    child: widget.child,
                  ),
          ),
        ],
      ),
    );
  }
}

/// 跨模块统一的 Bento 详情面（Ptilo 详情面板 / Rossi 展墙原地展开 / Rossi 文件管理器原地展开共用）。
///
/// 布局结构：
/// 1. 可选顶栏（`inline` 模式下承载标题、副信息与关闭键）；
/// 2. 可选全宽 [heroModule]（操作栏、身份胶囊、工具条）；
/// 3. 响应式双栏 Bento 主体：宽于 [splitBreakpoint] 时 [primaryModules] 与 [secondaryModules]
///    按 [primaryFlex]:[secondaryFlex] 并排，窄屏自动单栏纵向堆叠；
/// 4. 可选全宽 [fullWidthModules]（章节目录、目录树浏览器、关联作品等）；
/// 5. 可选底部操作/收起栏（统一使用 [VenireDetailCollapsePill]）。
class VenireBentoDetailSurface extends StatelessWidget {
  const VenireBentoDetailSurface({
    super.key,
    this.mode = VenireBentoDetailMode.inline,
    this.title,
    this.titleWidget,
    this.headerLeading,
    this.headerTrailing = const [],
    this.showTopClose = true,
    this.onClose,
    this.closeTooltip,
    this.heroModule,
    this.primaryModules = const [],
    this.secondaryModules = const [],
    this.fullWidthModules = const [],
    this.splitBreakpoint = 760,
    this.primaryFlex = 3,
    this.secondaryFlex = 2,
    this.spacing = 10,
    this.contentPadding = const EdgeInsets.all(14),
    this.showBottomCollapse = false,
    this.collapseLabel = '收起详情',
    this.bottomActions,
  });

  final VenireBentoDetailMode mode;
  final String? title;
  final Widget? titleWidget;
  final Widget? headerLeading;
  final List<Widget> headerTrailing;
  final bool showTopClose;
  final VoidCallback? onClose;
  final String? closeTooltip;
  final Widget? heroModule;
  final List<Widget> primaryModules;
  final List<Widget> secondaryModules;
  final List<Widget> fullWidthModules;
  final double splitBreakpoint;
  final int primaryFlex;
  final int secondaryFlex;
  final double spacing;
  final EdgeInsetsGeometry contentPadding;
  final bool showBottomCollapse;
  final String collapseLabel;
  final List<Widget>? bottomActions;

  Widget _buildHeader(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final hasTitle = titleWidget != null || (title != null && title!.isNotEmpty);
    final showClose = showTopClose && onClose != null;
    if (!hasTitle && headerLeading == null && headerTrailing.isEmpty && !showClose) {
      return const SizedBox.shrink();
    }
    return Row(
      children: [
        if (headerLeading != null) ...[
          headerLeading!,
          const SizedBox(width: 8),
        ],
        Expanded(
          child:
              titleWidget ??
              (title != null && title!.isNotEmpty
                  ? Text(
                      title!,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.w800,
                      ),
                    )
                  : const SizedBox.shrink()),
        ),
        for (final trailing in headerTrailing) ...[
          const SizedBox(width: 6),
          trailing,
        ],
        if (showClose) ...[
          const SizedBox(width: 4),
          IconButton(
            key: const ValueKey('venire_bento_detail_top_close'),
            tooltip: closeTooltip ?? collapseLabel,
            constraints: const BoxConstraints(minWidth: 48, minHeight: 48),
            onPressed: onClose,
            icon: VenireAutoGlyphIcon.fromIconData(
              Icons.close_rounded,
              color: scheme.onSurfaceVariant,
            ),
          ),
        ],
      ],
    );
  }

  Widget _buildMiddleModules() {
    final hasPrimary = primaryModules.isNotEmpty;
    final hasSecondary = secondaryModules.isNotEmpty;
    if (!hasPrimary && !hasSecondary) return const SizedBox.shrink();

    Widget buildColumn(List<Widget> items) => VenireAutoLayout(
      spacing: spacing,
      role: VenireMotionRole.surfaceBento,
      children: items,
    );

    if (!hasPrimary) return buildColumn(secondaryModules);
    if (!hasSecondary) return buildColumn(primaryModules);

    return LayoutBuilder(
      builder: (context, constraints) {
        if (constraints.maxWidth >= splitBreakpoint) {
          return Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(flex: primaryFlex, child: buildColumn(primaryModules)),
              SizedBox(width: spacing + 2),
              Expanded(
                flex: secondaryFlex,
                child: buildColumn(secondaryModules),
              ),
            ],
          );
        }
        return VenireAutoLayout(
          spacing: spacing,
          role: VenireMotionRole.surfaceBento,
          children: [...primaryModules, ...secondaryModules],
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final header = _buildHeader(context);
    final hasHeader = header is! SizedBox;
    final hasMiddle =
        primaryModules.isNotEmpty || secondaryModules.isNotEmpty;
    final hasBottomBar =
        (bottomActions != null && bottomActions!.isNotEmpty) ||
        (showBottomCollapse && onClose != null);

    final sections = <Widget>[
      if (hasHeader) header,
      if (heroModule != null) heroModule!,
      if (hasMiddle) _buildMiddleModules(),
      ...fullWidthModules,
      if (hasBottomBar)
        Padding(
          padding: const EdgeInsets.only(top: 4),
          child: Wrap(
            alignment: WrapAlignment.center,
            crossAxisAlignment: WrapCrossAlignment.center,
            spacing: 8,
            runSpacing: 8,
            children:
                bottomActions ??
                [
                  VenireDetailCollapsePill(
                    key: const ValueKey('venire_bento_detail_bottom_collapse'),
                    label: collapseLabel,
                    onPressed: onClose!,
                  ),
                ],
          ),
        ),
    ];

    final body = VenireAutoLayout(
      spacing: spacing,
      role: VenireMotionRole.surfaceBento,
      children: sections,
    );

    if (mode == VenireBentoDetailMode.panel) {
      return Padding(padding: contentPadding, child: body);
    }

    return Material(
      key: const ValueKey('venire_bento_detail_inline_surface'),
      color: scheme.surfaceContainerLow,
      shape: RoundedSuperellipseBorder(
        borderRadius: BorderRadius.circular(VenireShapes.extraLargeIncreased),
        side: BorderSide(
          color: scheme.outlineVariant.withValues(alpha: 0.28),
        ),
      ),
      clipBehavior: Clip.antiAlias,
      child: Padding(padding: contentPadding, child: body),
    );
  }
}
