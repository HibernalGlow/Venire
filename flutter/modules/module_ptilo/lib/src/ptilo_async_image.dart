import 'dart:io';

import 'package:flutter/foundation.dart' show mapEquals;
import 'package:flutter/material.dart';
import 'package:module_ptilo/i18n/strings.g.dart';
import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:venire_design_system/venire_design_system.dart';

/// 全局图片缓存协调器：
/// - 在连接纯血 Kotlin 守护进程时，通过 `media.fetch_image` 复用 Ptilo 的
///   `PixivNetworkFactory.createImageClient`（含 ECH / DirectSocket / Referer / 磁盘缓存），
///   落盘后用 `Image.file` 直接渲染；
/// - 具备内存路径映射与并发请求去重，避免瀑布流重复拉取同一 URL。
final class PtiloImageCacheCoordinator {
  PtiloImageCacheCoordinator._();

  static final PtiloImageCacheCoordinator instance =
      PtiloImageCacheCoordinator._();

  static const Duration _failureCooldown = Duration(seconds: 60);

  final Map<String, String> _pathByUrl = {};
  final Map<String, Future<String?>> _inFlight = {};
  final Map<String, DateTime> _failedAtByUrl = {};

  String? peekCachedPath(String url) {
    final trimmed = url.trim();
    if (trimmed.isEmpty) return null;
    // Trust in-memory map on UI thread to avoid synchronous stat() jank during
    // masonry scrolling; missing files are evicted lazily in Image.file errorBuilder.
    return _pathByUrl[trimmed];
  }

  bool hasRecentFailure(String url) {
    final trimmed = url.trim();
    if (trimmed.isEmpty) return false;
    final failedAt = _failedAtByUrl[trimmed];
    if (failedAt == null) return false;
    if (DateTime.now().difference(failedAt) >= _failureCooldown) {
      _failedAtByUrl.remove(trimmed);
      return false;
    }
    return true;
  }

  Future<String?> resolveToLocalPath(PtiloCoreClient client, String url) {
    final trimmed = url.trim();
    if (trimmed.isEmpty) return Future.value(null);
    final existing = peekCachedPath(trimmed);
    if (existing != null) return Future.value(existing);
    if (hasRecentFailure(trimmed)) return Future.value(null);

    final active = _inFlight[trimmed];
    if (active != null) return active;

    late final Future<String?> future;
    future = () async {
      try {
        final cached = await client.fetchImageToCache(trimmed);
        if (cached.path.isNotEmpty && File(cached.path).existsSync()) {
          _failedAtByUrl.remove(trimmed);
          _pathByUrl[trimmed] = cached.path;
          return cached.path;
        }
        _failedAtByUrl[trimmed] = DateTime.now();
        return null;
      } catch (_) {
        _failedAtByUrl[trimmed] = DateTime.now();
        return null;
      } finally {
        if (identical(_inFlight[trimmed], future)) {
          _inFlight.remove(trimmed);
        }
      }
    }();
    _inFlight[trimmed] = future;
    return future;
  }

  void evictUrl(String url) {
    final trimmed = url.trim();
    _pathByUrl.remove(trimmed);
    _failedAtByUrl.remove(trimmed);
  }

  void clearFailures() {
    _failedAtByUrl.clear();
  }

  @visibleForTesting
  void resetForTest() {
    _pathByUrl.clear();
    _inFlight.clear();
    _failedAtByUrl.clear();
  }
}

/// 1:1 对齐原版 `PtiloAsyncImage`：
/// 支持纯血 Kotlin ECH 磁盘缓存代理、Pixiv Referer 直连回退、淡入动画与失败重试。
class PtiloAsyncImage extends StatefulWidget {
  const PtiloAsyncImage({
    super.key,
    required this.url,
    required this.client,
    this.fit = BoxFit.cover,
    this.fallbackTopColor,
    this.fallbackBottomColor,
    this.fallbackIcon,
    this.allowRetry = false,
    this.headers,
  });

  final String url;
  final PtiloCoreClient? client;
  final BoxFit fit;
  final Color? fallbackTopColor;
  final Color? fallbackBottomColor;
  final IconData? fallbackIcon;
  final bool allowRetry;
  final Map<String, String>? headers;

  static const Map<String, String> pixivHeaders = {
    'Referer': 'https://app-api.pixiv.net/',
    'User-Agent': 'PixivAndroidApp/5.0.234 (Android 11; Pixel 5)',
  };

  static const Map<String, String> pawchiveHeaders = {
    'Referer': 'https://pawchive.pw/',
    'User-Agent': 'Prisma/4.2.4-beta.2 Flutter local booru browser',
  };

  static bool isPawchiveUrl(String url) {
    final host = Uri.tryParse(url.trim())?.host.toLowerCase() ?? '';
    return host == 'pawchive.pw' || host.endsWith('.pawchive.pw');
  }

  /// 是否应先走 Pixiv Kotlin `media.fetch_image` 缓存代理（Pawchive 与自定义请求头直走 Flutter 网络路径）。
  static bool shouldUseKotlinImageCache(
    String url, {
    Map<String, String>? headers,
  }) {
    final lower = url.trim().toLowerCase();
    final isRemote = lower.startsWith('http://') || lower.startsWith('https://');
    if (!isRemote) return false;
    if (headers != null && headers.isNotEmpty) return false;
    return !isPawchiveUrl(url);
  }

