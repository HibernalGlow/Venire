import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';

/// 响应式操作提示条：宽屏时单行 `Row` 展示（文本带截断与 `Tooltip`），
/// 窄屏（`< breakpoint`）自动切换为上下两行（上行全宽文案，下行 `Wrap` 右对齐按钮组），
/// 避免 `Row` 内多按钮把 `Expanded(Text)` 挤成窄列「面条字」。
class VenireAdaptiveActionBanner extends StatelessWidget {
  const VenireAdaptiveActionBanner({
    super.key,
    required this.message,
    required this.actions,
    this.leading,
    this.breakpoint = 680,
    this.padding = const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
    this.backgroundColor,
    this.borderRadius = const BorderRadius.all(Radius.circular(16)),
    this.messageStyle,
    this.maxWideLines = 2,
    this.actionSpacing = 6,
  });

  final String message;
  final List<Widget> actions;
  final Widget? leading;
  final double breakpoint;
  final EdgeInsetsGeometry padding;
  final Color? backgroundColor;
  final BorderRadiusGeometry borderRadius;
  final TextStyle? messageStyle;
  final int maxWideLines;
  final double actionSpacing;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final effectiveStyle =
        messageStyle ??
        Theme.of(context).textTheme.labelMedium
            ?.copyWith(color: scheme.onSecondaryContainer);
    final effectiveBg =
        backgroundColor ?? scheme.secondaryContainer.withValues(alpha: 0.65);

    return Container(
      padding: padding,
      decoration: BoxDecoration(color: effectiveBg, borderRadius: borderRadius),
      child: LayoutBuilder(
        builder: (context, constraints) {
          final isWide = constraints.maxWidth >= breakpoint;
          if (isWide) {
            return Row(
              children: [
                if (leading != null) ...[leading!, const SizedBox(width: 8)],
                Expanded(
                  child: Tooltip(
                    message: message,
                    child: Text(
                      message,
                      maxLines: maxWideLines,
                      overflow: TextOverflow.ellipsis,
                      style: effectiveStyle,
                    ),
                  ),
                ),
                if (actions.isNotEmpty) ...[
                  const SizedBox(width: 10),
                  Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      for (var i = 0; i < actions.length; i++) ...[
                        if (i > 0) SizedBox(width: actionSpacing),
                        actions[i],
                      ],
                    ],
                  ),
                ],
              ],
            );
          }

          return Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            mainAxisSize: MainAxisSize.min,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  if (leading != null) ...[
                    Padding(
                      padding: const EdgeInsets.only(top: 2),
                      child: leading!,
                    ),
                    const SizedBox(width: 8),
                  ],
                  Expanded(child: Text(message, style: effectiveStyle)),
                ],
              ),
              if (actions.isNotEmpty) ...[
                const SizedBox(height: 8),
                Wrap(
                  alignment: WrapAlignment.end,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  spacing: actionSpacing,
                  runSpacing: actionSpacing,
                  children: actions,
                ),
              ],
            ],
          );
        },
      ),
    );
  }
}

/// 响应式「左侧说明 + 右侧控件」行：宽屏时左右并排，窄屏（`< breakpoint`）
/// 自动切换为上文下控布局，避免多格分段按钮组或操作按钮组挤压说明文本。
class VenireAdaptiveLabeledControlRow extends StatelessWidget {
  const VenireAdaptiveLabeledControlRow({
    super.key,
    required this.label,
    required this.control,
    this.breakpoint = 460,
    this.spacing = 12,
    this.runSpacing = 8,
    this.crossAxisAlignment = CrossAxisAlignment.center,
    this.narrowControlAlignment = AlignmentDirectional.centerEnd,
  });

  final Widget label;
  final Widget control;
  final double breakpoint;
  final double spacing;
  final double runSpacing;
  final CrossAxisAlignment crossAxisAlignment;
  final AlignmentGeometry narrowControlAlignment;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        if (constraints.maxWidth >= breakpoint) {
          return Row(
            crossAxisAlignment: crossAxisAlignment,
            children: [
              Expanded(child: label),
              SizedBox(width: spacing),
              control,
            ],
          );
        }
        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          mainAxisSize: MainAxisSize.min,
          children: [
            label,
            SizedBox(height: runSpacing),
            Align(alignment: narrowControlAlignment, child: control),
          ],
        );
      },
    );
  }
}

