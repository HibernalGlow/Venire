import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart' as material;
import 'package:flutter/widgets.dart';
import 'package:material_ui/material_ui.dart' as mui;
import 'package:prism_ui/l10n.dart' as prism_l10n;
import 'package:prism_ui/liquid_glass.dart' as prism_glass;
import 'package:prism_ui/theme_data.dart' as prism;

import 'venire_motion_tier.dart';

/// 将 Flutter Material [material.ColorScheme] 1:1 映射为 FlClash `prism_ui` 的
/// [prism.ColorScheme]，确保直接引用 `vendor/FlClash/plugins/prism_ui` 时，
/// 所有弹窗、抽屉、过渡与按压反馈完全继承 Venire 当前主题色板。
prism.ColorScheme toPrismColorScheme(material.ColorScheme colors) {
  return prism.ColorScheme(
    brightness: colors.brightness,
    primary: colors.primary,
    onPrimary: colors.onPrimary,
    primaryContainer: colors.primaryContainer,
    onPrimaryContainer: colors.onPrimaryContainer,
    primaryFixed: colors.primaryFixed,
    primaryFixedDim: colors.primaryFixedDim,
    onPrimaryFixed: colors.onPrimaryFixed,
    onPrimaryFixedVariant: colors.onPrimaryFixedVariant,
    secondary: colors.secondary,
    onSecondary: colors.onSecondary,
    secondaryContainer: colors.secondaryContainer,
    onSecondaryContainer: colors.onSecondaryContainer,
    secondaryFixed: colors.secondaryFixed,
    secondaryFixedDim: colors.secondaryFixedDim,
    onSecondaryFixed: colors.onSecondaryFixed,
    onSecondaryFixedVariant: colors.onSecondaryFixedVariant,
    tertiary: colors.tertiary,
    onTertiary: colors.onTertiary,
    tertiaryContainer: colors.tertiaryContainer,
    onTertiaryContainer: colors.onTertiaryContainer,
    tertiaryFixed: colors.tertiaryFixed,
    tertiaryFixedDim: colors.tertiaryFixedDim,
    onTertiaryFixed: colors.onTertiaryFixed,
    onTertiaryFixedVariant: colors.onTertiaryFixedVariant,
    error: colors.error,
    onError: colors.onError,
    errorContainer: colors.errorContainer,
    onErrorContainer: colors.onErrorContainer,
    surface: colors.surface,
    onSurface: colors.onSurface,
    surfaceDim: colors.surfaceDim,
    surfaceBright: colors.surfaceBright,
    surfaceContainerLowest: colors.surfaceContainerLowest,
    surfaceContainerLow: colors.surfaceContainerLow,
    surfaceContainer: colors.surfaceContainer,
    surfaceContainerHigh: colors.surfaceContainerHigh,
    surfaceContainerHighest: colors.surfaceContainerHighest,
    onSurfaceVariant: colors.onSurfaceVariant,
    outline: colors.outline,
    outlineVariant: colors.outlineVariant,
    shadow: colors.shadow,
    scrim: colors.scrim,
    inverseSurface: colors.inverseSurface,
    onInverseSurface: colors.onInverseSurface,
    inversePrimary: colors.inversePrimary,
    surfaceTint: colors.surfaceTint,
  );
}

/// FlClash `prism_ui` 组件所需的本地化委托（支持中/英自动切换），
/// 使 `AnchoredPopupRoute`、`SnapSheetRoute`、`ModalSideSheetRoute` 等
/// 无需宿主 App 手动配置即可开箱即用。
class VenirePrismUiLocalizations extends prism_l10n.UiLocalizations {
  VenirePrismUiLocalizations({required this.isChinese});

  final bool isChinese;

  @override
  String get back => isChinese ? '返回' : 'Back';

  @override
  String get cancel => isChinese ? '取消' : 'Cancel';

  @override
  String get clearSearch => isChinese ? '清除搜索' : 'Clear search';

  @override
  String get close => isChinese ? '关闭' : 'Close';

  @override
  String get copy => isChinese ? '复制' : 'Copy';

  @override
  String get cut => isChinese ? '剪切' : 'Cut';

  @override
  String get dialog => isChinese ? '对话框' : 'Dialog';

  @override
  String get hidePassword => isChinese ? '隐藏密码' : 'Hide password';

  @override
  String get more => isChinese ? '更多' : 'More';

  @override
  String get noSearchResults => isChinese ? '无搜索结果' : 'No search results';

  @override
  String get paste => isChinese ? '粘贴' : 'Paste';

  @override
  String get reset => isChinese ? '重置' : 'Reset';

  @override
  String get select => isChinese ? '选择' : 'Select';

  @override
  String get search => isChinese ? '搜索' : 'Search';

  @override
  String get selectAll => isChinese ? '全选' : 'Select all';

  @override
  String get showLess => isChinese ? '收起' : 'Show less';

  @override
  String get showMore => isChinese ? '展开更多' : 'Show more';

  @override
  String get showPassword => isChinese ? '显示密码' : 'Show password';

  @override
  String get sort => isChinese ? '排序' : 'Sort';

  @override
  String get submit => isChinese ? '提交' : 'Submit';
}

