import 'package:flutter/material.dart';
import 'package:material_3_expressive/material_3_expressive.dart';

/// 对齐 Ptilo `TomatoShapeDefaults` 与 `SidebarMetrics` 的 MD3E 形状规范。
abstract final class VenireShapes {
  static const double extraSmall = 4.0;
  static const double small = 8.0;
  static const double medium = 12.0;
  static const double large = 16.0;
  static const double extraLarge = 24.0;
  static const double extraLargeIncreased = 28.0;
  static const double full = 999.0;

  static const BorderRadius islandRadius = BorderRadius.all(
    Radius.circular(extraLarge),
  );
  static const BorderRadius cardRadius = BorderRadius.all(
    Radius.circular(large),
  );
  static const BorderRadius stackCardRadius = BorderRadius.all(
    Radius.circular(extraLarge),
  );

  static const OutlinedBorder topListItemShape = RoundedSuperellipseBorder(
    borderRadius: BorderRadius.only(
      topLeft: Radius.circular(large),
      topRight: Radius.circular(large),
      bottomLeft: Radius.circular(extraSmall),
      bottomRight: Radius.circular(extraSmall),
    ),
  );

  static const OutlinedBorder middleListItemShape = RoundedSuperellipseBorder(
    borderRadius: BorderRadius.all(Radius.circular(extraSmall)),
  );

  static const OutlinedBorder bottomListItemShape = RoundedSuperellipseBorder(
    borderRadius: BorderRadius.only(
      topLeft: Radius.circular(extraSmall),
      topRight: Radius.circular(extraSmall),
      bottomLeft: Radius.circular(large),
      bottomRight: Radius.circular(large),
    ),
  );

  static const OutlinedBorder singleListItemShape = RoundedSuperellipseBorder(
    borderRadius: BorderRadius.all(Radius.circular(large)),
  );

  // 超椭圆（superellipse / 连续圆角）形状令牌：对齐 FlClash prism_ui `AppShape`
  // 与 Venire 仓库「所有圆角一律超椭圆、禁圆弧」的形状规范，供组件与主题直接消费。
  static const OutlinedBorder islandShape = RoundedSuperellipseBorder(
    borderRadius: islandRadius,
  );
  static const OutlinedBorder cardShape = RoundedSuperellipseBorder(
    borderRadius: cardRadius,
  );
  static const OutlinedBorder stackCardShape = RoundedSuperellipseBorder(
    borderRadius: stackCardRadius,
  );
  static const OutlinedBorder pillShape = RoundedSuperellipseBorder(
    borderRadius: BorderRadius.all(Radius.circular(full)),
  );

  static RoundedSuperellipseBorder shapeOf(BorderRadius borderRadius) =>
      RoundedSuperellipseBorder(borderRadius: borderRadius);

  static RoundedSuperellipseBorder allShape(double corner) =>
      RoundedSuperellipseBorder(
        borderRadius: BorderRadius.all(Radius.circular(corner)),
      );
}

/// 全局 Material 3 Expressive 形状条目元数据（35 枚官方多边形真源）。
final class VenireExpressiveShapeEntry {
  const VenireExpressiveShapeEntry({
    required this.kind,
    required this.label,
    this.widgetFriendly = true,
  });

  final M3EShapeKind kind;
  final String label;

  /// 是否适合作为随机小组件容器轮廓（剔除过尖/过窄易裁切文字的形状，仍允许用户手动指定）。
  final bool widgetFriendly;

  String get token => kind.name;
}

/// Venire 全局 Material 3 Expressive 形状注册表与随机形状求解器。
///
/// 统一托管全部 35 种官方 `M3EShapeKind` 与 `random`（随机形状）令牌，
/// 供小组件画板、外观检查器、徽标与动效展示共享，消除各模块硬编码子集。
abstract final class VenireExpressiveShapes {
  static const String randomToken = 'random';

