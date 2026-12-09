import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'expressive_layout_blueprint.dart';

/// 向下暴露当前 `ExpressiveScreenLayout` 的求解结果，子页面无需重复嵌套 `LayoutBuilder`。
class ExpressivePaneScope extends InheritedWidget {
  const ExpressivePaneScope({
    super.key,
    required this.layout,
    required super.child,
  });

  final ExpressiveResolvedLayout layout;

  static ExpressiveResolvedLayout? maybeOf(BuildContext context) =>
      context.dependOnInheritedWidgetOfExactType<ExpressivePaneScope>()?.layout;

  static ExpressiveResolvedLayout of(BuildContext context) {
    final resolved = maybeOf(context);
    assert(resolved != null, 'ExpressivePaneScope not found in widget tree.');
    return resolved!;
  }

  @override
  bool updateShouldNotify(covariant ExpressivePaneScope oldWidget) =>
      oldWidget.layout.formFactor != layout.formFactor ||
      oldWidget.layout.showDualPane != layout.showDualPane ||
      oldWidget.layout.outerGutter != layout.outerGutter ||
      oldWidget.layout.showNavigationRail != layout.showNavigationRail ||
      oldWidget.layout.showFloatingBottomBar != layout.showFloatingBottomBar;
}

extension ExpressiveLayoutContextX on BuildContext {
  ExpressiveResolvedLayout? get maybeExpressiveLayout =>
      ExpressivePaneScope.maybeOf(this);

  ExpressiveResolvedLayout get expressiveLayout =>
      ExpressivePaneScope.of(this);
}

/// Venire 通用 Material 3 Expressive 屏幕布局骨架（Rossi 与 Ptilo 共用）：
/// - 统一 6 大声明式槽位：`navigationRail`、`topBar`、`body`、`supportingPane`、`floatingBottomBar`、`floatingActionButton`；
/// - 内置 5 档形态断点（Phone / Medium / Foldable 铰链感知 / Expanded / Desktop）与 `ExpressiveLayoutRhythm` 节奏令牌；
/// - 依靠 tonal 容器色与 `VenireDesignTokens.islandRadius` 建立无边框层次，兼容 `m3e_collection` 与 `m3_expressive`。
class ExpressiveScreenLayout extends StatelessWidget {
  const ExpressiveScreenLayout({
    super.key,
    required this.body,
    this.topBar,
    this.navigationRail,
    this.supportingPane,
    this.floatingBottomBar,
    this.floatingActionButton,
    this.rhythm = ExpressiveLayoutRhythm.standard,
    this.paneSplitMode = ExpressivePaneSplitMode.hingeAware,
    this.primaryPaneFlex = 62,
    this.secondaryPaneFlex = 38,
    this.secondaryPaneWidth,
    this.dualPaneBreakpoint = 840,
    this.wrapPanesInSurface = true,
    this.alwaysShowFloatingBottomBar = false,
    this.backgroundColor,
    this.paneBackgroundColor,
  });

  /// 主内容区（例如 Rossi 漫画库/阅读画布、Ptilo 推荐瀑布流/发现书架）。
  final Widget body;

  /// 顶部栏槽位（搜索条、筛选条或标题栏）。
  final Widget? topBar;

  /// 左侧导航轨 / 悬浮岛槽位（宽屏与平板自动挂载，手机窄屏自动隐藏）。
  final Widget? navigationRail;

  /// 辅助分栏槽位（例如 Rossi 侧边工作台/阅读器检查器、Ptilo 便当详情/画师气泡面板）。
  final Widget? supportingPane;

  /// 底部悬浮胶囊栏槽位（可放 `ToolbarM3E` 或自定义悬浮导航胶囊）。
  final Widget? floatingBottomBar;

  /// 主操作 FAB / SplitActionButton 槽位。
  final Widget? floatingActionButton;

  /// 外边距与间距节奏预设（`standard` / `dense` / `editorial`）。
  final ExpressiveLayoutRhythm rhythm;

  /// 单栏 / 双栏 / 折叠屏铰链感知分屏策略。
  final ExpressivePaneSplitMode paneSplitMode;

  /// 双栏且未指定 `secondaryPaneWidth` 时的主栏弹性占比。
  final int primaryPaneFlex;

  /// 双栏且未指定 `secondaryPaneWidth` 时的副栏弹性占比。
  final int secondaryPaneFlex;

  /// 可选固定副栏宽度（例如 360dp / 400dp 的检查器面板）；为 null 时按 flex 分配。
  final double? secondaryPaneWidth;

  /// 触发双栏并排展示的宽度阈值（默认 840dp）。
  final double dualPaneBreakpoint;

  /// 是否用 M3E `surfaceContainerLow` + `islandRadius` 包裹主副内容面板。
  final bool wrapPanesInSurface;

  /// 设为 true 时，桌面/平板端也保留底部悬浮栏（例如阅读器/画师气泡悬浮工具条）。
  final bool alwaysShowFloatingBottomBar;

  final Color? backgroundColor;
  final Color? paneBackgroundColor;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final tokens = context.venireTokens;
    final mediaSize = MediaQuery.sizeOf(context);
    final displayFeatures = MediaQuery.displayFeaturesOf(context);

