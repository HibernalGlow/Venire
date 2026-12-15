import 'package:flutter/material.dart';

import '../venire_ui_strings.dart';
import 'calm_button.dart';
import 'calm_dialog.dart';
import 'calm_selection.dart';
import 'theme/calm_theme.dart';

/// 封装好的滚动多选列表弹窗（支持全选/清空、实时已选数量）。
Future<Set<T>?> showCalmMultiChoiceDialog<T>(
  BuildContext context, {
  required String title,
  String? subtitle,
  required List<({T value, String label, String? subtitle})> options,
  Set<T> initialSelected = const {},
  String? confirmLabel,
}) {
  final selected = Set<T>.from(initialSelected);
  return showCalmDialog<Set<T>>(
    context,
    title: title,
    subtitle: subtitle,
    bodyBuilder: (ctx) => StatefulBuilder(
      builder: (ctx, setState) {
        final m = ctx.calmMetrics;
        final s = VenireUiStringsScope.of(ctx);
        final allSelected =
            options.isNotEmpty && selected.length == options.length;
        return Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  VenireUiStrings.format(s.selectedRatio, {
                    'selected': selected.length,
                    'total': options.length,
                  }),
                  style: TextStyle(
                    fontSize: m.label,
                    color: ctx.calm.text3,
                    fontFeatures: const [FontFeature.tabularFigures()],
                  ),
                ),
                CalmButton(
                  label: allSelected ? s.deselectAll : s.selectAll,
                  size: CalmButtonSize.xs,
                  variant: CalmButtonVariant.ghost,
                  onPressed: () {
                    setState(() {
                      if (allSelected) {
                        selected.clear();
                      } else {
                        selected.addAll(options.map((e) => e.value));
                      }
                    });
                  },
                ),
              ],
            ),
            const SizedBox(height: 6),
            ConstrainedBox(
              constraints: const BoxConstraints(maxHeight: 280),
              child: ListView.separated(
                shrinkWrap: true,
                itemCount: options.length,
                separatorBuilder: (_, _) => const SizedBox(height: 2),
                itemBuilder: (_, idx) {
                  final opt = options[idx];
                  final checked = selected.contains(opt.value);
                  return CalmCheckboxTile(
                    label: opt.label,
                    subtitle: opt.subtitle,
                    value: checked,
                    onChanged: (v) {
                      setState(() {
                        if (v) {
                          selected.add(opt.value);
                        } else {
                          selected.remove(opt.value);
                        }
                      });
                    },
                  );
                },
              ),
            ),
          ],
        );
      },
    ),
    actionsBuilder: (ctx) {
      final s = VenireUiStringsScope.of(ctx);
      return [
        CalmButton(
          label: s.cancel,
          variant: CalmButtonVariant.ghost,
          onPressed: () => Navigator.of(ctx).pop(),
        ),
        CalmButton(
          label: confirmLabel ?? s.confirm,
          variant: CalmButtonVariant.primary,
          onPressed: () => Navigator.of(ctx).pop(selected),
        ),
      ];
    },
  );
}


/// 通用多选弹窗条目（统一替代 Rossi `MultiChoiceDialogOption`）。
class VenireMultiChoiceOption {
  const VenireMultiChoiceOption({required this.label, required this.value});

  final String label;
  final String value;
}

/// 通用滚动多选列表弹窗（统一委托给 [showCalmMultiChoiceDialog]）。
Future<Set<String>?> showVenireMultiChoiceDialog(
  BuildContext context, {
  required String title,
  required List<VenireMultiChoiceOption> options,
  Iterable<String> initialSelected = const <String>[],
  String? cancelText,
  String? confirmText,
  bool useFilledConfirmButton = false,
  double width = 520,
  double height = 420,
}) {
  return showCalmMultiChoiceDialog<String>(
    context,
    title: title,
    options: [
      for (final o in options) (value: o.value, label: o.label, subtitle: null),
    ],
    initialSelected: Set<String>.from(initialSelected),
    confirmLabel: confirmText,
  );
}
