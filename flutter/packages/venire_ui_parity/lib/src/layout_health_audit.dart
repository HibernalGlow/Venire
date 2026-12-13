import 'dart:math' as math;

import 'package:flutter/material.dart' show Tooltip;
import 'package:flutter/rendering.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';

/// 运行时检测到的窄列挤压折行或同行垂直膨胀违规记录。
class SquishedTextViolation {
  const SquishedTextViolation({
    required this.text,
    required this.size,
    required this.lineCount,
    required this.charsPerLine,
    required this.reason,
    required this.widgetChain,
  });

  final String text;
  final Size size;
  final int lineCount;
  final double charsPerLine;
  final String reason;
  final String widgetChain;

  @override
  String toString() =>
      '[$reason] "${text.replaceAll('\n', ' ')}" '
      '(${size.width.toStringAsFixed(1)}×${size.height.toStringAsFixed(1)}dp, '
      '$lineCount lines, ${charsPerLine.toStringAsFixed(1)} chars/line)\n'
      '  at: $widgetChain';
}

final RegExp _cjkRegExp = RegExp(r'[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]');

/// 巡检当前渲染树中所有被严重挤压折行或导致同行 `Row` 异常拉高的 `Text`。
///
/// 检出两类静默布局畸变（不触发 `RenderFlex overflow` 异常）：
/// 1. `SQUISHED_NARROW_COLUMN`：多行（>=4 行）窄列面条字（平均每行字数过少，或窄于 120dp 且高宽比 > 1.5）。
/// 2. `ROW_VERTICAL_INFLATION`：同一水平 `RenderFlex` 中，文本高度达到非文本兄弟控件最大高度的 2.2 倍及以上且折行 >= 3 行。
List<SquishedTextViolation> auditSquishedText(
  WidgetTester tester, {
  Set<String> allowKeys = const {},
}) {
  final violations = <SquishedTextViolation>[];

  void visit(Element element) {
    final ro = element.renderObject;
    if (ro is RenderParagraph &&
        ro.hasSize &&
        ro.size.width > 0 &&
        ro.size.height > 0) {
      final plain = ro.text.toPlainText().trim();
      if (plain.length >= 8 && !_isUnderAllowedKey(element, allowKeys)) {
        final tp = TextPainter(
          text: ro.text,
          textDirection: ro.textDirection,
          textScaler: ro.textScaler,
          maxLines: ro.maxLines,
        )..layout(
            minWidth: ro.constraints.minWidth,
            maxWidth: ro.constraints.maxWidth,
          );
        final lines = tp.computeLineMetrics();
        final lineCount = lines.length;
        final charsPerLine =
            lineCount > 0 ? plain.length / lineCount : plain.length.toDouble();
        final hasCjk = _cjkRegExp.hasMatch(plain);
        final minCharsThreshold = hasCjk ? 6.0 : 12.0;

        String? reason;
        if (lineCount >= 4 &&
            (charsPerLine < minCharsThreshold ||
                (ro.size.width < 120 &&
                    ro.size.height / ro.size.width > 1.5))) {
          reason = 'SQUISHED_NARROW_COLUMN';
        }

        if (reason == null && lineCount >= 3) {
          final parentRow = _findNearestHorizontalFlex(ro);
          if (parentRow != null && parentRow.childCount >= 2) {
            double maxOtherHeight = 0;
            RenderBox? child = parentRow.firstChild;
            while (child != null) {
              if (!_containsDescendant(child, ro) && child.hasSize) {
                if (child.size.height > maxOtherHeight) {
                  maxOtherHeight = child.size.height;
                }
              }
              child = parentRow.childAfter(child);
            }
            if (maxOtherHeight >= 16 && ro.size.height >= maxOtherHeight * 2.2) {
              reason = 'ROW_VERTICAL_INFLATION';
            }
          }
        }

        if (reason != null) {
          violations.add(
            SquishedTextViolation(
              text: plain.length > 40 ? '${plain.substring(0, 40)}…' : plain,
              size: ro.size,
              lineCount: lineCount,
              charsPerLine: charsPerLine,
              reason: reason,
              widgetChain: _summarizeAncestors(element),
            ),
          );
        }
        tp.dispose();
      }
    }
    element.visitChildren(visit);
  }

  final root = tester.binding.rootElement;
  if (root != null) {
    visit(root);
  }
  return violations;
}

/// 断言当前渲染树中不存在任何窄列挤压折行或同行垂直膨胀畸变。
void expectNoSquishedText(
  WidgetTester tester, {
  Set<String> allowKeys = const {},
  String? contextLabel,
}) {
  final violations = auditSquishedText(tester, allowKeys: allowKeys);
  expect(
    violations,
    isEmpty,
    reason:
        '${contextLabel != null ? '[$contextLabel] ' : ''}'
        '检测到文本挤压畸变：\n${violations.join('\n')}',
  );
}

