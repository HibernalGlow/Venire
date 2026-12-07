import 'package:flutter/material.dart';
import 'package:material_3_expressive/material_3_expressive.dart';

import '../venire_ui_strings.dart';
import 'calm_button.dart';
import 'theme/calm_theme.dart';

/// 轻盈环形加载指示器（可带右侧短提示文案）。
///
/// Venire 修改版：内部走 `M3ELoadingIndicator`（Expressive），
/// 不再使用 `CircularProgressIndicator`。
class CalmLoading extends StatelessWidget {
  const CalmLoading({super.key, this.label, this.size = 18});

  final String? label;
  final double size;

  @override
  Widget build(BuildContext context) {
    final c = context.calm;
    final m = context.calmMetrics;
    return Row(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.center,
      children: [
        SizedBox(
          width: size,
          height: size,
          child: FittedBox(
            child: M3ELoadingIndicator(
              color: c.accent,
              size: size.clamp(24.0, 240.0),
            ),
          ),
        ),
        if (label != null && label!.isNotEmpty) ...[
          const SizedBox(width: 9),
          Text(
            label!,
            textHeightBehavior: kCalmTextHeightBehavior,
            strutStyle: calmStrut(m.bodyCompact),
            style: TextStyle(
              fontSize: m.bodyCompact,
              color: c.text2,
              height: 1.2,
              leadingDistribution: TextLeadingDistribution.even,
            ),
          ),
        ],
      ],
    );
  }
}

enum CalmBottomLoaderStatus { loading, error, noMore }

/// 分页列表通用底部状态条（加载中 / 加载失败点击重试 / 已全部加载）。
class CalmBottomLoader extends StatelessWidget {
  const CalmBottomLoader({
    super.key,
    required this.status,
    this.loadingText,
    this.errorText,
    this.noMoreText,
    this.retryLabel,
    this.onRetry,
  });

  final CalmBottomLoaderStatus status;

  /// 为 null 时回退到 [VenireUiStringsScope] 注入的词条。
  final String? loadingText;
  final String? errorText;
  final String? noMoreText;
  final String? retryLabel;

  final VoidCallback? onRetry;

  @override
  Widget build(BuildContext context) {
    final c = context.calm;
    final m = context.calmMetrics;
    final s = VenireUiStringsScope.of(context);
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 14),
      child: Center(
        child: switch (status) {
          CalmBottomLoaderStatus.loading => CalmLoading(
            label: loadingText ?? s.loadingMore,
            size: m.isPhone ? 18 : 16,
          ),
          CalmBottomLoaderStatus.error => Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(
                Icons.error_outline_rounded,
                size: m.isPhone ? 17 : 15,
                color: c.danger,
              ),
              const SizedBox(width: 6),
              Text(
                errorText ?? s.loadFailed,
                style: TextStyle(fontSize: m.bodyCompact, color: c.text2),
              ),
              if (onRetry != null) ...[
                const SizedBox(width: 8),
                CalmButton(
                  label: retryLabel ?? s.retry,
                  size: CalmButtonSize.xs,
                  variant: CalmButtonVariant.tonal,
                  onPressed: onRetry,
                ),
              ],
            ],
          ),
          CalmBottomLoaderStatus.noMore => Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(width: 24, height: 1, color: c.borderStrong),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 10),
                child: Text(
                  noMoreText ?? s.noMore,
                  style: TextStyle(fontSize: m.caption, color: c.text3),
                ),
              ),
              Container(width: 24, height: 1, color: c.borderStrong),
            ],
          ),
        },
      ),
    );
  }
}
