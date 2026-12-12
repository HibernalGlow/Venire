import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';

final class _FakeReaderProviderModule
    implements VenireUiModule, VenireEmbeddedImageReaderProvider {
  int initCount = 0;
  int buildReaderCount = 0;
  String? settingsConsumer;

  @override
  ModuleDescriptor get descriptor => const ModuleDescriptor(
    id: 'rossi',
    displayName: 'Rossi',
    summary: 'Fake image reader provider',
    capabilities: {ModuleCapability.mangaReader},
  );

  @override
  IconData get icon => Icons.menu_book_rounded;

  @override
  Future<void> initialize(CapabilityDispatcher dispatcher) async {
    initCount += 1;
  }

  @override
  Future<void> dispose() async {}

  @override
  Future<CapabilityResult> handleCapability(CapabilityRequest request) async =>
      const CapabilityResult.ok(handledByModuleId: 'rossi');

  @override
  Widget buildWorkspace(
    BuildContext context,
    CapabilityDispatcher dispatcher,
  ) => const Center(child: Text('Rossi Workspace'));

  @override
  void cacheImageReaderPalette({
    ColorScheme? colorScheme,
    ColorScheme? lightScheme,
    ColorScheme? darkScheme,
    ThemeMode? themeMode,
  }) {}

  @override
  Widget? buildImageReader(
    BuildContext context,
    OpenMediaRequest request, {
    ColorScheme? colorScheme,
  }) {
    buildReaderCount += 1;
    return Scaffold(
      appBar: AppBar(title: Text('EmbeddedReader:${request.title}')),
      body: Center(child: Text('URI:${request.uri}')),
    );
  }

  @override
  Widget? buildImageReaderSettings(
    BuildContext context, {
    String? consumerModuleId,
  }) {
    settingsConsumer = consumerModuleId;
    return const Text('Embedded image reader settings');
  }
}

final class _FakeNovelProviderModule
    implements VenireUiModule, VenireEmbeddedNovelReaderProvider {
  int initCount = 0;
  OpenNovelRequest? receivedRequest;

  @override
  ModuleDescriptor get descriptor => const ModuleDescriptor(
    id: 'fushi',
    displayName: 'Fushi',
    summary: 'Novel reader contract fixture',
    capabilities: {ModuleCapability.novelReader},
  );

  @override
  IconData get icon => Icons.menu_book_rounded;

  @override
  Future<void> initialize(CapabilityDispatcher dispatcher) async {
    initCount += 1;
  }

  @override
  Future<void> dispose() async {}

  @override
  Future<CapabilityResult> handleCapability(CapabilityRequest request) async =>
      const CapabilityResult.unhandled('Expected direct embedding');

  @override
  Widget buildWorkspace(
    BuildContext context,
    CapabilityDispatcher dispatcher,
  ) => const SizedBox.shrink();

  @override
  Widget buildNovelReader(BuildContext context, OpenNovelRequest request) {
    receivedRequest = request;
    return Scaffold(
      body: TextButton(
        key: const ValueKey('fake_novel_report_progress'),
        onPressed: () => request.sessionDelegate?.onProgressChanged?.call(3, 8),
        child: Text(request.title),
      ),
    );
  }

  @override
  Widget? buildNovelReaderSettings(BuildContext context) => null;
}

final class _FakeCallerModule implements VenireUiModule {
  @override
  ModuleDescriptor get descriptor => const ModuleDescriptor(
    id: 'ptilo',
    displayName: 'Ptilo',
    summary: 'Caller module',
    capabilities: {},
  );

  @override
  IconData get icon => Icons.palette_outlined;

  @override
  Future<void> initialize(CapabilityDispatcher dispatcher) async {}

  @override
  Future<void> dispose() async {}

  @override
  Future<CapabilityResult> handleCapability(CapabilityRequest request) async =>
      const CapabilityResult.unhandled('noop');

  @override
  Widget buildWorkspace(BuildContext context, CapabilityDispatcher dispatcher) {
    return Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          ElevatedButton(
            key: const ValueKey('open_pushed_reader'),
            onPressed: () {
              Navigator.of(context).push<void>(
                MaterialPageRoute<void>(
                  builder: (_) => const VenireImageReaderHost(
                    request: OpenMediaRequest(
                      sourceId: 'pixiv',
                      uri: 'ptilo://illust/12345',
                      title: '晨雾中的白面鸮',
                      pageUrls: ['https://example.com/1.jpg'],
                    ),
                  ),
                ),
              );
            },
            child: const Text('打开阅读器'),
          ),
          ElevatedButton(
            key: const ValueKey('open_scope_dialog'),
            onPressed: () {
              showDialog<void>(
                context: context,
                builder: (dialogContext) {
                  final shell = VenireShellScope.maybeOf(dialogContext);
                  return AlertDialog(
                    content: Text(
                      shell == null ? 'NO_SHELL_SCOPE' : 'HAS_SHELL_SCOPE',
                    ),
                  );
                },
              );
            },
            child: const Text('检查弹窗作用域'),
          ),
        ],
      ),
    );
  }
}

