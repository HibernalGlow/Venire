import 'dart:async';
import 'dart:typed_data';

import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_media_player/venire_media_player.dart';
import 'package:venire_source_contracts/venire_source_contracts.dart';

/// Builds the exact mixed-media Reader request shown by a creator work detail.
OpenMediaRequest buildCreatorWorkReaderRequest(
  MediaWork work, {
  ReaderPlaybackSurface? playbackSurface,
}) {
  final pageUrls = <String>[];
  final seenUrls = <String>{};
  void addUrl(String url) {
    if (url.isNotEmpty && seenUrls.add(url)) pageUrls.add(url);
  }

  for (final url in work.resolvedPageUrls) {
    addUrl(url);
  }
  for (final attachment in work.attachments) {
    if (attachment.kind == 'video' ||
        attachment.kind == 'photo' ||
        attachment.kind == 'gif' ||
        CreatorWorkDetailPage.isVideoUrl(attachment.url)) {
      addUrl(attachment.url);
    }
  }
  final videoUrls = <String>{
    for (final url in pageUrls)
      if (CreatorWorkDetailPage.isVideoUrl(url) ||
          work.attachments.any(
            (attachment) => attachment.url == url && attachment.kind == 'video',
          ))
        url,
  };
  final activeSurface =
      playbackSurface != null &&
          playbackSurface.isAvailable &&
          videoUrls.contains(playbackSurface.mediaIdentity)
      ? playbackSurface
      : null;
  final activeIndex = activeSurface == null
      ? 0
      : pageUrls.indexOf(activeSurface.mediaIdentity);
  return OpenMediaRequest(
    sourceId: work.sourceId,
    uri: work.originalUrl.isNotEmpty
        ? work.originalUrl
        : 'venire://${work.sourceId}/work/${work.id}',
    title: work.title,
    pageUrls: pageUrls,
    videoUrls: videoUrls,
    initialPage: activeIndex < 0 ? 0 : activeIndex,
    headers: work.mediaHeaders,
    artistName: work.artistName,
    coverUrl: work.previewUrl,
    tags: work.tags,
    playbackSurface: activeSurface,
    sessionDelegate: activeSurface == null
        ? null
        : ReaderSessionDelegate(
            onReaderClosed: activeSurface.releaseFromReader,
          ),
  );
}

/// 应用内作品详情页：图片 / 图集翻页查看、视频内嵌播放、附件与原站链接。
///
/// 不再跳外部浏览器；外链仅在用户主动点击「原站」时通过 [onOpenLink] 打开。
class CreatorWorkDetailPage extends StatefulWidget {
  const CreatorWorkDetailPage({
    super.key,
    required this.work,
    this.onOpenLink,
    this.onOpenInReader,
    this.onOpenInReaderWithSurface,
  });

  final MediaWork work;
  final void Function(String url)? onOpenLink;

  /// 可选：交给 Rossi 阅读器（OpenMediaRequest）。
  final void Function(BuildContext context, MediaWork work)? onOpenInReader;

  /// 可选：交给 Rossi 阅读器并携带详情页正在显示的同一个视频面。
  final void Function(
    BuildContext context,
    MediaWork work, {
    ReaderPlaybackSurface? playbackSurface,
  })?
  onOpenInReaderWithSurface;

  static bool isVideoUrl(String url) {
    final path = Uri.tryParse(url)?.path.toLowerCase() ?? url.toLowerCase();
    const exts = ['.mp4', '.webm', '.mov', '.m4v', '.mkv', '.avi', '.m3u8'];
    return exts.any(path.endsWith);
  }

  @override
  State<CreatorWorkDetailPage> createState() => _CreatorWorkDetailPageState();
}

class _CreatorWorkDetailPageState extends State<CreatorWorkDetailPage> {
  late final List<String> _videos;
  late final List<String> _images;
  late final List<CreatorPostAttachment> _files;
  VideoSurfacePortalController? _playbackSurface;
  int _videoIndex = 0;