enum _MergeBarSlot { leading, primary, secondary, trailing }

class _MergeBarParentData extends ContainerBoxParentData<RenderBox> {
  _MergeBarSlot? slot;
}

class _MergeBarSlotWidget extends ParentDataWidget<_MergeBarParentData> {
  const _MergeBarSlotWidget({required this.slot, required super.child});

  final _MergeBarSlot slot;

  @override
  void applyParentData(RenderObject renderObject) {
    final parentData = renderObject.parentData! as _MergeBarParentData;
    if (parentData.slot != slot) {
      parentData.slot = slot;
      final parent = renderObject.parent;
      if (parent is RenderObject) {
        parent.markNeedsLayout();
      }
    }
  }

  @override
  Type get debugTypicalAncestorWidgetClass => _VenireAdaptiveMergeBarRender;
}

/// 实测驱动的自动合并 / 自动换行顶部工具栏布局系统：
///
/// 与硬编码像素阈值（如 `maxWidth < 480`）不同，本组件在同一帧内用宽松约束实测
/// [leading]（标题/返回）、[primary]（分段 Tab）、[secondary]（动作按钮组）、
/// [trailing]（尾部附加控件）四个槽位的真实渲染宽度：
/// - **自动合并**：当所有槽位实测总宽 + 间距 `<= maxWidth` 且 [mergeRows] 为 true 时，
///   自动合并到单行（左：`leading + primary`，右：`secondary + trailing`），零空间浪费；
/// - **对齐换行**：仅在真实宽度不足时拆行，且始终保持每行内部垂直居中对齐，
///   杜绝标题或尾部按钮跨行悬空错位（如行 1 为 `leading + secondary + trailing`，行 2 为 `primary`）；
/// - 完全兼容内部包含 `LayoutBuilder` / `SingleChildScrollView` 的子组件（如 `ConnectedButtonGroup`）。
class VenireAdaptiveMergeBar extends StatelessWidget {
  const VenireAdaptiveMergeBar({
    super.key,
    this.leading,
    this.primary,
    this.secondary,
    this.trailing,
    this.mergeRows = true,
    this.spacing = 8.0,
    this.runSpacing = 8.0,
    this.minLeadingWidth = 72.0,
    this.wrappedSecondaryAlignEnd = true,
  });

  final Widget? leading;
  final Widget? primary;
  final Widget? secondary;
  final Widget? trailing;

  /// 是否允许在宽度足够时自动合并为单行；为 false 时按清晰分组拆行展示。
  final bool mergeRows;

  /// 同行相邻槽位之间的水平间距。
  final double spacing;

  /// 拆行后相邻行之间的垂直间距。
  final double runSpacing;

  /// 同行排布时允许 [leading] 收窄到的最小宽度。
  final double minLeadingWidth;

  /// 仅含 [primary] + [secondary] 且发生拆行时，第二行 [secondary] 是否靠末端对齐。
  final bool wrappedSecondaryAlignEnd;

  @override
  Widget build(BuildContext context) {
    final children = <Widget>[
      if (leading != null)
        _MergeBarSlotWidget(slot: _MergeBarSlot.leading, child: leading!),
      if (primary != null)
        _MergeBarSlotWidget(slot: _MergeBarSlot.primary, child: primary!),
      if (secondary != null)
        _MergeBarSlotWidget(slot: _MergeBarSlot.secondary, child: secondary!),
      if (trailing != null)
        _MergeBarSlotWidget(slot: _MergeBarSlot.trailing, child: trailing!),
    ];
    if (children.isEmpty) return const SizedBox.shrink();
    return _VenireAdaptiveMergeBarRender(
      textDirection: Directionality.of(context),
      mergeRows: mergeRows,
      spacing: spacing,
      runSpacing: runSpacing,
      minLeadingWidth: minLeadingWidth,
      wrappedSecondaryAlignEnd: wrappedSecondaryAlignEnd,
      children: children,
    );
  }
}

