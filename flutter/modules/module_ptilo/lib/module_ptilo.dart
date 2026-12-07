import 'package:flutter/material.dart';

import 'package:module_ptilo/i18n/strings.g.dart';

import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';

import 'src/ptilo_android_channel_transport.dart';
import 'src/ptilo_interactive_workspace.dart';
import 'src/ptilo_settings_store.dart';

export 'package:ptilo_bridge/ptilo_bridge.dart'
    show
        LoopbackPtiloTransport,
        PtiloCoreClient,
        PtiloCoreTransport,
        PtiloDaemonLocator,
        PtiloNdjsonDaemonTransport;

export 'src/ptilo_android_channel_transport.dart';
export 'src/ptilo_external_detail_widgets.dart';
export 'src/ptilo_interactive_workspace.dart';
export 'src/ptilo_navigation_shell.dart';
export 'src/ptilo_theme_sync.dart';
export 'src/ptilo_workspace_controller.dart';

/// Ptilo 隔离模块适配入口（ADR-0011）：
/// - 后端 100% 保持纯血 Kotlin（CMP 兼容）：Desktop 经 `ptilo-bridge-daemon` NDJSON 守护进程，
///   Android 经 `MethodChannel("org.venire.ptilo/bridge")` 进程内直连 `vendor/ptilo` KMP 核心；
/// - 前端 1:1 复刻原版 Ptilo 全 11 个主导航 Tab、三形态侧栏、自适应瀑布流、多图轮播卡片、
///   气泡工作区、便当详情与快速回顾，并全面复用 Venire 公共组件。
final class PtiloModule implements VenireUiModule, VenireEmbeddedPanelModule {
  PtiloModule({PtiloCoreTransport? transport})
    : _client = PtiloCoreClient(
        transport:
            transport ??
            PtiloAndroidChannelTransport.resolvePlatformTransport(),
      );

  final PtiloCoreClient _client;
  late final settingsStore = PtiloSettingsStore(client: _client);

  PtiloCoreClient get client => _client;

  @override
  ModuleDescriptor get descriptor => ModuleDescriptor(
    id: 'ptilo',
    displayName: 'Ptilo',
    summary: t
        .ptilo
        .pixiv_booru_discovery_pure_kotlin_backend_tri_form_sidebar_bubble_workspace_bento_detail_quick_review,
    capabilities: {
      ModuleCapability.illustDiscovery,
      ModuleCapability.localTagPool,
    },
  );

  @override
  IconData get icon => Icons.auto_awesome_mosaic_rounded;

  @override
  Future<void> initialize(CapabilityDispatcher dispatcher) async {
    await _client.connect();
  }

  @override
  Future<void> dispose() async {
    settingsStore.dispose();
    await settingsStore.flushSettingsWrites();
    await _client.disconnect();
  }

  @override
  Future<CapabilityResult> handleCapability(CapabilityRequest request) async {
    if (request is SearchQueryRequest) {
      return CapabilityResult.ok(
        handledByModuleId: descriptor.id,
        payload: {
          'query': request.query,
          'transport': _client.transport.transportName,
        },
      );
    }
    return CapabilityResult.unhandled(
      t.ptilo.ptilo_does_not_handle_request_runtimetype_yet(
        ph1: request.runtimeType,
      ),
    );
  }

  @override
  Widget buildWorkspace(BuildContext context, CapabilityDispatcher dispatcher) {
    return PtiloInteractiveWorkspace(
      dispatcher: dispatcher,
      client: _client,
      settingsStore: settingsStore,
    );
  }

  /// 作为 Rossi 右泳道嵌入式面板运行（ADR-0011 / ADR-0003）：
  /// 与顶级工作区同一套 Ptilo 子树，仅由宿主泳道接管外部留白与头部。
  @override
  Widget buildEmbeddedPanel(
    BuildContext context,
    CapabilityDispatcher dispatcher,
  ) {
    return PtiloInteractiveWorkspace(
      dispatcher: dispatcher,
      client: _client,
      settingsStore: settingsStore,
      embedded: true,
    );
  }
}
