import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'bubble_controller.dart';

/// 可选的真实图片构建器（由业务模块注入 `PtiloAsyncImage` 等带鉴权/直连的图片组件）。
typedef BubbleAvatarImageBuilder =
    Widget Function(BuildContext context, String url, BoxFit fit);

/// 1:1 对齐 Ptilo `PtiloBubbleAvatar.kt` 的 `BubbleItemTile`（M3E 表现力版）：
/// 展开气泡栏中的单个工作区气泡（46dp 容器 + 42dp 超椭圆头像 + 右下角类型/数量角标 + 弹性按压）。
class WorkspaceBubbleTile extends StatelessWidget {
  const WorkspaceBubbleTile({
    super.key,
    required this.workspace,
    required this.selected,
    this.instanceOrdinal,
    required this.onTap,
    this.imageBuilder,
  });

  final WorkspaceBubbleItem workspace;
  final bool selected;

  /// 同一头像组内的 1-based 序号；非空时右下角显示序号角标，
  /// 用于区分两个外观一样的气泡（如同时打开的两个搜索）。
  final int? instanceOrdinal;
  final VoidCallback onTap;
  final BubbleAvatarImageBuilder? imageBuilder;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;

    Widget? badge;
    if (instanceOrdinal != null) {
      badge = _BubbleCornerBadge(
        text: '$instanceOrdinal',
        backgroundColor: scheme.secondary,
        foregroundColor: scheme.onSecondary,
        textTheme: textTheme,
      );
    } else if (workspace.kind == WorkspaceBubbleKind.novel) {
      badge = _BubbleCornerBadge(
        text: '${(workspace.progress * 100).toInt().clamp(0, 100)}%',
        backgroundColor: scheme.tertiary,
        foregroundColor: scheme.onTertiary,
        textTheme: textTheme,
      );
    } else if (workspace.kind == WorkspaceBubbleKind.novelSeries) {
      badge = _BubbleCornerBadge(
        text: workspace.chapterCount > 0 ? '${workspace.chapterCount}章' : '系',
        backgroundColor: scheme.primary,
        foregroundColor: scheme.onPrimary,
        textTheme: textTheme,
      );
    } else if (workspace.kind == WorkspaceBubbleKind.specialPanel) {
      badge = _BubbleCornerBadge(
        text: '特',
        backgroundColor: scheme.secondary,
        foregroundColor: scheme.onSecondary,
        textTheme: textTheme,
      );
    } else if (workspace.itemCount > 0) {
      badge = _BubbleCornerBadge(
        text: '${workspace.itemCount}',
        backgroundColor: scheme.tertiary,
        foregroundColor: scheme.onTertiary,
        textTheme: textTheme,
      );
    }

    return Semantics(
      label:
          '${workspace.displayTitle} 工作区 ${workspace.workspaceId}'
          '${instanceOrdinal != null ? ' 第 $instanceOrdinal 个' : ''}',
      button: true,
      child: VenireElasticPress(
        child: SizedBox(
          width: 46,
          height: 46,
          child: Stack(
            alignment: Alignment.center,
            children: [
              GestureDetector(
                onTap: onTap,
                child: WorkspaceBubbleAvatar(
                  workspace: workspace,
                  selected: selected,
                  size: 42,
                  imageBuilder: imageBuilder,
                ),
              ),
              if (badge != null) Positioned(right: 0, bottom: 0, child: badge),
            ],
          ),
        ),
      ),
    );
  }
}

/// 1:1 对齐 Ptilo `PtiloBubbleAvatar.kt` 的 `BubbleAvatarImage`（M3E 超椭圆与弹簧形变）：
/// - 画师：圆形（选中态 14dp 超椭圆方形过渡）
/// - 小说：10dp 圆角方形 + 2.5dp 外部阅读进度环
/// - 小说系列：12dp 圆角方形
/// - 特殊界面：不对称叶片形圆角（0.38 / 0.16）+ 对应图标
/// - 休眠态：透明度 0.58
class WorkspaceBubbleAvatar extends StatelessWidget {
  const WorkspaceBubbleAvatar({
    super.key,
    required this.workspace,
    required this.selected,
    required this.size,
    this.instanceOrdinal,
    this.imageBuilder,
  });