class _VenireAdaptiveMergeBarRender extends MultiChildRenderObjectWidget {
  const _VenireAdaptiveMergeBarRender({
    required this.textDirection,
    required this.mergeRows,
    required this.spacing,
    required this.runSpacing,
    required this.minLeadingWidth,
    required this.wrappedSecondaryAlignEnd,
    required super.children,
  });

  final TextDirection textDirection;
  final bool mergeRows;
  final double spacing;
  final double runSpacing;
  final double minLeadingWidth;
  final bool wrappedSecondaryAlignEnd;

  @override
  RenderObject createRenderObject(BuildContext context) =>
      _RenderVenireAdaptiveMergeBar(
        textDirection: textDirection,
        mergeRows: mergeRows,
        spacing: spacing,
        runSpacing: runSpacing,
        minLeadingWidth: minLeadingWidth,
        wrappedSecondaryAlignEnd: wrappedSecondaryAlignEnd,
      );

  @override
  void updateRenderObject(
    BuildContext context,
    covariant _RenderVenireAdaptiveMergeBar renderObject,
  ) {
    renderObject
      ..textDirection = textDirection
      ..mergeRows = mergeRows
      ..spacing = spacing
      ..runSpacing = runSpacing
      ..minLeadingWidth = minLeadingWidth
      ..wrappedSecondaryAlignEnd = wrappedSecondaryAlignEnd;
  }
}

