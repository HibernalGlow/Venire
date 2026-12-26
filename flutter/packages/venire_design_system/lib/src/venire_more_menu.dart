import 'package:flutter/material.dart';
import 'package:flutter/services.dart' show HapticFeedback;
import 'package:prism_ui/context.dart' as prism_ctx;
import 'package:prism_ui/divider.dart' as prism_divider;
import 'package:prism_ui/l10n.dart' as prism_l10n;
import 'package:prism_ui/popup.dart' as prism_popup;
import 'package:prism_ui/press_region.dart' as prism_press;
import 'package:prism_ui/shape.dart' as prism_shape;
import 'package:prism_ui/sheet_navigator.dart' as prism_nav;
import 'package:prism_ui/surface.dart' as prism_surface;
import 'package:prism_ui/text_style.dart';
import 'package:prism_ui/typography.dart' as prism_typo;

import 'desktop/venire_anchored_popover.dart';
import 'desktop/venire_desktop_feel.dart';
import 'venire_prism_bridge.dart';
import 'venire_prism_motion_wrappers.dart';

import 'package:venire_design_system/icons.dart';
export 'package:prism_ui/popup.dart' show PopupPlacement;

const _kCardInset = 8.0;
const _kItemRadius = prism_shape.AppCorner.md;
const _kItemIconSize = 20.0;
const _kCheckIconSize = 16.0;
const _kDetailGap = 8.0;
const _kDividerHeight = _kCardInset * 2 + 1;
const _kItemPadding = EdgeInsets.symmetric(horizontal: 12, vertical: 12);
const _kItemTrailingPadding = EdgeInsets.only(
  left: 12,
  top: 12,
  bottom: 12,
  right: 8,
);

/// 通用「更多菜单 / 上下文动作菜单」条目模型（供 Ptilo / Rossi 等所有子项目复用）。
@immutable
class VenireMoreMenuItem {
  const VenireMoreMenuItem({
    this.key,
    required this.label,
    this.icon,
    this.glyph,
    this.leading,
    this.subtitle,
    this.detail,
    this.onPressed,
    this.danger = false,
    this.checked,
    this.dividerBefore = false,
    this.sectionTitle,
    this.subItems = const [],
  });

  final Key? key;
  final String label;
  final IconData? icon;
  final Glyph? glyph;
  final Widget? leading;
  final String? subtitle;
  final String? detail;
  final VoidCallback? onPressed;
  final bool danger;
  final bool? checked;
  final bool dividerBefore;
  final String? sectionTitle;
  /// Nested choices rendered by the shared Prism menu on anchored item menus.
  final List<VenireMoreMenuItem> subItems;
}

/// 弹出锚定式弹簧「更多菜单」：
/// 底层直连 `vendor/FlClash/plugins/prism_ui` 的 [prism_popup.AnchoredPopupRoute]、
/// [prism_popup.PopupMenuCard]、[VenireElasticPress] 与 `venireMenuShadows`，
/// 1:1 复刻 FlClash 的同心超椭圆卡片、浮层阴影与弹簧交互。
Future<void> showVenireAnchoredMenu({
  required BuildContext context,
  required Rect? Function() anchorOf,
  required List<VenireMoreMenuItem> items,
  prism_popup.PopupPlacement placement =
      prism_popup.PopupPlacement.overAnchorEnd,
  double minWidth = 160,
  double maxWidth = 280,
  Rect? avoid,
  Widget? header,
  Widget? footer,
}) {
  final scheme = Theme.of(context).colorScheme;
  final barrierLabel =
      Localizations.of<prism_l10n.UiLocalizations>(
        context,
        prism_l10n.UiLocalizations,
      )?.close ??
      MaterialLocalizations.of(context).modalBarrierDismissLabel;

  return prism_nav
      .sheetNavigatorOf(context)
      .push<void>(
        _VenireAnchoredPopupRoute<void>(
          barrierLabel: barrierLabel,
          anchorOf: anchorOf,
          placement: placement,
          avoid: avoid,
          sourceColor: scheme.brightness == Brightness.dark
              ? scheme.surfaceContainerHigh
              : scheme.surfaceBright,
          builder: (popupContext) => VenirePrismThemeBridge(
            child:
                header == null &&
                    footer == null &&
                    items.any((item) => item.subItems.isNotEmpty)
                ? prism_popup.PopupMenu(
                    items: items.map(_prismMenuItem).toList(),
                  )
                : _VenireMoreMenuSurface(
                    items: items,
                    minWidth: minWidth,
                    maxWidth: maxWidth,
                    header: header,
                    footer: footer,
                  ),
          ),
        ),
      );
}