  final WorkspaceBubbleItem workspace;
  final bool selected;
  final double size;

  /// 同一头像组内的 1-based 序号；非空时左下角显示序号角标。
  final int? instanceOrdinal;
  final BubbleAvatarImageBuilder? imageBuilder;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final isNovel = workspace.kind == WorkspaceBubbleKind.novel;
    final isNovelSeries = workspace.kind == WorkspaceBubbleKind.novelSeries;
    final isSpecial = workspace.kind == WorkspaceBubbleKind.specialPanel;

    final BorderRadius borderRadius;
    if (isSpecial) {
      borderRadius = BorderRadius.only(
        topLeft: Radius.circular(size * 0.38),
        topRight: Radius.circular(size * 0.16),
        bottomLeft: Radius.circular(size * 0.16),
        bottomRight: Radius.circular(size * 0.38),
      );
    } else {
      final corner = isNovel
          ? 10.0
          : isNovelSeries
              ? 12.0
              : selected
                  ? 14.0
                  : size / 2;
      borderRadius = BorderRadius.circular(corner);
    }

    final borderColor = selected
        ? (isNovel
            ? scheme.tertiary
            : isSpecial
                ? scheme.secondary
                : scheme.primary)
        : scheme.surfaceContainerLowest;
    final containerColor = isNovel
        ? scheme.tertiaryContainer
        : isSpecial
            ? scheme.secondaryContainer
            : scheme.primaryContainer;

    final avatarUrl = workspace.avatarUrl ?? '';
    final showImage = avatarUrl.isNotEmpty && imageBuilder != null;
    Widget inner;
    if (showImage) {
      inner = ClipRRect(
        borderRadius: borderRadius,
        child: imageBuilder!(context, avatarUrl, BoxFit.cover),
      );
    } else if (isSpecial) {
      inner = Center(
        child: VenireAutoGlyphIcon.fromIconData(
          _specialPanelIcon(workspace.specialPanelKind),
          size: size * 0.5,
          color: scheme.onSecondaryContainer,
        ),
      );
    } else if (isNovel || isNovelSeries) {
      inner = Center(
        child: GlyphIcon(AppGlyphs.openBook, fill: 1.0, size: size * 0.48, color: isNovelSeries
              ? scheme.onPrimaryContainer
              : scheme.onTertiaryContainer),
      );
    } else {
      final label = workspace.displayTitle.trim().isEmpty
          ? 'P'
          : workspace.displayTitle.trim().substring(
              0,
              math.min(2, workspace.displayTitle.trim().length),
            );
      inner = Center(
        child: Text(
          label,
          style: Theme.of(context).textTheme.labelMedium?.copyWith(
            fontSize: size * 0.34,
            fontWeight: FontWeight.w800,
            color: scheme.onPrimaryContainer,
          ),
        ),
      );
    }

