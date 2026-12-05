import 'package:flutter/material.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';
import 'package:venire_workspace_bubbles/venire_workspace_bubbles.dart';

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
                  style: Theme.of(
                    context,
                  ).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w800),
                ),
              ),
              IconButton(
                tooltip: '缩小字号',
                onPressed: () => setState(
                  () => _novelFontSize = (_novelFontSize - 1.5).clamp(12, 26),
                ),
                icon: const Icon(Icons.text_decrease_rounded),
              ),
              IconButton(
                tooltip: '放大字号',
                onPressed: () => setState(
                  () => _novelFontSize = (_novelFontSize + 1.5).clamp(12, 26),
                ),
                icon: const Icon(Icons.text_increase_rounded),
              ),
              IconButton(
                key: const ValueKey('novel_workspace_merge_btn'),
                tooltip: '批量小说合并工作室',
                onPressed: () => showPtiloNovelMergeStudioSheet(
                  context,
                  items: [
                    PtiloNovelMergeItem(
                      id: novelId,
                      title: novel?.title ?? current.displayTitle,
                      authorName: novel?.authorName ?? '未知作者',
                      content: novel?.text ?? '',
                      seriesTitle: novel?.seriesTitle,
                    ),
                  ],
                ),
                icon: const Icon(Icons.merge_type_rounded),
              ),
              if (widget.onHandoffNovelToFushi != null) ...[
                const SizedBox(width: 8),
                FilledButton.icon(
                  key: const ValueKey('ptilo_handoff_fushi_novel_btn'),
                  onPressed: () => widget.onHandoffNovelToFushi!(
                    novelId: novelId,
                    title: novel?.title ?? current.displayTitle,
                    contentText: novel?.text ?? '',
                    authorName: novel?.authorName,
                    seriesId: novel?.seriesId?.toString(),
                    seriesTitle: novel?.seriesTitle,
                  ),
                  icon: const Icon(Icons.auto_stories_rounded, size: 18),
                  label: const Text('移交 Fushi 小说阅读器'),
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
                        '气泡工作区「${current.displayTitle}」保活运行中 · 点击小说条目后将自动经纯血 Kotlin 后端拉取完整正文。',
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
