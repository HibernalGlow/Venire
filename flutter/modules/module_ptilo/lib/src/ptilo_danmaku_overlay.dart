import 'package:flutter/material.dart';
import 'package:venire_bento_detail/venire_bento_detail.dart';

/// 1:1 复刻原版 `danmaku/` 多源弹幕覆盖层与实时预览条：
/// 支持评论、标签、画师作品、相关推荐 4 类数据源独立过滤与透明度控制。
class PtiloDanmakuOverlay extends StatelessWidget {
  const PtiloDanmakuOverlay({
    super.key,
    required this.items,
    required this.enabledSources,
    this.opacity = 0.85,
    this.maxLanes = 3,
  });

  final List<({String text, DanmakuSource source})> items;
  final Set<DanmakuSource> enabledSources;
  final double opacity;
  final int maxLanes;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final filtered = items
        .where((e) => enabledSources.contains(e.source))
        .toList(growable: false);
    if (filtered.isEmpty) return const SizedBox.shrink();

    return IgnorePointer(
      child: Opacity(
        opacity: opacity.clamp(0.2, 1.0),
        child: Container(
          key: const ValueKey('ptilo_danmaku_overlay'),
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              for (var lane = 0; lane < maxLanes; lane++)
                Padding(
                  padding: const EdgeInsets.only(bottom: 4),
                  child: SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    physics: const NeverScrollableScrollPhysics(),
                    child: Row(
                      children: [
                        for (var i = lane; i < filtered.length; i += maxLanes)
                          Container(
                            margin: const EdgeInsets.only(right: 12),
                            padding: const EdgeInsets.symmetric(
                              horizontal: 10,
                              vertical: 3,
                            ),
                            decoration: BoxDecoration(
                              color: Colors.black.withValues(alpha: 0.52),
                              borderRadius: BorderRadius.circular(999),
                              border: Border.all(
                                color: scheme.primary.withValues(alpha: 0.35),
                              ),
                            ),
                            child: Text(
                              filtered[i].text,
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 12,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ),
                      ],
                    ),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}