    return Opacity(
      opacity: workspace.dormant ? 0.58 : 1.0,
      child: SizedBox(
        width: size,
        height: size,
        child: Stack(
          fit: StackFit.expand,
          children: [
            AnimatedContainer(
              duration: VenireMotion.fastEffects,
              curve: VenireMotion.fastSpatialCurve,
              decoration: ShapeDecoration(
                color: containerColor,
                shape: RoundedSuperellipseBorder(
                  borderRadius: borderRadius,
                  side: BorderSide(
                    color: borderColor,
                    width: selected ? 2.5 : 1.5,
                  ),
                ),
              ),
              clipBehavior: Clip.antiAlias,
              child: inner,
            ),
            if (isNovel)
              IgnorePointer(
                child: CustomPaint(
                  painter: _NovelProgressRingPainter(
                    progress: workspace.progress.clamp(0.0, 1.0),
                    trackColor: scheme.tertiary.withValues(alpha: 0.22),
                    progressColor: scheme.tertiary,
                  ),
                ),
              ),
            if (showImage && isSpecial)
              Positioned(
                top: 0,
                right: 0,
                child: _AvatarKindBadge(
                  icon: _specialPanelIcon(workspace.specialPanelKind),
                  diameter: (size * 0.36).clamp(12.0, 16.0),
                  scheme: scheme,
                ),
              ),
            if (instanceOrdinal != null)
              Positioned(
                left: 0,
                bottom: 0,
                child: _AvatarInstanceBadge(
                  ordinal: instanceOrdinal!,
                  diameter: (size * 0.42).clamp(12.0, 16.0),
                  scheme: scheme,
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class _BubbleCornerBadge extends StatelessWidget {
  const _BubbleCornerBadge({
    required this.text,
    required this.backgroundColor,
    required this.foregroundColor,
    required this.textTheme,
  });

  final String text;
  final Color backgroundColor;
  final Color foregroundColor;
  final TextTheme textTheme;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 1),
      decoration: BoxDecoration(
        color: backgroundColor,
        borderRadius: BorderRadius.circular(999),
      ),
      child: Text(
        text,
        style: textTheme.labelSmall?.copyWith(
          fontSize: 9.5,
          fontWeight: FontWeight.bold,
          color: foregroundColor,
        ),
      ),
    );
  }
}

IconData _specialPanelIcon(SpecialPanelKind? kind) => switch (kind) {
  SpecialPanelKind.recommendedArtists => Icons.recommend_rounded,
  SpecialPanelKind.quickReview => Icons.play_arrow_rounded,
  SpecialPanelKind.search => Icons.search_rounded,
  SpecialPanelKind.localRanking => Icons.view_day_rounded,
  SpecialPanelKind.settings => Icons.settings_rounded,
  null => Icons.recommend_rounded,
};

class _AvatarKindBadge extends StatelessWidget {
  const _AvatarKindBadge({
    required this.icon,
    required this.diameter,
    required this.scheme,
  });

  final IconData icon;
  final double diameter;
  final ColorScheme scheme;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: diameter,
      height: diameter,
      alignment: Alignment.center,
      decoration: BoxDecoration(
        color: scheme.secondary,
        shape: BoxShape.circle,
        border: Border.all(color: scheme.surfaceContainerLowest, width: 1.5),
      ),
      child: VenireAutoGlyphIcon.fromIconData(
        icon,
        size: diameter * 0.62,
        color: scheme.onSecondary,
      ),
    );
  }
}

class _AvatarInstanceBadge extends StatelessWidget {
  const _AvatarInstanceBadge({
    required this.ordinal,
    required this.diameter,
    required this.scheme,
  });

  final int ordinal;
  final double diameter;
  final ColorScheme scheme;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: diameter,
      height: diameter,
      alignment: Alignment.center,
      decoration: BoxDecoration(
        color: scheme.secondary,
        shape: BoxShape.circle,
        border: Border.all(color: scheme.surfaceContainerLowest, width: 1.5),
      ),
      child: Text(
        '$ordinal',
        style: Theme.of(context).textTheme.labelSmall?.copyWith(
          fontSize: diameter * 0.58,
          height: 1,
          fontWeight: FontWeight.w800,
          color: scheme.onSecondary,
        ),
      ),
    );
  }
}

class _NovelProgressRingPainter extends CustomPainter {
  const _NovelProgressRingPainter({
    required this.progress,
    required this.trackColor,
    required this.progressColor,
  });

  final double progress;
  final Color trackColor;
  final Color progressColor;

  @override
  void paint(Canvas canvas, Size size) {
    const strokeWidth = 2.5;
    const inset = strokeWidth / 2;
    final rect = Rect.fromLTWH(
      inset,
      inset,
      size.width - strokeWidth,
      size.height - strokeWidth,
    );
    final trackPaint = Paint()
      ..color = trackColor
      ..style = PaintingStyle.stroke
      ..strokeWidth = strokeWidth;
    canvas.drawRRect(
      RRect.fromRectAndRadius(rect, const Radius.circular(10)),
      trackPaint,
    );
    if (progress > 0.005) {
      final progressPaint = Paint()
        ..color = progressColor
        ..style = PaintingStyle.stroke
        ..strokeWidth = strokeWidth
        ..strokeCap = StrokeCap.round;
      canvas.drawArc(
        rect,
        -math.pi / 2,
        2 * math.pi * progress,
        false,
        progressPaint,
      );
    }
  }

  @override
  bool shouldRepaint(_NovelProgressRingPainter oldDelegate) =>
      oldDelegate.progress != progress ||
      oldDelegate.trackColor != trackColor ||
      oldDelegate.progressColor != progressColor;
}
