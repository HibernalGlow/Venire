import 'package:flutter/material.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';

/// Fushi 小说阅读器排版与阅读偏好（单源共享：设置页修改后立即在嵌入式小说阅读器中生效）。
final class FushiNovelReaderPreferences extends ChangeNotifier {
  double _fontSize = 17.0;
  double _lineHeight = 1.85;
  bool _autoRestoreProgress = true;

  double get fontSize => _fontSize;
  double get lineHeight => _lineHeight;
  bool get autoRestoreProgress => _autoRestoreProgress;

  void setFontSize(double value) {
    final next = value.clamp(13.0, 28.0);
    if ((next - _fontSize).abs() < 0.01) return;
    _fontSize = next;
    notifyListeners();
  }

  void setLineHeight(double value) {
    final next = value.clamp(1.4, 2.4);
    if ((next - _lineHeight).abs() < 0.01) return;
    _lineHeight = next;
    notifyListeners();
  }

  void setAutoRestoreProgress(bool value) {
    if (value == _autoRestoreProgress) return;
    _autoRestoreProgress = value;
    notifyListeners();
  }
}

/// Fushi 隔离模块适配入口：
/// 仅按需接入 upstreams/fushi/packages 下的独立包（fushi_novel_reader / fushi_audio / fushi_music / fushi_p2p），
/// 不引入其根 App 的全局 AppModel 与 liquid_glass_widgets。
final class FushiModule
    implements VenireUiModule, VenireEmbeddedNovelReaderProvider {
  FushiModule();

  final FushiNovelReaderPreferences _novelPreferences =
      FushiNovelReaderPreferences();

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
    // TODO(stage-fushi): 按需挂载 fushi_novel_reader / fushi_audio / fushi_music / fushi_p2p 独立引擎。
  }

  @override
  Future<void> dispose() async {
    _novelPreferences.dispose();
  }

  @override
  Widget? buildNovelReader(BuildContext context, OpenNovelRequest request) {
    return _FushiEmbeddedNovelReaderView(
      request: request,
      preferences: _novelPreferences,
    );
  }

  @override
  Widget? buildNovelReaderSettings(BuildContext context) {
    return _FushiEmbeddedNovelReaderSettingsPanel(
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
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// Fushi 原地嵌入式小说阅读器设置面板（供 Ptilo「阅读器与操作」设置页直接嵌入，ADR-0015 阶段 4）。
class _FushiEmbeddedNovelReaderSettingsPanel extends StatelessWidget {
  const _FushiEmbeddedNovelReaderSettingsPanel({required this.preferences});

  final FushiNovelReaderPreferences preferences;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return ListenableBuilder(
      listenable: preferences,
      builder: (context, _) => Card(
        margin: EdgeInsets.zero,
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Icon(
                    Icons.auto_stories_rounded,
                    size: 20,
                    color: scheme.primary,
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      'Fushi 小说阅读器排版（统一配置源）',
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                  const Chip(
                    visualDensity: VisualDensity.compact,
                    label: Text('Fushi 直连'),
                  ),
                ],
              ),
              const SizedBox(height: 4),
              Text(
                '字号、行距与断点恢复策略与嵌入式小说阅读器实时同步。',
                style: Theme.of(context).textTheme.bodySmall?.copyWith(
                  color: scheme.onSurfaceVariant,
                ),
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  const Text('正文字号'),
                  Expanded(
                    child: Slider(
                      value: preferences.fontSize,
                      min: 13,
                      max: 28,
                      divisions: 15,
                      label: '${preferences.fontSize.round()}sp',
                      onChanged: preferences.setFontSize,
                    ),
                  ),
                  Text('${preferences.fontSize.round()}sp'),
                ],
              ),
              Row(
                children: [
                  const Text('行间距'),
                  Expanded(
                    child: Slider(
                      value: preferences.lineHeight,
                      min: 1.4,
                      max: 2.4,
                      divisions: 10,
                      label: preferences.lineHeight.toStringAsFixed(2),
                      onChanged: preferences.setLineHeight,
                    ),
                  ),
                  Text(preferences.lineHeight.toStringAsFixed(2)),
                ],
              ),
              SwitchListTile(
                contentPadding: EdgeInsets.zero,
                title: const Text('每次静默自动恢复上次阅读进度'),
                value: preferences.autoRestoreProgress,
                onChanged: preferences.setAutoRestoreProgress,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Fushi 原地嵌入式小说阅读器组件外壳（后续直接挂载 fushi 小说阅读器子包引擎）。
class _FushiEmbeddedNovelReaderView extends StatelessWidget {
  const _FushiEmbeddedNovelReaderView({
    required this.request,
    required this.preferences,
  });

  final OpenNovelRequest request;
  final FushiNovelReaderPreferences preferences;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return ListenableBuilder(
      listenable: preferences,
      builder: (context, _) => Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
            child: Row(
              children: [
                const Chip(
                  visualDensity: VisualDensity.compact,
                  avatar: Icon(Icons.auto_stories_rounded, size: 15),
                  label: Text('Fushi 小说阅读器'),
                ),
                if (request.authorName != null &&
                    request.authorName!.isNotEmpty) ...[
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      request.authorName!,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: Theme.of(context).textTheme.labelMedium?.copyWith(
                        color: scheme.onSurfaceVariant,
                      ),
                    ),
                  ),
                ] else
                  const Spacer(),
                IconButton(
                  tooltip: '缩小字号',
                  onPressed: () =>
                      preferences.setFontSize(preferences.fontSize - 1.5),
                  icon: const Icon(Icons.text_decrease_rounded, size: 18),
                ),
                IconButton(
                  tooltip: '放大字号',
                  onPressed: () =>
                      preferences.setFontSize(preferences.fontSize + 1.5),
                  icon: const Icon(Icons.text_increase_rounded, size: 18),
                ),
                IconButton(
                  tooltip: '调整行距',
                  onPressed: () => preferences.setLineHeight(
                    preferences.lineHeight >= 2.2
                        ? 1.65
                        : preferences.lineHeight + 0.15,
                  ),
                  icon: const Icon(Icons.format_line_spacing_rounded, size: 18),
                ),
              ],
            ),
          ),
          Expanded(
            child: Card(
              margin: EdgeInsets.zero,
              child: SingleChildScrollView(
                padding: const EdgeInsets.symmetric(
                  horizontal: 28,
                  vertical: 22,
                ),
                child: SelectableText(
                  request.contentText,
                  style: TextStyle(
                    fontSize: preferences.fontSize,
                    height: preferences.lineHeight,
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
