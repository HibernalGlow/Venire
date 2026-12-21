import 'dart:async';

import 'package:flutter/material.dart';
import 'package:nsh_flutter_embed/nsh_flutter_embed.dart';
import 'package:module_rossi/src/reader_profile_origin.dart';
import 'package:module_rossi/src/picker_probe.dart';
import 'package:module_rossi/src/rossi_breeze_plugin_bridge.dart';
import 'package:module_rossi/src/rossi_qjs_plugin_host.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';
import 'package:venire_source_contracts/venire_source_contracts.dart';
import 'package:zephyr/config/global/global_setting.dart';
import 'package:zephyr/config/router/router.gr.dart';
import 'package:zephyr/icons/icons.dart';
import 'package:zephyr/main.dart' as full_rossi;
import 'package:zephyr/page/comic_read/view/comic_read.dart';
import 'package:zephyr/page/setting/embedded_reader_settings_panel.dart';
import 'package:zephyr/service/open_intent/open_intents.dart';
import 'package:zephyr/service/download/external_comic_download.dart';
import 'package:zephyr/service/download/web_media_download.dart';
import 'package:zephyr/service/download/rossi_shared_download_site_bridge.dart';
import 'package:zephyr/service/reader/external_reader_chapters.dart';
import 'package:zephyr/service/reader/external_reader_media.dart';
import 'package:zephyr/service/venire_workspace_scope.dart';
import 'package:zephyr/workspace/workspace.dart';

export 'package:module_rossi/src/rossi_breeze_plugin_bridge.dart'
    show RossiBreezePluginBridge;
export 'package:module_rossi/src/rossi_qjs_plugin_host.dart'
    show RossiQjsPluginHost;
export 'package:zephyr/service/app_identity/freya_preferences.dart'
    show installFreyaPreferencesBackend, installFreyaPreferencesBackendAsync;

