import 'package:flutter/material.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';

import 'src/fushi_novel_reader_preferences.dart';
import 'src/fushi_novel_reader_settings_panel.dart';
import 'src/fushi_novel_reader_view.dart';
import 'src/fushi_rust_novel_reader_view.dart';

export 'src/fushi_novel_reader_preferences.dart';
export 'src/fushi_novel_reader_view.dart'
    show FushiNovelPage, parseFushiNovelPages;

/// Fushi 隔离模块适配入口：
/// 仅按需接入 upstreams/fushi/packages 下的独立包（fushi_novel_reader / fushi_audio / fushi_music / fushi_p2p），
/// 不引入其根 App 的全局 AppModel 与 liquid_glass_widgets。
final class FushiModule
    implements VenireUiModule, VenireEmbeddedNovelReaderProvider {
  FushiModule();

  final FushiNovelReaderPreferences _novelPreferences =
      FushiNovelReaderPreferences();

  @visibleForTesting
  FushiNovelReaderPreferences get novelPreferencesForTest => _novelPreferences;

  @override
  ModuleDescriptor get descriptor => const ModuleDescriptor(
    id: 'fushi',
    displayName: 'Fushi',
    summary: '小说阅读 / 音频 / 视频 / P2P 同步基础设施（独立子包接入）',
    capabilities: {
      ModuleCapability.novelReader,
      ModuleCapability.audioMedia,
      ModuleCapability.videoMedia,
      ModuleCapability.p2pSync,
    },
  );

  @override
  IconData get icon => Icons.headphones_rounded;

  @override
  Future<void> initialize(CapabilityDispatcher dispatcher) async {
    // 按需挂载 fushi_novel_reader / fushi_audio / fushi_music / fushi_p2p 独立引擎。
  }

  @override
  Future<void> dispose() async {
    _novelPreferences.dispose();
  }

  @override
  Widget? buildNovelReader(BuildContext context, OpenNovelRequest request) {
    return ListenableBuilder(
      listenable: _novelPreferences,
      builder: (context, _) {
        final engine = _novelPreferences.engine;
        return KeyedSubtree(
          key: ValueKey(engine),
          child: engine == FushiNovelReaderEngine.rust
              ? FushiRustNovelReaderView(request: request)
              : FushiEmbeddedNovelReaderView(
                  request: request,
                  preferences: _novelPreferences,
                ),
        );
      },
    );
  }

  @override
  Widget? buildNovelReaderSettings(BuildContext context) {
    return FushiEmbeddedNovelReaderSettingsPanel(
      preferences: _novelPreferences,
    );
  }

  @override
  Future<CapabilityResult> handleCapability(CapabilityRequest request) async {
    if (request is OpenNovelRequest) {
      return CapabilityResult.ok(
        handledByModuleId: descriptor.id,
        payload: {
          'uri': request.uri,
          'title': request.title,
          'authorName': request.authorName,
          'initialPage': request.initialPage,
        },
      );
    }
    return CapabilityResult.unhandled('Fushi 暂不处理 ${request.runtimeType}');
  }

  @override
  Widget buildWorkspace(BuildContext context, CapabilityDispatcher dispatcher) {
    return Center(
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 520),
        child: Card(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Fushi 基础设施模块已隔离就绪',
                  style: Theme.of(context).textTheme.headlineSmall,
                ),
                const SizedBox(height: 8),
                Text(descriptor.summary),
                const SizedBox(height: 16),
                const Text('• 隔离策略：仅消费 packages/fushi_* 独立包，屏蔽液态玻璃 UI'),
                const SizedBox(height: 6),
                const Text(
                  '• 小说阅读器：支持 [newpage]/[chapter] 分页目录、护眼配色、TTS 朗读与进度断点恢复',
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
