/// Venire 通用上下文菜单（Flutter 适配层）：右键 / 长按 / Shift+F10 / 读屏动作触发，
/// 按 [resolveVenireContextMenu] 的计划渲染「顶部图标条 / 顶部行 / 列表 / 更多 / 底部行 / 底部图标条」。
/// 浮层复用 [showVenireAnchoredMenu]（prism `AnchoredPopupRoute`，含 avoid 避让卡片）。
library;

import 'dart:async';

import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:flutter/semantics.dart' show CustomSemanticsAction;
import 'package:flutter/services.dart';
import 'package:prism_ui/popup.dart' as prism_popup;

import '../venire_more_menu.dart';
import 'venire_context_menu_model.dart';

export 'venire_context_menu_model.dart';

/// 一项长什么样（打开那一刻现算）。
class VenireContextMenuEntryView {
  const VenireContextMenuEntryView({
    required this.label,
    this.icon,
    this.subtitle,
    this.checked,
    this.onPressed,
  });

  final String label;
  final IconData? icon;
  final String? subtitle;
  final bool? checked;
  final VoidCallback? onPressed;
}

typedef VenireContextMenuViewOf =
    VenireContextMenuEntryView Function(VenireContextMenuEntry entry);

/// 偏好来源：宿主（Ptilo 设置 / Rossi 全局设置）注入，读不到就按出厂画。
class VenireContextMenuPreferences extends InheritedWidget {
  const VenireContextMenuPreferences({
    super.key,
    required this.layoutOf,
    this.onCustomize,
    this.customizeLabel,
    required super.child,
  });

  final VenireContextMenuLayout? Function(String scope) layoutOf;

  /// 非空时菜单底部追加「自定义此菜单…」。
  final void Function(BuildContext context, VenireContextMenuDefinition def)?
  onCustomize;
  final String? customizeLabel;

  static VenireContextMenuPreferences? maybeOf(BuildContext context) =>
      context.dependOnInheritedWidgetOfExactType<VenireContextMenuPreferences>();

  @override
  bool updateShouldNotify(VenireContextMenuPreferences old) =>
      layoutOf != old.layoutOf || onCustomize != old.onCustomize;
}

/// 把计划翻译成菜单项清单（纯组装，可单测）。
List<VenireMoreMenuItem> buildVenireContextMenuItems(
  VenireContextMenuPlan plan,
  VenireContextMenuViewOf viewOf, {
  String moreLabel = 'More',
  VoidCallback? onMore,
}) {
  final items = <VenireMoreMenuItem>[];
  var sectionStart = true;
  void section(List<VenireContextMenuPlannedEntry> entries) {
    int? lastGroup;
    for (final p in entries) {
      final v = viewOf(p.entry);
      items.add(
        VenireMoreMenuItem(
          key: ValueKey('venire_ctx_${p.entry.id}'),
          label: v.label,
          icon: v.icon,
          subtitle: v.subtitle,
          checked: v.checked,
          danger: p.entry.danger,
          dividerBefore:
              items.isNotEmpty &&
              (sectionStart || (lastGroup != null && lastGroup != p.entry.group)),
          onPressed: p.entry.enabled ? v.onPressed : null,
        ),
      );
      lastGroup = p.entry.group;
      sectionStart = false;
    }
    sectionStart = true;
  }

  section(plan.topRows);
  section(plan.list);
  if (plan.collapsed.isNotEmpty && onMore != null) {
    items.add(
      VenireMoreMenuItem(
        key: const ValueKey('venire_ctx_more'),
        label: moreLabel,
        icon: Icons.more_horiz_rounded,
        dividerBefore: items.isNotEmpty,
        onPressed: onMore,
      ),
    );
  }
  section(plan.bottomRows);
  return items;
}

/// 在全局坐标 [globalPosition] 处弹出；[avoidRect]（全局）为被点卡片外框。
Future<void> showVenireContextMenu({
  required BuildContext context,
  required Offset globalPosition,
  required VenireContextMenuDefinition definition,
  required VenireContextMenuViewOf viewOf,
  Rect? avoidRect,
  String moreLabel = 'More',
}) async {
  final prefs = VenireContextMenuPreferences.maybeOf(context);
  final plan = resolveVenireContextMenu(
    definition,
    prefs?.layoutOf(definition.scope),
  );
  final navBox =
      Navigator.maybeOf(context)?.context.findRenderObject() as RenderBox?;
  Rect toLocal(Rect r) => navBox == null
      ? r
      : Rect.fromPoints(
          navBox.globalToLocal(r.topLeft),
          navBox.globalToLocal(r.bottomRight),
        );
  final anchor = toLocal(globalPosition & const Size(1, 1));
  final avoid = avoidRect == null ? null : toLocal(avoidRect);

  Widget? strip(List<VenireContextMenuPlannedEntry> entries, {required bool top}) {
    if (entries.isEmpty) return null;
    return _VenireContextMenuIconStrip(
      dividerAbove: !top,
      cells: [for (final p in entries) (p.entry, viewOf(p.entry))],
    );
  }

  final items = buildVenireContextMenuItems(
    plan,
    viewOf,
    moreLabel: moreLabel,
    onMore: () => unawaited(
      showVenireAnchoredMenu(
        context: context,
        anchorOf: () => anchor,
        avoid: avoid,
        placement: prism_popup.PopupPlacement.belowPoint,
        items: buildVenireContextMenuItems(
          VenireContextMenuPlan(list: plan.collapsed),
          viewOf,
        ),
      ),
    ),
  );
  if (prefs?.onCustomize != null) {
    items.add(
      VenireMoreMenuItem(
        key: const ValueKey('venire_ctx_customize'),
        label: prefs!.customizeLabel ?? 'Customize this menu…',
        icon: Icons.tune_rounded,
        dividerBefore: items.isNotEmpty,
        onPressed: () => prefs.onCustomize!(context, definition),
      ),
    );
  }
  await showVenireAnchoredMenu(
    context: context,
    anchorOf: () => anchor,
    avoid: avoid,
    placement: prism_popup.PopupPlacement.belowPoint,
    header: strip(plan.topStrip, top: true),
    footer: strip(plan.bottomStrip, top: false),
    items: items,
  );
}

