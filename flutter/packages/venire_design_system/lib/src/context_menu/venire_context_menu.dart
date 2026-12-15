/// Venire 通用上下文菜单（Flutter 适配层）：右键 / 长按 / Shift+F10 / 读屏动作 / 锚定按钮触发，
/// 按 [resolveVenireContextMenu] 的计划渲染「顶部图标条 / 顶部固定行 / 常规列表 / 更多 / 底部固定行 / 底部图标条」。
/// 浮层复用 [showVenireAnchoredMenu]（prism `AnchoredPopupRoute`，含 avoid 避让卡片）。
library;

import 'dart:async';

import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:flutter/semantics.dart' show CustomSemanticsAction;
import 'package:flutter/services.dart';
import 'package:prism_ui/popup.dart' as prism_popup;
import 'package:prism_ui/press_region.dart' as prism_press;
import 'package:prism_ui/shape.dart' as prism_shape;

import '../venire_more_menu.dart';
import '../venire_prism_bridge.dart';
import '../venire_prism_motion_wrappers.dart';
import 'venire_context_menu_model.dart';

import 'package:venire_design_system/icons.dart';
export 'venire_context_menu_editor.dart';
export 'venire_context_menu_model.dart';

/// 一项长什么样（打开那一刻现算）。
class VenireContextMenuEntryView {
  const VenireContextMenuEntryView({
    this.key,
    required this.label,
    this.icon,
    this.subtitle,
    this.detail,
    this.checked,
    this.onPressed,
  });

  final Key? key;
  final String label;
  final IconData? icon;
  final String? subtitle;
  final String? detail;
  final bool? checked;
  final VoidCallback? onPressed;
}

typedef VenireContextMenuViewOf =
    VenireContextMenuEntryView Function(VenireContextMenuEntry entry);

/// 「自定义此菜单…」条目的稳定 id：会写进布局 order / overrides，改 id 等于丢用户偏好。
const String kVenireContextMenuCustomizeEntryId = 'venire_ctx.customize';

/// 出厂就是底部固定行（与旧行为一致），但可被用户改到顶部 / 常规 / 图标条。
const VenireContextMenuEntry _venireContextMenuCustomizeEntry =
    VenireContextMenuEntry(
      id: kVenireContextMenuCustomizeEntryId,
      // 独立分组：落在哪一段都与相邻项用分隔线隔开。
      group: 4,
      defaultPin: VenireContextMenuPin.bottom,
      capabilities: VenireContextMenuCapabilities(
        // 唯一的菜单自定义入口，不允许隐藏或折叠进子菜单。
        canHide: false,
        canCollapse: false,
      ),
    );

/// 把「自定义此菜单…」注入为普通常驻项：可置顶 / 置底 / 常规 / 进图标条 / 段内排序。
VenireContextMenuDefinition withVenireContextMenuCustomizeEntry(
  VenireContextMenuDefinition definition,
) => definition.entryById(kVenireContextMenuCustomizeEntryId) != null
    ? definition
    : VenireContextMenuDefinition(
        scope: definition.scope,
        supportsIconStrip: definition.supportsIconStrip,
        entries: [...definition.entries, _venireContextMenuCustomizeEntry],
      );