  /// 返回给定 URL 与自定义请求头下实际生效的 HTTP 请求头（用于 Flutter 直连或失败回退）。
  static Map<String, String> effectiveNetworkHeadersFor(
    String url, {
    Map<String, String>? headers,
  }) {
    if (headers != null && headers.isNotEmpty) return headers;
    if (isPawchiveUrl(url)) return pawchiveHeaders;
    return pixivHeaders;
  }

  /// 根据 `LayoutBuilder` 约束宽度与设备像素比计算物理像素 `cacheWidth`，
  /// 避免在卡片或头像容器中按原图尺寸解码。
  static int? computeCacheWidth(double logicalWidth, double devicePixelRatio) {
    if (!logicalWidth.isFinite ||
        logicalWidth <= 0 ||
        !devicePixelRatio.isFinite ||
        devicePixelRatio <= 0) {
      return null;
    }
    return (logicalWidth * devicePixelRatio).ceil();
  }

  @override
  State<PtiloAsyncImage> createState() => _PtiloAsyncImageState();
}

class _PtiloAsyncImageState extends State<PtiloAsyncImage> {
  String? _localPath;
  bool _loading = false;
  bool _kotlinCacheFailed = false;
  int _loadGeneration = 0;
  int _retryAttempt = 0;
  int? _lastCacheWidth;

  String get _normalizedUrl => widget.url.trim();

  bool get _hasRemoteUrl {
    final lower = _normalizedUrl.toLowerCase();
    return lower.startsWith('http://') || lower.startsWith('https://');
  }

  bool get _shouldUseKotlinCache =>
      widget.client?.isLiveKotlinDaemon == true &&
      PtiloAsyncImage.shouldUseKotlinImageCache(
        _normalizedUrl,
        headers: widget.headers,
      );

  Map<String, String> get _effectiveNetworkHeaders =>
      PtiloAsyncImage.effectiveNetworkHeadersFor(
        _normalizedUrl,
        headers: widget.headers,
      );

  @override
  void initState() {
    super.initState();
    _kickoffLoad(fromBuildLifecycle: true);
  }

  @override
  void didUpdateWidget(covariant PtiloAsyncImage oldWidget) {
    super.didUpdateWidget(oldWidget);
    final oldHeaders = oldWidget.headers;
    final newHeaders = widget.headers;
    final headersChanged = !mapEquals(
      (oldHeaders == null || oldHeaders.isEmpty) ? null : oldHeaders,
      (newHeaders == null || newHeaders.isEmpty) ? null : newHeaders,
    );
    if (oldWidget.url.trim() != _normalizedUrl ||
        oldWidget.client != widget.client ||
        headersChanged) {
      _loadGeneration++;
      _localPath = null;
      _loading = false;
      _kotlinCacheFailed = false;
      _retryAttempt = 0;
      _lastCacheWidth = null;
      _kickoffLoad(fromBuildLifecycle: true);
    }
  }

  Future<void> _kickoffLoad({bool fromBuildLifecycle = false}) async {
    if (!_shouldUseKotlinCache) return;
    final client = widget.client!;
    final url = _normalizedUrl;

    final cached = PtiloImageCacheCoordinator.instance.peekCachedPath(url);
    if (cached != null) {
      if (fromBuildLifecycle) {
        _localPath = cached;
        _loading = false;
        _kotlinCacheFailed = false;
      } else if (mounted) {
        setState(() {
          _localPath = cached;
          _loading = false;
          _kotlinCacheFailed = false;
        });
      }
      return;
    }

    if (PtiloImageCacheCoordinator.instance.hasRecentFailure(url)) {
      if (fromBuildLifecycle) {
        _localPath = null;
        _loading = false;
        _kotlinCacheFailed = true;
      } else if (mounted) {
        setState(() {
          _localPath = null;
          _loading = false;
          _kotlinCacheFailed = true;
        });
      }
      return;
    }

    final generation = ++_loadGeneration;
    if (fromBuildLifecycle) {
      _loading = true;
      _kotlinCacheFailed = false;
    } else if (mounted) {
      setState(() {
        _loading = true;
        _kotlinCacheFailed = false;
      });
    }

    final path = await PtiloImageCacheCoordinator.instance.resolveToLocalPath(
      client,
      url,
    );
    if (!mounted || generation != _loadGeneration) return;
    setState(() {
      _localPath = path;
      _loading = false;
      _kotlinCacheFailed = path == null;
    });
  }

  void _handleRetry() {
    final url = _normalizedUrl;
    PtiloImageCacheCoordinator.instance.evictUrl(url);
    final localPath = _localPath;
    if (localPath != null) {
      final fileProvider = FileImage(File(localPath));
      fileProvider.evict();
      ResizeImage.resizeIfNeeded(_lastCacheWidth, null, fileProvider).evict();
    }
    if (_hasRemoteUrl) {
      final networkProvider = NetworkImage(
        url,
        headers: _effectiveNetworkHeaders,
      );
      networkProvider.evict();
      ResizeImage.resizeIfNeeded(
        _lastCacheWidth,
        null,
        networkProvider,
      ).evict();
    }
    setState(() {
      _loadGeneration++;
      _localPath = null;
      _loading = false;
      _kotlinCacheFailed = false;
      _retryAttempt++;
    });
    _kickoffLoad();
  }