class _VenireContextMenuIconStrip extends StatelessWidget {
  const _VenireContextMenuIconStrip({
    required this.cells,
    required this.dividerAbove,
  });

  final List<(VenireContextMenuEntry, VenireContextMenuEntryView)> cells;
  final bool dividerAbove;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    const divider = Divider(height: 17, thickness: 1);
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (dividerAbove) divider,
        Wrap(
          spacing: 2,
          children: [
            for (final (entry, view) in cells)
              IconButton(
                key: ValueKey('venire_ctx_strip_${entry.id}'),
                tooltip: view.label,
                iconSize: 18,
                visualDensity: VisualDensity.compact,
                color: entry.danger ? scheme.error : scheme.onSurface,
                icon: Icon(view.icon ?? Icons.circle_outlined),
                onPressed: entry.enabled && view.onPressed != null
                    ? () {
                        HapticFeedback.selectionClick();
                        Navigator.of(context).pop();
                        view.onPressed!();
                      }
                    : null,
              ),
          ],
        ),
        if (!dividerAbove) divider,
      ],
    );
  }
}

/// 手势宿主：右键、长按、Shift+F10、读屏动作，四个入口等价；
/// 全局防重入（最内层优先，嵌套区域不会双弹）。
class VenireContextMenuRegion extends StatefulWidget {
  const VenireContextMenuRegion({
    super.key,
    required this.definition,
    required this.viewOf,
    required this.child,
    this.enabled = true,
    this.enableLongPress = true,
    this.avoidSelf = true,
    this.semanticsLabel = 'Open context menu',
    this.moreLabel = 'More',
  });

  final VenireContextMenuDefinition Function() definition;
  final VenireContextMenuViewOf viewOf;
  final Widget child;
  final bool enabled;
  final bool enableLongPress;

  /// 以自身外框为避让矩形（CMP 卡片贴边策略）。
  final bool avoidSelf;
  final String semanticsLabel;
  final String moreLabel;

  @override
  State<VenireContextMenuRegion> createState() =>
      _VenireContextMenuRegionState();
}

bool _venireContextMenuOpening = false;

class _VenireContextMenuRegionState extends State<VenireContextMenuRegion> {
  Future<void> _open(Offset globalPosition) async {
    if (_venireContextMenuOpening) return;
    _venireContextMenuOpening = true;
    try {
      Rect? avoid;
      final box = context.findRenderObject() as RenderBox?;
      if (widget.avoidSelf && box != null && box.hasSize) {
        avoid = box.localToGlobal(Offset.zero) & box.size;
      }
      final future = showVenireContextMenu(
        context: context,
        globalPosition: globalPosition,
        definition: widget.definition(),
        viewOf: widget.viewOf,
        avoidRect: avoid,
        moreLabel: widget.moreLabel,
      );
      // 只闸住同一事件冒泡，不闸整个菜单生命周期。
      scheduleMicrotask(() => _venireContextMenuOpening = false);
      await future;
    } finally {
      _venireContextMenuOpening = false;
    }
  }

  void _openAtCenter() {
    final box = context.findRenderObject() as RenderBox?;
    if (box == null || !box.hasSize) return;
    _open(box.localToGlobal(box.size.center(Offset.zero)));
  }

  @override
  Widget build(BuildContext context) {
    if (!widget.enabled) return widget.child;
    return CallbackShortcuts(
      bindings: {
        const SingleActivator(LogicalKeyboardKey.f10, shift: true):
            _openAtCenter,
        const SingleActivator(LogicalKeyboardKey.contextMenu): _openAtCenter,
      },
      child: Semantics(
        customSemanticsActions: {
          CustomSemanticsAction(label: widget.semanticsLabel): _openAtCenter,
        },
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onSecondaryTapUp: (d) => _open(d.globalPosition),
          onLongPressStart: widget.enableLongPress
              ? (d) {
                  HapticFeedback.selectionClick();
                  _open(d.globalPosition);
                }
              : null,
          supportedDevices: PointerDeviceKind.values.toSet(),
          child: widget.child,
        ),
      ),
    );
  }
}