    return LayoutBuilder(
      builder: (context, constraints) {
        final viewport = Size(
          constraints.maxWidth.isFinite
              ? constraints.maxWidth
              : mediaSize.width,
          constraints.maxHeight.isFinite
              ? constraints.maxHeight
              : mediaSize.height,
        );

        final resolved = resolveExpressiveLayoutMetrics(
          viewportSize: viewport,
          displayFeatures: displayFeatures,
          rhythm: rhythm,
          paneSplitMode: paneSplitMode,
          hasNavigationRail: navigationRail != null,
          hasFloatingBottomBar: floatingBottomBar != null,
          hasSupportingPane: supportingPane != null,
          dualPaneBreakpoint: dualPaneBreakpoint,
          fixedSecondaryPaneWidth: secondaryPaneWidth,
        );

        final showFloatingBar =
            floatingBottomBar != null &&
            (alwaysShowFloatingBottomBar || resolved.showFloatingBottomBar);

        Widget wrapPane(Widget child) {
          if (!wrapPanesInSurface) return child;
          return Material(
            color: paneBackgroundColor ?? scheme.surfaceContainerLow,
            borderRadius: tokens.islandRadius,
            clipBehavior: Clip.antiAlias,
            child: child,
          );
        }

        Widget buildPaneArea() {
          if (!resolved.showDualPane || supportingPane == null) {
            Widget primary = wrapPane(body);
            if (rhythm.maxContentWidth != null) {
              primary = Align(
                alignment: Alignment.topCenter,
                child: ConstrainedBox(
                  constraints: BoxConstraints(maxWidth: rhythm.maxContentWidth!),
                  child: primary,
                ),
              );
            }
            return primary;
          }

          final primaryPane = wrapPane(body);
          final secondary = wrapPane(supportingPane!);

          if (resolved.hasVerticalHinge &&
              resolved.primaryPaneWidth != null &&
              resolved.secondaryPaneWidth != null) {
            return Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                SizedBox(width: resolved.primaryPaneWidth, child: primaryPane),
                SizedBox(width: resolved.paneGap),
                Expanded(child: secondary),
              ],
            );
          }

          if (resolved.secondaryPaneWidth != null) {
            return Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Expanded(child: primaryPane),
                SizedBox(width: resolved.paneGap),
                SizedBox(width: resolved.secondaryPaneWidth, child: secondary),
              ],
            );
          }

          return Row(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Expanded(flex: primaryPaneFlex, child: primaryPane),
              SizedBox(width: resolved.paneGap),
              Expanded(flex: secondaryPaneFlex, child: secondary),
            ],
          );
        }

        final mainColumn = Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (topBar != null) ...[
              topBar!,
              SizedBox(height: resolved.componentGap),
            ],
            Expanded(child: buildPaneArea()),
          ],
        );

        final contentShell = Padding(
          padding: EdgeInsets.all(resolved.outerGutter),
          child: resolved.showNavigationRail && navigationRail != null
              ? Row(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    navigationRail!,
                    SizedBox(width: resolved.paneGap),
                    Expanded(child: mainColumn),
                  ],
                )
              : mainColumn,
        );

        return ExpressivePaneScope(
          layout: resolved,
          child: Material(
            color: backgroundColor ?? scheme.surface,
            child: SafeArea(
              child: Stack(
                fit: StackFit.expand,
                children: [
                  contentShell,
                  if (showFloatingBar)
                    Positioned(
                      left: resolved.outerGutter,
                      right: resolved.outerGutter,
                      bottom: resolved.outerGutter,
                      child: Align(
                        alignment: Alignment.bottomCenter,
                        child: floatingBottomBar!,
                      ),
                    ),
                  if (floatingActionButton != null)
                    Positioned(
                      right: resolved.outerGutter,
                      bottom: showFloatingBar
                          ? resolved.outerGutter + 72
                          : resolved.outerGutter,
                      child: floatingActionButton!,
                    ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }
}

/// 通用 M3E 分区卡片容器：统一 Rossi 工作台面板与 Ptilo 发现书架的标题区与圆角层次。
class ExpressiveSectionContainer extends StatelessWidget {
  const ExpressiveSectionContainer({
    super.key,
    required this.title,
    required this.child,
    this.subtitle,
    this.icon,
    this.trailing,
    this.onHeaderTap,
    this.padding,
    this.backgroundColor,
  });

  final String title;
  final String? subtitle;
  final IconData? icon;
  final Widget? trailing;
  final VoidCallback? onHeaderTap;
  final EdgeInsetsGeometry? padding;
  final Color? backgroundColor;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final tokens = context.venireTokens;
    final layout = context.maybeExpressiveLayout;
    final gap = layout?.componentGap ?? 10;

    return Material(
      color: backgroundColor ?? scheme.surfaceContainerLow,
      borderRadius: tokens.islandRadius,
      clipBehavior: Clip.antiAlias,
      child: Padding(
        padding: padding ?? const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          children: [
            InkWell(
              onTap: onHeaderTap,
              borderRadius: BorderRadius.circular(12),
              child: Row(
                children: [
                  if (icon != null) ...[
                    Container(
                      width: 28,
                      height: 28,
                      decoration: BoxDecoration(
                        color: scheme.secondaryContainer,
                        borderRadius: BorderRadius.circular(10),
                      ),
                      alignment: Alignment.center,
                      child: Icon(
                        icon,
                        size: 16,
                        color: scheme.onSecondaryContainer,
                      ),
                    ),
                    const SizedBox(width: 10),
                  ],
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          title,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: Theme.of(context).textTheme.titleSmall
                              ?.copyWith(fontWeight: FontWeight.w700),
                        ),
                        if (subtitle != null && subtitle!.isNotEmpty)
                          Text(
                            subtitle!,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: Theme.of(context).textTheme.labelSmall
                                ?.copyWith(color: scheme.onSurfaceVariant),
                          ),
                      ],
                    ),
                  ),
                  if (trailing != null)
                    trailing!
                  else if (onHeaderTap != null)
                    Icon(
                      Icons.chevron_right_rounded,
                      size: 18,
                      color: scheme.onSurfaceVariant,
                    ),
                ],
              ),
            ),
            SizedBox(height: gap + 2),
            child,
          ],
        ),
      ),
    );
  }
}
