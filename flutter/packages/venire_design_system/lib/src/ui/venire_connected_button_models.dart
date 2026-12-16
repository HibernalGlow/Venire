part of 'venire_connected_button_group.dart';

/// 按钮在 [ConnectedButtonGroup] 中的拓扑位置（自动推导）。
enum ConnectedButtonPosition { single, leading, middle, trailing }

/// Material 3 Expressive Connected Button Group 尺寸档位（XS / S / M / L / XL）。
enum ConnectedButtonSize {
  xs(
    height: 32,
    horizontalPadding: 10,
    iconSize: 15,
    fontSize: 12,
    innerCorner: 6,
    pressedCorner: 4,
  ),
  s(
    height: 36,
    horizontalPadding: 12,
    iconSize: 16,
    fontSize: 13,
    innerCorner: 8,
    pressedCorner: 4,
  ),
  m(
    height: 40,
    horizontalPadding: 16,
    iconSize: 18,
    fontSize: 14,
    innerCorner: 8,
    pressedCorner: 4,
  ),
  l(
    height: 48,
    horizontalPadding: 20,
    iconSize: 20,
    fontSize: 15,
    innerCorner: 10,
    pressedCorner: 6,
  ),
  xl(
    height: 56,
    horizontalPadding: 24,
    iconSize: 22,
    fontSize: 16,
    innerCorner: 12,
    pressedCorner: 6,
  );

  const ConnectedButtonSize({
    required this.height,
    required this.horizontalPadding,
    required this.iconSize,
    required this.fontSize,
    required this.innerCorner,
    required this.pressedCorner,
  });

  final double height;
  final double horizontalPadding;
  final double iconSize;
  final double fontSize;
  final double innerCorner;
  final double pressedCorner;
}

/// 按钮视觉样式（Filled / Tonal / Outlined）。
enum ConnectedButtonStyle { filled, tonal, outlined }

/// 连接按钮组的内容显示形态（支持自定义面板切换与窄宽度自动退化）。
enum ConnectedButtonDisplayMode {
  expanded('图标加文字'),
  iconOnly('只显示图标'),
  selectedLabel('仅选中展开');

  const ConnectedButtonDisplayMode(this.label);
  final String label;

  static ConnectedButtonDisplayMode fromWire(
    Object? raw, {
    ConnectedButtonDisplayMode fallback = ConnectedButtonDisplayMode.expanded,
  }) => switch (raw) {
    'expanded' => expanded,
    'iconOnly' || 'compact' => iconOnly,
    'selectedLabel' || 'selectedOnly' => selectedLabel,
    _ => fallback,
  };
}

/// 独立的四角圆角配置（支持标准 M3E 对称连接以及 Venire 自定义不对称连接轮廓）。
@immutable
class ConnectedButtonCorners {
  const ConnectedButtonCorners({
    required this.topLeft,
    required this.topRight,
    required this.bottomLeft,
    required this.bottomRight,
  });

  const ConnectedButtonCorners.all(double radius)
    : topLeft = radius,
      topRight = radius,
      bottomLeft = radius,
      bottomRight = radius;

  final double topLeft;
  final double topRight;
  final double bottomLeft;
  final double bottomRight;

  BorderRadius toBorderRadius() => BorderRadius.only(
    topLeft: Radius.circular(topLeft),
    topRight: Radius.circular(topRight),
    bottomLeft: Radius.circular(bottomLeft),
    bottomRight: Radius.circular(bottomRight),
  );

  /// 按位置、方向与状态自动计算四角圆角（按压态 > 选中/悬停态 > 静息态；悬停时中间段由圆角矩形平滑形变为椭圆胶囊）。
  factory ConnectedButtonCorners.resolve({
    required ConnectedButtonPosition position,
    required Axis direction,
    required double outerCorner,
    required double innerCorner,
    required double selectedCorner,
    required double pressedInnerCorner,
    required double pressedOuterCorner,
    required bool selected,
    required bool pressed,
    bool hovered = false,
  }) {
    if (pressed) {
      return _forPosition(
        position: position,
        direction: direction,
        outer: pressedOuterCorner,
        inner: pressedInnerCorner,
      );
    }
    if (selected || hovered) {
      return ConnectedButtonCorners.all(selectedCorner);
    }
    return _forPosition(
      position: position,
      direction: direction,
      outer: outerCorner,
      inner: innerCorner,
    );
  }

