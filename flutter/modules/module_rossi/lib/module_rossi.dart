import 'package:flutter/material.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';
import 'package:zephyr/main.dart' as full_rossi;
import 'package:zephyr/service/open_intent/open_intents.dart';
import 'package:zephyr/service/venire_workspace_scope.dart';

/// Rossi 隔离模块适配入口：
/// - 真实运行时（`embeddedFullRossi: true`）直接惰性拉起完整 Rossi（Rust `windcore`/FRB 2.12.0 +
///   SQLite + BLoC + 书架 + 泳道工作区 + Breeze JS 插件 + 阅读器），0 阉割嵌入 Venire；
/// - 缓存复用：Rust 编译目标自动走 `zephyr/hook/build.dart` → `/Volumes/BOX/rossi-target/native-assets-hook`；
/// - 跨模块能力：向外提供 `mangaReader` 与 `ocrTranslate`，实时承接 Ptilo 移交的无损看图任务。
final class RossiModule implements VenireUiModule {
  RossiModule({this.embeddedFullRossi = true});

  /// 为 true 时挂载完整 Rossi 真身；单元测试无原生动态库环境可传 false 使用轻量测试桩。
  final bool embeddedFullRossi;

  final ValueNotifier<List<OpenMediaRequest>> _handoffQueue = ValueNotifier(
    const [],
  );
  Widget? _embeddedRossiApp;

  @override
  ModuleDescriptor get descriptor => const ModuleDescriptor(
    id: 'rossi',
    displayName: 'Rossi',
    summary: '漫画阅读器 · 泳道工作区 · Rust 解码与成品页 OCR 翻译',
    capabilities: {
      ModuleCapability.mangaReader,
      ModuleCapability.ocrTranslate,
    },
  );

  @override
  IconData get icon => Icons.menu_book_rounded;

  @override
  Future<void> initialize(CapabilityDispatcher dispatcher) async {
    if (!embeddedFullRossi) return;
    _embeddedRossiApp = await full_rossi.bootstrapEmbeddedRossiWidget();
  }

  @override
  Future<void> dispose() async {
    _handoffQueue.dispose();
  }

  @override
  Future<CapabilityResult> handleCapability(CapabilityRequest request) async {
    if (request is OpenMediaRequest) {
      _handoffQueue.value = [request, ..._handoffQueue.value];
      if (embeddedFullRossi) {
        OpenIntents.instance.offer(request.uri);
      }
      return CapabilityResult.ok(
        handledByModuleId: descriptor.id,
        payload: {'openedUri': request.uri, 'page': request.initialPage},
      );
    }
    return CapabilityResult.unhandled('Rossi 暂不处理 ${request.runtimeType}');
  }

  VenireHostBridge? _buildBridge(BuildContext context) {
    final shell = VenireShellScope.maybeOf(context);
    if (shell == null) return null;
    return VenireHostBridge(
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
            label: preset.label,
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
    );
  }

  @override
  Widget buildWorkspace(BuildContext context, CapabilityDispatcher dispatcher) {
    final bridge = _buildBridge(context);
    final fullApp = _embeddedRossiApp;
    if (embeddedFullRossi && fullApp != null) {
      final wrapped = Stack(
        children: [
          Positioned.fill(child: fullApp),
          // 若有来自 Ptilo 的跨模块移交任务，在右下角给出非侵入悬浮提示条
          Positioned(
            right: 16,
            bottom: 16,
            child: ValueListenableBuilder<List<OpenMediaRequest>>(
              valueListenable: _handoffQueue,
              builder: (context, items, _) {
                if (items.isEmpty) return const SizedBox.shrink();
                final latest = items.first;
                final scheme = Theme.of(context).colorScheme;
                return Material(
                  color: scheme.primaryContainer,
                  elevation: 4,
                  borderRadius: BorderRadius.circular(16),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 14,
                      vertical: 10,
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(
                          Icons.photo_library_outlined,
                          size: 18,
                          color: scheme.onPrimaryContainer,
                        ),
                        const SizedBox(width: 8),
                        Text(
                          '已从 Ptilo 移交：${latest.title ?? latest.uri}（第 ${latest.initialPage + 1} 页）',
                          style: Theme.of(context).textTheme.labelMedium
                              ?.copyWith(color: scheme.onPrimaryContainer),
                        ),
                        const SizedBox(width: 6),
                        IconButton(
                          icon: const Icon(Icons.close, size: 16),
                          padding: EdgeInsets.zero,
                          constraints: const BoxConstraints.tightFor(
                            width: 24,
                            height: 24,
                          ),
                          onPressed: () => _handoffQueue.value = const [],
                        ),
                      ],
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
    final content = Padding(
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
              if (shell != null)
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
                              Card(
                                child: ListTile(
                                  title: Text(module.descriptor.displayName),
                                  subtitle: Text(module.descriptor.summary),
                                  trailing:
                                      module.descriptor.id ==
                                          shell.activeModuleId
                                      ? const Text('当前')
                                      : const Text('切换'),
                                  onTap: () {
                                    Navigator.of(routeContext).pop();
                                    shell.switchToModule(module.descriptor.id);
                                  },
                                ),
                              ),
                          ],
                        ),
                      ),
                    ),
                  ),
                  icon: const Icon(Icons.settings_outlined),
                  label: const Text('设置与工作区'),
                ),
            ],
          ),
          const SizedBox(height: 12),
          Expanded(
            child: ValueListenableBuilder<List<OpenMediaRequest>>(
              valueListenable: _handoffQueue,
              builder: (context, items, _) {
                if (items.isEmpty) {
                  return const Center(child: Text('Rossi 测试桩就绪'));
                }
                return ListView(
                  children: [
                    for (final req in items)
                      Card(
                        child: ListTile(
                          title: Text(req.title ?? req.uri),
                          subtitle: Text('已无损承接 · ${req.uri}'),
                          trailing: Icon(
                            Icons.check_circle,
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
    );
    return bridge == null
        ? content
        : VenireWorkspaceScope(bridge: bridge, child: content);
  }
}