prism_popup.PopupMenuItem _prismMenuItem(VenireMoreMenuItem item) =>
    prism_popup.PopupMenuItem(
      label: item.label,
      detail: item.detail,
      subtitle: item.subtitle,
      glyph:
          item.glyph ??
          (item.icon == null ? null : VenireGlyphs.resolve(item.icon!)?.glyph),
      onPressed: item.onPressed,
      danger: item.danger,
      checked: item.checked,
      section: item.dividerBefore || item.sectionTitle != null
          ? prism_popup.PopupMenuSection(title: item.sectionTitle)
          : null,
      subItems: item.subItems.map(_prismMenuItem).toList(),
    );

/// 锚定在触发控件旁的通用轻量浮层（与 [showVenireAnchoredMenu] 共用 FlClash
/// `AnchoredPopupRoute` 弹簧展开与浮层色），内容由 [builder] 自定义，
/// 用于密度调节面板等需要滑条 / 开关的锚定面板。
Future<T?> showVenireAnchoredPopover<T>({
  required BuildContext context,
  required Rect? Function() anchorOf,
  required WidgetBuilder builder,
  prism_popup.PopupPlacement placement =
      prism_popup.PopupPlacement.overAnchorEnd,
}) {
  final scheme = Theme.of(context).colorScheme;
  final barrierLabel =
      Localizations.of<prism_l10n.UiLocalizations>(
        context,
        prism_l10n.UiLocalizations,
      )?.close ??
      MaterialLocalizations.of(context).modalBarrierDismissLabel;

  return prism_nav
      .sheetNavigatorOf(context)
      .push<T>(
        _VenireAnchoredPopupRoute<T>(
          barrierLabel: barrierLabel,
          anchorOf: anchorOf,
          placement: placement,
          sourceColor: scheme.brightness == Brightness.dark
              ? scheme.surfaceContainerHigh
              : scheme.surfaceBright,
          // 浮层底色与圆角阴影对齐 _VenireMoreMenuSurface（AnchoredPopupRoute 仅负责展开过渡）。
          builder: (popupContext) => VenirePrismThemeBridge(
            child: Builder(
              builder: (bridgedContext) {
                final prismScheme = bridgedContext.colorScheme;
                final fill = prism_surface.SurfaceLevel.floatingOf(
                  prismScheme,
                ).colorOf(prismScheme);
                final shadows = venireMenuShadows(prismScheme);
                final cardRadius = BorderRadius.circular(
                  _kItemRadius + _kCardInset,
                );
                return DecoratedBox(
                  decoration: ShapeDecoration(
                    color: fill,
                    shape: RoundedSuperellipseBorder(borderRadius: cardRadius),
                    shadows: shadows,
                  ),
                  child: ClipRSuperellipse(
                    borderRadius: cardRadius,
                    child: Material(
                      type: MaterialType.transparency,
                      child: Builder(builder: builder),
                    ),
                  ),
                );
              },
            ),
          ),
        ),
      );
}

class _VenireAnchoredPopupRoute<T> extends prism_popup.AnchoredPopupRoute<T> {
  _VenireAnchoredPopupRoute({
    required super.builder,
    required super.anchorOf,
    required super.barrierLabel,
    super.placement,
    super.sourceColor,
    super.avoid,
  });

  @override
  Widget buildTransitions(
    BuildContext context,
    Animation<double> animation,
    Animation<double> secondaryAnimation,
    Widget child,
  ) {
    return VenirePrismThemeBridge(
      child: Builder(
        builder: (bridgedContext) => super.buildTransitions(
          bridgedContext,
          animation,
          secondaryAnimation,
          child,
        ),
      ),
    );
  }
}

/// 跨项目通用「更多菜单」按钮（1:1 直连 FlClash `prism_ui` 的 [prism_popup.PopupAnchor] +
/// [prism_popup.PopupMenuCard] + [VenireElasticPress]）：
/// - 点击按钮时实时截取按钮快照，菜单以 FlClash 液滴弹簧形变从按钮内生长展开，
///   收回时平滑融回按钮本身；
/// - 卡片采用 FlClash 同心超椭圆（外 20dp / 内 12dp）、无边框浮层色与 `menuShadows`。
class VenireMoreMenuButton extends StatelessWidget {
  const VenireMoreMenuButton({
    super.key,
    required this.itemsBuilder,
    this.tooltip,
    this.icon = Icons.more_vert_rounded,
    this.iconSize = 20,
    this.size = 38,
    this.placement = prism_popup.PopupPlacement.overAnchorEnd,
    this.minWidth = 160,
    this.maxWidth = 280,
    this.enabled = true,
    this.child,
  });