/// 给注入后的条目配图标与文案；其余条目仍走宿主原来的 [viewOf]。
VenireContextMenuViewOf withVenireContextMenuCustomizeView(
  VenireContextMenuViewOf viewOf, {
  required String label,
  required VoidCallback onPressed,
}) => (entry) => entry.id == kVenireContextMenuCustomizeEntryId
    ? VenireContextMenuEntryView(
        key: const ValueKey('venire_ctx_customize'),
        // 与详情页「自定义详情页与工具区」（dock / layoutTabs）区分开。
        icon: Icons.dashboard_customize_rounded,
        label: label,
        onPressed: onPressed,
      )
    : viewOf(entry);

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
  String? topSectionTitle,
  String? listSectionTitle,
  String? bottomSectionTitle,
}) {
  final items = <VenireMoreMenuItem>[];
  var sectionStart = true;
  final hasPinnedRows = plan.topRows.isNotEmpty || plan.bottomRows.isNotEmpty;

  void section(
    List<VenireContextMenuPlannedEntry> entries, {
    String? title,
  }) {
    int? lastGroup;
    for (var i = 0; i < entries.length; i++) {
      final p = entries[i];
      final v = viewOf(p.entry);
      items.add(
        VenireMoreMenuItem(
          key: v.key ?? ValueKey('venire_ctx_${p.entry.id}'),
          label: v.label,
          icon: v.icon,
          subtitle: v.subtitle,
          detail: v.detail,
          checked: v.checked,
          danger: p.entry.danger,
          sectionTitle: i == 0 ? title : null,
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

  section(plan.topRows, title: topSectionTitle);
  section(plan.list, title: hasPinnedRows ? listSectionTitle : null);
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
  section(plan.bottomRows, title: bottomSectionTitle);
  return items;
}

/// 在全局坐标 [globalPosition] 处弹出；[avoidRect]（全局）为被点卡片外框。
Future<void> showVenireContextMenu({
  required BuildContext context,
  required Offset globalPosition,
  required VenireContextMenuDefinition definition,
  required VenireContextMenuViewOf viewOf,
  VenireContextMenuLayout? layout,
  Rect? avoidRect,
  prism_popup.PopupPlacement placement = prism_popup.PopupPlacement.belowPoint,
  String moreLabel = 'More',
  String? topSectionTitle,
  String? listSectionTitle,
  String? bottomSectionTitle,
  VoidCallback? onCustomize,
  String? customizeLabel,
}) {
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
  return showVenireAnchoredContextMenu(
    context: context,
    anchorOf: () => anchor,
    avoid: avoid,
    placement: placement,
    definition: definition,
    viewOf: viewOf,
    layout: layout,
    moreLabel: moreLabel,
    topSectionTitle: topSectionTitle,
    listSectionTitle: listSectionTitle,
    bottomSectionTitle: bottomSectionTitle,
    onCustomize: onCustomize,
    customizeLabel: customizeLabel,
  );
}

/// 在指定锚点矩形弹出完整三段式上下文菜单（顶部图标条 / 顶部固定 / 常规 / 折叠更多 / 底部固定 / 底部图标条）。
Future<void> showVenireAnchoredContextMenu({
  required BuildContext context,
  required Rect? Function() anchorOf,
  required VenireContextMenuDefinition definition,
  required VenireContextMenuViewOf viewOf,
  VenireContextMenuLayout? layout,
  Rect? avoid,
  prism_popup.PopupPlacement placement =
      prism_popup.PopupPlacement.overAnchorEnd,
  double minWidth = 180,
  double maxWidth = 296,
  String moreLabel = 'More',
  String? topSectionTitle,
  String? listSectionTitle,
  String? bottomSectionTitle,
  VoidCallback? onCustomize,
  String? customizeLabel,
}) async {
  final prefs = VenireContextMenuPreferences.maybeOf(context);
  // 自定义入口与普通条目同源注入：可置顶 / 置底 / 常规 / 进图标条 / 段内排序。
  final hasCustomize = onCustomize != null || prefs?.onCustomize != null;
  final resolvedDefinition = hasCustomize
      ? withVenireContextMenuCustomizeEntry(definition)
      : definition;
  final effectiveCustomize =
      onCustomize ??
      (prefs?.onCustomize != null
          ? () => prefs!.onCustomize!(context, resolvedDefinition)
          : null);
  final resolvedViewOf = effectiveCustomize == null
      ? viewOf
      : withVenireContextMenuCustomizeView(
          viewOf,
          label:
              customizeLabel ??
              prefs?.customizeLabel ??
              'Customize this menu…',
          onPressed: effectiveCustomize,
        );
  final effectiveLayout = layout ?? prefs?.layoutOf(definition.scope);
  final plan = resolveVenireContextMenu(resolvedDefinition, effectiveLayout);

  Widget? strip(List<VenireContextMenuPlannedEntry> entries, {required bool top}) {
    if (entries.isEmpty) return null;
    return _VenireContextMenuIconStrip(
      dividerAbove: !top,
      cells: [for (final p in entries) (p.entry, resolvedViewOf(p.entry))],
    );
  }

  final items = buildVenireContextMenuItems(
    plan,
    resolvedViewOf,
    moreLabel: moreLabel,
    topSectionTitle: topSectionTitle,
    listSectionTitle: listSectionTitle,
    bottomSectionTitle: bottomSectionTitle,
    onMore: () => unawaited(
      showVenireAnchoredMenu(
        context: context,
        anchorOf: anchorOf,
        avoid: avoid,
        placement: placement,
        minWidth: minWidth,
        maxWidth: maxWidth,
        items: buildVenireContextMenuItems(
          VenireContextMenuPlan(list: plan.collapsed),
          resolvedViewOf,
        ),
      ),
    ),
  );
  await showVenireAnchoredMenu(
    context: context,
    anchorOf: anchorOf,
    avoid: avoid,
    placement: placement,
    minWidth: minWidth,
    maxWidth: maxWidth,
    header: strip(plan.topStrip, top: true),
    footer: strip(plan.bottomStrip, top: false),
    items: items,
  );
}

/// 锚定式「⋮ 更多」按钮，弹出与右键菜单完全同源的三段式上下文菜单
/// （顶部固定图标条/行 + 常规列表 + 底部固定行/图标条，支持自定义排序与持久化）。
class VenireContextMenuButton extends StatelessWidget {
  const VenireContextMenuButton({
    super.key,
    required this.definitionBuilder,
    required this.viewOfBuilder,
    this.layoutBuilder,
    this.onCustomize,
    this.customizeLabel,
    this.tooltip,
    this.icon = Icons.more_vert_rounded,
    this.iconSize = 20,
    this.size = 38,
    this.placement = prism_popup.PopupPlacement.overAnchorEnd,
    this.minWidth = 180,
    this.maxWidth = 296,
    this.moreLabel = '更多',
    this.topSectionTitle,
    this.listSectionTitle,
    this.bottomSectionTitle,
    this.enabled = true,
    this.child,
  });

  final VenireContextMenuDefinition Function(BuildContext context)
  definitionBuilder;
  final VenireContextMenuViewOf Function(BuildContext context) viewOfBuilder;
  final VenireContextMenuLayout? Function(BuildContext context)? layoutBuilder;
  final VoidCallback? onCustomize;
  final String? customizeLabel;
  final String? tooltip;
  final IconData icon;
  final double iconSize;
  final double size;
  final prism_popup.PopupPlacement placement;
  final double minWidth;
  final double maxWidth;
  final String moreLabel;
  final String? topSectionTitle;
  final String? listSectionTitle;
  final String? bottomSectionTitle;
  final bool enabled;
  final Widget? child;

  Rect? _anchorRect(BuildContext context) {
    final box = context.findRenderObject() as RenderBox?;
    if (box == null || !box.hasSize) return null;
    final navBox =
        Navigator.maybeOf(context)?.context.findRenderObject() as RenderBox?;
    final global = box.localToGlobal(Offset.zero) & box.size;
    if (navBox == null) return global;
    return Rect.fromPoints(
      navBox.globalToLocal(global.topLeft),
      navBox.globalToLocal(global.bottomRight),
    );
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final defaultFill = scheme.brightness == Brightness.dark
        ? scheme.surfaceContainerHigh
        : scheme.surfaceContainer;

    final trigger =
        child ??
        SizedBox(
          width: size,
          height: size,
          child: Center(
            child: VenireAutoGlyphIcon.fromIconData(icon, size: iconSize, color: scheme.onSurfaceVariant),
          ),
        );

    final button = Builder(
      builder: (btnCtx) {
        final pressable = prism_press.PressRegion(
          onTap: enabled
              ? () => unawaited(
                  showVenireAnchoredContextMenu(
                    context: btnCtx,
                    anchorOf: () => _anchorRect(btnCtx),
                    placement: placement,
                    minWidth: minWidth,
                    maxWidth: maxWidth,
                    definition: definitionBuilder(btnCtx),
                    viewOf: viewOfBuilder(btnCtx),
                    layout: layoutBuilder?.call(btnCtx),
                    moreLabel: moreLabel,
                    topSectionTitle: topSectionTitle,
                    listSectionTitle: listSectionTitle,
                    bottomSectionTitle: bottomSectionTitle,
                    onCustomize: onCustomize,
                    customizeLabel: customizeLabel,
                  ),
                )
              : null,
          fill: child == null ? defaultFill : null,
          shape: prism_shape.AppShape.all(14),
          overlay: prism_press.PressRegion.pressOverlay,
          child: trigger,
        );
        return VenirePrismThemeBridge(
          child: VenireElasticPress(
            enabled: enabled,
            child: enabled
                ? pressable
                : Opacity(opacity: 0.38, child: pressable),
          ),
        );
      },
    );

    if (tooltip == null || tooltip!.isEmpty) return button;
    return Tooltip(message: tooltip!, child: button);
  }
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
                key: view.key ?? ValueKey('venire_ctx_strip_${entry.id}'),
                tooltip: view.label,
                iconSize: 18,
                visualDensity: VisualDensity.compact,
                color: entry.danger
                    ? scheme.error
                    : (view.checked == true
                          ? scheme.primary
                          : scheme.onSurface),
                icon: VenireAutoGlyphIcon.fromIconData(view.icon ?? Icons.circle_outlined),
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


/// 回调式右键/长按菜单手势宿主（统一替代 Rossi `ContextMenuRegion`）。
class VenireGestureContextMenuRegion extends StatefulWidget {
  const VenireGestureContextMenuRegion({
    super.key,
    required this.child,
    required this.onOpen,
    this.enabled = true,
    this.enableLongPress = true,
    this.behavior = HitTestBehavior.deferToChild,
    this.robustSecondaryTap = false,
    this.hapticOnLongPress = false,
  });

  final Widget child;
  final void Function(BuildContext context, Offset globalPosition) onOpen;
  final bool enabled;
  final bool enableLongPress;
  final HitTestBehavior behavior;
  final bool robustSecondaryTap;
  final bool hapticOnLongPress;

  @override
  State<VenireGestureContextMenuRegion> createState() =>
      _VenireGestureContextMenuRegionState();
}

class _VenireGestureContextMenuRegionState
    extends State<VenireGestureContextMenuRegion> {
  Offset? _secondaryDownPosition;
  DateTime? _lastOpenedAt;

  void _open(Offset globalPosition) {
    final now = DateTime.now();
    if (_lastOpenedAt != null &&
        now.difference(_lastOpenedAt!) < const Duration(milliseconds: 120)) {
      return;
    }
    _lastOpenedAt = now;
    widget.onOpen(context, globalPosition);
  }

  void _openFromLongPress(Offset globalPosition) {
    if (widget.hapticOnLongPress) {
      HapticFeedback.selectionClick();
    }
    _open(globalPosition);
  }

  @override
  Widget build(BuildContext context) {
    if (!widget.enabled) return widget.child;
    final gestures = GestureDetector(
      behavior: widget.behavior,
      onSecondaryTapUp: (details) => _open(details.globalPosition),
      onLongPressStart: widget.enableLongPress
          ? (details) => _openFromLongPress(details.globalPosition)
          : null,
      child: widget.child,
    );
    if (!widget.robustSecondaryTap) return gestures;
    return Listener(
      behavior: HitTestBehavior.translucent,
      onPointerDown: (event) {
        if (event.buttons == kSecondaryMouseButton) {
          _secondaryDownPosition = event.position;
        } else {
          _secondaryDownPosition = null;
        }
      },
      onPointerUp: (event) {
        final down = _secondaryDownPosition;
        _secondaryDownPosition = null;
        if (down != null && (event.position - down).distance <= kTouchSlop) {
          _open(event.position);
        }
      },
      onPointerCancel: (_) => _secondaryDownPosition = null,
      child: GestureDetector(
        behavior: HitTestBehavior.translucent,
        onSecondaryTapUp: (details) => _open(details.globalPosition),
        onLongPressStart: widget.enableLongPress
            ? (details) => _openFromLongPress(details.globalPosition)
            : null,
        child: widget.child,
      ),
    );
  }
}