RenderFlex? _findNearestHorizontalFlex(RenderObject node) {
  RenderObject? cur = node.parent;
  int hops = 0;
  while (cur != null && hops < 6) {
    if (cur is RenderFlex && cur.direction == Axis.horizontal) {
      return cur;
    }
    cur = cur.parent;
    hops++;
  }
  return null;
}

bool _containsDescendant(RenderObject ancestor, RenderObject target) {
  RenderObject? cur = target;
  while (cur != null) {
    if (identical(cur, ancestor)) {
      return true;
    }
    cur = cur.parent;
  }
  return false;
}

bool _isUnderAllowedKey(Element el, Set<String> allowKeys) {
  if (allowKeys.isEmpty) {
    return false;
  }
  bool matched = false;
  el.visitAncestorElements((ancestor) {
    final k = ancestor.widget.key;
    if (k is ValueKey<String> && allowKeys.contains(k.value)) {
      matched = true;
      return false;
    }
    return true;
  });
  return matched;
}

String _summarizeAncestors(Element el) {
  final names = <String>[];
  el.visitAncestorElements((a) {
    final type = a.widget.runtimeType.toString();
    if (!type.startsWith('_') && names.length < 5) {
      names.add(type);
    }
    return names.length < 5;
  });
  return names.reversed.join(' > ');
}

/// 运行时检测到的顶部工具栏/控制行布局畸变记录。
///
/// 覆盖三类常见的静默 UI 空间浪费与换行不一致问题：
/// 1. `UNNECESSARY_ROW_SPLIT`：同一紧凑工具栏拆成了多行，但两行实际内容宽度之和 + 间距
///    完全可以合并进同一行（典型如硬编码 `maxWidth < 480` 导致的左右大块空白浪费）。
/// 2. `CROSS_ROW_VERTICAL_DRIFT`：外层 `Row` 中某个子项折成了多行，导致同行标题或尾部按钮
///    悬空居中在两行缝隙之间，换行对齐不一致。
/// 3. `DUPLICATE_OVERFLOW_MENU`：同一顶栏区域内相邻并排出现两个及以上「更多操作」溢出入口。
class ToolbarLayoutViolation {
  const ToolbarLayoutViolation({
    required this.reason,
    required this.detail,
    required this.bounds,
    required this.widgetChain,
  });

  final String reason;
  final String detail;
  final Rect bounds;
  final String widgetChain;

  @override
  String toString() =>
      '[$reason] $detail '
      '(${bounds.width.toStringAsFixed(1)}×${bounds.height.toStringAsFixed(1)}dp)\n'
      '  at: $widgetChain';
}

final RegExp _moreTooltipRegExp = RegExp(
  r'(更多|more\s+actions|more\s+options|^more$)',
  caseSensitive: false,
);

