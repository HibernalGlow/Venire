part of '../video_page_surface.dart';

extension _VideoPageFushiDesktop on _VideoPageSurfaceState {
  Widget _fushiDesktopButton(FushiDesktopPlayer player) {
    final strings = _desktopStrings;
    return M3EIconButton(
      tooltip: strings.openFushiDesktop,
      semanticLabel: strings.openFushiDesktop,
      variant: M3EIconButtonVariant.tonal,
      size: M3EIconButtonSize.xs,
      icon: VenireAutoGlyphIcon.fromIconData(Icons.open_in_new),
      onPressed: _openingFushiDesktop ? null : () => _openFushiDesktop(player),
    );
  }

  Translations get _desktopStrings {
    final locale = Localizations.localeOf(context);
    return (locale.languageCode == 'zh' ? AppLocale.zhCn : AppLocale.enUs)
        .translations;
  }

  Future<void> _openFushiDesktop(FushiDesktopPlayer player) async {
    if (_openingFushiDesktop) return;
    final target = widget.target;
    final strings = _desktopStrings;
    _updateState(() => _openingFushiDesktop = true);
    bool isCurrentTarget() =>
        mounted &&
        widget.active &&
        widget.target.progressKey == target.progressKey &&
        widget.target.sourcePath == target.sourcePath &&
        widget.target.entryName == target.entryName;
    try {
      final source = await target.resolveDirectPath();
      if (!mounted || !isCurrentTarget()) return;
      if (source == null || source.isEmpty) {
        _fushiDesktopFeedback(strings.directSourceRequired);
        return;
      }
      final approved = await showVenireDialog<bool>(
        context: context,
        title: strings.openFushiDesktop,
        builder: (_) => Text(strings.openFushiDesktopDescription),
        actionsBuilder: (dialogContext) => [
          M3EButton(
            style: M3EButtonStyle.text,
            onPressed: () => Navigator.of(dialogContext).pop(false),
            child: Text(strings.cancel),
          ),
          M3EButton(
            onPressed: () => Navigator.of(dialogContext).pop(true),
            child: Text(strings.importAndPlay),
          ),
        ],
      );
      if (approved != true || !isCurrentTarget()) return;
      final snapshot = _controller?.snapshot;
      await player.open(
        source: source,
        position: snapshot != null && snapshot.duration > Duration.zero
            ? snapshot.currentTime
            : null,
        headers: _isNetworkPath(source) ? target.headers : const {},
      );
      if (isCurrentTarget()) await _controller?.setPlaying(false);
    } on FushiDesktopOpenException catch (error) {
      if (isCurrentTarget()) {
        _fushiDesktopFeedback(
          error.unsupportedHeaders
              ? strings.unsupportedHeaders
              : strings.openFushiDesktopFailed,
        );
      }
    } on Exception {
      if (isCurrentTarget()) {
        _fushiDesktopFeedback(strings.openFushiDesktopFailed);
      }
    } finally {
      _updateState(() => _openingFushiDesktop = false);
    }
  }

  void _fushiDesktopFeedback(String message) {
    ScaffoldMessenger.maybeOf(context)
        ?.showSnackBar(SnackBar(content: Text(message)));
  }
}
