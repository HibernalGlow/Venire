import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_network_direct/venire_network_direct.dart';

import 'ptilo_settings_sections.dart';
import 'ptilo_settings_store.dart';
import 'ptilo_workspace_controller.dart';

/// 1:1 复刻原版 `PtiloNetworkSettingsDetailPane.kt` 与 `PixivConnectionSettings` 全部 14 个字段：
/// - 连接方式与直连策略（`pixivNetworkPolicy` + Venire Rust rhttp 免代理直连多通道）
/// - 直连开关（`directConnect`）、安全 DNS（`useSecureDns`）、读图超时（`imageReadTimeout` / `imageReadTimeoutSeconds`）、
///   卡顿重试（`imageLoadRetryOnStall`）、无 SNI 回退（`allowInsecureNoSniImageTls`）
/// - 完整 5 档图床镜像（`imageHostMode` + `customImageHost`）
/// - 反代与桌面代理（`appApiProxy`、`githubProxy`、`desktopProxyType`、`desktopProxyHost`、`desktopProxyPort`）
/// - 真实 Kotlin 后端诊断（`system.diagnostics`）与多图源快捷入口
class PtiloNetworkSettingsPane extends StatefulWidget {
  const PtiloNetworkSettingsPane({
    super.key,
    required this.controller,
    required this.settingsStore,
    this.onBack,
    this.onOpenBooruSources,
  });

  final PtiloWorkspaceController controller;
  final PtiloSettingsStore settingsStore;
  final VoidCallback? onBack;
  final VoidCallback? onOpenBooruSources;

  @override
  State<PtiloNetworkSettingsPane> createState() =>
      _PtiloNetworkSettingsPaneState();
}

class _PtiloNetworkSettingsPaneState extends State<PtiloNetworkSettingsPane> {
  late final TextEditingController _customHostCtrl;
  late final TextEditingController _appApiProxyCtrl;
  late final TextEditingController _githubProxyCtrl;
  late final TextEditingController _proxyHostCtrl;
  late final TextEditingController _proxyPortCtrl;

  static const _imageHostModes = [
    ('PIXIV', '官方原生（i.pximg.net）', 0),
    ('PIXIV_CAT', 'pixiv.cat 镜像', 1),
    ('PIXIV_RE', 'pixiv.re 镜像', 2),
    ('PIXIV_NL', 'pixiv.nl 镜像', 3),
    ('CUSTOM', '自定义图床域名', 4),
  ];

  static const _proxyTypes = [
    ('SYSTEM', '跟随系统'),
    ('DIRECT', '直连（无代理）'),
    ('HTTP', 'HTTP 代理'),
    ('SOCKS5', 'SOCKS5 代理'),
  ];

  static const _policyModes = [
    ('AUTO', '自动协商'),
    ('PIPIXIV_ECH', 'PiPixiv ECH'),
    ('SHAFT_QUIC', 'Shaft QUIC'),
    ('COMPAT_DIRECT', '兼容直连'),
  ];

  @override
  void initState() {
    super.initState();
    final s = widget.settingsStore;
    _customHostCtrl = TextEditingController(
      text: s.stringValue('network.customImageHost', ''),
    );
    _appApiProxyCtrl = TextEditingController(
      text: s.stringValue('network.appApiProxy', ''),
    );
    _githubProxyCtrl = TextEditingController(
      text: s.stringValue('network.githubProxy', ''),
    );
    _proxyHostCtrl = TextEditingController(
      text: s.stringValue('network.desktopProxyHost', '127.0.0.1'),
    );
    _proxyPortCtrl = TextEditingController(
      text: s.intValue('network.desktopProxyPort', 7890).toString(),
    );
  }

  @override
  void dispose() {
    _customHostCtrl.dispose();
    _appApiProxyCtrl.dispose();
    _githubProxyCtrl.dispose();
    _proxyHostCtrl.dispose();
    _proxyPortCtrl.dispose();
    super.dispose();
  }

