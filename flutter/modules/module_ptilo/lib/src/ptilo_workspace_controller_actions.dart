part of 'ptilo_workspace_controller.dart';

extension PtiloWorkspaceDownloadAndUiActions on PtiloWorkspaceController {
  Future<void> enqueueDownload(PtiloArtworkItem art) async {
    if (isLiveBackend && art.numericId > 0) {
      await _safeCall(() => client.downloadIllustration(art.numericId));
      downloadTasks =
          await _safeCall(() => client.listDownloadTasks()) ?? downloadTasks;
      _notifyWorkspaceListeners();
      return;
    }
    if (downloadTasks.any((t) => t.workId == art.numericId)) return;
    downloadTasks = [
      PtiloDownloadTaskSummary(
        taskId: 'dl_${art.id}_${downloadTasks.length}',
        title: '${art.title} (${art.pageCount}P)',
        workId: art.numericId,
        status: 'downloading',
        outputPath: downloadPathTemplate
            .replaceAll('{source}', art.sourceId)
            .replaceAll('{artist}', art.artistName)
            .replaceAll('{id}', art.id)
            .replaceAll('{title}', art.title)
            .replaceAll('{page}', '0')
            .replaceAll('{ext}', 'png'),
        progress: 0.25,
        totalBytes: art.pageCount * 1600000,
      ),
      ...downloadTasks,
    ];
    _notifyWorkspaceListeners();
  }

  void togglePauseDownload(String taskId) {
    final idx = downloadTasks.indexWhere((t) => t.taskId == taskId);
    if (idx < 0) return;
    final curr = downloadTasks[idx];
    downloadTasks = [
      for (var i = 0; i < downloadTasks.length; i++)
        if (i == idx)
          curr.copyWith(
            status: curr.status == 'paused' ? 'downloading' : 'paused',
          )
        else
          downloadTasks[i],
    ];
    _notifyWorkspaceListeners();
  }

  Future<void> cancelDownload(String taskId) async {
    if (isLiveBackend) {
      await _safeCall(() => client.cancelDownloadTask(taskId));
    }
    downloadTasks = downloadTasks
        .where((t) => t.taskId != taskId)
        .toList(growable: false);
    _notifyWorkspaceListeners();
  }

  void updateDownloadPathTemplate(String template) {
    if (template.trim().isEmpty || template == downloadPathTemplate) return;
    previousPathTemplate = downloadPathTemplate;
    downloadPathTemplate = template.trim();
    _notifyWorkspaceListeners();
  }

  void rollbackDownloadPathTemplate() {
    if (previousPathTemplate == null) return;
    downloadPathTemplate = previousPathTemplate!;
    previousPathTemplate = null;
    _notifyWorkspaceListeners();
  }

  void setDirectNetworkConfig(DirectTransportConfig config) {
    directNetworkConfig = config;
    _notifyWorkspaceListeners();
  }

  void setTranslationStyle(PtiloTranslationDisplayStyle style) {
    translationStyle = style;
    _notifyWorkspaceListeners();
  }

  void toggleTranslationEnabled(bool enabled) {
    translationEnabled = enabled;
    _notifyWorkspaceListeners();
  }

  void toggleDanmakuSpamFilter(bool enabled) {
    danmakuSpamFilterEnabled = enabled;
    _notifyWorkspaceListeners();
  }

  void toggleDanmakuSource(DanmakuSource src, bool selected) {
    if (selected) {
      danmakuSources.add(src);
    } else {
      danmakuSources.remove(src);
    }
    _notifyWorkspaceListeners();
  }
}
