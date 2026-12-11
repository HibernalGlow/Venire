import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_workspace_bubbles/venire_workspace_bubbles.dart';

/// 判断快速回顾底栏是否应渲染全局工作区气泡芯片（1:1 移植自 Ptilo `PtiloWorkspacePlacement.kt` / `ae91780b0`）：
/// 手机端气泡入口只能出现一处——若已放在面板标题栏（[mobileBubbleInTopBar] 为 true），
/// 底栏必须抑制重复芯片，避免同一屏顶部和底部同时出现两颗一模一样的气泡按钮。
/// 平板/桌面端则遵循各自的底栏配置 [desktopBubbleInBottomDock]。
bool shouldShowQuickReviewBottomBarBubble({
  required bool hasWorkspaces,
  required bool isPhone,
  required bool mobileBubbleInTopBar,
  bool desktopBubbleInBottomDock = true,
}) {
  if (!hasWorkspaces) return false;
  return isPhone ? !mobileBubbleInTopBar : desktopBubbleInBottomDock;
}

/// 1:1 对齐 Ptilo `QuickReviewBottomBar.kt`：
/// 直接复用统一的 [WorkspaceContextBottomBar]，注入上一批、下一批、本批标为已读与结束批次动作。
class QuickReviewBottomBar extends StatelessWidget {
  const QuickReviewBottomBar({
    super.key,
    required this.hasActiveBatch,
    required this.enabled,
    required this.canGoPreviousBatch,
    required this.canGoNextSavedBatch,
    required this.onPreviousBatch,
    required this.onNextBatch,
    required this.onCompleteBatch,
    required this.onEndBatch,
    this.onMinimize,
    this.onPopOutToBubble,
    this.onClose,
    this.trailingBubbleSlot,
  });

  final bool hasActiveBatch;
  final bool enabled;
  final bool canGoPreviousBatch;
  final bool canGoNextSavedBatch;
  final VoidCallback onPreviousBatch;
  final VoidCallback onNextBatch;
  final VoidCallback onCompleteBatch;
  final VoidCallback onEndBatch;
  final VoidCallback? onMinimize;
  final VoidCallback? onPopOutToBubble;
  final VoidCallback? onClose;
  final Widget? trailingBubbleSlot;

  @override
  Widget build(BuildContext context) {
    const actionSize = 38.0;

    return WorkspaceContextBottomBar(
      onMinimize: onMinimize,
      onPopOutToBubble: onPopOutToBubble,
      onClose: onClose,
      trailingBubbleSlot: trailingBubbleSlot,
      hasContextActions: hasActiveBatch,
      actionSize: actionSize,
      barTestTag: 'quick_review_bottom_bar',
      minimizeTestTag: 'quick_review_minimize',
      closeTestTag: 'quick_review_close',
      customizationScopeId: 'quick_review_bottom_bar',
      customizationTitle: '快速回顾底栏',
      contextActionItems: hasActiveBatch
          ? [
              WorkspaceBottomBarAction(
                id: 'prev_batch',
                key: const ValueKey('quick_review_prev_batch'),
                label: '上一批',
                tooltip: '上一批',
                enabled: enabled && canGoPreviousBatch,
                onPressed: onPreviousBatch,
                icon: Transform.rotate(
                  angle: math.pi,
                  child: const GlyphIcon(AppGlyphs.chevronForward, size: 18),
                ),
              ),
              WorkspaceBottomBarAction(
                id: 'next_batch',
                key: const ValueKey('quick_review_next_batch'),
                label: canGoNextSavedBatch ? '下一批' : '快进下一批',
                tooltip: canGoNextSavedBatch ? '下一批' : '快进下一批',
                selected: true,
                enabled: enabled,
                onPressed: onNextBatch,
                icon: const GlyphIcon(AppGlyphs.chevronForward, size: 18),
              ),
              WorkspaceBottomBarAction(
                id: 'complete_batch',
                key: const ValueKey('quick_review_complete_batch'),
                label: '标为已读',
                tooltip: '本批全部标为已读',
                enabled: enabled,
                onPressed: onCompleteBatch,
                icon: const GlyphIcon(AppGlyphs.check, size: 18),
              ),
              WorkspaceBottomBarAction(
                id: 'end_batch',
                key: const ValueKey('quick_review_end_batch'),
                label: '结束批次',
                tooltip: '结束批次',
                enabled: enabled,
                onPressed: onEndBatch,
                icon: const GlyphIcon(
                  AppGlyphs.stopCircle,
                  fill: 1.0,
                  size: 18,
                ),
              ),
            ]
          : const [],
    );
  }
}
