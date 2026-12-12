part of '../video_page_surface.dart';

extension _VideoPageWebView on _VideoPageSurfaceState {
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
                        child: Text(widget.labels.retry),
                      ),
                      if (widget.onBackendChanged != null &&
                          widget.settings.playerBackend !=
                              MediaPlayerBackendKind.webview)
                        M3EButton(
                          key: const ValueKey('video-fallback-webview-button'),
                          style: M3EButtonStyle.outlined,
                          size: M3EButtonSize.sm,
                          onPressed: () => widget.onBackendChanged!(
                            MediaPlayerBackendKind.webview,
                          ),
                          child: Text(widget.labels.switchToWebView),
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