  int? _resolveCacheWidth(BuildContext context, BoxConstraints constraints) {
    final dpr =
        MediaQuery.maybeDevicePixelRatioOf(context) ??
        View.maybeOf(context)?.devicePixelRatio ??
        1.0;
    return PtiloAsyncImage.computeCacheWidth(constraints.maxWidth, dpr);
  }

  Widget _buildFallback(BuildContext context, {bool showRetry = false}) {
    final scheme = Theme.of(context).colorScheme;
    final top = widget.fallbackTopColor ?? scheme.surfaceContainerHigh;
    final bottom = widget.fallbackBottomColor ?? scheme.surfaceContainerHighest;
    return DecoratedBox(
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [top, bottom],
        ),
      ),
      child: Center(
        child: showRetry && widget.allowRetry
            ? IconButton.filledTonal(
                tooltip: t.ptilo.retry_loading_images,
                onPressed: _handleRetry,
                icon: const Icon(Icons.refresh_rounded, size: 18),
              )
            : _loading
            ? SizedBox(
                width: 24,
                height: 24,
                child: LoadingIndicatorM3E(
                  color: scheme.primary.withValues(alpha: 0.85),
                ),
              )
            : widget.fallbackIcon != null
            ? Icon(
                widget.fallbackIcon,
                size: 20,
                color: scheme.onSurfaceVariant.withValues(alpha: 0.42),
              )
            : const SizedBox.shrink(),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (!_hasRemoteUrl) {
      return _buildFallback(context);
    }

    if (_localPath != null) {
      return LayoutBuilder(
        builder: (context, constraints) {
          final cacheWidth = _resolveCacheWidth(context, constraints);
          _lastCacheWidth = cacheWidth;
          return Image.file(
            File(_localPath!),
            fit: widget.fit,
            cacheWidth: cacheWidth,
            gaplessPlayback: true,
            frameBuilder: (context, child, frame, wasSynchronouslyLoaded) {
              if (wasSynchronouslyLoaded) return child;
              return AnimatedOpacity(
                opacity: frame == null ? 0.0 : 1.0,
                duration: VenireMotionTheme.of(context).effectiveEffects(context),
                curve: VenireMotionTheme.of(context).effectsCurve,
                child: child,
              );
            },
            errorBuilder: (_, _, _) => _buildFallback(context, showRetry: true),
          );
        },
      );
    }

    if (_shouldUseKotlinCache && !_kotlinCacheFailed) {
      return _buildFallback(context);
    }

    return LayoutBuilder(
      builder: (context, constraints) {
        final cacheWidth = _resolveCacheWidth(context, constraints);
        _lastCacheWidth = cacheWidth;
        return Image.network(
          _normalizedUrl,
          key: _retryAttempt == 0
              ? null
              : ValueKey((_normalizedUrl, _retryAttempt)),
          fit: widget.fit,
          cacheWidth: cacheWidth,
          headers: _effectiveNetworkHeaders,
          gaplessPlayback: true,
          loadingBuilder: (context, child, progress) {
            if (progress == null) return child;
            return _buildFallback(context);
          },
          errorBuilder: (_, _, _) => _buildFallback(context, showRetry: true),
        );
      },
    );
  }
}

/// 圆形画师头像：优先加载真实头像，缺失时回退首字徽标。
class PtiloAvatarImage extends StatelessWidget {
  const PtiloAvatarImage({
    super.key,
    required this.url,
    required this.name,
    required this.client,
    this.size = 24,
    this.backgroundColor,
    this.foregroundColor,
  });

  final String url;
  final String name;
  final PtiloCoreClient? client;
  final double size;
  final Color? backgroundColor;
  final Color? foregroundColor;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final bg = backgroundColor ?? scheme.primaryContainer;
    final fg = foregroundColor ?? scheme.onPrimaryContainer;
    final initial = name.trim().isEmpty ? '?' : name.trim().characters.first;
    final trimmedUrl = url.trim();
    final lowerUrl = trimmedUrl.toLowerCase();

    if (lowerUrl.startsWith('http://') || lowerUrl.startsWith('https://')) {
      return ClipOval(
        child: SizedBox(
          width: size,
          height: size,
          child: PtiloAsyncImage(
            url: trimmedUrl,
            client: client,
            fit: BoxFit.cover,
            fallbackTopColor: bg,
            fallbackBottomColor: bg,
          ),
        ),
      );
    }

    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(color: bg, shape: BoxShape.circle),
      alignment: Alignment.center,
      child: Text(
        initial,
        style: TextStyle(
          color: fg,
          fontSize: (size * 0.48).clamp(8.5, 16.0),
          fontWeight: FontWeight.w700,
        ),
      ),
    );
  }
}
