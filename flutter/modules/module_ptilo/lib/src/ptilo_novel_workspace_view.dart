import 'package:flutter/material.dart';

import 'package:module_ptilo/i18n/strings.g.dart';

import 'package:venire_contracts/venire_contracts.dart';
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
/// 正文就绪后直接原地内嵌 `VenireNovelReaderHost`（Fushi 小说阅读器组件），
/// 独立无宿主环境时优雅回退至可调节字号的预览卡。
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
  double _novelFontSize = 16.0;

  @override
  Widget build(BuildContext context) {
    final c = widget.controller;
    final current = widget.workspace;
    final novel = c.novelReadCache[current.workspaceId];
    final novelId = current.workspaceId.replaceFirst('novel:', '');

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
                  style: Theme.of(context).textTheme.titleLarge
                      ?.copyWith(fontWeight: FontWeight.w800),
                ),
              ),
              IconButton(
                tooltip: t.ptilo.decrease_font_size_2,
                onPressed: () => setState(
                  () => _novelFontSize = (_novelFontSize - 1.5).clamp(12, 26),
                ),
                icon: const Icon(Icons.text_decrease_rounded),
              ),
              IconButton(
                tooltip: t.ptilo.increase_font_size_2,
                onPressed: () => setState(
                  () => _novelFontSize = (_novelFontSize + 1.5).clamp(12, 26),
                ),
                icon: const Icon(Icons.text_increase_rounded),
              ),
              if (novel?.seriesTitle != null && novel!.seriesTitle!.isNotEmpty)
                IconButton(
                  key: const ValueKey('novel_workspace_series_btn'),
                  tooltip: '查看系列目录',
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
                  icon: const Icon(Icons.collections_bookmark_outlined),
                ),
              IconButton(
                key: const ValueKey('novel_workspace_merge_btn'),
                tooltip: t.ptilo.batch_novel_merge_studio,
                onPressed: () => showPtiloNovelMergeStudioSheet(
                  context,
                  items: [
                    PtiloNovelMergeItem(
                      id: novelId,
                      title: novel?.title ?? current.displayTitle,
                      authorName: novel?.authorName ?? t.ptilo.unknown_author,
                      content: novel?.text ?? '',
                      seriesTitle: novel?.seriesTitle,
                    ),
                  ],
                ),
                icon: const Icon(Icons.merge_type_rounded),
              ),
              if (widget.onHandoffNovelToFushi != null) ...[
                const SizedBox(width: 4),
                PopupMenuButton<String>(
                  key: const ValueKey('ptilo_novel_more_menu'),
                  tooltip: '更多',
                  icon: const Icon(Icons.more_vert_rounded),
                  onSelected: (value) {
                    if (value == 'handoff_fushi') {
                      widget.onHandoffNovelToFushi!(
                        novelId: novelId,
                        title: novel?.title ?? current.displayTitle,
                        contentText: novel?.text ?? '',
                        authorName: novel?.authorName,
                        seriesId: novel?.seriesId?.toString(),
                        seriesTitle: novel?.seriesTitle,
                      );
                    }
                  },
                  itemBuilder: (context) => [
                    PopupMenuItem<String>(
                      key: const ValueKey('ptilo_handoff_fushi_novel_btn'),
                      value: 'handoff_fushi',
                      child: ListTile(
                        dense: true,
                        contentPadding: EdgeInsets.zero,
                        leading: const Icon(Icons.auto_stories_rounded, size: 18),
                        title: Text(t.ptilo.hand_off_to_fushi_novel_reader),
                      ),
                    ),
                  ],
                ),
              ],
            ],
          ),
          const SizedBox(height: 12),
          Expanded(
            child: novel != null && novel.text.trim().isNotEmpty
                ? VenireNovelReaderHost(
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
                      child: SingleChildScrollView(
                        padding: const EdgeInsets.all(24),
                        child: SelectableText(
                          novel.text,
                          style: TextStyle(
                            fontSize: _novelFontSize,
                            height: 1.8,
                          ),
                        ),
                      ),
                    ),
                  )
                : Card(
                    child: SingleChildScrollView(
                      padding: const EdgeInsets.all(24),
                      child: SelectableText(
                        t.ptilo
                            .bubble_workspace_current_displaytitle_keep_alive_running_tapping_a_novel_entry_fetches_the_full_text_via_the_pure_kotlin_backend(
                              ph1: current.displayTitle,
                            ),
                        style: TextStyle(fontSize: _novelFontSize, height: 1.8),
                      ),
                    ),
                  ),
          ),
        ],
      ),
    );
  }
}
