/// Expressive media metadata inspection sheet.
library;

import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'package:venire_media_player/src/controller/reader_video_controller.dart';
import 'package:venire_media_player/src/subtitle/video_subtitle.dart';
import 'package:venire_media_player/src/view/active_video_scope.dart';

Future<void> showVideoInfoSheet(
  BuildContext context, {
  required ReaderVideoController controller,
  required VideoLabels labels,
  List<SubtitleCandidate> sidecars = const <SubtitleCandidate>[],
}) {
  return VenireAdaptiveSheet.show<void>(
    context: context,
    fitsContent: true,
    detents: const [0.65, 0.88],
    builder: (context, _) => VenireExpressiveThemeBridge(
      child: _VideoInfoSheet(
        controller: controller,
        labels: labels,
        sidecars: sidecars,
      ),
    ),
  );
}

class _VideoInfoSheet extends StatefulWidget {
  const _VideoInfoSheet({
    required this.controller,
    required this.labels,
    required this.sidecars,
  });

  final ReaderVideoController controller;
  final VideoLabels labels;
  final List<SubtitleCandidate> sidecars;

  @override
  State<_VideoInfoSheet> createState() => _VideoInfoSheetState();
}

class _VideoInfoSheetState extends State<_VideoInfoSheet> {
  double? _drift;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _readDrift());
  }

  Future<void> _readDrift() async {
    final transport = widget.controller.transport;
    if (transport == null) return;
    final drift = await transport.avDriftMs();
    if (mounted) setState(() => _drift = drift);
  }

  String _orDash(String? value, VideoLabels labels) =>
      (value == null || value.isEmpty) ? labels.notAvailable : value;

  @override
  Widget build(BuildContext context) {
    final labels = widget.labels;
    final snapshot = widget.controller.snapshot;
    final metadata = widget.controller.transport?.metadata;
    final rows = <(String, String)>[
      (labels.duration, formatVideoTime(snapshot.duration)),
      (labels.position, formatVideoTime(snapshot.currentTime)),
      (
        labels.size,
        metadata == null || metadata.width == 0
            ? labels.notAvailable
            : '${metadata.width}×${metadata.height}',
      ),
      if ((metadata?.rotate ?? 0) != 0)
        (labels.rotation, '${metadata!.rotate}°'),
      (
        labels.dar,
        metadata == null
            ? labels.notAvailable
            : '${metadata.normalizedSar.$1}:${metadata.normalizedSar.$2}',
      ),
      (
        labels.fps,
        metadata?.frameRate == null
            ? labels.notAvailable
            : metadata!.frameRate!.toStringAsFixed(3),
      ),
      (
        labels.bitrate,
        metadata?.bitrateKbps == null
            ? labels.notAvailable
            : '${metadata!.bitrateKbps} kbps',
      ),
      (labels.videoCodec, _orDash(metadata?.videoCodec, labels)),
      (labels.audioCodec, _orDash(metadata?.audioCodec, labels)),
      (
        labels.avDrift,
        _drift == null ? labels.notAvailable : '${_drift!.toStringAsFixed(1)} ms',
      ),
      (labels.loopMode, snapshot.loopMode.name),
      (labels.playbackRate, '${snapshot.playbackRate}x'),
      if (snapshot.abLoop != null)
        (
          labels.abRange,
          '${formatVideoTime(snapshot.abLoop!.a)} – '
          '${formatVideoTime(snapshot.abLoop!.b)}',
        ),
    ];

    final closeTooltip = MaterialLocalizations.of(context).closeButtonTooltip;
    return SafeArea(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 16),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: <Widget>[
            Row(
              children: <Widget>[
                Expanded(
                  child: Text(
                    labels.info,
                    style: Theme.of(context).textTheme.titleLarge,
                  ),
                ),
                M3EIconButton(
                  tooltip: closeTooltip,
                  semanticLabel: closeTooltip,
                  variant: M3EIconButtonVariant.standard,
                  size: M3EIconButtonSize.sm,
                  icon: const GlyphIcon(AppGlyphs.close),
                  onPressed: () => Navigator.of(context).pop(),
                ),
              ],
            ),
            const SizedBox(height: 8),
            Flexible(
              child: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: <Widget>[
                    M3EList(
                      itemCount: rows.length,
                      itemBuilder: (context, index) {
                        final item = rows[index];
                        return M3EListItem(
                          headline: item.$2,
                          overline: item.$1,
                        );
                      },
                    ),
                    if (widget.sidecars.isNotEmpty) ...<Widget>[
                      Padding(
                        padding: const EdgeInsets.fromLTRB(4, 16, 4, 8),
                        child: Text(
                          labels.sidecarSubtitles,
                          style: Theme.of(context).textTheme.titleSmall,
                        ),
                      ),
                      M3EList(
                        itemCount: widget.sidecars.length,
                        itemBuilder: (context, index) {
                          final sidecar = widget.sidecars[index];
                          return M3EListItem(
                            headline: sidecar.label,
                            trailingText: sidecar.format.toUpperCase(),
                          );
                        },
                      ),
                    ],
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
