import 'dart:io';

import 'package:flutter/material.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';

import 'ptilo_settings_sections.dart';
import 'ptilo_settings_store.dart';
import 'ptilo_sync_backup_sections.dart';
import 'ptilo_workspace_controller.dart';

/// 1:1 复刻原版 `PtiloSyncSettingsPane.kt`：
/// - 顶部分区快速跳转胶囊（`1/4 · 导出` / `2/4 · 导入` / `3/4 · 同步配置` / `4/4 · JSON 互导`）
/// - 导出：ZIP 完整打包导出（可选包含已下载作品/当前账号/小组件布局）+ 单独导出小组件布局 JSON
/// - 导入：ZIP 一键恢复 + 从本地 JSON 文件导入 + 单独恢复小组件布局
/// - 同步配置：WebDAV（坚果云 / Nextcloud / Alist）与 GitHub 私有仓库切换、加密凭据保存、连接测试、
///   新建私有仓库、立即双向三路合并同步、冲突合并策略、自动后台同步与周期滑块
/// - JSON 互导：与原版 Ptilo / Shaft `ptilo_settings_v2` 100% 兼容的 JSON 导入/导出/仅恢复小组件
class PtiloSyncSettingsPane extends StatefulWidget {
  const PtiloSyncSettingsPane({
    super.key,
    required this.controller,
    required this.settingsStore,
    this.onBack,
  });

  final PtiloWorkspaceController controller;
  final PtiloSettingsStore settingsStore;
  final VoidCallback? onBack;

  @override
  State<PtiloSyncSettingsPane> createState() => _PtiloSyncSettingsPaneState();
}

class _PtiloSyncSettingsPaneState extends State<PtiloSyncSettingsPane> {
  final _exportKey = GlobalKey();
  final _importKey = GlobalKey();
  final _syncKey = GlobalKey();
  final _jsonKey = GlobalKey();

  final _webDavUrlCtrl = TextEditingController();
  final _webDavPathCtrl = TextEditingController(text: '/Ptilo/ptilo-sync.json');
  final _webDavUserCtrl = TextEditingController();
  final _webDavPassCtrl = TextEditingController();

  final _githubRepoCtrl = TextEditingController();
  final _githubBranchCtrl = TextEditingController(text: 'main');
  final _githubPathCtrl = TextEditingController(text: 'ptilo-sync.json');
  final _githubTokenCtrl = TextEditingController();
  final _jsonBackupCtrl = TextEditingController();

  int _activeJumpIdx = 0;
  String _provider = 'NONE';
  String _conflictPolicy = 'MERGE_THREE_WAY';
  bool _autoEnabled = false;
  int _intervalMinutes = 60;
  bool _includeDownloads = false;
  bool _includeAccount = false;
  bool _includeWidgets = true;
  bool _hasWebDavPass = false;
  bool _hasGithubToken = false;
  int _lastTimestamp = 0;
  String _lastSummary = '';

  bool _busy = false;
  String? _statusMessage;
  bool _statusIsError = false;

  static const _providers = [
    ('NONE', '未启用'),
    ('WEBDAV', 'WebDAV'),
    ('GITHUB', 'GitHub 仓库'),
  ];

