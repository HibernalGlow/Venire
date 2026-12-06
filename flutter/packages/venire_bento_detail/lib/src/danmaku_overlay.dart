import 'package:flutter/material.dart';

/// 弹幕来源类型（对齐 Ptilo：评论、标签、画师作品、相关推荐可独立开关）。
enum DanmakuSource {
  comments('评论'),
  tags('标签'),
  artistWorks('画师'),
  recommendations('推荐');

  const DanmakuSource(this.label);
  final String label;
}

enum DanmakuRegion {
  topHalf,
  full,
  bottomStrip,
}

final class DanmakuEntry {
  const DanmakuEntry({
    required this.text,
    required this.source,
    this.isSpam = false,
  });

  final String text;
  final DanmakuSource source;
  final bool isSpam;
}

/// 同步镜像 Rust `ptilo_domain::is_danmaku_spam` 规则，用于首帧渲染时即时标记垃圾弹幕。
bool isDanmakuSpamText(String text) {
  final trimmed = text.trim();
  if (trimmed.isEmpty) return false;
  final hasMeaningful = RegExp(
    r'[A-Za-z\u4E00-\u9FFF\u3040-\u30FF\uAC00-\uD7AF]',
  ).hasMatch(trimmed);
  if (!hasMeaningful) return true;
  final lower = trimmed.toLowerCase();
  if (lower.contains('http://') ||
      lower.contains('https://') ||
      lower.contains('www.')) {
    return true;
  }
  return RegExp(r'(.)\1{5,}').hasMatch(trimmed);
}

/// 轻量化多源评论弹幕叠加层（内置垃圾过滤与空文本独立开关，不阻塞底层图片手势）。
class DanmakuOverlay extends StatelessWidget {
  const DanmakuOverlay({
    super.key,
    required this.entries,
    required this.enabledSources,
    this.region = DanmakuRegion.topHalf,
    this.filterSpam = true,
    this.filterEmpty = true,
  });

  final List<DanmakuEntry> entries;
  final Set<DanmakuSource> enabledSources;
  final DanmakuRegion region;
  final bool filterSpam;
  final bool filterEmpty;

  @override
  Widget build(BuildContext context) {
    final visible = entries
        .where(
          (e) =>
              enabledSources.contains(e.source) &&
              (!filterSpam || !(e.isSpam || isDanmakuSpamText(e.text))) &&
              (!filterEmpty || e.text.trim().isNotEmpty),
        )
        .take(6)
        .toList(growable: false);

    if (visible.isEmpty) return const SizedBox.shrink();

    final alignment = switch (region) {
      DanmakuRegion.topHalf => Alignment.topLeft,
      DanmakuRegion.full => Alignment.centerLeft,
      DanmakuRegion.bottomStrip => Alignment.bottomLeft,
    };

    return IgnorePointer(
      child: Align(
        alignment: alignment,
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Wrap(
            spacing: 8,
            runSpacing: 6,
            children: [
              for (final item in visible)
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 4,
                  ),
                  decoration: BoxDecoration(
                    color: Colors.black.withValues(alpha: 0.56),
                    borderRadius: BorderRadius.circular(999),
                  ),
                  child: Text(
                    '${item.source.label} · ${item.text}',
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 12,
                      height: 1.2,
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