  static const List<VenireExpressiveShapeEntry> catalog = [
    VenireExpressiveShapeEntry(kind: M3EShapeKind.circle, label: '正圆'),
    VenireExpressiveShapeEntry(kind: M3EShapeKind.square, label: '圆方'),
    VenireExpressiveShapeEntry(kind: M3EShapeKind.slanted, label: '斜方'),
    VenireExpressiveShapeEntry(kind: M3EShapeKind.arch, label: '拱门'),
    VenireExpressiveShapeEntry(
      kind: M3EShapeKind.semiCircle,
      label: '半圆',
      widgetFriendly: false,
    ),
    VenireExpressiveShapeEntry(kind: M3EShapeKind.oval, label: '椭圆'),
    VenireExpressiveShapeEntry(kind: M3EShapeKind.pill, label: '胶囊'),
    VenireExpressiveShapeEntry(
      kind: M3EShapeKind.triangle,
      label: '三角',
      widgetFriendly: false,
    ),
    VenireExpressiveShapeEntry(
      kind: M3EShapeKind.arrow,
      label: '箭头',
      widgetFriendly: false,
    ),
    VenireExpressiveShapeEntry(kind: M3EShapeKind.fan, label: '折扇'),
    VenireExpressiveShapeEntry(kind: M3EShapeKind.diamond, label: '菱形'),
    VenireExpressiveShapeEntry(kind: M3EShapeKind.clamShell, label: '贝壳'),
    VenireExpressiveShapeEntry(kind: M3EShapeKind.pentagon, label: '五边形'),
    VenireExpressiveShapeEntry(kind: M3EShapeKind.gem, label: '宝石'),
    VenireExpressiveShapeEntry(kind: M3EShapeKind.sunny, label: '太阳'),
    VenireExpressiveShapeEntry(kind: M3EShapeKind.verySunny, label: '烈日'),
    VenireExpressiveShapeEntry(kind: M3EShapeKind.cookie4Sided, label: '四边饼干'),
    VenireExpressiveShapeEntry(kind: M3EShapeKind.cookie6Sided, label: '六边饼干'),
    VenireExpressiveShapeEntry(kind: M3EShapeKind.cookie7Sided, label: '七边饼干'),
    VenireExpressiveShapeEntry(kind: M3EShapeKind.cookie9Sided, label: '九边饼干'),
    VenireExpressiveShapeEntry(
      kind: M3EShapeKind.cookie12Sided,
      label: '十二边饼干',
    ),
    VenireExpressiveShapeEntry(kind: M3EShapeKind.clover4Leaf, label: '四叶草'),
    VenireExpressiveShapeEntry(kind: M3EShapeKind.clover8Leaf, label: '八叶草'),
    VenireExpressiveShapeEntry(kind: M3EShapeKind.burst, label: '星爆'),
    VenireExpressiveShapeEntry(kind: M3EShapeKind.softBurst, label: '柔星'),
    VenireExpressiveShapeEntry(kind: M3EShapeKind.boom, label: '礼花'),
    VenireExpressiveShapeEntry(kind: M3EShapeKind.softBoom, label: '柔花'),
    VenireExpressiveShapeEntry(kind: M3EShapeKind.flower, label: '花瓣'),
    VenireExpressiveShapeEntry(kind: M3EShapeKind.puffy, label: '云朵'),
    VenireExpressiveShapeEntry(kind: M3EShapeKind.puffyDiamond, label: '蓬松菱'),
    VenireExpressiveShapeEntry(kind: M3EShapeKind.ghostish, label: '幽灵'),
    VenireExpressiveShapeEntry(kind: M3EShapeKind.pixelCircle, label: '像素圆'),
    VenireExpressiveShapeEntry(
      kind: M3EShapeKind.pixelTriangle,
      label: '像素三角',
      widgetFriendly: false,
    ),
    VenireExpressiveShapeEntry(kind: M3EShapeKind.bun, label: '面包'),
    VenireExpressiveShapeEntry(kind: M3EShapeKind.heart, label: '爱心'),
  ];

  static final List<M3EShapeKind> widgetContainerPool = [
    for (final entry in catalog)
      if (entry.widgetFriendly) entry.kind,
  ];

  static final Map<String, M3EShapeKind> _byToken = {
    for (final entry in catalog) entry.token: entry.kind,
  };

  static final Map<M3EShapeKind, String> _labelByKind = {
    for (final entry in catalog) entry.kind: entry.label,
  };

  static bool isRandomToken(String? token) => token == randomToken;

  static String labelOf(M3EShapeKind kind) => _labelByKind[kind] ?? kind.name;

  static String labelForToken(String? token) {
    if (token == null || token.isEmpty) return '默认';
    if (token == randomToken) return '随机形状';
    final kind = _byToken[token];
    return kind != null ? labelOf(kind) : token;
  }

  /// 将持久化 `shapeToken` 解析为具体 `M3EShapeKind`。
  ///
  /// 当 `token == 'random'` 时，基于 `seedKey`（如小组件 ID）与 `shuffleSeed` 确定性映射到
  /// 全局 `widgetContainerPool`，保证重建不闪烁且一键换形可即时刷新。
  static M3EShapeKind? resolve(
    String? token, {
    String seedKey = '',
    int shuffleSeed = 0,
  }) {
    if (token == null || token.isEmpty) return null;
    if (token == randomToken) {
      return pickRandom(seedKey: seedKey, shuffleSeed: shuffleSeed);
    }
    return _byToken[token];
  }