  static const _conflictPolicies = [
    ('MERGE_THREE_WAY', '智能三路合并'),
    ('PREFER_LOCAL', '以本地为准'),
    ('PREFER_REMOTE', '以云端为准'),
  ];

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _loadSyncStatus();
    });
  }

  @override
  void dispose() {
    _webDavUrlCtrl.dispose();
    _webDavPathCtrl.dispose();
    _webDavUserCtrl.dispose();
    _webDavPassCtrl.dispose();
    _githubRepoCtrl.dispose();
    _githubBranchCtrl.dispose();
    _githubPathCtrl.dispose();
    _githubTokenCtrl.dispose();
    _jsonBackupCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadSyncStatus() async {
    try {
      final data = await widget.controller.client.getSyncStatus();
      if (!mounted) return;
      _applyStatusMap(data);
    } catch (_) {
      // 回落到 settingsStore 中已有字段
    }
  }

  void _applyStatusMap(Map<String, Object?> data) {
    setState(() {
      _provider = (data['provider'] as String?) ?? _provider;
      _webDavUrlCtrl.text = (data['webDavUrl'] as String?) ?? '';
      final remotePath = (data['webDavRemotePath'] as String?) ?? '';
      _webDavPathCtrl.text = remotePath.isEmpty
          ? '/Ptilo/ptilo-sync.json'
          : remotePath;
      _webDavUserCtrl.text = (data['webDavUsername'] as String?) ?? '';
      _hasWebDavPass = (data['hasWebDavPassword'] as bool?) ?? false;

      _githubRepoCtrl.text = (data['githubRepo'] as String?) ?? '';
      final branch = (data['githubBranch'] as String?) ?? '';
      _githubBranchCtrl.text = branch.isEmpty ? 'main' : branch;
      final filePath = (data['githubFilePath'] as String?) ?? '';
      _githubPathCtrl.text = filePath.isEmpty ? 'ptilo-sync.json' : filePath;
      _hasGithubToken = (data['hasGithubToken'] as bool?) ?? false;

      _conflictPolicy = (data['conflictPolicy'] as String?) ?? _conflictPolicy;
      _autoEnabled = (data['autoEnabled'] as bool?) ?? _autoEnabled;
      _intervalMinutes =
          (data['intervalMinutes'] as num?)?.toInt().clamp(15, 360) ??
          _intervalMinutes;
      _includeDownloads =
          (data['includeDownloadsInZip'] as bool?) ?? _includeDownloads;
      _includeAccount = (data['includeAccount'] as bool?) ?? _includeAccount;
      _includeWidgets =
          (data['includeWidgetLayouts'] as bool?) ?? _includeWidgets;
      _lastTimestamp = (data['lastTimestamp'] as num?)?.toInt() ?? 0;
      _lastSummary = (data['lastSummary'] as String?) ?? '';
    });
  }

  Future<void> _persistConfig({String? overrideProvider}) async {
    final nextProvider = overrideProvider ?? _provider;
    final payload = <String, Object?>{
      'provider': nextProvider,
      'webDavUrl': _webDavUrlCtrl.text.trim(),
      'webDavRemotePath': _webDavPathCtrl.text.trim().isEmpty
          ? '/Ptilo/ptilo-sync.json'
          : _webDavPathCtrl.text.trim(),
      'webDavUsername': _webDavUserCtrl.text.trim(),
      if (_webDavPassCtrl.text.isNotEmpty)
        'webDavPassword': _webDavPassCtrl.text,
      'githubRepo': _githubRepoCtrl.text.trim(),
      'githubBranch': _githubBranchCtrl.text.trim().isEmpty
          ? 'main'
          : _githubBranchCtrl.text.trim(),
      'githubFilePath': _githubPathCtrl.text.trim().isEmpty
          ? 'ptilo-sync.json'
          : _githubPathCtrl.text.trim(),
      if (_githubTokenCtrl.text.trim().isNotEmpty)
        'githubToken': _githubTokenCtrl.text.trim(),
      'conflictPolicy': _conflictPolicy,
      'autoEnabled': _autoEnabled,
      'intervalMinutes': _intervalMinutes,
      'includeDownloadsInZip': _includeDownloads,
      'includeAccount': _includeAccount,
      'includeWidgetLayouts': _includeWidgets,
    };
    final saved = await widget.controller.client.saveSyncConfig(payload);
    if (!mounted) return;
    setState(() {
      _provider = (saved['provider'] as String?) ?? nextProvider;
      _hasWebDavPass = (saved['hasWebDavPassword'] as bool?) ?? _hasWebDavPass;
      _hasGithubToken = (saved['hasGithubToken'] as bool?) ?? _hasGithubToken;
    });
  }

  String _defaultDownloadsDir() {
    final home = Platform.environment['HOME'] ?? Platform.environment['USERPROFILE'];
    if (home == null || home.isEmpty) return '/tmp';
    return '$home/Downloads';
  }

  void _scrollToJump(int index, List<PtiloSettingJumpSection> sections) {
    setState(() => _activeJumpIdx = index);
    final ctx = sections[index].key.currentContext;
    if (ctx != null) {
      Scrollable.ensureVisible(
        ctx,
        duration: const Duration(milliseconds: 260),
        curve: Curves.easeOutCubic,
      );
    }
  }

  Future<void> _showPathDialog({
    required String title,
    required String label,
    required String confirmLabel,
    required Future<void> Function(String path) onConfirm,
  }) async {
    final ctrl = TextEditingController(text: _defaultDownloadsDir());
    final submitted = await showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(28)),
        title: Text(title),
        content: TextField(
          key: const ValueKey('ptilo_sync_path_dialog_input'),
          controller: ctrl,
          decoration: InputDecoration(
            labelText: label,
            border: const OutlineInputBorder(),
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: const Text('取消'),
          ),
          FilledButton(
            key: const ValueKey('ptilo_sync_path_dialog_confirm'),
            onPressed: () => Navigator.of(ctx).pop(ctrl.text.trim()),
            child: Text(confirmLabel),
          ),
        ],
      ),
    );
    ctrl.dispose();
    if (submitted != null && submitted.isNotEmpty) {
      await onConfirm(submitted);
    }
  }

  String _formatTimestamp(int epochMs) {
    final dt = DateTime.fromMillisecondsSinceEpoch(epochMs).toLocal();
    String two(int n) => n.toString().padLeft(2, '0');
    return '${dt.year}-${two(dt.month)}-${two(dt.day)} ${two(dt.hour)}:${two(dt.minute)}:${two(dt.second)}';
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final sections = [
      PtiloSettingJumpSection(
        title: '导出',
        icon: Icons.backup_rounded,
        key: _exportKey,
      ),
      PtiloSettingJumpSection(
        title: '导入',
        icon: Icons.restore_rounded,
        key: _importKey,
      ),
      PtiloSettingJumpSection(
        title: '同步配置',
        icon: Icons.public_rounded,
        key: _syncKey,
      ),
      PtiloSettingJumpSection(
        title: 'JSON 互导',
        icon: Icons.data_object_rounded,
        key: _jsonKey,
      ),
    ];

    return ListView(
      key: const ValueKey('settings_pane_backup'),
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 110),
      children: [
        PtiloSettingsPaneHeader(
          section: PtiloSettingSection.backup,
          onBack: widget.onBack,
        ),
        PtiloSettingSectionJumpPill(
          sections: sections,
          activeIndex: _activeJumpIdx,
          onSelect: (idx) => _scrollToJump(idx, sections),
        ),
        const SizedBox(height: 16),

        PtiloSyncExportSection(
          sectionKey: _exportKey,
          busy: _busy,
          includeDownloads: _includeDownloads,
          includeAccount: _includeAccount,
          includeWidgets: _includeWidgets,
          onIncludeDownloadsChanged: (v) async {
            setState(() => _includeDownloads = v);
            await _persistConfig();
          },
          onIncludeAccountChanged: (v) async {
            setState(() => _includeAccount = v);
            await _persistConfig();
          },
          onIncludeWidgetsChanged: (v) async {
            setState(() => _includeWidgets = v);
            await _persistConfig();
          },
          onExportZip: _handleExportZip,
          onExportWidgetBoards: _handleExportWidgetBoards,
        ),
        const SizedBox(height: 18),
        PtiloSyncImportSection(
          sectionKey: _importKey,
          busy: _busy,
          onImportZip: _handleImportZipDialog,
          onImportJsonFile: _handleImportJsonFileDialog,
          onImportWidgetBoards: _handleImportWidgetBoardsDialog,
        ),
        const SizedBox(height: 18),
        PtiloSyncSectionHeading(
          key: _syncKey,
          icon: Icons.public_rounded,
          title: '同步配置',
        ),
        PtiloSegmentedTile(
          index: 0,
          count: 4,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Icon(
                    _provider == 'GITHUB'
                        ? Icons.code_rounded
                        : Icons.cloud_sync_rounded,
                  ),
                  const SizedBox(width: 12),
                  const Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          '同步服务',
                          style: TextStyle(fontWeight: FontWeight.w700),
                        ),
                        Text(
                          '选择 WebDAV 或自有 GitHub 仓库，数据不经过第三方中转',
                          style: TextStyle(fontSize: 12),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  for (final p in _providers)
                    ChoiceChip(
                      key: ValueKey('sync_provider_${p.$1}'),
                      label: Text(p.$2),
                      selected: _provider == p.$1,
                      onSelected: (_) async {
                        setState(() => _provider = p.$1);
                        await _persistConfig(overrideProvider: p.$1);
                      },
                    ),
                ],
              ),
            ],
          ),
        ),
        PtiloSegmentedTile(
          index: 1,
          count: 4,
          child: Builder(
            builder: (context) {
              final sharedWebDav = _resolveSharedWebDavAccount(context);
              return Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // 经由 VenireShellScope + VenireWebDavAccountProvider 零耦合读取 Rossi 的 WebDAV 账户：
                  // 共用服务器地址、用户名与应用密码，但强制保留 Ptilo 自己的远端路径 `/Ptilo/ptilo-sync.json`，
                  // 防止覆盖 Rossi 自身的漫画同步目录。
                  if (sharedWebDav != null &&
                      (_provider == 'NONE' || _provider == 'WEBDAV')) ...[
                    Container(
                      key: const ValueKey('sync_reuse_rossi_webdav_banner'),
                      padding: const EdgeInsets.symmetric(
                        horizontal: 12,
                        vertical: 10,
                      ),
                      decoration: BoxDecoration(
                        color: scheme.secondaryContainer.withValues(
                          alpha: 0.55,
                        ),
                        borderRadius: BorderRadius.circular(14),
                      ),
                      child: Row(
                        children: [
                          Icon(
                            Icons.link_rounded,
                            size: 18,
                            color: scheme.onSecondaryContainer,
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  '检测到 ${sharedWebDav.sourceDisplayName} 已配置 WebDAV 账户',
                                  style: Theme.of(context).textTheme.labelLarge
                                      ?.copyWith(
                                        fontWeight: FontWeight.w700,
                                        color: scheme.onSecondaryContainer,
                                      ),
                                ),
                                Text(
                                  '${sharedWebDav.host} · 共用凭据但自动隔离远端路径（/Ptilo/ptilo-sync.json）',
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: Theme.of(context).textTheme.labelSmall
                                      ?.copyWith(
                                        color: scheme.onSecondaryContainer
                                            .withValues(alpha: 0.85),
                                      ),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(width: 8),
                          FilledButton.tonal(
                            key: const ValueKey('sync_reuse_rossi_webdav_btn'),
                            onPressed: _busy
                                ? null
                                : () => _applySharedWebDavAccount(sharedWebDav),
                            child: Text(
                              '复用 ${sharedWebDav.sourceDisplayName} 账户',
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 12),
                  ],
                  if (_provider == 'NONE')
                    Text(
                      '当前未启用云端同步。请在上方选择 WebDAV（兼容坚果云 / Nextcloud / Alist）或 GitHub 私有仓库。',
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                        color: scheme.onSurfaceVariant,
                      ),
                    ),
              if (_provider == 'WEBDAV') ...[
                TextField(
                  key: const ValueKey('sync_webdav_url'),
                  controller: _webDavUrlCtrl,
                  onChanged: (_) => setState(() {}),
                  decoration: const InputDecoration(
                    isDense: true,
                    labelText: 'WebDAV 服务器地址（如 https://dav.jianguoyun.com/dav/）',
                    border: OutlineInputBorder(),
                  ),
                ),
                if (_webDavUrlCtrl.text.trim().startsWith('http://')) ...[
                  const SizedBox(height: 6),
                  Text(
                    '检测到 HTTP 明文地址，存在凭据泄露风险，强烈建议改用 HTTPS。',
                    style: Theme.of(context).textTheme.labelSmall?.copyWith(
                      color: scheme.error,
                    ),
                  ),
                ],
                const SizedBox(height: 10),
                TextField(
                  key: const ValueKey('sync_webdav_path'),
                  controller: _webDavPathCtrl,
                  decoration: const InputDecoration(
                    isDense: true,
                    labelText: '远端文件路径',
                    border: OutlineInputBorder(),
                  ),
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        key: const ValueKey('sync_webdav_user'),
                        controller: _webDavUserCtrl,
                        decoration: const InputDecoration(
                          isDense: true,
                          labelText: '用户名',
                          border: OutlineInputBorder(),
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: TextField(
                        key: const ValueKey('sync_webdav_pass'),
                        controller: _webDavPassCtrl,
                        obscureText: true,
                        decoration: InputDecoration(
                          isDense: true,
                          labelText: _hasWebDavPass
                              ? '密码 / 应用密码（已保存，留空不变）'
                              : '密码 / 应用密码',
                          border: const OutlineInputBorder(),
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                Text(
                  '凭据仅保存在本机受限存储中，永不随配置导出；坚果云自动启用清单指纹保护。',
                  style: Theme.of(context).textTheme.labelSmall?.copyWith(
                    color: scheme.onSurfaceVariant,
                  ),
                ),
              ],
              if (_provider == 'GITHUB') ...[
                TextField(
                  key: const ValueKey('sync_github_token'),
                  controller: _githubTokenCtrl,
                  obscureText: true,
                  onChanged: (_) => setState(() {}),
                  decoration: InputDecoration(
                    isDense: true,
                    labelText: _hasGithubToken
                        ? 'GitHub Personal Access Token（已保存，留空不变）'
                        : 'GitHub Personal Access Token (需 repo 权限)',
                    border: const OutlineInputBorder(),
                  ),
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    Expanded(
                      flex: 14,
                      child: TextField(
                        key: const ValueKey('sync_github_repo'),
                        controller: _githubRepoCtrl,
                        decoration: const InputDecoration(
                          isDense: true,
                          labelText: '仓库 (owner/repo)',
                          border: OutlineInputBorder(),
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      flex: 6,
                      child: TextField(
                        key: const ValueKey('sync_github_branch'),
                        controller: _githubBranchCtrl,
                        decoration: const InputDecoration(
                          isDense: true,
                          labelText: '分支',
                          border: OutlineInputBorder(),
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                TextField(
                  key: const ValueKey('sync_github_path'),
                  controller: _githubPathCtrl,
                  decoration: const InputDecoration(
                    isDense: true,
                    labelText: '同步文件路径',
                    border: OutlineInputBorder(),
                  ),
                ),
                const SizedBox(height: 10),
                FilledButton.tonal(
                  key: const ValueKey('sync_github_create_repo_btn'),
                  onPressed:
                      (_busy ||
                          (_githubTokenCtrl.text.trim().isEmpty &&
                              !_hasGithubToken))
                      ? null
                      : _handleCreateGithubRepo,
                  child: const Text('新建默认私有仓库'),
                ),
              ],
              if (_provider != 'NONE') ...[
                const SizedBox(height: 12),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    OutlinedButton(
                      key: const ValueKey('sync_test_connection_btn'),
                      onPressed: _busy ? null : _handleTestConnection,
                      child: const Text('保存并测试'),
                    ),
                    FilledButton.icon(
                      key: const ValueKey('sync_now_btn'),
                      onPressed: _busy ? null : _handleSyncNow,
                      icon: const Icon(Icons.sync_rounded, size: 16),
                      label: Text(_busy ? '同步中...' : '立即同步'),
                    ),
                  ],
                ),
              ],
              if (_statusMessage != null) ...[
                const SizedBox(height: 10),
                SelectableText(
                  _statusMessage!,
                  key: const ValueKey('sync_status_message'),
                  style: Theme.of(context).textTheme.bodySmall?.copyWith(
                    color: _statusIsError ? scheme.error : scheme.primary,
                  ),
                ),
              ],
                  if (_lastTimestamp > 0) ...[
                    const SizedBox(height: 6),
                    Text(
                      '上次同步：${_formatTimestamp(_lastTimestamp)} · $_lastSummary',
                      style: Theme.of(context).textTheme.labelSmall?.copyWith(
                        color: scheme.onSurfaceVariant,
                      ),
                    ),
                  ],
                ],
              );
            },
          ),
        ),
        PtiloSegmentedTile(
          index: 2,
          count: 4,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                '冲突合并策略',
                style: TextStyle(fontWeight: FontWeight.w700),
              ),
              const SizedBox(height: 8),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  for (final pol in _conflictPolicies)
                    ChoiceChip(
                      key: ValueKey('sync_conflict_${pol.$1}'),
                      label: Text(pol.$2),
                      selected: _conflictPolicy == pol.$1,
                      onSelected: (_) async {
                        setState(() => _conflictPolicy = pol.$1);
                        await _persistConfig();
                      },
                    ),
                ],
              ),
            ],
          ),
        ),
        PtiloSegmentedTile(
          index: 3,
          count: 4,
          child: Column(
            children: [
              SwitchListTile(
                contentPadding: EdgeInsets.zero,
                secondary: const Icon(Icons.schedule_rounded),
                title: const Text('启用自动后台同步'),
                subtitle: const Text('支持定时双向同步（变更防抖自动推送）'),
                value: _autoEnabled,
                onChanged: (v) async {
                  setState(() => _autoEnabled = v);
                  await _persistConfig();
                },
              ),
              Row(
                children: [
                  const Text('周期同步间隔'),
                  Expanded(
                    child: Slider(
                      value: _intervalMinutes.toDouble().clamp(15, 360),
                      min: 15,
                      max: 360,
                      divisions: 23,
                      label: '$_intervalMinutes 分钟',
                      onChanged: _autoEnabled
                          ? (v) => setState(() => _intervalMinutes = v.round())
                          : null,
                      onChangeEnd: _autoEnabled
                          ? (_) => _persistConfig()
                          : null,
                    ),
                  ),
                  Text('$_intervalMinutes 分钟'),
                ],
              ),
            ],
          ),
        ),
        const SizedBox(height: 18),

        PtiloSyncJsonSection(
          sectionKey: _jsonKey,
          busy: _busy,
          controller: _jsonBackupCtrl,
          onChanged: (_) => setState(() {}),
          onImportJson: _handleImportJsonText,
          onExportJson: _handleExportJsonText,
          onCopied: () => setState(() {
            _statusMessage = '已复制配置 JSON 到剪贴板';
            _statusIsError = false;
          }),
          onImportWidgetsOnly: _handleImportWidgetsOnlyFromJson,
        ),
      ],
    );
  }

  Future<void> _handleExportZip() async {
    setState(() {
      _busy = true;
      _statusMessage = '正在打包导出 ZIP...';
      _statusIsError = false;
    });
    try {
      await _persistConfig();
      final res = await widget.controller.client.exportBackupZip();
      if (!mounted) return;
      setState(() {
        _statusMessage =
            '已导出 ZIP 备份（含 ${res.widgetBoardCount} 个小组件面板）：${res.path}';
        _statusIsError = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _statusMessage = '导出失败：$e';
        _statusIsError = true;
      });
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _handleExportWidgetBoards() async {
    setState(() {
      _busy = true;
      _statusMessage = '正在导出小组件布局 JSON...';
      _statusIsError = false;
    });
    try {
      final res = await widget.controller.client.exportWidgetBoardsJson(
        destPath: '',
      );
      if (!mounted) return;
      setState(() {
        _statusMessage =
            '已导出 ${res.widgetBoardCount} 个小组件面板布局：${res.path.isNotEmpty ? res.path : 'JSON 已就绪'}';
        _statusIsError = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _statusMessage = '导出小组件布局失败：$e';
        _statusIsError = true;
      });
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _handleImportZipDialog() async {
    await _showPathDialog(
      title: '从 ZIP 恢复数据',
      label: 'ZIP 备份文件完整路径',
      confirmLabel: '开始恢复',
      onConfirm: (path) async {
        setState(() {
          _busy = true;
          _statusMessage = '正在从 ZIP 恢复设置与元数据...';
          _statusIsError = false;
        });
        try {
          final res = await widget.controller.client.importBackupZip(path);
          await widget.settingsStore.hydrate();
          if (!mounted) return;
          setState(() {
            _statusMessage = '${res.message} · 小组件面板 ${res.widgetBoardCount}';
            _statusIsError = false;
          });
        } catch (e) {
          if (!mounted) return;
          setState(() {
            _statusMessage = 'ZIP 恢复失败：$e';
            _statusIsError = true;
          });
        } finally {
          if (mounted) setState(() => _busy = false);
        }
      },
    );
  }

  Future<void> _handleImportJsonFileDialog() async {
    await _showPathDialog(
      title: '从本地 JSON 文件导入',
      label: 'Ptilo / Shaft 设置 JSON 文件路径',
      confirmLabel: '开始导入',
      onConfirm: (path) async {
        setState(() {
          _busy = true;
          _statusMessage = '正在读取本地 JSON 文件...';
          _statusIsError = false;
        });
        try {
          final file = File(path);
          if (!await file.exists()) {
            throw FileSystemException('文件不存在', path);
          }
          final raw = await file.readAsString();
          final ok = await widget.settingsStore.importFullJson(raw);
          if (!mounted) return;
          setState(() {
            _statusMessage = ok ? '已从本地 JSON 文件导入并写回 Kotlin 后端' : '导入失败：JSON 格式无效';
            _statusIsError = !ok;
          });
        } catch (e) {
          if (!mounted) return;
          setState(() {
            _statusMessage = 'JSON 文件导入失败：$e';
            _statusIsError = true;
          });
        } finally {
          if (mounted) setState(() => _busy = false);
        }
      },
    );
  }

  Future<void> _handleImportWidgetBoardsDialog() async {
    await _showPathDialog(
      title: '恢复小组件布局 JSON',
      label: '小组件布局或完整设置 JSON 文件路径',
      confirmLabel: '开始恢复',
      onConfirm: (path) async {
        setState(() {
          _busy = true;
          _statusMessage = '正在恢复小组件布局...';
          _statusIsError = false;
        });
        try {
          final res = await widget.controller.client.importWidgetBoardsJson(
            sourcePath: path,
          );
          await widget.settingsStore.hydrate();
          if (!mounted) return;
          setState(() {
            _statusMessage = res.message;
            _statusIsError = false;
          });
        } catch (e) {
          if (!mounted) return;
          setState(() {
            _statusMessage = '小组件布局恢复失败：$e';
            _statusIsError = true;
          });
        } finally {
          if (mounted) setState(() => _busy = false);
        }
      },
    );
  }

  Future<void> _handleTestConnection() async {
    setState(() {
      _busy = true;
      _statusMessage = '正在保存并测试连接...';
      _statusIsError = false;
    });
    try {
      await _persistConfig();
      final res = await widget.controller.client.testSyncConnection();
      if (!mounted) return;
      setState(() {
        _statusMessage = res.message;
        _statusIsError = !res.ok;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _statusMessage = '连接测试失败：$e';
        _statusIsError = true;
      });
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _handleSyncNow() async {
    setState(() {
      _busy = true;
      _statusMessage = '正在执行双向同步...';
      _statusIsError = false;
    });
    try {
      await _persistConfig();
      final res = await widget.controller.client.runCloudSyncNow(
        conflictPolicy: _conflictPolicy,
      );
      if (res.ok) {
        await widget.settingsStore.hydrate();
      }
      if (!mounted) return;
      setState(() {
        _statusMessage = res.message;
        _statusIsError = !res.ok;
        if (res.lastTimestamp > 0) {
          _lastTimestamp = res.lastTimestamp;
          _lastSummary = res.lastSummary;
        }
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _statusMessage = '同步失败：$e';
        _statusIsError = true;
      });
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _handleCreateGithubRepo() async {
    setState(() {
      _busy = true;
      _statusMessage = '正在创建默认私有仓库...';
      _statusIsError = false;
    });
    try {
      await _persistConfig();
      final target = _githubRepoCtrl.text.trim().isEmpty
          ? 'ptilo-sync-backup'
          : _githubRepoCtrl.text.trim();
      final res = await widget.controller.client.createGithubSyncRepo(target);
      if (!mounted) return;
      setState(() {
        if (res.fullName.isNotEmpty) {
          _githubRepoCtrl.text = res.fullName;
        }
        _statusMessage = res.message;
        _statusIsError = !res.ok;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _statusMessage = '创建私有仓库失败：$e';
        _statusIsError = true;
      });
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _handleExportJsonText() async {
    final raw = await widget.settingsStore.exportFullJson();
    if (!mounted) return;
    setState(() {
      _jsonBackupCtrl.text = raw;
      _statusMessage = '已从 Kotlin 后端导出完整配置（${raw.length} 字符）';
      _statusIsError = false;
    });
  }

  Future<void> _handleImportJsonText() async {
    final ok = await widget.settingsStore.importFullJson(_jsonBackupCtrl.text);
    if (!mounted) return;
    setState(() {
      _statusMessage = ok ? '已成功导入并写回 Kotlin 后端' : '导入失败：JSON 格式无效或后端拒绝';
      _statusIsError = !ok;
    });
  }

  Future<void> _handleImportWidgetsOnlyFromJson() async {
    setState(() {
      _busy = true;
      _statusMessage = '正在从 JSON 提取并恢复小组件布局...';
      _statusIsError = false;
    });
    try {
      final res = await widget.controller.client.importWidgetBoardsJson(
        rawJson: _jsonBackupCtrl.text,
      );
      await widget.settingsStore.hydrate();
      if (!mounted) return;
      setState(() {
        _statusMessage = res.message;
        _statusIsError = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _statusMessage = '小组件布局恢复失败：$e';
        _statusIsError = true;
      });
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }
}