  final List<VenireMoreMenuItem> Function(BuildContext context) itemsBuilder;
  final String? tooltip;
  final IconData icon;
  final double iconSize;
  final double size;
  final prism_popup.PopupPlacement placement;
  final double minWidth;
  final double maxWidth;
  final bool enabled;
  final Widget? child;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final defaultFill = scheme.brightness == Brightness.dark
        ? scheme.surfaceContainerHigh
        : scheme.surfaceContainer;

    if (VenireDesktopFeelScope.isBottomSheetDisallowed(context)) {
      final desktopTrigger = Builder(
        builder: (triggerContext) {
          final trigger =
              child ??
              SizedBox(
                width: size,
                height: size,
                child: Center(
                  child: VenireAutoGlyphIcon.fromIconData(
                    icon,
                    size: iconSize,
                    color: scheme.onSurfaceVariant,
                  ),
                ),
              );
          void openDesktopMenu() {
            if (!enabled) return;
            final box = triggerContext.findRenderObject() as RenderBox?;
            final overlay =
                Navigator.of(triggerContext).overlay?.context.findRenderObject()
                    as RenderBox?;
            final anchorRect = (box != null && box.hasSize)
                ? (box.localToGlobal(Offset.zero, ancestor: overlay) & box.size)
                : Rect.zero;
            showVenireDesktopCompactContextMenu(
              context: triggerContext,
              anchorRect: anchorRect,
              placement: VenirePopoverPlacement.belowEnd,
              items: itemsBuilder(triggerContext),
            );
          }

          final shape = RoundedSuperellipseBorder(
            borderRadius: BorderRadius.circular(14),
          );
          final inner = child == null
              ? DecoratedBox(
                  decoration: ShapeDecoration(color: defaultFill, shape: shape),
                  child: trigger,
                )
              : trigger;
          final interactive = VenireDesktopStateLayer(
            enabled: enabled,
            shape: shape,
            onTap: enabled ? openDesktopMenu : null,
            child: inner,
          );
          return enabled
              ? interactive
              : Opacity(opacity: 0.38, child: interactive);
        },
      );
      if (tooltip == null || tooltip!.isEmpty) return desktopTrigger;
      return Tooltip(message: tooltip!, child: desktopTrigger);
    }

    final anchor = VenirePrismThemeBridge(
      child: prism_popup.PopupAnchor(
        placement: placement,
        targetBuilder: (open) {
          final trigger =
              child ??
              SizedBox(
                width: size,
                height: size,
                child: Center(
                  child: VenireAutoGlyphIcon.fromIconData(icon, size: iconSize, color: scheme.onSurfaceVariant),
                ),
              );

          final pressable = prism_press.PressRegion(
            onTap: enabled ? open : null,
            fill: child == null ? defaultFill : null,
            shape: prism_shape.AppShape.all(14),
            overlay: prism_press.PressRegion.pressOverlay,
            child: trigger,
          );
          return VenireElasticPress(
            enabled: enabled,
            child: enabled
                ? pressable
                : Opacity(opacity: 0.38, child: pressable),
          );
        },
        popupBuilder: (popupContext) {
          final items = itemsBuilder(popupContext);
          return VenirePrismThemeBridge(
            child: _VenireMoreMenuSurface(
              items: items,
              minWidth: minWidth,
              maxWidth: maxWidth,
            ),
          );
        },
      ),
    );

    if (tooltip == null || tooltip!.isEmpty) {
      return anchor;
    }
    return Tooltip(message: tooltip!, child: anchor);
  }
}

class _VenireMoreMenuSurface extends StatelessWidget {
  const _VenireMoreMenuSurface({
    required this.items,
    required this.minWidth,
    required this.maxWidth,
    this.header,
    this.footer,
  });

  final List<VenireMoreMenuItem> items;
  final Widget? header;
  final Widget? footer;
  final double minWidth;
  final double maxWidth;