class VenirePrismUiLocalizationsDelegate
    extends LocalizationsDelegate<prism_l10n.UiLocalizations> {
  const VenirePrismUiLocalizationsDelegate();

  @override
  bool isSupported(Locale locale) => true;

  @override
  Future<prism_l10n.UiLocalizations> load(Locale locale) {
    final isChinese = locale.languageCode.toLowerCase().startsWith('zh');
    return SynchronousFuture<prism_l10n.UiLocalizations>(
      VenirePrismUiLocalizations(isChinese: isChinese),
    );
  }

  @override
  bool shouldReload(covariant VenirePrismUiLocalizationsDelegate old) => false;
}

/// Returns FlClash floating menu elevation shadows via the prism bridge so
/// downstream menu widgets never import `liquid_glass.dart` directly.
List<BoxShadow> venireMenuShadows(prism.ColorScheme scheme, [double depth = 1]) =>
    prism_glass.menuShadows(scheme, depth);

class _VenirePrismBridgeMarker extends InheritedWidget {
  const _VenirePrismBridgeMarker({required super.child});

  @override
  bool updateShouldNotify(covariant _VenirePrismBridgeMarker oldWidget) => false;
}

/// `material_ui` + `cupertino_ui` 完整本地化委托列表，供根 `MaterialApp` 与
/// [VenirePrismThemeBridge] 复用，避免 `ContextMenuController` 在根 `Overlay`
/// 弹出 `AdaptiveTextSelectionToolbar` 时因缺少 `cupertino_ui.CupertinoLocalizations` 崩溃。
const List<LocalizationsDelegate<dynamic>>
kVenireMaterialUiLocalizationsDelegates =
    mui.GlobalMaterialLocalizations.delegates;

/// 将 FlClash `vendor/FlClash/plugins/prism_ui` 主题与动效环境桥接到 Venire 子树：
/// - 实时同步 Flutter Material `ColorScheme` 与字体栈；
/// - 强制关闭 Liquid Glass 折射着色器（`LiquidGlassScope(enabled: false)`），
///   严格遵循 Venire 的 Material 3 Expressive 视觉准则，同时 100% 复用 FlClash 弹簧动效。
class VenirePrismThemeBridge extends StatelessWidget {
  const VenirePrismThemeBridge({super.key, required this.child});

  final Widget child;

  static final _mappedTheme = Expando<prism.ThemeData>();

  static bool isBridged(BuildContext context) =>
      context.dependOnInheritedWidgetOfExactType<_VenirePrismBridgeMarker>() !=
      null;

  static Widget ensure(BuildContext context, {required Widget child}) =>
      isBridged(context) ? child : VenirePrismThemeBridge(child: child);

  static prism.ThemeData adapt(material.ThemeData theme) {
    return _mappedTheme[theme] ??= prism.ThemeData(
      colorScheme: toPrismColorScheme(theme.colorScheme),
      platform: theme.platform,
      fontFamily: theme.textTheme.bodyMedium?.fontFamily,
      fontFamilyFallback: theme.textTheme.bodyMedium?.fontFamilyFallback,
      scaffoldBackgroundColor: theme.scaffoldBackgroundColor,
    );
  }

  @override
  Widget build(BuildContext context) {
    final materialTheme = material.Theme.of(context);
    final prismTheme = adapt(materialTheme);
    final hasPrismL10n =
        Localizations.of<prism_l10n.UiLocalizations>(
          context,
          prism_l10n.UiLocalizations,
        ) !=
        null;

    Widget wrapped = prism_glass.LiquidGlassScope(
      enabled: false,
      child: prism.Theme(
        data: prismTheme,
        child: _VenirePrismBridgeMarker(child: child),
      ),
    );

    // `material_ui` 是 Flutter Material 的 fork，其 AppBar 与 macOS/iOS 右键选词菜单
    // （`AdaptiveTextSelectionToolbar` → `cupertino_ui.CupertinoLocalizations`）分别查找
    // `material_ui` 与 `cupertino_ui` 的本地化类型，Flutter 自带委托无法满足；缺失时补齐
    // 完整 `mui.GlobalMaterialLocalizations.delegates`，覆盖宿主根 Overlay 与所有路由。
    final hasMuiL10n =
        Localizations.of<mui.MaterialLocalizations>(
          context,
          mui.MaterialLocalizations,
        ) !=
        null;
    final hasMuiCupertinoL10n = kVenireMaterialUiLocalizationsDelegates.every(
      (delegate) => Localizations.of<Object>(context, delegate.type) != null,
    );

    if (!hasPrismL10n || !hasMuiL10n || !hasMuiCupertinoL10n) {
      wrapped = Localizations.override(
        context: context,
        delegates: [
          if (!hasPrismL10n) const VenirePrismUiLocalizationsDelegate(),
          if (!hasMuiL10n || !hasMuiCupertinoL10n)
            ...kVenireMaterialUiLocalizationsDelegates,
        ],
        child: wrapped,
      );
    }

    if (MediaQuery.maybeDisableAnimationsOf(context) == false &&
        VenireMotionScope.isOff(context)) {
      return Builder(
        builder: (context) => MediaQuery(
          data: MediaQuery.of(context).copyWith(disableAnimations: true),
          child: wrapped,
        ),
      );
    }

    return wrapped;
  }
}
