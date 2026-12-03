import 'package:flutter/material.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';

/// Fushi 隔离模块适配入口：
/// 仅按需接入 upstreams/fushi/packages 下的独立包（fushi_audio / fushi_music / fushi_p2p），
/// 不引入其根 App 的全局 AppModel 与 liquid_glass_widgets。
final class FushiModule implements VenireUiModule {
  FushiModule();

  @override
  ModuleDescriptor get descriptor => const ModuleDescriptor(
        id: 'fushi',
        displayName: 'Fushi',
        summary: '音频 / 视频 / P2P 同步基础设施（独立子包接入）',
        capabilities: {
          ModuleCapability.audioMedia,
          ModuleCapability.videoMedia,
          ModuleCapability.p2pSync,
        },
      );

  @override
  IconData get icon => Icons.headphones_rounded;

  @override
  Future<void> initialize(CapabilityDispatcher dispatcher) async {
    // TODO(stage-fushi): 按需挂载 fushi_audio / fushi_music / fushi_p2p 独立引擎。
  }

  @override
  Future<void> dispose() async {}

  @override
  Future<CapabilityResult> handleCapability(CapabilityRequest request) async {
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
              ],
            ),
          ),
        ),
      ),
    );
  }
}