  @override
  Widget build(BuildContext context) {
    final prismScheme = context.colorScheme;
    final fill = prism_surface.SurfaceLevel.floatingOf(prismScheme)
        .colorOf(prismScheme);
    final shadows = venireMenuShadows(prismScheme);

    final cardRadius = BorderRadius.circular(_kItemRadius + _kCardInset);
    return VenireElasticPress(
      pullPastEdges: true,
      child: DecoratedBox(
        decoration: ShapeDecoration(
          color: fill,
          shape: RoundedSuperellipseBorder(borderRadius: cardRadius),
          shadows: shadows,
        ),
        child: ClipRSuperellipse(
          borderRadius: cardRadius,
          child: ConstrainedBox(
            constraints: BoxConstraints(
              minWidth: minWidth,
              maxWidth: maxWidth,
              maxHeight: 420,
            ),
            child: prism_surface.Surface.transparent(
              child: Padding(
                padding: const EdgeInsets.all(_kCardInset),
                child: SingleChildScrollView(
                  physics: const ClampingScrollPhysics(),
                  child: IntrinsicWidth(
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        if (header != null) header!,
                        for (var i = 0; i < items.length; i++) ...[
                          if (items[i].dividerBefore && i > 0)
                            const prism_divider.Divider(
                              height: _kDividerHeight,
                              thickness: 1,
                            ),
                          if (items[i].sectionTitle != null)
                            Padding(
                              padding: const EdgeInsets.fromLTRB(12, 8, 12, 2),
                              child: Semantics(
                                header: true,
                                child: Text(
                                  items[i].sectionTitle!,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: prism_typo.AppTextStyle.footnote
                                      .of(context)
                                      .copyWith(
                                        color: prismScheme.onSurfaceVariant,
                                      ),
                                ),
                              ),
                            ),
                          _VenireMoreMenuRow(item: items[i]),
                        ],
                        if (footer != null) footer!,
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _VenireMoreMenuRow extends StatelessWidget {
  const _VenireMoreMenuRow({required this.item});

  final VenireMoreMenuItem item;

  @override
  Widget build(BuildContext context) {
    final prismScheme = context.colorScheme;
    final enabled = item.onPressed != null;
    final baseColor = item.danger ? prismScheme.error : prismScheme.onSurface;
    final fg = enabled ? baseColor : baseColor.withValues(alpha: 0.30);
    final secondary = enabled
        ? prismScheme.onSurfaceVariant
        : prismScheme.onSurfaceVariant.withValues(alpha: 0.30);
    final labelStyle = prism_typo.AppTextStyle.subheadline.of(context);
    final showCheck = item.checked == true;

    return Semantics(
      button: true,
      enabled: enabled,
      checked: item.checked,
      child: prism_press.PressRegion(
        key: item.key,
        shape: prism_shape.AppShape.all(_kItemRadius),
        overlay: prism_press.PressRegion.pressOverlay,
        hoverColor: item.danger
            ? prismScheme.error.withValues(alpha: 0.10)
            : null,
        onTap: enabled
            ? () {
                HapticFeedback.selectionClick();
                Navigator.of(context).pop();
                item.onPressed?.call();
              }
            : null,
        child: Padding(
          padding: showCheck ? _kItemTrailingPadding : _kItemPadding,
          child: Row(
            children: [
              if (item.leading != null) ...[
                IconTheme.merge(
                  data: IconThemeData(size: _kItemIconSize, color: fg),
                  child: item.leading!,
                ),
                const SizedBox(width: 12),
              ] else if (item.glyph != null) ...[
                GlyphIcon(item.glyph!, size: _kItemIconSize, color: fg),
                const SizedBox(width: 12),
              ] else if (item.icon != null) ...[
                VenireAutoGlyphIcon.fromIconData(item.icon, size: _kItemIconSize, color: fg),
                const SizedBox(width: 12),
              ],
              Expanded(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Flexible(
                          child: Text(
                            item.label,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: labelStyle.copyWith(color: fg),
                          ),
                        ),
                        if (item.detail != null) ...[
                          const SizedBox(width: _kDetailGap),
                          Text(
                            item.detail!,
                            maxLines: 1,
                            style: labelStyle.toTabular.copyWith(
                              color: secondary,
                            ),
                          ),
                        ],
                      ],
                    ),
                    if (item.subtitle != null)
                      Text(
                        item.subtitle!,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: prism_typo.AppTextStyle.footnote
                            .of(context)
                            .copyWith(color: secondary),
                      ),
                  ],
                ),
              ),
              if (showCheck) ...[
                const SizedBox(width: 8),
                GlyphIcon(AppGlyphs.check, size: _kCheckIconSize, color: fg),
              ],
            ],
          ),
        ),
      ),
    );
  }
}