/// 巡检当前渲染树中顶部工具栏与控制行是否存在：
/// - `UNNECESSARY_ROW_SPLIT`（明明放得下却拆成多行浪费空间）
/// - `CROSS_ROW_VERTICAL_DRIFT`（兄弟控件跨多行垂直悬空错位）
/// - `DUPLICATE_OVERFLOW_MENU`（同一顶栏并排重复「更多操作」按钮）
List<ToolbarLayoutViolation> auditToolbarLayout(
  WidgetTester tester, {
  Set<String> allowKeys = const {},
  double minMergeGap = 8.0,
}) {
  final violations = <ToolbarLayoutViolation>[];
  final overflowTriggers = <({Rect rect, String label, String chain})>[];

  void visit(Element element) {
    final ro = element.renderObject;

    if (element.widget is Tooltip &&
        ro is RenderBox &&
        ro.hasSize &&
        ro.size.width >= 20 &&
        ro.size.height >= 20 &&
        !_isUnderAllowedKey(element, allowKeys)) {
      final tooltip = element.widget as Tooltip;
      final msg = (tooltip.message ?? '').trim();
      if (msg.isNotEmpty && _moreTooltipRegExp.hasMatch(msg)) {
        final rect = ro.localToGlobal(Offset.zero) & ro.size;
        final duplicateSameSpot = overflowTriggers.any(
          (e) => (e.rect.center - rect.center).distance < 8.0,
        );
        if (!duplicateSameSpot) {
          overflowTriggers.add((
            rect: rect,
            label: msg,
            chain: _summarizeAncestors(element),
          ));
        }
      }
    }

    if (ro is RenderFlex &&
        ro.hasSize &&
        ro.size.width > 0 &&
        ro.size.height > 0 &&
        !_isUnderAllowedKey(element, allowKeys)) {
      // 1. 检测紧凑工具栏不必要的垂直拆行（UNNECESSARY_ROW_SPLIT）。
      if (ro.direction == Axis.vertical &&
          ro.size.width >= 200 &&
          ro.size.height >= 64 &&
          ro.size.height <= 160) {
        final rowBoxes = <RenderBox>[];
        RenderBox? child = ro.firstChild;
        while (child != null) {
          if (child.hasSize &&
              child.size.height >= 24 &&
              child.size.height <= 60 &&
              child.size.width > 0) {
            rowBoxes.add(child);
          }
          child = ro.childAfter(child);
        }
        if (rowBoxes.length >= 2) {
          final rowWidths = <double>[];
          var interactiveRowCount = 0;
          for (final box in rowBoxes) {
            final occupied = _measureOccupiedWidth(box);
            rowWidths.add(occupied);
            if (_containsHorizontalControlRow(box)) {
              interactiveRowCount++;
            }
          }
          if (interactiveRowCount >= 2) {
            for (var i = 0; i < rowWidths.length - 1; i++) {
              final w1 = rowWidths[i];
              final w2 = rowWidths[i + 1];
              if (w1 > 0 && w2 > 0 && w1 + w2 + minMergeGap <= ro.size.width) {
                final wastedPx = ro.size.width - math.max(w1, w2);
                violations.add(
                  ToolbarLayoutViolation(
                    reason: 'UNNECESSARY_ROW_SPLIT',
                    detail:
                        'Row ${i + 1} (${w1.toStringAsFixed(1)}dp) + '
                        'Row ${i + 2} (${w2.toStringAsFixed(1)}dp) + '
                        '${minMergeGap.toStringAsFixed(0)}dp gap <= '
                        '${ro.size.width.toStringAsFixed(1)}dp container '
                        '(~${wastedPx.toStringAsFixed(0)}dp wasted)',
                    bounds: ro.localToGlobal(Offset.zero) & ro.size,
                    widgetChain: _summarizeAncestors(element),
                  ),
                );
                break;
              }
            }
          }
        }
      }

      // 2. 检测横向 Row 中单个子项折成多行导致兄弟控件垂直悬空错位（CROSS_ROW_VERTICAL_DRIFT）。
      if (ro.direction == Axis.horizontal &&
          ro.childCount >= 2 &&
          ro.size.height >= 64 &&
          ro.size.height <= 180) {
        final children = <RenderBox>[];
        RenderBox? child = ro.firstChild;
        while (child != null) {
          if (child.hasSize && child.size.width > 0 && child.size.height > 0) {
            children.add(child);
          }
          child = ro.childAfter(child);
        }
        final multiRowChild = children.cast<RenderBox?>().firstWhere(
          (c) =>
              c != null &&
              c.size.height >= 64 &&
              _containsMultiRowStack(c),
          orElse: () => null,
        );
        if (multiRowChild != null) {
          final multiTop = multiRowChild.localToGlobal(Offset.zero).dy;
          final multiBottom = multiTop + multiRowChild.size.height;
          for (final sibling in children) {
            if (identical(sibling, multiRowChild)) continue;
            if (sibling.size.height < 20 || sibling.size.height > 56) continue;
            if (multiRowChild.size.height < sibling.size.height * 1.6) continue;
            final sibTop = sibling.localToGlobal(Offset.zero).dy;
            final sibBottom = sibTop + sibling.size.height;
            final topGap = sibTop - multiTop;
            final bottomGap = multiBottom - sibBottom;
            if (topGap >= 10 && bottomGap >= 10) {
              violations.add(
                ToolbarLayoutViolation(
                  reason: 'CROSS_ROW_VERTICAL_DRIFT',
                  detail:
                      'Sibling (${sibling.size.height.toStringAsFixed(1)}dp) floats '
                      'vertically centered (+${topGap.toStringAsFixed(1)}dp / '
                      '-${bottomGap.toStringAsFixed(1)}dp) beside multi-row child '
                      '(${multiRowChild.size.height.toStringAsFixed(1)}dp)',
                  bounds: ro.localToGlobal(Offset.zero) & ro.size,
                  widgetChain: _summarizeAncestors(element),
                ),
              );
              break;
            }
          }
        }
      }
    }

    element.visitChildren(visit);
  }

  final root = tester.binding.rootElement;
  if (root != null) {
    visit(root);
  }

  // 3. 检测同一顶栏内并排重复的「更多操作」菜单按钮（DUPLICATE_OVERFLOW_MENU）。
  for (var i = 0; i < overflowTriggers.length; i++) {
    for (var j = i + 1; j < overflowTriggers.length; j++) {
      final a = overflowTriggers[i];
      final b = overflowTriggers[j];
      final dy = (a.rect.center.dy - b.rect.center.dy).abs();
      final dx = math.max(
        0.0,
        math.max(a.rect.left - b.rect.right, b.rect.left - a.rect.right),
      );
      if (dy <= 56 && dx <= 120) {
        violations.add(
          ToolbarLayoutViolation(
            reason: 'DUPLICATE_OVERFLOW_MENU',
            detail:
                'Two adjacent overflow triggers ("${a.label}" & "${b.label}") '
                'within dx=${dx.toStringAsFixed(1)}dp, dy=${dy.toStringAsFixed(1)}dp',
            bounds: a.rect.expandToInclude(b.rect),
            widgetChain: a.chain,
          ),
        );
      }
    }
  }

  return violations;
}

