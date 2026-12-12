/// Expressive file list / playlist queue view and modal bottom sheet.
library;

import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'package:venire_media_player/src/contracts/media_player_contracts.dart';
import 'package:venire_media_player/src/controller/reader_video_controller.dart';
import 'package:venire_media_player/src/view/active_video_scope.dart';

Future<void> showMediaPlaylistSheet(
  BuildContext context, {
  required List<MediaPlaylistItem> items,
  required int currentIndex,
  required ValueChanged<int> onSelected,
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
                        labels.playlist,
                        style: Theme.of(context).textTheme.titleLarge,
                      ),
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
                  child: MediaPlaylistView(
                    items: items,
                    currentIndex: currentIndex,
                    labels: labels,
                    onSelected: (index) {
                      Navigator.of(context).pop();
                      onSelected(index);
                    },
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

class MediaPlaylistView extends StatelessWidget {
  const MediaPlaylistView({
    super.key,
    required this.items,
    required this.currentIndex,
    required this.onSelected,
    this.labels = const VideoLabels(),
  });

  final List<MediaPlaylistItem> items;
  final int currentIndex;
  final ValueChanged<int> onSelected;
  final VideoLabels labels;

  @override
  Widget build(BuildContext context) {
    if (items.isEmpty) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Text(
            labels.emptyPlaylist,
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
              color: Theme.of(context).colorScheme.onSurfaceVariant,
            ),
          ),
        ),
      );
    }
    return M3EList.scrollable(
      key: const ValueKey('venire-media-playlist'),
      itemCount: items.length,
      shrinkWrap: true,
      onTap: onSelected,
      itemBuilder: (context, index) {
        final item = items[index];
        final selected = index == currentIndex;
        final durationText = item.duration == null
            ? null
            : formatVideoTime(item.duration!);
        return M3EListItem(
          headline: item.title,
          supportingText: item.subtitle,
          trailingText: durationText,
          selected: selected,
          leading: VenireAutoGlyphIcon.fromIconData(selected ? Icons.play_circle_filled : Icons.movie_outlined),
        );
      },
    );
  }
}