class _RenderVenireAdaptiveMergeBar extends RenderBox
    with
        ContainerRenderObjectMixin<RenderBox, _MergeBarParentData>,
        RenderBoxContainerDefaultsMixin<RenderBox, _MergeBarParentData> {
  _RenderVenireAdaptiveMergeBar({
    required TextDirection textDirection,
    required bool mergeRows,
    required double spacing,
    required double runSpacing,
    required double minLeadingWidth,
    required bool wrappedSecondaryAlignEnd,
  }) : _textDirection = textDirection,
       _mergeRows = mergeRows,
       _spacing = spacing,
       _runSpacing = runSpacing,
       _minLeadingWidth = minLeadingWidth,
       _wrappedSecondaryAlignEnd = wrappedSecondaryAlignEnd;

  TextDirection _textDirection;
  set textDirection(TextDirection value) {
    if (_textDirection == value) return;
    _textDirection = value;
    markNeedsLayout();
  }

  bool _mergeRows;
  set mergeRows(bool value) {
    if (_mergeRows == value) return;
    _mergeRows = value;
    markNeedsLayout();
  }

  double _spacing;
  set spacing(double value) {
    if (_spacing == value) return;
    _spacing = value;
    markNeedsLayout();
  }

  double _runSpacing;
  set runSpacing(double value) {
    if (_runSpacing == value) return;
    _runSpacing = value;
    markNeedsLayout();
  }

  double _minLeadingWidth;
  set minLeadingWidth(double value) {
    if (_minLeadingWidth == value) return;
    _minLeadingWidth = value;
    markNeedsLayout();
  }

  bool _wrappedSecondaryAlignEnd;
  set wrappedSecondaryAlignEnd(bool value) {
    if (_wrappedSecondaryAlignEnd == value) return;
    _wrappedSecondaryAlignEnd = value;
    markNeedsLayout();
  }

  @override
  void setupParentData(RenderBox child) {
    if (child.parentData is! _MergeBarParentData) {
      child.parentData = _MergeBarParentData();
    }
  }

  @override
  void performLayout() {
    RenderBox? leading;
    RenderBox? primary;
    RenderBox? secondary;
    RenderBox? trailing;

    RenderBox? child = firstChild;
    while (child != null) {
      final data = child.parentData! as _MergeBarParentData;
      switch (data.slot) {
        case _MergeBarSlot.leading:
          leading = child;
        case _MergeBarSlot.primary:
          primary = child;
        case _MergeBarSlot.secondary:
          secondary = child;
        case _MergeBarSlot.trailing:
          trailing = child;
        case null:
          break;
      }
      child = data.nextSibling;
    }

    final present = <RenderBox>[
      if (leading != null) leading,
      if (primary != null) primary,
      if (secondary != null) secondary,
      if (trailing != null) trailing,
    ];
    if (present.isEmpty) {
      size = constraints.smallest;
      return;
    }

    final isRtl = _textDirection == TextDirection.rtl;

    // 无界宽度时退化为紧凑单行排列。
    if (!constraints.hasBoundedWidth || !constraints.maxWidth.isFinite) {
      final loose = BoxConstraints(maxHeight: constraints.maxHeight);
      double totalW = 0;
      double maxH = 0;
      for (var i = 0; i < present.length; i++) {
        present[i].layout(loose, parentUsesSize: true);
        if (i > 0) totalW += _spacing;
        totalW += present[i].size.width;
        maxH = math.max(maxH, present[i].size.height);
      }
      double cursor = 0;
      for (final box in present) {
        final dx = isRtl ? (totalW - cursor - box.size.width) : cursor;
        final dy = (maxH - box.size.height) / 2;
        (box.parentData! as _MergeBarParentData).offset = Offset(dx, dy);
        cursor += box.size.width + _spacing;
      }
      size = constraints.constrain(Size(totalW, maxH));
      return;
    }

    final maxW = constraints.maxWidth;
    final loose = BoxConstraints(
      maxWidth: maxW,
      maxHeight: constraints.maxHeight,
    );

    void place(RenderBox box, double startX, double rowY, double rowH) {
      final clampedStart = startX
          .clamp(0.0, math.max(0.0, maxW - box.size.width))
          .toDouble();
      final dx = isRtl ? (maxW - clampedStart - box.size.width) : clampedStart;
      final dy = rowY + (rowH - box.size.height) / 2;
      (box.parentData! as _MergeBarParentData).offset = Offset(dx, dy);
    }

    for (final box in present) {
      box.layout(loose, parentUsesSize: true);
    }

    double wL = leading?.size.width ?? 0;
    final wP = primary?.size.width ?? 0;
    final wS = secondary?.size.width ?? 0;
    final wT = trailing?.size.width ?? 0;

    final hasL = leading != null;
    final hasP = primary != null;
    final hasS = secondary != null;
    final hasT = trailing != null;
    final hasLeft = hasL || hasP;
    final hasRight = hasS || hasT;

    final wRight = wS + wT + (hasS && hasT ? _spacing : 0);
    final spaceForLeading =
        maxW -
        wP -
        wRight -
        (hasL && hasP ? _spacing : 0) -
        (hasLeft && hasRight ? _spacing : 0);

    // 先留足标签和动作组的实测宽度，允许单行标题省略后仍保持同行。
    if (_mergeRows &&
        hasL &&
        hasP &&
        spaceForLeading >= _minLeadingWidth &&
        wL > spaceForLeading) {
      leading.layout(
        loose.copyWith(maxWidth: spaceForLeading),
        parentUsesSize: true,
      );
      wL = leading.size.width;
    }

    // 1. 实测宽度允许时自动合并为单行（消除硬编码 480/760 断点造成的空间浪费）。
    if (_mergeRows && wL <= spaceForLeading + 0.5) {
      double rowH = 0;
      for (final box in present) {
        rowH = math.max(rowH, box.size.height);
      }
      if (hasL) place(leading, 0, 0, rowH);
      if (hasP) place(primary, hasL ? wL + _spacing : 0, 0, rowH);
      if (hasS) place(secondary, maxW - wRight, 0, rowH);
      if (hasT) place(trailing, maxW - wT, 0, rowH);
      size = constraints.constrain(Size(maxW, rowH));
      return;
    }

    // 2. 仅含 primary / secondary 的双槽控制行：清晰分两行排布。
    if (!hasL && !hasT) {
      if (hasP && hasS) {
        final h1 = primary.size.height;
        final h2 = secondary.size.height;
        place(primary, 0, 0, h1);
        place(
          secondary,
          _wrappedSecondaryAlignEnd ? maxW - wS : 0,
          h1 + _runSpacing,
          h2,
        );
        size = constraints.constrain(Size(maxW, h1 + _runSpacing + h2));
        return;
      }
      final only = primary ?? secondary!;
      final startX = (identical(only, secondary) && _wrappedSecondaryAlignEnd)
          ? maxW - only.size.width
          : 0.0;
      place(only, startX, 0, only.size.height);
      size = constraints.constrain(Size(maxW, only.size.height));
      return;
    }

    // 3. 含 leading / trailing 的完整顶栏在真实宽度不足时拆行：
    //    始终保证标题与尾部控件对齐到同一行（行 1），绝不跨行悬空错位。
    bool rightFitsOnRow1 =
        !hasL || (wL + (hasRight ? _spacing : 0) + wRight <= maxW + 0.5);
    if (!rightFitsOnRow1 && hasL && hasRight) {
      final availForLeading = maxW - wRight - _spacing;
      if (availForLeading >= _minLeadingWidth) {
        leading.layout(
          BoxConstraints(
            maxWidth: availForLeading,
            maxHeight: constraints.maxHeight,
          ),
          parentUsesSize: true,
        );
        wL = leading.size.width;
        rightFitsOnRow1 = wL + _spacing + wRight <= maxW + 0.5;
      }
    }

    if (rightFitsOnRow1) {
      // 行 1：leading（左）+ secondary & trailing（右）；行 2：primary（左）。
      final row1H = math.max(
        leading?.size.height ?? 0,
        math.max(secondary?.size.height ?? 0, trailing?.size.height ?? 0),
      );
      if (hasL) place(leading, 0, 0, row1H);
      if (hasS) place(secondary, maxW - wRight, 0, row1H);
      if (hasT) place(trailing, maxW - wT, 0, row1H);

      if (!hasP) {
        size = constraints.constrain(Size(maxW, row1H));
        return;
      }
      final row2Y = row1H + _runSpacing;
      final row2H = primary.size.height;
      place(primary, 0, row2Y, row2H);
      size = constraints.constrain(Size(maxW, row2Y + row2H));
      return;
    }

    // 极窄场景：行 1 放 leading + trailing，下方按实测宽度决定 primary 与 secondary 合并或分行。
    if (hasL && hasT && wL + _spacing + wT > maxW + 0.5) {
      final availL = math.max(0.0, maxW - wT - _spacing);
      leading.layout(
        BoxConstraints(maxWidth: availL, maxHeight: constraints.maxHeight),
        parentUsesSize: true,
      );
    }
    final row1H = math.max(
      leading?.size.height ?? 0,
      trailing?.size.height ?? 0,
    );
    if (hasL) place(leading, 0, 0, row1H);
    if (hasT) place(trailing, maxW - wT, 0, row1H);

    double cursorY = row1H;
    if (hasP && hasS) {
      cursorY += _runSpacing;
      if (_mergeRows && wP + _spacing + wS <= maxW + 0.5) {
        final row2H = math.max(primary.size.height, secondary.size.height);
        place(primary, 0, cursorY, row2H);
        place(secondary, maxW - wS, cursorY, row2H);
        cursorY += row2H;
      } else {
        final h2 = primary.size.height;
        place(primary, 0, cursorY, h2);
        cursorY += h2 + _runSpacing;
        final h3 = secondary.size.height;
        place(
          secondary,
          _wrappedSecondaryAlignEnd ? maxW - wS : 0,
          cursorY,
          h3,
        );
        cursorY += h3;
      }
    } else if (hasP) {
      cursorY += _runSpacing;
      place(primary, 0, cursorY, primary.size.height);
      cursorY += primary.size.height;
    } else if (hasS) {
      cursorY += _runSpacing;
      place(
        secondary,
        _wrappedSecondaryAlignEnd ? maxW - wS : 0,
        cursorY,
        secondary.size.height,
      );
      cursorY += secondary.size.height;
    }
    size = constraints.constrain(Size(maxW, cursorY));
  }

  @override
  bool hitTestChildren(BoxHitTestResult result, {required Offset position}) =>
      defaultHitTestChildren(result, position: position);

  @override
  void paint(PaintingContext context, Offset offset) =>
      defaultPaint(context, offset);
}