  Future<void> _setImageTimeout(int seconds) async {
    final clamped = seconds.clamp(5, 60);
    await widget.settingsStore.setValue('network.imageReadTimeout', clamped);
    await widget.settingsStore.setValue(
      'network.imageReadTimeoutSeconds',
      clamped,
    );
  }

  @override
  Widget build(BuildContext context) {
    final store = widget.settingsStore;
    final directConnect = store.boolValue('network.direct_connect', false);
    final useSecureDns = store.boolValue('network.secure_dns', true);
    final imageHostMode = store.stringValue('network.image_host_mode', 'PIXIV');
    final timeoutSec = store.intValue(
      'network.imageReadTimeoutSeconds',
      store.intValue('network.imageReadTimeout', 15),
    );
    final retryOnStall = store.boolValue(
      'network.imageLoadRetryOnStall',
      false,
    );
    final allowNoSni = store.boolValue(
      'network.allowInsecureNoSniImageTls',
      false,
    );
    final proxyType = store.stringValue('network.desktopProxyType', 'SYSTEM');
    final policyMode = store.stringValue('network.pixivNetworkPolicy', 'AUTO');
    final enabledBooruCount = widget.controller.inheritedExternalSources
        .where(
          (s) => widget.controller.sourceRegistry
              .credentialsFor(s.descriptor.id)
              .enabled,
        )
        .length;

    return ListView(
      key: const ValueKey('settings_pane_network'),
      padding: const EdgeInsets.fromLTRB(22, 20, 22, 110),
      children: [
        PtiloSettingsPaneHeader(
          section: PtiloSettingSection.network,
          onBack: widget.onBack,
        ),
        // 第 0 组：连接方式与直连策略（pixivNetworkPolicy + Venire Rust rhttp）
        PtiloSettingsGroupCard(
          title: '连接方式与直连策略（pixivNetworkPolicy）',
          subtitle: '按请求切换 PiPixiv ECH、Shaft QUIC、兼容直连与 Venire Rust rhttp 通道',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  for (final item in _policyModes)
                    ChoiceChip(
                      key: ValueKey('net_pixiv_policy_${item.$1}'),
                      label: Text(item.$2),
                      selected: policyMode == item.$1,
                      onSelected: (_) =>
                          store.setValue('network.pixivNetworkPolicy', item.$1),
                    ),
                ],
              ),
              const SizedBox(height: 10),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  for (final mode in DirectTransportMode.values)
                    ChoiceChip(
                      key: ValueKey('net_transport_${mode.name}'),
                      label: Text(mode.label),
                      selected:
                          widget.controller.directNetworkConfig.mode == mode,
                      onSelected: (_) {
                        widget.controller.setDirectNetworkConfig(
                          DirectTransportConfig(
                            mode: mode,
                            dohPreset:
                                widget.controller.directNetworkConfig.dohPreset,
                          ),
                        );
                        store.setValue('network.direct_connect', true);
                      },
                    ),
                ],
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),
        // 第 1 组：直连 / DoH / 读图超时 / 卡顿重试 / 无 SNI 兼容
        PtiloSettingsGroupCard(
          title: '直连、DoH 与图片传输策略',
          subtitle: '对齐原版 PixivConnectionSettings 核心传输参数',
          child: Column(
            children: [
              VenireSettingsToggleList(
                toggles: [
                  VenireSettingToggle(
                    key: const ValueKey('net_direct_connect'),
                    title: '免代理直连（directConnect）',
                    description: '绕过 SNI 干扰直接连接 Pixiv API 与图床',
                    value: directConnect,
                    onChanged: (v) async {
                      await store.setValue('network.direct_connect', v);
                      await _setImageTimeout(v ? 20 : 15);
                    },
                  ),
                  VenireSettingToggle(
                    key: const ValueKey('net_secure_dns'),
                    title: '安全 DNS（DoH / useSecureDns）',
                    description: '启用加密 DNS 解析防止域名污染',
                    value: useSecureDns,
                    onChanged: (v) => store.setValue('network.secure_dns', v),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Row(
                children: [
                  const Text('图片读取超时'),
                  Expanded(
                    child: Slider(
                      key: const ValueKey('net_image_timeout_slider'),
                      value: timeoutSec.toDouble().clamp(5, 60),
                      min: 5,
                      max: 60,
                      divisions: 11,
                      label: '$timeoutSec 秒',
                      onChanged: (v) => _setImageTimeout(v.round()),
                    ),
                  ),
                  Text('$timeoutSec 秒'),
                  IconButton(
                    key: const ValueKey('net_image_timeout_reset'),
                    tooltip: '重置默认超时',
                    onPressed: () => _setImageTimeout(directConnect ? 20 : 15),
                    icon: const Icon(Icons.refresh_rounded, size: 18),
                  ),
                ],
              ),
              VenireSettingsToggleList(
                toggles: [
                  VenireSettingToggle(
                    key: const ValueKey('net_image_retry_on_stall'),
                    title: '图片加载卡顿时自动重试（imageLoadRetryOnStall）',
                    value: retryOnStall,
                    onChanged: (v) =>
                        store.setValue('network.imageLoadRetryOnStall', v),
                  ),
                  VenireSettingToggle(
                    key: const ValueKey('net_allow_insecure_no_sni'),
                    title: '允许无 SNI 图床 TLS 回退（allowInsecureNoSniImageTls）',
                    description: '仅在部分直连节点握手失败时按需开启',
                    value: allowNoSni,
                    onChanged: (v) =>
                        store.setValue('network.allowInsecureNoSniImageTls', v),
                  ),
                ],
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),
        // 第 2 组：完整 5 档 ImageHostMode
        PtiloSettingsGroupCard(
          title: '图床镜像节点（ImageHostMode 5 档）',
          subtitle: '同步写入 Kotlin `network.image_host_mode` 与 `customImageHost`',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  for (final host in _imageHostModes)
                    ChoiceChip(
                      key: ValueKey('net_host_${host.$1}'),
                      label: Text(host.$2),
                      selected: imageHostMode == host.$1,
                      onSelected: (_) =>
                          store.setValue('network.image_host_mode', host.$1),
                    ),
                ],
              ),
              if (imageHostMode == 'CUSTOM') ...[
                const SizedBox(height: 12),
                TextField(
                  key: const ValueKey('net_custom_image_host'),
                  controller: _customHostCtrl,
                  onSubmitted: (v) =>
                      store.setValue('network.customImageHost', v.trim()),
                  onChanged: (v) =>
                      store.setValue('network.customImageHost', v.trim()),
                  decoration: const InputDecoration(
                    isDense: true,
                    labelText: '自定义图床主机（customImageHost）',
                    hintText: '例如 i.pixiv.re',
                    border: OutlineInputBorder(),
                  ),
                ),
              ],
            ],
          ),
        ),
        const SizedBox(height: 14),
        // 第 3 组：反代前缀与桌面 HTTP / SOCKS5 代理
        PtiloSettingsGroupCard(
          title: '反代地址与桌面代理（ProxyType）',
          subtitle: '支持 App API 反代、GitHub 代理及本地 HTTP / SOCKS5 代理',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              TextField(
                key: const ValueKey('net_app_api_proxy'),
                controller: _appApiProxyCtrl,
                onChanged: (v) =>
                    store.setValue('network.appApiProxy', v.trim()),
                decoration: const InputDecoration(
                  isDense: true,
                  labelText: 'App API 反向代理前缀（appApiProxy）',
                  hintText: '留空走直连或系统代理',
                  border: OutlineInputBorder(),
                ),
              ),
              const SizedBox(height: 10),
              TextField(
                key: const ValueKey('net_github_proxy'),
                controller: _githubProxyCtrl,
                onChanged: (v) =>
                    store.setValue('network.githubProxy', v.trim()),
                decoration: const InputDecoration(
                  isDense: true,
                  labelText: 'GitHub 加速代理前缀（githubProxy）',
                  hintText: '用于云同步与模型下载加速',
                  border: OutlineInputBorder(),
                ),
              ),
              const SizedBox(height: 12),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  for (final pt in _proxyTypes)
                    ChoiceChip(
                      key: ValueKey('net_proxy_type_${pt.$1}'),
                      label: Text(pt.$2),
                      selected: proxyType == pt.$1,
                      onSelected: (_) async {
                        await store.setValue('network.desktopProxyType', pt.$1);
                        if (pt.$1 == 'HTTP' || pt.$1 == 'SOCKS5') {
                          final host = _proxyHostCtrl.text.trim();
                          if (host.isNotEmpty) {
                            await store.setValue(
                              'network.desktopProxyHost',
                              host,
                            );
                          }
                          final port = int.tryParse(_proxyPortCtrl.text.trim());
                          if (port != null) {
                            await store.setValue(
                              'network.desktopProxyPort',
                              port.clamp(1, 65535),
                            );
                          }
                        }
                      },
                    ),
                ],
              ),
              if (proxyType == 'HTTP' || proxyType == 'SOCKS5') ...[
                const SizedBox(height: 10),
                Row(
                  children: [
                    Expanded(
                      flex: 2,
                      child: TextField(
                        key: const ValueKey('net_proxy_host'),
                        controller: _proxyHostCtrl,
                        onSubmitted: (v) => store.setValue(
                          'network.desktopProxyHost',
                          v.trim(),
                        ),
                        onChanged: (v) => store.setValue(
                          'network.desktopProxyHost',
                          v.trim(),
                        ),
                        decoration: const InputDecoration(
                          isDense: true,
                          labelText: '代理主机（desktopProxyHost）',
                          border: OutlineInputBorder(),
                        ),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: TextField(
                        key: const ValueKey('net_proxy_port'),
                        controller: _proxyPortCtrl,
                        keyboardType: TextInputType.number,
                        onSubmitted: (raw) {
                          final port = int.tryParse(raw.trim());
                          if (port != null) {
                            store.setValue(
                              'network.desktopProxyPort',
                              port.clamp(1, 65535),
                            );
                          }
                        },
                        onChanged: (raw) {
                          final port = int.tryParse(raw.trim());
                          if (port != null) {
                            store.setValue(
                              'network.desktopProxyPort',
                              port.clamp(1, 65535),
                            );
                          }
                        },
                        decoration: const InputDecoration(
                          isDense: true,
                          labelText: '端口（desktopProxyPort）',
                          border: OutlineInputBorder(),
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ],
          ),
        ),
        const SizedBox(height: 14),
        // 第 4 组：真实后端诊断 + 多图源快捷入口
        PtiloSettingsGroupCard(
          title: '直连连通性诊断（Kotlin `system.diagnostics`）',
          subtitle: '调用纯血 Kotlin 后端检查直连、DNS、图床与账号会话状态',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Wrap(
                spacing: 10,
                runSpacing: 8,
                children: [
                  FilledButton.tonalIcon(
                    key: const ValueKey('net_run_diagnostics'),
                    onPressed: store.runningDiagnostics
                        ? null
                        : store.runDiagnostics,
                    icon: const Icon(Icons.network_check_rounded, size: 16),
                    label: Text(
                      store.runningDiagnostics ? '诊断运行中...' : '立即运行后端诊断',
                    ),
                  ),
                  if (widget.onOpenBooruSources != null)
                    OutlinedButton.icon(
                      key: const ValueKey('net_open_booru_shortcut'),
                      onPressed: widget.onOpenBooruSources,
                      icon: const Icon(Icons.hub_rounded, size: 16),
                      label: Text('多图源独立网络配置（已启 $enabledBooruCount 站）'),
                    ),
                ],
              ),
              if (store.lastDiagnosticsJson != null) ...[
                const SizedBox(height: 10),
                SelectableText(
                  store.lastDiagnosticsJson!,
                  key: const ValueKey('net_diagnostics_output'),
                  style: Theme.of(context).textTheme.bodySmall
                      ?.copyWith(fontFamily: 'monospace'),
                ),
              ],
            ],
          ),
        ),
      ],
    );
  }
}