  @override
  void initState() {
    super.initState();
    final w = widget.work;
    final videos = <String>{};
    final images = <String>{};
    for (final u in w.resolvedPageUrls) {
      (CreatorWorkDetailPage.isVideoUrl(u) ? videos : images).add(u);
    }
    final files = <CreatorPostAttachment>[];
    for (final a in w.attachments) {
      if (a.kind == 'video' || CreatorWorkDetailPage.isVideoUrl(a.url)) {
        videos.add(a.url);
      } else if (a.kind == 'photo' || a.kind == 'gif') {
        images.add(a.url);
      } else {
        files.add(a);
      }
    }
    if (images.isEmpty && videos.isEmpty && w.previewUrl.isNotEmpty) {
      images.add(w.previewUrl);
    }
    _videos = videos.where((u) => u.isNotEmpty).toList();
    _images = images.where((u) => u.isNotEmpty).toList();
    _files = files;
    if (_videos.isNotEmpty) {
      _playbackSurface = VideoSurfacePortalController(
        mediaIdentity: _videos[_videoIndex],
      );
    }
  }

  @override
  void dispose() {
    unawaited(_playbackSurface?.releaseSource());
    super.dispose();
  }

  void _openReader(BuildContext context, MediaWork work) {
    final surface = _playbackSurface;
    final callback = widget.onOpenInReaderWithSurface;
    if (callback != null) {
      callback(
        context,
        work,
        playbackSurface: surface?.isAvailable == true ? surface : null,
      );
      return;
    }
    widget.onOpenInReader?.call(context, work);
  }

  Widget _buildVideoSurface() {
    final url = _videos[_videoIndex];
    final surface = VideoPageSurface(key: ValueKey(url), target: _target(url));
    final portal = _playbackSurface;
    if (portal == null) return surface;
    portal.updateMediaIdentity(url);
    return VideoSurfacePortal(controller: portal, child: surface);
  }

  VideoPageTarget _target(String url) => VideoPageTarget(
    sourcePath: url,
    entryName: Uri.tryParse(url)?.pathSegments.lastOrNull ?? url,
    pageIndex: _videoIndex,
    progressKey: '${widget.work.canonicalKey}#$url',
    resolveDirectPath: () async => url,
    readBytes: () async => Uint8List(0),
    headers: widget.work.mediaHeaders,
  );

