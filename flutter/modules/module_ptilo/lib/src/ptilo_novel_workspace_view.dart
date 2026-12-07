import 'package:flutter/material.dart';

import 'package:module_ptilo/i18n/strings.g.dart';

import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';
import 'package:venire_workspace_bubbles/venire_workspace_bubbles.dart';

import 'ptilo_feature_dialogs.dart';
import 'ptilo_novel_reader_view.dart';
import 'ptilo_workspace_controller.dart';

typedef PtiloNovelHandoffCallback = Future<void> Function({
  required String novelId,
  required String title,
  required String contentText,
  String? authorName,
  String? seriesId,
  String? seriesTitle,
});

/// 气泡小说工作区视图（ADR-0015）：
/// 正文就绪后全屏沉浸内嵌 `VenireNovelReaderHost`（Fushi 小说阅读器组件），
/// 消除与宿主顶栏的双重堆叠；仅在右上角保留精简的气泡返回与系列/合并入口。
class PtiloNovelWorkspaceView extends StatefulWidget {
  const PtiloNovelWorkspaceView({
    super.key,
    required this.controller,
    required this.workspace,
    this.onHandoffNovelToFushi,
  });

  final PtiloWorkspaceController controller;
  final WorkspaceBubbleItem workspace;
  final PtiloNovelHandoffCallback? onHandoffNovelToFushi;

  @override
  State<PtiloNovelWorkspaceView> createState() =>
      _PtiloNovelWorkspaceViewState();
}

class _PtiloNovelWorkspaceViewState extends State<PtiloNovelWorkspaceView> {
  @override
  Widget build(BuildContext context) {
    final c = widget.controller;
    final current = widget.workspace;
    final novel = c.novelReadCache[current.workspaceId];
    final novelId = current.workspaceId.replaceFirst('novel:', '');
    final scheme = Theme.of(context).colorScheme;
    final hasBody = novel != null && novel.text.trim().isNotEmpty;

    if (!hasBody) {
      return Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                IconButton.filledTonal(
                  onPressed: c.bubbles.popOneLevel,
                  icon: const Icon(Icons.arrow_back_rounded),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Text(
                    novel?.title ?? current.displayTitle,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: Theme.of(context).textTheme.titleLarge?.copyWith(
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Expanded(
              child: Card(
                child: SingleChildScrollView(
                  padding: const EdgeInsets.all(24),
                  child: SelectableText(
                    t.ptilo
                        .bubble_workspace_current_displaytitle_keep_alive_running_tapping_a_novel_entry_fetches_the_full_text_via_the_pure_kotlin_backend(
                          ph1: current.displayTitle,
                        ),
                    style: const TextStyle(fontSize: 16, height: 1.8),
                  ),
                ),
              ),
            ),
          ],
        ),
      );
    }

    return Stack(
      children: [
        Positioned.fill(
          child: VenireNovelReaderHost(
            request: OpenNovelRequest(
              sourceId: 'pixiv',
              uri: 'ptilo://novel/$novelId',
              title: novel.title,
              contentText: novel.text,
              authorName: novel.authorName,
              seriesId: novel.seriesId?.toString(),
              seriesTitle: novel.seriesTitle,
              sessionDelegate: const ReaderSessionDelegate(
                persistInHostHistory: false,
              ),
            ),
            fallback: (_) => Card(
              margin: const EdgeInsets.all(16),
              child: SingleChildScrollView(
                padding: const EdgeInsets.all(24),
                child: SelectableText(
                  novel.text,
                  style: const TextStyle(fontSize: 16, height: 1.8),
                ),
              ),
            ),
          ),
        ),
        // 右上角精简悬浮岛：保留「收起到气泡栏 / 悬浮↔全屏 / 关闭」与低频系列/合并入口（对齐原版 ReaderControls.kt）
        Positioned(
          top: MediaQuery.paddingOf(context).top + 10,
          right: 14,
          child: Material(
            color: scheme.surfaceContainerHigh.withValues(alpha: 0.94),
            elevation: 4,
            borderRadius: BorderRadius.circular(28),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 2),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  IconButton(
                    key: const ValueKey('ptilo_novel_minimize_bubble_btn'),
                    tooltip: '收起到气泡栏',
                    visualDensity: VisualDensity.compact,
                    onPressed: c.bubbles.collapseToFeed,
                    icon: const Icon(
                      Icons.keyboard_arrow_down_rounded,
                      size: 20,
                    ),
                  ),
                  IconButton(
                    key: const ValueKey('ptilo_novel_toggle_floating_btn'),
                    tooltip:
                        c.bubbles.windowMode == WorkspaceWindowMode.floating
                        ? '切换为独占全屏'
                        : '切换为悬浮台',
                    visualDensity: VisualDensity.compact,
                    onPressed: c.bubbles.toggleFloatingMode,
                    icon: Icon(
                      c.bubbles.windowMode == WorkspaceWindowMode.floating
                          ? Icons.open_in_full_rounded
                          : Icons.picture_in_picture_alt_rounded,
                      size: 18,
                    ),
                  ),
                  IconButton(
                    tooltip: '关闭气泡',
                    visualDensity: VisualDensity.compact,
                    onPressed: () =>
                        c.bubbles.dismissWorkspace(current.workspaceId),
                    icon: const Icon(Icons.close_rounded, size: 19),
                  ),
                  VenireMoreMenuButton(
                    key: const ValueKey('ptilo_novel_more_menu'),
                    tooltip: '作品工具',
                    size: 36,
                    iconSize: 19,
                    itemsBuilder: (menuContext) => [
                      if ((novel.seriesTitle ?? '').isNotEmpty)
                        VenireMoreMenuItem(
                          key: const ValueKey('novel_workspace_series_btn'),
                          icon: Icons.collections_bookmark_outlined,
                          label: '查看系列目录',
                          onPressed: () => showPtiloSeriesDialog(
                            context,
                            seriesTitle: novel.seriesTitle!,
                            authorName: novel.authorName,
                            chapters: [
                              (
                                id: novelId,
                                title: novel.title,
                                summary: '当前章节 · ${novel.text.length} 字',
                              ),
                            ],
                            onOpenChapter: (_) {},
                          ),
                        ),
                      VenireMoreMenuItem(
                        key: const ValueKey('novel_workspace_merge_btn'),
                        icon: Icons.merge_type_rounded,
                        label: t.ptilo.batch_novel_merge_studio,
                        onPressed: () => showPtiloNovelMergeStudioSheet(
                          context,
                          client: c.client,
                          items: [
                            PtiloNovelMergeItem(
                              id: novelId,
                              title: novel.title,
                              authorName: novel.authorName.isEmpty
                                  ? t.ptilo.unknown_author
                                  : novel.authorName,
                              content: novel.text,
                              seriesTitle: novel.seriesTitle,
                            ),
                          ],
                        ),
                      ),
                      if (widget.onHandoffNovelToFushi != null)
                        VenireMoreMenuItem(
                          key: const ValueKey('ptilo_handoff_fushi_novel_btn'),
                          icon: Icons.auto_stories_rounded,
                          label: t.ptilo.hand_off_to_fushi_novel_reader,
                          dividerBefore: true,
                          onPressed: () => widget.onHandoffNovelToFushi!(
                            novelId: novelId,
                            title: novel.title,
                            contentText: novel.text,
                            authorName: novel.authorName,
                            seriesId: novel.seriesId?.toString(),
                            seriesTitle: novel.seriesTitle,
                          ),
                        ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ),
      ],
    );
  }
}