  static ConnectedButtonCorners _forPosition({
    required ConnectedButtonPosition position,
    required Axis direction,
    required double outer,
    required double inner,
  }) {
    if (position == ConnectedButtonPosition.single) {
      return ConnectedButtonCorners.all(outer);
    }
    if (direction == Axis.horizontal) {
      return switch (position) {
        ConnectedButtonPosition.single => ConnectedButtonCorners.all(outer),
        ConnectedButtonPosition.leading => ConnectedButtonCorners(
          topLeft: outer,
          topRight: inner,
          bottomLeft: outer,
          bottomRight: inner,
        ),
        ConnectedButtonPosition.middle => ConnectedButtonCorners(
          topLeft: inner,
          topRight: inner,
          bottomLeft: inner,
          bottomRight: inner,
        ),
        ConnectedButtonPosition.trailing => ConnectedButtonCorners(
          topLeft: inner,
          topRight: outer,
          bottomLeft: inner,
          bottomRight: outer,
        ),
      };
    }
    return switch (position) {
      ConnectedButtonPosition.single => ConnectedButtonCorners.all(outer),
      ConnectedButtonPosition.leading => ConnectedButtonCorners(
        topLeft: outer,
        topRight: outer,
        bottomLeft: inner,
        bottomRight: inner,
      ),
      ConnectedButtonPosition.middle => ConnectedButtonCorners(
        topLeft: inner,
        topRight: inner,
        bottomLeft: inner,
        bottomRight: inner,
      ),
      ConnectedButtonPosition.trailing => ConnectedButtonCorners(
        topLeft: inner,
        topRight: inner,
        bottomLeft: outer,
        bottomRight: outer,
      ),
    };
  }
}

/// 单个连接按钮项数据模型（支持稳定 Key、图标、文案、选中态、禁用态、长按、锚定菜单、独立圆角覆盖与可选 M3E 表达性形状）。
class ConnectedButtonItem {
  const ConnectedButtonItem({
    this.key,
    this.label,
    this.icon,
    this.tooltip,
    this.overflowLabel,
    this.selected = false,
    this.enabled = true,
    this.onPressed,
    this.onLongPress,
    this.onLongPressAnchored,
    this.menuItemsBuilder,
    this.cornersOverride,
    this.expressiveShape,
  }) : assert(label != null || icon != null),
       assert(
         onLongPress == null || onLongPressAnchored == null,
         'onLongPress and onLongPressAnchored are mutually exclusive',
       );

  final Key? key;
  final Widget? label;
  final Widget? icon;
  final String? tooltip;

  /// 当该项因空间不足或 `maxVisibleItems` 溢出到尾部 `⋯` 菜单时显示的文案（未指定时回退到 `tooltip` 或 `label` 文本）。
  final String? overflowLabel;

  final bool selected;
  final bool enabled;
  final VoidCallback? onPressed;
  final VoidCallback? onLongPress;

  /// 长按时回传当前段的全局锚点矩形（实时求值），用于在按钮旁弹出
  /// [showVenireAnchoredPopover] 等锚定浮层。
  final void Function(Rect? Function() anchorOf)? onLongPressAnchored;

  /// 指定后点击该连接按钮直接弹出锚定在当前段上的 [showVenireAnchoredMenu] 菜单。
  final List<VenireMoreMenuItem> Function(BuildContext context)?
  menuItemsBuilder;

  final ConnectedButtonCorners? cornersOverride;

  /// 可选 Material 3 Expressive 表达性几何轮廓（开启「带形状按钮」开关时生效）。
  final M3EShapeKind? expressiveShape;
}

/// 用于强类型单选 / 多选工厂构造器的选项描述。
class ConnectedButtonOption<T> {
  const ConnectedButtonOption({
    required this.value,
    this.key,
    this.label,
    this.icon,
    this.tooltip,
    this.overflowLabel,
    this.enabled = true,
    this.onLongPress,
  }) : assert(label != null || icon != null);

  final T value;
  final Key? key;
  final Widget? label;
  final Widget? icon;
  final String? tooltip;
  final String? overflowLabel;
  final bool enabled;
  final VoidCallback? onLongPress;
}