  void _openImages(int initial) {
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => _ImageGalleryPage(
          urls: _images,
          initialIndex: initial,
          headers: widget.work.mediaHeaders,
          title: widget.work.title,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final w = widget.work;
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final origin = w.sourceUrl;
    return Scaffold(
      body: CustomScrollView(
        slivers: [
          SliverToBoxAdapter(
            child: VenirePageHeader(
              title: w.title.isEmpty ? w.artistName : w.title,
              actions: [
                if ((widget.onOpenInReader != null ||
                        widget.onOpenInReaderWithSurface != null) &&
                    (_images.isNotEmpty || _videos.isNotEmpty))
                  VenirePageHeaderAction(
                    tooltip: '在阅读器中打开',
                    icon: Icons.menu_book_rounded,
                    onPressed: () => _openReader(context, w),
                  ),
                if (widget.onOpenLink != null && origin.isNotEmpty)
                  VenirePageHeaderAction(
                    tooltip: '原站',
                    icon: Icons.open_in_new_rounded,
                    onPressed: () => widget.onOpenLink!(origin),
                  ),
              ],
            ),
          ),
          if (_videos.isNotEmpty)
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(12, 4, 12, 8),
                child: Column(
                  spacing: 8,
                  children: [
                    ClipRRect(
                      borderRadius: BorderRadius.circular(VenireShapes.large),
                      child: AspectRatio(
                        aspectRatio: 16 / 9,
                        child: ColoredBox(
                          color: Colors.black,
                          child: _buildVideoSurface(),
                        ),
                      ),
                    ),
                    if (_videos.length > 1)
                      Wrap(
                        spacing: 6,
                        runSpacing: 6,
                        children: [
                          for (var i = 0; i < _videos.length; i++)
                            ChoiceChip(
                              selected: i == _videoIndex,
                              label: Text('视频 ${i + 1}'),
                              onSelected: (_) =>
                                  setState(() => _videoIndex = i),
                            ),
                        ],
                      ),
                  ],
                ),
              ),
            ),
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 4, 16, 8),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                spacing: 6,
                children: [
                  Text(
                    '${w.artistName} · ${w.sourceDisplayName}',
                    style: theme.textTheme.titleSmall,
                  ),
                  if (w.description.trim().isNotEmpty)
                    SelectableText(
                      w.description,
                      style: theme.textTheme.bodyMedium,
                    ),
                  if (w.tags.isNotEmpty)
                    Wrap(
                      spacing: 6,
                      runSpacing: 6,
                      children: [
                        for (final t in w.tags) Chip(label: Text('#$t')),
                      ],
                    ),
                ],
              ),
            ),
          ),
          if (_images.isNotEmpty)
            SliverPadding(
              padding: const EdgeInsets.symmetric(horizontal: 12),
              sliver: SliverList.separated(
                itemCount: _images.length,
                separatorBuilder: (_, _) => const SizedBox(height: 8),
                itemBuilder: (context, i) => GestureDetector(
                  onTap: () => _openImages(i),
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(VenireShapes.medium),
                    child: CachedNetworkImage(
                      imageUrl: _images[i],
                      httpHeaders: w.mediaHeaders,
                      fit: BoxFit.fitWidth,
                      placeholder: (_, _) => const SizedBox(
                        height: 240,
                        child: Center(child: M3ELoadingIndicator()),
                      ),
                      errorWidget: (_, _, _) => SizedBox(
                        height: 120,
                        child: GlyphIcon(
                          AppGlyphs.brokenImage,
                          color: scheme.onSurfaceVariant,
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          if (_files.isNotEmpty)
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
                child: Text(
                  '附件 (${_files.length})',
                  style: theme.textTheme.titleSmall,
                ),
              ),
            ),
          SliverList.list(
            children: [
              for (final a in _files)
                ListTile(
                  leading: const GlyphIcon(AppGlyphs.attach),
                  title: Text(a.name),
                  subtitle: a.sizeBytes > 0
                      ? Text(
                          '${(a.sizeBytes / (1024 * 1024)).toStringAsFixed(1)} MB · ${a.kind}',
                        )
                      : Text(a.kind),
                  trailing: widget.onOpenLink == null
                      ? null
                      : const GlyphIcon(AppGlyphs.download),
                  onTap: widget.onOpenLink == null || a.url.isEmpty
                      ? null
                      : () => widget.onOpenLink!(a.url),
                ),
            ],
          ),
          const SliverToBoxAdapter(child: SizedBox(height: 32)),
        ],
      ),
    );
  }
}

class _ImageGalleryPage extends StatefulWidget {
  const _ImageGalleryPage({
    required this.urls,
    required this.initialIndex,
    required this.headers,
    required this.title,
  });

  final List<String> urls;
  final int initialIndex;
  final Map<String, String> headers;
  final String title;

  @override
  State<_ImageGalleryPage> createState() => _ImageGalleryPageState();
}

class _ImageGalleryPageState extends State<_ImageGalleryPage> {
  late final PageController _controller = PageController(
    initialPage: widget.initialIndex,
  );
  late int _index = widget.initialIndex;

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    backgroundColor: Colors.black,
    body: Stack(
      children: [
        PageView.builder(
          controller: _controller,
          itemCount: widget.urls.length,
          onPageChanged: (i) => setState(() => _index = i),
          itemBuilder: (_, i) => InteractiveViewer(
            maxScale: 5,
            child: Center(
              child: CachedNetworkImage(
                imageUrl: widget.urls[i],
                httpHeaders: widget.headers,
                fit: BoxFit.contain,
                placeholder: (_, _) =>
                    const Center(child: M3ELoadingIndicator()),
              ),
            ),
          ),
        ),
        Positioned(
          top: 0,
          left: 0,
          right: 0,
          child: VenirePageHeader(
            title: '${_index + 1} / ${widget.urls.length}',
            showBack: true,
          ),
        ),
      ],
    ),
  );
}
