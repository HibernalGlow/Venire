part of '../video_page_surface.dart';

extension _VideoPageWebView on _VideoPageSurfaceState {
  String _localizedUntransferableReason(WebMediaTransferRejection rejection) {
    final labels = _effectiveLabels;
    return switch (rejection) {
      WebMediaTransferRejection.blobUrl => labels.untransferableBlob,
      WebMediaTransferRejection.drmProtected => labels.untransferableDrm,
      WebMediaTransferRejection.mseOnly => labels.untransferableMse,
      WebMediaTransferRejection.mediaStreamUrl ||
      WebMediaTransferRejection.dataUrl ||
      WebMediaTransferRejection.unsupportedScheme ||
      WebMediaTransferRejection.empty => labels.untransferableMedia,
    };
  }

  String? _resolveUntransferableTargetReason(
    VideoPageTarget target, {
    String? directPath,
  }) {
    final explicit = target.untransferableReason?.trim();
    if (explicit != null && explicit.isNotEmpty) return explicit;
    final sourceRejection = detectUntransferableSource(
      target.sourcePath,
      mimeType: target.mimeType,
    );
    if (sourceRejection != null) {
      return _localizedUntransferableReason(sourceRejection);
    }
    if (directPath != null) {
      final directRejection = detectUntransferableSource(
        directPath,
        mimeType: target.mimeType,
      );
      if (directRejection != null) {
        return _localizedUntransferableReason(directRejection);
      }
    }
    return null;
  }

  Future<ReaderVideoController?> _claimValidHandoff({
    required VideoPageTarget target,
    required String? directPath,
    required Map<String, String> expectedHeaders,
  }) async {
    final handoff = widget.playbackHandoff;
    if (handoff == null) return null;
    final candidates = <String>[
      target.sourcePath,
      if (directPath != null && directPath != target.sourcePath) directPath,
    ];
    Object? claimed;
    for (final id in candidates) {
      claimed = handoff.claim(id);
      if (claimed != null) break;
    }
    if (claimed == null) {
      await handoff.release();
      return null;
    }
    if (claimed is! ReaderVideoController ||
        claimed.isDisposed ||
        claimed.transport == null ||
        claimed.snapshot.phase == VideoEnginePhase.failed) {
      if (claimed is ReaderVideoController) {
        final staleTransport = claimed.transport;
        claimed.dispose();
        await staleTransport?.close();
      }
      return null;
    }
    final handedHeaders = claimed.handoffHeaders;
    if (handedHeaders != null && !mapEquals(handedHeaders, expectedHeaders)) {
      final staleTransport = claimed.transport;
      claimed.dispose();
      await staleTransport?.close();
      return null;
    }
    return claimed;
  }

  bool get _canFallbackToWebView {
    if (_sourceUntransferable ||
        _activeBackendKind == MediaPlayerBackendKind.webview ||
        isUntransferableFailureMessage(_controller?.snapshot.failureReason) ||
        isUntransferableFailureMessage(_error)) {
      return false;
    }
    final path = _materializedPath;
    if (path != null) {
      return _isHttpOrHttps(path) ||
          (!_isNetworkPath(path) && File(path).existsSync());
    }
    return _isHttpOrHttps(widget.target.sourcePath);
  }

  Widget _buildPlaybackErrorView(
    BuildContext context, {
    required String message,
    String? detail,
  }) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final trimmedDetail = detail?.trim();
    final showDetail =
        trimmedDetail != null &&
        trimmedDetail.isNotEmpty &&
        trimmedDetail != message;
    return ColoredBox(
      color: colors.surface,
      child: Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 420),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              spacing: 10,
              children: <Widget>[
                Text(
                  message,
                  style: theme.textTheme.titleSmall?.copyWith(
                    color: colors.onSurface,
                  ),
                  textAlign: TextAlign.center,
                ),
                if (showDetail)
                  Text(
                    trimmedDetail,
                    key: const ValueKey('video-error-detail'),
                    style: theme.textTheme.bodySmall?.copyWith(
                      color: colors.onSurfaceVariant,
                    ),
                    textAlign: TextAlign.center,
                    maxLines: 3,
                    overflow: TextOverflow.ellipsis,
                  ),
                VenireExpressiveThemeBridge(
                  child: Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    alignment: WrapAlignment.center,
                    children: <Widget>[
                      M3EButton(
                        key: const ValueKey('video-retry-button'),
                        style: M3EButtonStyle.tonal,
                        size: M3EButtonSize.sm,
                        onPressed: _resetForNewTarget,
                        child: Text(_effectiveLabels.retry),
                      ),
                      if (_canFallbackToWebView)
                        M3EButton(
                          key: const ValueKey('video-fallback-webview-button'),
                          style: M3EButtonStyle.outlined,
                          size: M3EButtonSize.sm,
                          onPressed: () =>
                              _switchBackend(MediaPlayerBackendKind.webview),
                          child: Text(_effectiveLabels.switchToWebView),
                        ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