/// Rossi 隔离模块适配入口：
/// - 真实运行时（`embeddedFullRossi: true`）直接惰性拉起完整 Rossi（Rust `windcore`/FRB 2.12.0 +
///   SQLite + BLoC + 书架 + 泳道工作区 + Breeze JS 插件 + 阅读器），0 阉割嵌入 Venire；
/// - 缓存复用：Rust 编译目标自动走 `zephyr/hook/build.dart` → `/Volumes/BOX/rossi-target/native-assets-hook`；
/// - 原地组件复用：实现 `VenireEmbeddedImageReaderProvider`，直接向 Ptilo 等模块提供可内嵌的 `ComicReadPage` 组件；
/// - 共享 QuickJS 宿主：将 Rossi 唯一的 `rquickjs` 运行时注册到 `VenireQjsPluginHostRegistry`，
///   供 Ptilo / Venire 的外站站点脚本共用同一份引擎与网络策略。
final class RossiModule
    implements
        VenireUiModule,
        VenireEmbeddedImageReaderProvider,
        VenireWebDavAccountProvider {
  RossiModule({this.embeddedFullRossi = true, this.testWebDavCredentials}) {
    if (embeddedFullRossi) {
      final host = RossiQjsPluginHost(
        ensureRuntimeReady: _ensureRossiRuntimeReady,
      );
      _qjsHost = host;
      VenireQjsPluginHostRegistry.instance.registerHost(host);

      final breezeBridge = RossiBreezePluginBridge(
        ensureRuntimeReady: _ensureRossiRuntimeReady,
      );
      _breezeBridge = breezeBridge;
      VenireBreezePluginBridgeRegistry.instance.registerBridge(breezeBridge);

      if (NshComponentHost.enabled) {
        NshComponentHost.install();
      }
    }
  }

  /// 为 true 时挂载完整 Rossi 真身；单元测试无原生动态库环境可传 false 使用轻量测试桩。
  final bool embeddedFullRossi;

  /// 仅用于测试桩模式注入模拟的 Rossi WebDAV 账户。
  final VenireSharedWebDavCredentials? testWebDavCredentials;

  final ValueNotifier<List<OpenMediaRequest>> _handoffQueue = ValueNotifier(
    const [],
  );
  RossiQjsPluginHost? _qjsHost;
  RossiBreezePluginBridge? _breezeBridge;
  Widget? _embeddedRossiApp;
  EmbeddedReaderSettingsCubit? _ptiloReaderSettings;
  WorkspaceReaderTarget? _pendingReaderTarget;
  bool _ptiloPanelRegistered = false;
  int _readerSessionSerial = 0;

  Future<void> _ensureRossiRuntimeReady() async {
    if (!embeddedFullRossi) return;
    _embeddedRossiApp ??= await full_rossi.bootstrapEmbeddedRossiWidget();
  }

  @override
  ModuleDescriptor get descriptor => const ModuleDescriptor(
    id: 'rossi',
    displayName: 'Rossi',
    summary: '漫画阅读器 · 泳道工作区 · Rust 解码与成品页 OCR 翻译',
    capabilities: {ModuleCapability.mangaReader, ModuleCapability.ocrTranslate},
  );

  @override
  IconData get icon => Icons.collections_bookmark_rounded;

  @override
  Future<void> initialize(CapabilityDispatcher dispatcher) async {
    if (!embeddedFullRossi) return;
    _embeddedRossiApp = await full_rossi.bootstrapEmbeddedRossiWidget();
    _ptiloReaderSettings = await full_rossi.openEmbeddedPtiloReaderSettings();
    final host = _qjsHost;
    if (host != null) {
      VenireQjsPluginHostRegistry.instance.registerHost(host);
    }
    final breezeBridge = _breezeBridge;
    if (breezeBridge != null) {
      VenireBreezePluginBridgeRegistry.instance.registerBridge(breezeBridge);
    }
    RossiSharedDownloadSiteBridge.instance.attach();
    if (NshImagePicker.enabled && const bool.fromEnvironment('VENIRE_NSH_E2E')) {
      unawaited(runPickerProbe());
    }
  }

  @override
  Future<void> dispose() async {
    final host = _qjsHost;
    if (host != null) {
      VenireQjsPluginHostRegistry.instance.unregisterHost(host);
      _qjsHost = null;
    }
    final breezeBridge = _breezeBridge;
    if (breezeBridge != null) {
      VenireBreezePluginBridgeRegistry.instance.unregisterBridge(breezeBridge);
      breezeBridge.dispose();
      _breezeBridge = null;
    }
    RossiSharedDownloadSiteBridge.instance.detach();
    _pendingReaderTarget = null;
    if (_ptiloPanelRegistered) {
      WorkspacePanelRegistry.I.unregisterExternalPanel(WorkspacePanelId.ptilo);
      _ptiloPanelRegistered = false;
    }
    _handoffQueue.dispose();
    await _ptiloReaderSettings?.close();
  }

  // The detail and Reader create distinct requests for the same selection.
  // Never use a URL or a title to share a download between windows.
  final _webDownloads = Expando<WebMediaDownload>();

  WebMediaDownload _downloadFor(WebMediaSession session) {
    final existing = _webDownloads[session];
    if (existing != null) return existing;
    final download = WebMediaDownload();
    _webDownloads[session] = download;
    session.onClose(download.close);
    return download;
  }

  ExternalReaderMediaEntry _toExternalEntry(OpenMediaRequest request) {
    final delegate = request.sessionDelegate;
    final webSession = request.sourceId == 'webpage'
        ? request.webMediaSession ?? WebMediaSession()
        : null;
    late final ExternalReaderMediaEntry entry;
    entry = ExternalReaderMediaEntry(
      sourceId: request.sourceId,
      comicId: _extractExternalComicId(request),
      title: (request.title?.trim().isNotEmpty ?? false)
          ? request.title!.trim()
          : request.uri,
      pageUrls: request.pageUrls,
      pageThumbnailPaths: request.pageThumbnailPaths,
      videoUrls: request.videoUrls,
      headers: request.headers,
      imageFileResolver: request.imageFileResolver,
      thumbnailFileResolver: request.thumbnailFileResolver,
      mediaHeadersResolver: request.mediaHeadersResolver,
      artistName: request.artistName,
      coverUrl: request.coverUrl,
      tags: request.tags,
      initialPage: request.initialPage,
      persistInHostHistory: delegate?.persistInHostHistory ?? false,
      initialBookmarked: delegate?.initialBookmarked ?? false,
      initialKept: delegate?.initialKept ?? false,
      initialWatchLater: delegate?.initialWatchLater ?? false,
      onProgressChanged: delegate?.onProgressChanged,
      onReaderClosed: webSession == null
          ? delegate?.onReaderClosed
          : () async {
              webSession.close();
              await delegate?.onReaderClosed?.call();
            },
      onToggleBookmark: delegate?.onToggleBookmark,
      onToggleKeep: delegate?.onToggleKeep,
      onToggleWatchLater: delegate?.onToggleWatchLater,
      onDownload: webSession != null
          ? request.pageUrls.isEmpty || webSession.closed
                ? null
                : () => _downloadFor(webSession).save(entry)
          : request.pageUrls.isNotEmpty
          ? () => ExternalComicDownload.enqueue(entry)
          : delegate?.onDownload,
      onOpenAuthor: delegate?.onOpenAuthor,
      onOpenTag: delegate?.onOpenTag,
      onOpenInBubble: delegate?.onOpenInBubble,
      playbackHandoff: request.playbackHandoff,
      playbackSurface: request.playbackSurface,
    );
    return entry;
  }

  @override
  void cacheImageReaderPalette({
    ColorScheme? colorScheme,
    ColorScheme? lightScheme,
    ColorScheme? darkScheme,
    ThemeMode? themeMode,
  }) {
    if (!embeddedFullRossi) return;
    full_rossi.cacheEmbeddedRossiReaderPalette(
      colorScheme: colorScheme,
      lightScheme: lightScheme,
      darkScheme: darkScheme,
      themeMode: themeMode,
    );
  }

  @override
  Widget? buildImageReader(
    BuildContext context,
    OpenMediaRequest request, {
    ColorScheme? colorScheme,
  }) {
    if (!embeddedFullRossi) return null;
    final target = _targetFor(request);
    return full_rossi.buildEmbeddedRossiReaderWidget(
      _readerPage(target),
      colorScheme: colorScheme,
      isolateNavigator: true,
      navigatorIdentityKey: target.identityKey,
      readerSettings: target.readerSettings,
    );
  }

  WorkspaceReaderTarget _targetFor(OpenMediaRequest request) {
    final first = _toExternalEntry(request);
    final collection = request.collection;

    ExternalReaderChapter toChapter(MediaReaderChapter chapter) =>
        ExternalReaderChapter(
          key: chapter.key,
          title: chapter.title,
          resolve: () async => _toExternalEntry(await chapter.resolve()),
        );

    final loadMore = collection?.loadMore;
    return ExternalReaderMediaRegistry.instance.buildReaderTarget(
      first,
      sessionKey: ++_readerSessionSerial,
      readerSettings: usesPtiloReaderProfile(request)
          ? _ptiloReaderSettings
          : null,
      collection: collection == null || collection.chapters.isEmpty
          ? null
          : ExternalReaderChapterCollection(
              title: collection.title,
              chapters: collection.chapters.map(toChapter).toList(),
              first: first,
              loadFailedLabel: collection.loadFailedLabel,
              loadMore: loadMore == null
                  ? null
                  : () async {
                      final page = await loadMore();
                      return (
                        chapters: page.chapters.map(toChapter).toList(),
                        hasMore: page.hasMore,
                      );
                    },
            ),
    );
  }

  Widget _readerPage(WorkspaceReaderTarget target) => ComicReadPage(
    comicId: target.comicId,
    order: target.order,
    epsNumber: target.epsNumber,
    chapterId: target.chapterId,
    requestId: target.requestId,
    storageChapterId: target.storageChapterId,
    logicalKey: target.logicalKey,
    chapterExtern: target.chapterExtern,
    from: target.from,
    type: target.type,
    comicInfo: target.comicInfo,
    stringSelectCubit: target.stringSelectCubit,
  );

  @override
  Widget? buildImageReaderSettings(
    BuildContext context, {
    String? consumerModuleId,
  }) {
    if (!embeddedFullRossi) {
      return const VenireSurfaceCard(
        margin: EdgeInsets.zero,
        padding: EdgeInsets.zero,
        child: ListTile(
          leading: GlyphIcon(AppGlyphs.openBook, fill: 1.0),
          title: Text('Rossi 图片与漫画阅读器设置（测试桩）'),
        ),
      );
    }
    return full_rossi.buildEmbeddedRossiSettingsCardWidget(
      const EmbeddedReaderSettingsPanel(),
      readerSettings: consumerModuleId == WorkspacePanelId.ptilo
          ? _ptiloReaderSettings
          : null,
    );
  }

  @override
  VenireSharedWebDavCredentials? readSharedWebDavAccount() {
    if (!embeddedFullRossi) {
      final stub = testWebDavCredentials;
      return (stub != null && stub.isConfigured) ? stub : null;
    }
    try {
      // 直接读取 Rossi 全局设置中的 WebDAV 账户，仅在已配置服务器地址时对外暴露。
      // 若 Rossi 尚未初始化（冷启动懒加载阶段），捕获未初始化异常并静默返回 null。
      final webdav = GlobalSettingCubit().state.syncSetting.webdavSetting;
      final host = webdav.host.trim();
      if (host.isEmpty) return null;
      return VenireSharedWebDavCredentials(
        sourceModuleId: descriptor.id,
        sourceDisplayName: descriptor.displayName,
        host: host,
        username: webdav.username.trim(),
        password: webdav.password,
      );
    } catch (_) {
      return null;
    }
  }

  @override
  Future<CapabilityResult> handleCapability(CapabilityRequest request) async {
    if (request is DownloadMediaRequest) {
      if (!embeddedFullRossi)
        return CapabilityResult.unhandled('Rossi download queue unavailable');
      final entry = _toExternalEntry(request.media);
      final saved = request.media.sourceId == 'webpage'
          ? await entry.onDownload?.call() ?? false
          : await ExternalComicDownload.enqueue(entry);
      if (!saved) {
        return CapabilityResult.failed(
          handledByModuleId: descriptor.id,
          error: 'No downloadable pages',
        );
      }
      return CapabilityResult.ok(handledByModuleId: descriptor.id);
    }
    if (request is OpenMediaRequest) {
      if (embeddedFullRossi) {
        if (_isStructuredExternalMedia(request)) {
          final target = _targetFor(request);
          _handoffQueue.value = const [];
          _openExternalMediaTarget(target);
        } else {
          _handoffQueue.value = [request, ..._handoffQueue.value];
          OpenIntents.instance.offer(request.uri);
        }
      } else {
        _handoffQueue.value = [request, ..._handoffQueue.value];
      }
      return CapabilityResult.ok(
        handledByModuleId: descriptor.id,
        payload: {'openedUri': request.uri, 'page': request.initialPage},
      );
    }
    return CapabilityResult.unhandled('Rossi 暂不处理 ${request.runtimeType}');
  }

  bool _isStructuredExternalMedia(OpenMediaRequest request) {
    return usesPtiloReaderProfile(request) ||
        request.sourceId == WorkspacePanelId.ptilo ||
        request.pageUrls.isNotEmpty ||
        request.imageFileResolver != null ||
        request.mediaHeadersResolver != null ||
        request.headers.isNotEmpty;
  }

  String _extractExternalComicId(OpenMediaRequest request) {
    final parsed = Uri.tryParse(request.uri);
    if (parsed != null &&
        (parsed.scheme == WorkspacePanelId.ptilo ||
            (request.sourceId == 'prisma' &&
                parsed.scheme == 'prisma' &&
                parsed.host == 'work' &&
                parsed.pathSegments.length == 1))) {
      final segments = parsed.pathSegments.where((s) => s.isNotEmpty).toList();
      if (segments.isNotEmpty) {
        return segments.last;
      }
      if (parsed.path.isNotEmpty) {
        return parsed.path.replaceAll('/', '');
      }
    }
    return request.uri.replaceAll(RegExp(r'[^a-zA-Z0-9._-]'), '_');
  }

  void _openExternalMediaTarget(WorkspaceReaderTarget target) {
    if (WorkspaceNavigationBridge.instance.openReaderInLane(target)) {
      _pendingReaderTarget = null;
      return;
    }
    if (full_rossi.appRouter.navigatorKey.currentContext != null) {
      _pendingReaderTarget = null;
      if (target.readerSettings != null) {
        unawaited(
          full_rossi.appRouter.pushNativeRoute<void>(
            MaterialPageRoute<void>(
              builder: (_) => full_rossi.buildEmbeddedRossiReaderWidget(
                _readerPage(target),
                isolateNavigator: true,
                navigatorIdentityKey: target.identityKey,
                readerSettings: target.readerSettings,
              )!,
            ),
          ),
        );
        return;
      }
      unawaited(
        full_rossi.appRouter.push(
          ComicReadRoute(
            comicId: target.comicId,
            order: target.order,
            epsNumber: target.epsNumber,
            chapterId: target.chapterId,
            requestId: target.requestId,
            storageChapterId: target.storageChapterId,
            logicalKey: target.logicalKey,
            chapterExtern: target.chapterExtern,
            from: target.from,
            type: target.type,
            comicInfo: target.comicInfo,
            stringSelectCubit: target.stringSelectCubit,
          ),
        ),
      );
      return;
    }
    _pendingReaderTarget = target;
  }

  void _syncExternalPanels(VenireShellController? shell) {
    if (shell == null) return;
    final hasEmbeddedPtilo = shell.modules.any(
      (module) =>
          module is VenireEmbeddedPanelModule &&
          module.descriptor.id == WorkspacePanelId.ptilo,
    );
    if (hasEmbeddedPtilo && !_ptiloPanelRegistered) {
      WorkspacePanelRegistry.I.registerExternalPanel(
        WorkspacePanelDefinition(
          id: WorkspacePanelId.ptilo,
          title: 'Ptilo',
          icon: AppGlyphs.palette,
          side: WorkspacePanelSide.right,
          defaultOrder: 2,
          exclusive: true,
          canMove: true,
          canHide: true,
          acceptsCards: false,
          page: (_) =>
              const EmbeddedExternalPanel(panelId: WorkspacePanelId.ptilo),
        ),
      );
      _ptiloPanelRegistered = true;
    } else if (!hasEmbeddedPtilo && _ptiloPanelRegistered) {
      WorkspacePanelRegistry.I.unregisterExternalPanel(WorkspacePanelId.ptilo);
      _ptiloPanelRegistered = false;
    }
  }

  VenireHostBridge? _buildBridge(BuildContext context) {
    final shell = VenireShellScope.maybeOf(context);
    if (shell == null) return null;
    _syncExternalPanels(shell);
    return VenireHostBridge(
      pickImage: NshImagePicker.enabled ? NshImagePicker.open : null,
      targets: [
        for (final module in shell.modules)
          VenireHostTarget(
            id: module.descriptor.id,
            title: module.descriptor.displayName,
            subtitle: module.descriptor.summary,
            active: module.descriptor.id == shell.activeModuleId,
          ),
      ],
      activeModuleId: shell.activeModuleId,
      onSwitchModule: shell.switchToModule,
      isDarkMode: shell.isDarkMode,
      onToggleThemeMode: shell.toggleThemeMode,
      presets: [
        for (final preset in VenirePalettePreset.values)
          VenireHostPreset(
            id: preset.name,
            label: preset.label(VenireUiStringsScope.of(context)),
            active: preset == shell.preset,
          ),
      ],
      onSelectPreset: (id) {
        final match = VenirePalettePreset.values.firstWhere(
          (p) => p.name == id,
          orElse: () => shell.preset,
        );
        shell.setPreset(match);
      },
      themePackId: shell.themePackId,
      onSelectThemePack: shell.setThemePackId,
      useDynamicColor: shell.useDynamicColor,
      onSetUseDynamicColor: shell.setUseDynamicColor,
      resolveExternalPanel: (panelContext, panelId) {
        if (panelId == WorkspacePanelId.ptilo) {
          return const VenireEmbeddedModuleHost(
            moduleId: WorkspacePanelId.ptilo,
          );
        }
        return null;
      },
    );
  }

  @override
  Widget buildWorkspace(BuildContext context, CapabilityDispatcher dispatcher) {
    final bridge = _buildBridge(context);
    final fullApp = _embeddedRossiApp;
    if (embeddedFullRossi && fullApp != null) {
      if (_pendingReaderTarget != null) {
        WidgetsBinding.instance.addPostFrameCallback((_) {
          final pending = _pendingReaderTarget;
          if (pending == null) return;
          _openExternalMediaTarget(pending);
        });
      }
      final wrapped = Stack(
        children: [
          Positioned.fill(child: fullApp),
          // 若有来自 Ptilo 的跨模块移交任务，在右下角给出统一 VenireStatusBanner 悬浮提示条
          Positioned(
            right: 16,
            bottom: 16,
            child: ValueListenableBuilder<List<OpenMediaRequest>>(
              valueListenable: _handoffQueue,
              builder: (context, items, _) {
                if (items.isEmpty) return const SizedBox.shrink();
                final latest = items.first;
                return VenireExpressiveThemeBridge(
                  child: ConstrainedBox(
                    constraints: const BoxConstraints(maxWidth: 420),
                    child: VenireStatusBanner(
                      icon: Icons.photo_library_outlined,
                      tone: VenireTone.primary,
                      title:
                          '已从 Ptilo 移交：${latest.title ?? latest.uri}（第 ${latest.initialPage + 1} 页）',
                      onDismiss: () => _handoffQueue.value = const [],
                    ),
                  ),
                );
              },
            ),
          ),
        ],
      );
      return bridge == null
          ? wrapped
          : VenireWorkspaceScope(bridge: bridge, child: wrapped);
    }

    // 轻量测试模式占位（供无原生 FFI 的 widget_test 使用）
    final scheme = Theme.of(context).colorScheme;
    final shell = VenireShellScope.maybeOf(context);
    final content = VenireExpressiveThemeBridge(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    'Rossi 漫画阅读与泳道工作区',
                    style: Theme.of(context).textTheme.headlineSmall,
                  ),
                ),
                if (shell != null) ...[
                  VenireMoreMenuButton(
                    key: const ValueKey('rossi_workspace_more_menu'),
                    tooltip: '工作区与主题',
                    itemsBuilder: (_) => [
                      for (final module in shell.modules)
                        VenireMoreMenuItem(
                          icon: module.icon,
                          label: module.descriptor.displayName,
                          checked: module.descriptor.id == shell.activeModuleId,
                          onPressed: () =>
                              shell.switchToModule(module.descriptor.id),
                        ),
                      VenireMoreMenuItem(
                        dividerBefore: true,
                        icon: shell.isDarkMode
                            ? Icons.light_mode_outlined
                            : Icons.dark_mode_outlined,
                        label: shell.isDarkMode ? '切换浅色模式' : '切换深色模式',
                        onPressed: shell.toggleThemeMode,
                      ),
                    ],
                  ),
                  const SizedBox(width: 8),
                  FilledButton.tonalIcon(
                    key: const ValueKey('rossi_open_settings'),
                    onPressed: () => Navigator.of(context).push(
                      MaterialPageRoute<void>(
                        builder: (routeContext) => Scaffold(
                          appBar: AppBar(title: const Text('Venire 工作区')),
                          body: ListView(
                            padding: const EdgeInsets.all(20),
                            children: [
                              for (final module in shell.modules)
                                VenireSurfaceCard(
                                  margin: const EdgeInsets.only(bottom: 10),
                                  padding: EdgeInsets.zero,
                                  selected:
                                      module.descriptor.id ==
                                      shell.activeModuleId,
                                  onTap: () {
                                    Navigator.of(routeContext).pop();
                                    shell.switchToModule(module.descriptor.id);
                                  },
                                  child: ListTile(
                                    title: Text(module.descriptor.displayName),
                                    subtitle: Text(module.descriptor.summary),
                                    trailing: VenireBadge(
                                      label:
                                          module.descriptor.id ==
                                              shell.activeModuleId
                                          ? '当前'
                                          : '切换',
                                      tone:
                                          module.descriptor.id ==
                                              shell.activeModuleId
                                          ? VenireTone.primary
                                          : VenireTone.neutral,
                                      compact: true,
                                    ),
                                  ),
                                ),
                            ],
                          ),
                        ),
                      ),
                    ),
                    icon: const GlyphIcon(AppGlyphs.settings),
                    label: const Text('设置与工作区'),
                  ),
                ],
              ],
            ),
            const SizedBox(height: 12),
            Expanded(
              child: ValueListenableBuilder<List<OpenMediaRequest>>(
                valueListenable: _handoffQueue,
                builder: (context, items, _) {
                  if (items.isEmpty) {
                    return const VenireEmptyState(
                      icon: Icons.menu_book_rounded,
                      title: 'Rossi 测试桩就绪',
                      compact: true,
                    );
                  }
                  return ListView(
                    children: [
                      for (final req in items)
                        VenireSurfaceCard(
                          margin: const EdgeInsets.only(bottom: 10),
                          padding: EdgeInsets.zero,
                          child: ListTile(
                            title: Text(req.title ?? req.uri),
                            subtitle: Text('已无损承接 · ${req.uri}'),
                            trailing: GlyphIcon(
                              AppGlyphs.checkCircle,
                              fill: 1.0,
                              color: scheme.primary,
                            ),
                          ),
                        ),
                    ],
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
    return bridge == null
        ? content
        : VenireWorkspaceScope(bridge: bridge, child: content);
  }
}