void main() {
  testWidgets('image reader settings host forwards the caller identity', (
    tester,
  ) async {
    final rossi = _FakeReaderProviderModule();
    await tester.pumpWidget(
      VenireApp(
        title: 'Venire',
        preferredEntryModuleId: 'ptilo',
        enablePlatformMenuBar: false,
        modules: [rossi, _FakeCallerModule()],
      ),
    );
    await tester.pumpAndSettle();
    final launcher = tester.element(
      find.byKey(const ValueKey('open_pushed_reader')),
    );
    Navigator.of(launcher).push<void>(
      MaterialPageRoute<void>(
        builder: (_) => const Scaffold(
          body: VenireImageReaderSettingsHost(consumerModuleId: 'ptilo'),
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Embedded image reader settings'), findsOneWidget);
    expect(rossi.settingsConsumer, 'ptilo');
  });

  testWidgets(
    'image reader settings host waits for tap when autoInitialize is false',
    (tester) async {
      final rossi = _FakeReaderProviderModule();
      await tester.pumpWidget(
        VenireApp(
          title: 'Venire',
          preferredEntryModuleId: 'ptilo',
          enablePlatformMenuBar: false,
          modules: [rossi, _FakeCallerModule()],
        ),
      );
      await tester.pumpAndSettle();
      final launcher = tester.element(
        find.byKey(const ValueKey('open_pushed_reader')),
      );
      Navigator.of(launcher).push<void>(
        MaterialPageRoute<void>(
          builder: (_) => const Scaffold(
            body: VenireImageReaderSettingsHost(
              consumerModuleId: 'ptilo',
              autoInitialize: false,
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      // 切换进入设置页时不主动冷启动 dormant 状态的 Rossi
      expect(rossi.initCount, 0);
      expect(find.text('Embedded image reader settings'), findsNothing);
      final loadButton = find.byKey(
        const ValueKey('venire_image_reader_settings_lazy_load'),
      );
      expect(loadButton, findsOneWidget);

      // 点击按需加载后再初始化并渲染设置面板
      await tester.tap(loadButton);
      await tester.pumpAndSettle();
      expect(rossi.initCount, 1);
      expect(find.text('Embedded image reader settings'), findsOneWidget);
      expect(rossi.settingsConsumer, 'ptilo');
    },
  );

  testWidgets('VenireApp resolves system and manual colors above all routes', (
    tester,
  ) async {
    const channel = MethodChannel('io.material.plugins/dynamic_color');
    final messenger = tester.binding.defaultBinaryMessenger;
    var reads = 0;
    messenger.setMockMethodCallHandler(channel, (call) async {
      if (call.method != 'getAccentColor') return null;
      reads++;
      return Colors.orange.toARGB32();
    });
    addTearDown(() => messenger.setMockMethodCallHandler(channel, null));
    await tester.pumpWidget(
      VenireApp(
        title: 'Venire',
        enablePlatformMenuBar: false,
        amoledBlack: true,
        modules: [_FakeCallerModule()],
      ),
    );
    await tester.pumpAndSettle();
    BuildContext workspace() =>
        tester.element(find.byKey(const ValueKey('open_scope_dialog')));
    final shell = VenireShellScope.of(workspace());
    final expectedDark = ColorScheme.fromSeed(
      seedColor: Colors.orange,
      brightness: Brightness.dark,
    );
    final expectedLight = ColorScheme.fromSeed(seedColor: Colors.orange);
    expect(Theme.of(workspace()).colorScheme.primary, expectedDark.primary);
    expect(Theme.of(workspace()).colorScheme.surface, Colors.black);
    expect(VenireColorScope.maybeOf(workspace())?.colors.light, expectedLight);
    shell.setPreset(VenirePalettePreset.indigoNight);
    shell.setThemeMode(ThemeMode.light);
    await tester.pumpAndSettle();
    expect(
      Theme.of(workspace()).colorScheme,
      VenireTheme.build(
        brightness: Brightness.light,
        preset: VenirePalettePreset.indigoNight,
      ).colorScheme,
    );
    shell.setPreset(VenirePalettePreset.system);
    await tester.pumpAndSettle();
    expect(Theme.of(workspace()).colorScheme, expectedLight);
    expect(reads, 1);
  });

  testWidgets(
    'VenireApp 推入根 Navigator 全屏路由时，VenireImageReaderHost 可读取 VenireShellScope 并惰性初始化 Rossi',
    (tester) async {
      final rossi = _FakeReaderProviderModule();
      final ptilo = _FakeCallerModule();

      await tester.pumpWidget(
        VenireApp(
          title: 'Venire',
          preferredEntryModuleId: 'ptilo',
          enablePlatformMenuBar: false,
          modules: [rossi, ptilo],
        ),
      );
      await tester.pumpAndSettle();

      // 入口是 ptilo，此时 rossi 仍处于 dormant
      expect(rossi.initCount, 0);

      // 推入独立全屏路由 VenireImageReaderHost（此前会因 VenireShellScope 在 home 内而丢失）
      await tester.tap(find.byKey(const ValueKey('open_pushed_reader')));
      await tester.pumpAndSettle();

      expect(rossi.initCount, 1);
      expect(rossi.buildReaderCount, 1);
      expect(find.text('当前分发壳未装配图片阅读器组件（Rossi）'), findsNothing);
      expect(find.text('EmbeddedReader:晨雾中的白面鸮'), findsOneWidget);
      expect(find.text('URI:ptilo://illust/12345'), findsOneWidget);

      // 触发全局主题切换导致 VenireShellScope 通知时，不应重复重建阅读器实例
      final readerCtx = tester.element(find.byType(VenireImageReaderHost));
      VenireShellScope.of(readerCtx).toggleThemeMode();
      await tester.pumpAndSettle();
      expect(rossi.buildReaderCount, 1);
    },
  );

  testWidgets(
    'Venire embeds the Fushi provider and preserves the source session',
    (tester) async {
      final fushi = _FakeNovelProviderModule();
      final ptilo = _FakeCallerModule();
      (int, int)? progress;
      final request = OpenNovelRequest(
        sourceId: 'pixiv',
        uri: 'ptilo://novel/301',
        title: 'External novel',
        contentText: 'Text passed to the provider',
        initialPage: 2,
        sessionDelegate: ReaderSessionDelegate(
          onProgressChanged: (page, total) => progress = (page, total),
        ),
      );
      await tester.pumpWidget(
        VenireApp(
          title: 'Venire',
          preferredEntryModuleId: 'fushi',
          enablePlatformMenuBar: false,
          modules: [ptilo],
          embeddedModules: [fushi],
        ),
      );
      await tester.pumpAndSettle();
      final caller = find.byKey(const ValueKey('open_pushed_reader'));
      final callerContext = tester.element(caller);
      final shell = VenireShellScope.of(callerContext);
      expect(shell.modules, [ptilo]);
      await shell.switchToModule('fushi');
      expect(shell.activeModuleId, 'ptilo');
      expect(fushi.initCount, 0);
      final navigator = Navigator.of(callerContext);
      final route = navigator.push<void>(
        MaterialPageRoute<void>(
          builder: (_) => VenireNovelReaderHost(request: request),
        ),
      );
      await tester.pumpAndSettle();
      expect(fushi.initCount, 1);
      expect(fushi.receivedRequest, same(request));
      expect(
        fushi.receivedRequest!.sessionDelegate!.persistInHostHistory,
        isFalse,
      );
      await tester.tap(
        find.byKey(const ValueKey('fake_novel_report_progress')),
      );
      expect(progress, (3, 8));
      navigator.pop();
      await tester.pumpAndSettle();
      await route;
      expect(caller, findsOneWidget);
      expect(find.byType(VenireNovelReaderHost), findsNothing);
    },
  );

  testWidgets('未装配图片阅读器组件时，独立路由下的 VenireImageReaderHost 仍提供带返回栏的 Scaffold', (
    tester,
  ) async {
    await tester.pumpWidget(
      VenireApp(
        title: 'Ptilo Only',
        preferredEntryModuleId: 'ptilo',
        enablePlatformMenuBar: false,
        modules: [_FakeCallerModule()],
      ),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.byKey(const ValueKey('open_pushed_reader')));
    await tester.pumpAndSettle();

    expect(find.text('当前分发壳未装配图片阅读器组件（Rossi）'), findsOneWidget);
    expect(
      find.descendant(
        of: find.byType(VenireImageReaderHost),
        matching: find.byType(Scaffold),
      ),
      findsOneWidget,
    );
  });

  testWidgets('VenireApp 弹窗与模态层也能直接继承 VenireShellScope', (tester) async {
    await tester.pumpWidget(
      VenireApp(
        title: 'Venire',
        preferredEntryModuleId: 'ptilo',
        enablePlatformMenuBar: false,
        modules: [_FakeCallerModule()],
      ),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.byKey(const ValueKey('open_scope_dialog')));
    await tester.pumpAndSettle();

    expect(find.text('HAS_SHELL_SCOPE'), findsOneWidget);
  });
}
