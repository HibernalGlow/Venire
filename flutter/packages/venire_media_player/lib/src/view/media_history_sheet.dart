/// Expressive playback history list view and modal bottom sheet.
library;

import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'package:venire_media_player/src/controller/reader_video_controller.dart';
import 'package:venire_media_player/src/service/video_progress_store.dart';
import 'package:venire_media_player/src/view/active_video_scope.dart';

Future<void> showMediaHistorySheet(
  BuildContext context, {
  required List<MediaPlaybackHistoryEntry> entries,
  required ValueChanged<MediaPlaybackHistoryEntry> onResume,
  ValueChanged<MediaPlaybackHistoryEntry>? onRemove,
  VoidCallback? onClear,
  VideoLabels labels = const VideoLabels(),
}) {
  return VenireAdaptiveSheet.show<void>(
    context: context,
    fitsContent: true,
    detents: const [0.65, 0.88],
    builder: (context, _) => VenireExpressiveThemeBridge(
      child: SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 16),
          child: ConstrainedBox(
            constraints: BoxConstraints(
              maxHeight: MediaQuery.sizeOf(context).height * 0.65,
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: <Widget>[
                Row(
                  children: <Widget>[
                    Expanded(
                      child: Text(
                        labels.history,
                        style: Theme.of(context).textTheme.titleLarge,
                      ),
                    ),
                    if (onClear != null && entries.isNotEmpty)
                      M3EButton(
                        style: M3EButtonStyle.text,
                        size: M3EButtonSize.xs,
                        onPressed: () {
                          Navigator.of(context).pop();
                          onClear();
                        },
                        child: Text(labels.clearHistory),
                      ),
                    M3EIconButton(
                      tooltip:
                          MaterialLocalizations.of(context).closeButtonTooltip,
                      semanticLabel:
                          MaterialLocalizations.of(context).closeButtonTooltip,
                      variant: M3EIconButtonVariant.standard,
                      size: M3EIconButtonSize.sm,
                      icon: const GlyphIcon(AppGlyphs.close),
                      onPressed: () => Navigator.of(context).pop(),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Flexible(
                  child: MediaHistoryView(
                    entries: entries,
                    labels: labels,
                    onResume: (entry) {
                      Navigator.of(context).pop();
                      onResume(entry);
                    },
                    onRemove: onRemove,
                    onClear: null,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    ),
  );
}

class MediaHistoryView extends StatelessWidget {
  const MediaHistoryView({
    super.key,
    required this.entries,
    required this.onResume,
    this.onRemove,
    this.onClear,
    this.labels = const VideoLabels(),
  });

  final List<MediaPlaybackHistoryEntry> entries;
  final ValueChanged<MediaPlaybackHistoryEntry> onResume;
  final ValueChanged<MediaPlaybackHistoryEntry>? onRemove;
  final VoidCallback? onClear;
  final VideoLabels labels;

  @override
  Widget build(BuildContext context) {
    if (entries.isEmpty) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Text(
            labels.emptyHistory,
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
              color: Theme.of(context).colorScheme.onSurfaceVariant,
            ),
          ),
        ),
      );
    }
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: <Widget>[
        if (onClear != null)
          Align(
            alignment: Alignment.centerRight,
            child: M3EButton(
              style: M3EButtonStyle.text,
              size: M3EButtonSize.xs,
              onPressed: onClear,
              child: Text(labels.clearHistory),
            ),
          ),
        Flexible(
          child: M3EList.scrollable(
            key: const ValueKey('venire-media-history'),
            itemCount: entries.length,
            shrinkWrap: true,
            onTap: (index) => onResume(entries[index]),
            itemBuilder: (context, index) {
              final entry = entries[index];
              final progressText =
                  '${formatVideoTime(entry.position)} / ${formatVideoTime(entry.duration)}';
              return M3EListItem(
                headline: entry.title,
                supportingText: entry.completed
                    ? '$progressText · ${labels.completedTag}'
                    : progressText,
                overline: entry.subtitle,
                leading: const GlyphIcon(AppGlyphs.history),
                trailing: onRemove == null
                    ? null
                    : M3EIconButton(
                        tooltip: labels.removeEntry,
                        semanticLabel: '${labels.removeEntry} ${entry.title}',
                        variant: M3EIconButtonVariant.standard,
                        size: M3EIconButtonSize.xs,
                        icon: const GlyphIcon(AppGlyphs.delete),
                        onPressed: () => onRemove!(entry),
                      ),
              );
            },
          ),
        ),
      ],
    );
  }
}
