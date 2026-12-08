/// In-process singleflight transfer coordinator so reading, preloading, and
/// downloading the same image, Pixiv Ugoira, or video share one transfer.
class SharedDownloadTransferCoordinator {
  SharedDownloadTransferCoordinator();

  final Map<String, Future<String?>> _inFlight = {};

  bool isInFlight(String key) => _inFlight.containsKey(key);

  Future<String?> resolveOnce(
    String key,
    Future<String?> Function() loader,
  ) {
    final active = _inFlight[key];
    if (active != null) return active;

    late final Future<String?> future;
    future = () async {
      try {
        return await loader();
      } finally {
        if (identical(_inFlight[key], future)) {
          _inFlight.remove(key);
        }
      }
    }();
    _inFlight[key] = future;
    return future;
  }

  void clearForTest() => _inFlight.clear();
}