  static M3EShapeKind pickRandom({
    String seedKey = '',
    int shuffleSeed = 0,
  }) {
    final pool = widgetContainerPool;
    var hash = 0x811C9DC5 ^ (shuffleSeed * 0x01000193);
    for (var i = 0; i < seedKey.length; i++) {
      hash ^= seedKey.codeUnitAt(i);
      hash = (hash * 0x01000193) & 0x7FFFFFFF;
    }
    hash ^= (shuffleSeed * 2654435761) & 0x7FFFFFFF;
    return pool[hash.abs() % pool.length];
  }

  /// 为一组同画板小组件分配互不重复的随机全局形状 token（用于「随机换形」）。
  static Map<String, String> assignUniqueRandomTokens(
    List<String> ids, {
    required int shuffleSeed,
  }) {
    final pool = List<M3EShapeKind>.of(widgetContainerPool);
    var state = (shuffleSeed * 0x9E3779B9 + 0x243F6A88) & 0x7FFFFFFF;
    for (var i = pool.length - 1; i > 0; i--) {
      state = (state * 1103515245 + 12345) & 0x7FFFFFFF;
      final j = state % (i + 1);
      final tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }
    return {
      for (var i = 0; i < ids.length; i++)
        ids[i]: pool[i % pool.length].name,
    };
  }
}

/// 全站内容实体的几何轮廓语义映射（`tokens.entity_shapes` / `patterns.entity_semantic_shapes`）。
///
/// 严格对齐 `venire.DESIGN`：
/// - `album` → `Bun`（专辑/图包）
/// - `itemOrCreator` → `Circle`（单图/创作者）
/// - `activeOrPlaying` → `Triangle`（活跃/播放中）
/// - `collectionOrPool` → `Ghostish`（收藏夹/标签池）
/// - `honorScoreSelected` → `Cookie12Sided`（荣誉/名次/评分/选中态）
/// - `destructiveClear` → `Cookie9Sided`（破坏性清除态）
enum VenireEntityShape {
  album(M3EShapeKind.bun),
  itemOrCreator(M3EShapeKind.circle),
  activeOrPlaying(M3EShapeKind.triangle),
  collectionOrPool(M3EShapeKind.ghostish),
  honorScoreSelected(M3EShapeKind.cookie12Sided),
  destructiveClear(M3EShapeKind.cookie9Sided);

  const VenireEntityShape(this.kind);

  final M3EShapeKind kind;

  /// 将语义形状转为可直接用于 `ShapeDecoration` 的 [OutlinedBorder]（零过冲归一化单位路径）。
  OutlinedBorder toShapeBorder({BorderSide side = BorderSide.none}) =>
      VenireEntityShapeBorder(kind: kind, side: side);
}

/// 将 [M3EShapeKind] 单位路径封装为 [OutlinedBorder]，供实体徽标与荣誉印章复用。
class VenireEntityShapeBorder extends OutlinedBorder {
  const VenireEntityShapeBorder({required this.kind, super.side});

  final M3EShapeKind kind;

  static final Map<M3EShapeKind, Path> _unitPaths = <M3EShapeKind, Path>{};

  static Path _unitPath(M3EShapeKind kind) => _unitPaths.putIfAbsent(
    kind,
    () => M3EShapeClipper(kind).getClip(const Size.square(1)),
  );

  Path _resolvePath(Rect rect) {
    final unit = _unitPath(kind);
    return unit
        .transform(
          Matrix4.diagonal3Values(rect.width, rect.height, 1.0).storage,
        )
        .shift(rect.topLeft);
  }

  @override
  OutlinedBorder copyWith({BorderSide? side}) =>
      VenireEntityShapeBorder(kind: kind, side: side ?? this.side);

  @override
  ShapeBorder scale(double t) =>
      VenireEntityShapeBorder(kind: kind, side: side.scale(t));

  @override
  Path getInnerPath(Rect rect, {TextDirection? textDirection}) =>
      _resolvePath(rect.deflate(side.strokeInset));

  @override
  Path getOuterPath(Rect rect, {TextDirection? textDirection}) =>
      _resolvePath(rect);

  @override
  void paint(Canvas canvas, Rect rect, {TextDirection? textDirection}) {
    if (side.style == BorderStyle.none || side.width <= 0) return;
    canvas.drawPath(_resolvePath(rect.deflate(side.strokeInset)), side.toPaint());
  }

  @override
  bool operator ==(Object other) =>
      other is VenireEntityShapeBorder &&
      other.kind == kind &&
      other.side == side;

  @override
  int get hashCode => Object.hash(kind, side);
}
