import 'package:flutter/material.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_novel_reader/venire_novel_reader.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';

/// 小说阅读隔离模块（ADR-0025 §2.4）：只装配 `venire_novel_reader`，
/// 完整透传 [OpenNovelRequest]（标题、作者、简介、插图缓存、会话委托、系列上下章与气泡安全区），
/// 排版与超集偏好由包内 [NovelReaderTypographyPreferences] 持有，不依赖 Fushi。
final class NovelModule
    implements VenireUiModule, VenireEmbeddedNovelReaderProvider {
  NovelModule();

  final NovelReaderTypographyPreferences _preferences =
      NovelReaderTypographyPreferences();

  @visibleForTesting
  NovelReaderTypographyPreferences get preferencesForTest => _preferences;

  @override
  ModuleDescriptor get descriptor => const ModuleDescriptor(
    id: 'novel',
    displayName: '小说',
    summary: 'Night Reader 内核 + Rust 分页小说阅读器（venire_novel_core）',
    capabilities: {ModuleCapability.novelReader},
  );

  @override
  IconData get icon => Icons.menu_book_rounded;

  @override
  Future<void> initialize(CapabilityDispatcher dispatcher) =>
      _preferences.load();

  @override
  Future<void> dispose() async => _preferences.dispose();

  @override
  Widget? buildNovelReader(BuildContext context, OpenNovelRequest request) =>
      NovelReaderView(request: request, preferences: _preferences);

  @override
  Widget? buildNovelReaderSettings(BuildContext context) =>
      NovelTypographySettingsPanel(preferences: _preferences, compact: true);

  @override
  Future<CapabilityResult> handleCapability(CapabilityRequest request) async {
    if (request is OpenNovelRequest) {
      return CapabilityResult.ok(
        handledByModuleId: descriptor.id,
        payload: {'uri': request.uri, 'title': request.title},
      );
    }
    return CapabilityResult.unhandled('Novel 暂不处理 ${request.runtimeType}');
  }

  @override
  Widget buildWorkspace(
    BuildContext context,
    CapabilityDispatcher dispatcher,
  ) => Center(child: Text(descriptor.summary));
}