/// 断言当前渲染树中不存在工具栏不必要拆行、跨行垂直错位或重复「更多操作」按钮。
void expectNoToolbarLayoutIssues(
  WidgetTester tester, {
  Set<String> allowKeys = const {},
  double minMergeGap = 8.0,
  String? contextLabel,
}) {
  final violations = auditToolbarLayout(
    tester,
    allowKeys: allowKeys,
    minMergeGap: minMergeGap,
  );
  expect(
    violations,
    isEmpty,
    reason:
        '${contextLabel != null ? '[$contextLabel] ' : ''}'
        '检测到工具栏换行不一致或空间浪费：\n${violations.join('\n')}',
  );
}

/// 组合布局健康门禁：同时校验窄列挤压面条字与工具栏换行/空间浪费问题。
void expectHealthyLayout(
  WidgetTester tester, {
  Set<String> allowKeys = const {},
  double minMergeGap = 8.0,
  String? contextLabel,
}) {
  expectNoSquishedText(
    tester,
    allowKeys: allowKeys,
    contextLabel: contextLabel,
  );
  expectNoToolbarLayoutIssues(
    tester,
    allowKeys: allowKeys,
    minMergeGap: minMergeGap,
    contextLabel: contextLabel,
  );
}

double _measureOccupiedWidth(RenderBox root) {
  double minLeft = double.infinity;
  double maxRight = double.negativeInfinity;

  void walk(RenderObject node) {
    if (node is RenderBox && node.hasSize && node.size.width > 0) {
      final isLeafVisual =
          node is RenderParagraph ||
          node is RenderDecoratedBox ||
          node is RenderImage ||
          node is RenderCustomPaint ||
          node is RenderPhysicalModel ||
          node is RenderPhysicalShape;
      if (isLeafVisual && node.size.width < root.size.width - 2.0) {
        final origin = node.localToGlobal(Offset.zero);
        minLeft = math.min(minLeft, origin.dx);
        maxRight = math.max(maxRight, origin.dx + node.size.width);
      }
    }
    node.visitChildren(walk);
  }

  walk(root);
  if (!minLeft.isFinite || !maxRight.isFinite || maxRight <= minLeft) {
    return root.size.width;
  }
  return (maxRight - minLeft).clamp(0.0, root.size.width);
}

bool _containsHorizontalControlRow(RenderObject node) {
  var found = false;
  void walk(RenderObject cur) {
    if (found) return;
    if (cur is RenderFlex &&
        cur.direction == Axis.horizontal &&
        cur.childCount >= 2 &&
        cur.hasSize &&
        cur.size.height <= 60) {
      found = true;
      return;
    }
    cur.visitChildren(walk);
  }

  walk(node);
  return found;
}

bool _containsMultiRowStack(RenderObject node) {
  var found = false;
  void walk(RenderObject cur) {
    if (found) return;
    if (cur is RenderFlex && cur.direction == Axis.vertical && cur.childCount >= 2) {
      var visibleRows = 0;
      RenderBox? child = cur.firstChild;
      while (child != null) {
        if (child.hasSize && child.size.height >= 24) visibleRows++;
        child = cur.childAfter(child);
      }
      if (visibleRows >= 2) {
        found = true;
        return;
      }
    }
    if (cur is RenderWrap && cur.childCount >= 2) {
      double? firstY;
      RenderBox? child = cur.firstChild;
      while (child != null) {
        if (child.hasSize && child.size.height >= 20) {
          final y = child.localToGlobal(Offset.zero).dy;
          if (firstY == null) {
            firstY = y;
          } else if ((y - firstY).abs() >= 20) {
            found = true;
            return;
          }
        }
        child = cur.childAfter(child);
      }
    }
    cur.visitChildren(walk);
  }

  walk(node);
  return found;
}
