import 'dart:io';

import 'package:flutter/material.dart';
import 'package:ptilo_jvm/ptilo_jvm.dart';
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

  final Map<String, String> _pathByUrl = {};
  final Map<String, Future<String?>> _inFlight = {};

  String? peekCachedPath(String url) {
    final path = _pathByUrl[url];
    if (path != null && File(path).existsSync()) return path;
    return null;
  }

  Future<String?> resolveToLocalPath(PtiloCoreClient client, String url) {
    final trimmed = url.trim();
    if (trimmed.isEmpty) return Future.value(null);
    final existing = peekCachedPath(trimmed);
    if (existing != null) return Future.value(existing);

    return _inFlight.putIfAbsent(trimmed, () async {
      try {
        final cached = await client.fetchImageToCache(trimmed);
        if (cached.path.isNotEmpty && File(cached.path).existsSync()) {
          _pathByUrl[trimmed] = cached.path;
          return cached.path;
        }
        return null;
      } catch (_) {
        return null;
      } finally {
        _inFlight.remove(trimmed);
      }
    });
  }

  void evictUrl(String url) {
    _pathByUrl.remove(url.trim());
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
  });

  final String url;
  final PtiloCoreClient? client;
  final BoxFit fit;
  final Color? fallbackTopColor;
  final Color? fallbackBottomColor;
  final IconData? fallbackIcon;
  final bool allowRetry;

  @override
  State<PtiloAsyncImage> createState() => _PtiloAsyncImageState();
}

class _PtiloAsyncImageState extends State<PtiloAsyncImage> {
  String? _localPath;
  bool _loading = false;
  bool _failed = false;

  bool get _hasRemoteUrl =>
      widget.url.startsWith('http://') || widget.url.startsWith('https://');

  @override
  void initState() {
    super.initState();
    _kickoffLoad();
  }

  @override
  void didUpdateWidget(covariant PtiloAsyncImage oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.url != widget.url || oldWidget.client != widget.client) {
      _localPath = null;
      _failed = false;
      _kickoffLoad();
    }
  }

  Future<void> _kickoffLoad() async {
    if (!_hasRemoteUrl) return;
    final client = widget.client;
    if (client == null || !client.isLiveKotlinDaemon) return;

    final cached = PtiloImageCacheCoordinator.instance.peekCachedPath(
      widget.url,
    );
    if (cached != null) {
      setState(() {
        _localPath = cached;
        _loading = false;
        _failed = false;
      });
      return;
    }

    setState(() {
      _loading = true;
      _failed = false;
    });

    final path = await PtiloImageCacheCoordinator.instance.resolveToLocalPath(
      client,
      widget.url,
    );
    if (!mounted) return;
    setState(() {
      _localPath = path;
      _loading = false;
      _failed = path == null;
    });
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
                tooltip: '重试加载图片',
                onPressed: () {
                  PtiloImageCacheCoordinator.instance.evictUrl(widget.url);
                  _kickoffLoad();
                },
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
      return Image.file(
        File(_localPath!),
        fit: widget.fit,
        gaplessPlayback: true,
        frameBuilder: (context, child, frame, wasSynchronouslyLoaded) {
          if (wasSynchronouslyLoaded) return child;
          return AnimatedOpacity(
            opacity: frame == null ? 0.0 : 1.0,
            duration: const Duration(milliseconds: 180),
            curve: Curves.easeOut,
            child: child,
          );
        },
        errorBuilder: (_, _, _) => _buildFallback(context, showRetry: true),
      );
    }

    if (widget.client?.isLiveKotlinDaemon == true) {
      return _buildFallback(context, showRetry: _failed);
    }

    return Image.network(
      widget.url,
      fit: widget.fit,
      headers: const {
        'Referer': 'https://app-api.pixiv.net/',
        'User-Agent': 'PixivAndroidApp/5.0.234 (Android 11; Pixel 5)',
      },
      loadingBuilder: (context, child, progress) {
        if (progress == null) return child;
        return _buildFallback(context);
      },
      errorBuilder: (_, _, _) => _buildFallback(context, showRetry: true),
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

    if (url.startsWith('http://') || url.startsWith('https://')) {
      return ClipOval(
        child: SizedBox(
          width: size,
          height: size,
          child: PtiloAsyncImage(
            url: url,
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
