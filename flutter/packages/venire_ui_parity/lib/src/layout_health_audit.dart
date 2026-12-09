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
