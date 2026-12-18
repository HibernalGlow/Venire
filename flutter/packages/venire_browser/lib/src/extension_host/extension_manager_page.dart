import 'dart:async';
import 'dart:io';

import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'extension_manager_service.dart';

/// Opens the Venire Browser Extension Manager page (modeled on Rossi's QuickJS
/// plugin store & installed-plugin cards) and invokes [onChanged] whenever an
/// extension is enabled, disabled, installed, updated, or uninstalled.
Future<void> openVenireBrowserExtensionsManager(
  BuildContext context, {
  Directory? extensionsDir,
  Directory? storageDir,
  VenireBrowserExtensionManager? manager,
  VoidCallback? onChanged,
}) => Navigator.of(context).push<void>(
  MaterialPageRoute<void>(
    builder: (_) => VenireBrowserExtensionsPage(
      extensionsDir: extensionsDir,
      storageDir: storageDir,
      manager: manager,
      onChanged: onChanged,
    ),
  ),
);

/// Management & update UI for Freya-hosted MV3 browser extensions, styled with
/// `venire_design_system` Calm + M3E components to match Rossi's QuickJS site
/// extension store & installed cards.
class VenireBrowserExtensionsPage extends StatefulWidget {
  const VenireBrowserExtensionsPage({
    super.key,
    this.extensionsDir,
    this.storageDir,
    this.manager,
    this.onChanged,
  });

  final Directory? extensionsDir;
  final Directory? storageDir;
  final VenireBrowserExtensionManager? manager;
  final VoidCallback? onChanged;

  @override
  State<VenireBrowserExtensionsPage> createState() =>
      _VenireBrowserExtensionsPageState();
}

class _VenireBrowserExtensionsPageState
    extends State<VenireBrowserExtensionsPage> {
  late final VenireBrowserExtensionManager _manager =
      widget.manager ??
      VenireBrowserExtensionManager(
        extensionsDir: widget.extensionsDir,
        storageDir: widget.storageDir,
      );
  late final bool _ownsManager = widget.manager == null;
  final TextEditingController _searchController = TextEditingController();

  @override
  void initState() {
    super.initState();
    _manager.refresh();
    _searchController.addListener(_onSearchChanged);
  }

  void _onSearchChanged() => setState(() {});

  @override
  void dispose() {
    _searchController.removeListener(_onSearchChanged);
    _searchController.dispose();
    if (_ownsManager) _manager.dispose();
    super.dispose();
  }

  bool get _isZh => Localizations.localeOf(context).languageCode == 'zh';

  String _tr(String zh, String en) => _isZh ? zh : en;

  void _notifyHostChanged() => widget.onChanged?.call();

  void _showMessage(String text) {
    if (!mounted) return;
    ScaffoldMessenger.maybeOf(context)?.showSnackBar(
      SnackBar(content: Text(text), behavior: SnackBarBehavior.floating),
    );
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: _manager,
      builder: (context, _) {
        final String query = _searchController.text.trim().toLowerCase();
        final List<VenireInstalledExtensionRecord> filtered = _manager.installed
            .where((VenireInstalledExtensionRecord r) {
              if (query.isEmpty) return true;
              return r.name.toLowerCase().contains(query) ||
                  r.id.toLowerCase().contains(query) ||
                  r.description.toLowerCase().contains(query) ||
                  r.matches.any((m) => m.toLowerCase().contains(query));
            })
            .toList();

        return CalmPageScaffold(
          title: _tr('浏览器站点扩展', 'Browser Extensions'),
          maxContentWidth: 840,
          bottomSafeArea: false,
          actions: [
            CalmIconButton(
              icon: Icons.refresh_rounded,
              tooltip: _tr('刷新', 'Refresh'),
              onPressed: _manager.busy ? null : _manager.refresh,
            ),
          ],
          body: Scaffold(
            backgroundColor: Colors.transparent,
            body: ListView(
              padding: EdgeInsets.fromLTRB(
                16,
                12,
                16,
                32 + MediaQuery.paddingOf(context).bottom,
              ),
            children: [
              CalmTextField(
                controller: _searchController,
                prefixIcon: Icons.search_rounded,
                hintText: _tr('搜索扩展名称、ID 或匹配域名', 'Search by name, ID, or host'),
                onChanged: (_) => setState(() {}),
              ),
              const SizedBox(height: 12),
              _buildActionStrip(),
              if (_manager.busy && _manager.statusMessage.isNotEmpty) ...[
                const SizedBox(height: 12),
                _ExtensionStatusBanner(message: _manager.statusMessage),
              ],
              if (_manager.errorMessage.isNotEmpty) ...[
                const SizedBox(height: 10),
                Text(
                  _manager.errorMessage,
                  style: Theme.of(context).textTheme.bodySmall?.copyWith(
                    color: Theme.of(context).colorScheme.error,
                  ),
                ),
              ],
              const SizedBox(height: 18),
              _buildInstalledHeader(),
              const SizedBox(height: 10),
              if (_manager.installed.isEmpty)
                CalmEmptyState(
                  icon: Icons.extension_off_rounded,
                  title: _tr('暂无已安装的浏览器扩展', 'No browser extensions installed'),
                )
              else if (filtered.isEmpty)
                CalmEmptyState(
                  icon: Icons.search_off_rounded,
                  title: _tr('没有匹配的扩展', 'No matching extensions'),
                )
              else
                Column(
                  children: [
                    for (final VenireInstalledExtensionRecord item in filtered)
                      Padding(
                        padding: const EdgeInsets.only(bottom: 10),
                        child: _InstalledExtensionCard(
                          record: item,
                          busy: _manager.busy || _manager.isBusyFor(item.id),
                          isZh: _isZh,
                          onToggleEnabled: (bool value) async {
                            HapticFeedback.lightImpact();
                            final bool ok = await _manager.setEnabled(
                              item.id,
                              value,
                            );
                            if (ok) _notifyHostChanged();
                          },
                          onCheckOrUpdate: () => _handleCheckOrUpdate(item),
                          onClearStorage: () async {
                            await _manager.clearStorage(item.id);
                            _showMessage(
                              _tr(
                                '已清除 ${item.name} 的本地存储',
                                'Cleared storage for ${item.name}',
                              ),
                            );
                          },
                          onUninstall: () => _confirmUninstall(item),
                        ),
                      ),
                  ],
                ),
            ],
            ),
          ),
        );
      },
    );
  }

  Widget _buildActionStrip() {
    final int updates = _manager.updateAvailableCount;
    return Wrap(
      spacing: 8,
      runSpacing: 8,
      children: [
        CalmButton(
          label: updates > 0
              ? _tr('检查更新 ($updates 可更新)', 'Check Updates ($updates)')
              : _tr('检查全部更新', 'Check Updates'),
          icon: Icons.system_update_alt_rounded,
          variant: CalmButtonVariant.tonal,
          size: CalmButtonSize.sm,
          loading: _manager.busy,
          onPressed: _manager.busy ? null : _checkAllUpdates,
        ),
        CalmButton(
          label: _tr('从网络安装', 'Install from URL'),
          icon: Icons.language_rounded,
          variant: CalmButtonVariant.secondary,
          size: CalmButtonSize.sm,
          onPressed: _manager.busy ? null : _showNetworkInstallDialog,
        ),
        CalmButton(
          label: _tr('新建本地脚本', 'New Local Script'),
          icon: Icons.add_rounded,
          variant: CalmButtonVariant.secondary,
          size: CalmButtonSize.sm,
          onPressed: _manager.busy ? null : _showManualCreateDialog,
        ),
      ],
    );
  }

  Widget _buildInstalledHeader() {
    final c = context.calm;
    return Row(
      children: [
        const GlyphIcon(AppGlyphs.puzzle, size: 18),
        const SizedBox(width: 8),
        Text(
          _tr(
            '已安装扩展 (${_manager.installed.length})',
            'Installed (${_manager.installed.length})',
          ),
          style: Theme.of(context).textTheme.titleMedium,
        ),
        const Spacer(),
        Text(
          'Freya · plugins',
          style: Theme.of(
            context,
          ).textTheme.labelSmall?.copyWith(color: c.text3),
        ),
      ],
    );
  }

  Future<void> _checkAllUpdates() async {
    final int count = await _manager.checkAllUpdates();
    _showMessage(
      count > 0
          ? _tr('发现 $count 个扩展可更新', 'Found $count available update(s)')
          : _tr('全部扩展均为最新版本', 'All extensions are up to date'),
    );
  }

  Future<void> _handleCheckOrUpdate(
    VenireInstalledExtensionRecord item,
  ) async {
    if (item.hasUpdate) {
      try {
        final bool ok = await _manager.updateExtension(item.id);
        if (ok) {
          _notifyHostChanged();
          _showMessage(_tr('已更新 ${item.name}', 'Updated ${item.name}'));
        }
      } on Object catch (e) {
        _showMessage(_tr('更新失败: $e', 'Update failed: $e'));
      }
      return;
    }
    final String? newer = await _manager.checkForUpdate(item.id);
    _showMessage(
      newer != null
          ? _tr('发现新版本 v$newer', 'New version available: v$newer')
          : _tr('${item.name} 已是最新版本', '${item.name} is up to date'),
    );
  }

  Future<void> _showNetworkInstallDialog() async {
    final TextEditingController urlController = TextEditingController();
    final String? rawUrl = await showDialog<String>(
      context: context,
      builder: (dialogContext) => Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 460),
          child: Material(
            type: MaterialType.transparency,
            child: VenireDialogShell(
              title: _tr('从网络安装扩展', 'Install Extension from URL'),
              icon: Icons.language_rounded,
              actions: [
                TextButton(
                  onPressed: () => Navigator.of(dialogContext).pop(),
                  child: Text(_tr('取消', 'Cancel')),
                ),
                FilledButton(
                  onPressed: () =>
                      Navigator.of(dialogContext).pop(urlController.text),
                  child: Text(_tr('开始安装', 'Install')),
                ),
              ],
              child: TextField(
                controller: urlController,
                autofocus: true,
                decoration: InputDecoration(
                  hintText: _tr(
                    '输入 manifest.json 的 https 链接',
                    'Enter https URL to manifest.json',
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
    urlController.dispose();
    if (rawUrl == null || rawUrl.trim().isEmpty) return;
    final Uri? uri = Uri.tryParse(rawUrl.trim());
    if (uri == null) {
      _showMessage(_tr('无效的链接格式', 'Invalid URL format'));
      return;
    }
    try {
      final String installedId = await _manager.installFromManifestUrl(uri);
      _notifyHostChanged();
      _showMessage(_tr('已安装扩展 $installedId', 'Installed $installedId'));
    } on Object catch (e) {
      _showMessage(_tr('安装失败: $e', 'Install failed: $e'));
    }
  }

  Future<void> _showManualCreateDialog() async {
    final TextEditingController idCtrl = TextEditingController();
    final TextEditingController nameCtrl = TextEditingController();
    final TextEditingController matchCtrl = TextEditingController();
    final TextEditingController updateUrlCtrl = TextEditingController();
    final TextEditingController jsCtrl = TextEditingController();

    final bool? confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 520),
          child: Material(
            type: MaterialType.transparency,
            child: VenireDialogShell(
              title: _tr('新建本地站点脚本', 'New Local Site Script'),
              icon: Icons.code_rounded,
              actions: [
                TextButton(
                  onPressed: () => Navigator.of(dialogContext).pop(false),
                  child: Text(_tr('取消', 'Cancel')),
                ),
                FilledButton(
                  onPressed: () => Navigator.of(dialogContext).pop(true),
                  child: Text(_tr('保存', 'Save')),
                ),
              ],
              child: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    TextField(
                      controller: idCtrl,
                      decoration: InputDecoration(
                        labelText: _tr('扩展 ID', 'Extension ID'),
                        hintText: 'site.example',
                      ),
                    ),
                    const SizedBox(height: 8),
                    TextField(
                      controller: nameCtrl,
                      decoration: InputDecoration(
                        labelText: _tr('名称', 'Name'),
                        hintText: _tr('站点适配脚本', 'Site Adapter'),
                      ),
                    ),
                    const SizedBox(height: 8),
                    TextField(
                      controller: matchCtrl,
                      decoration: InputDecoration(
                        labelText: _tr('匹配规则（逗号分隔）', 'Matches (comma separated)'),
                        hintText: '*://*.example.com/*',
                      ),
                    ),
                    const SizedBox(height: 8),
                    TextField(
                      controller: updateUrlCtrl,
                      decoration: InputDecoration(
                        labelText: _tr('更新源 URL（可选）', 'Update URL (optional)'),
                      ),
                    ),
                    const SizedBox(height: 8),
                    TextField(
                      controller: jsCtrl,
                      maxLines: 5,
                      decoration: InputDecoration(
                        labelText: _tr('注入脚本 (JS)', 'Content Script (JS)'),
                        alignLabelWithHint: true,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );

    if (confirmed == true) {
      try {
        final List<String> matches = matchCtrl.text
            .split(RegExp(r'[,\n]+'))
            .map((s) => s.trim())
            .where((s) => s.isNotEmpty)
            .toList();
        await _manager.installManual(
          id: idCtrl.text,
          name: nameCtrl.text,
          matches: matches,
          js: jsCtrl.text,
          updateUrl: updateUrlCtrl.text.trim().isEmpty
              ? null
              : updateUrlCtrl.text.trim(),
        );
        _notifyHostChanged();
        _showMessage(_tr('已保存本地扩展 ${idCtrl.text.trim()}', 'Saved ${idCtrl.text.trim()}'));
      } on Object catch (e) {
        _showMessage(_tr('保存失败: $e', 'Save failed: $e'));
      }
    }

    idCtrl.dispose();
    nameCtrl.dispose();
    matchCtrl.dispose();
    updateUrlCtrl.dispose();
    jsCtrl.dispose();
  }

  Future<void> _confirmUninstall(VenireInstalledExtensionRecord item) async {
    final bool? ok = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 420),
          child: Material(
            type: MaterialType.transparency,
            child: VenireDialogShell(
              title: _tr('卸载扩展', 'Uninstall Extension'),
              icon: Icons.delete_outline_rounded,
              actions: [
                TextButton(
                  onPressed: () => Navigator.of(dialogContext).pop(false),
                  child: Text(_tr('取消', 'Cancel')),
                ),
                FilledButton(
                  onPressed: () => Navigator.of(dialogContext).pop(true),
                  child: Text(_tr('确认卸载', 'Uninstall')),
                ),
              ],
              child: Text(
                _tr(
                  '将删除「${item.name}」的本地脚本目录及关联存储数据。',
                  'This will delete "${item.name}" and its local extension storage.',
                ),
              ),
            ),
          ),
        ),
      ),
    );
    if (ok != true) return;
    final bool removed = await _manager.uninstall(item.id);
    if (removed) {
      _notifyHostChanged();
      _showMessage(_tr('已卸载 ${item.name}', 'Uninstalled ${item.name}'));
    }
  }
}

class _InstalledExtensionCard extends StatelessWidget {
  const _InstalledExtensionCard({
    required this.record,
    required this.busy,
    required this.isZh,
    required this.onToggleEnabled,
    required this.onCheckOrUpdate,
    required this.onClearStorage,
    required this.onUninstall,
  });

  final VenireInstalledExtensionRecord record;
  final bool busy;
  final bool isZh;
  final ValueChanged<bool> onToggleEnabled;
  final VoidCallback onCheckOrUpdate;
  final VoidCallback onClearStorage;
  final VoidCallback onUninstall;

  String _tr(String zh, String en) => isZh ? zh : en;

  static String _shortenBadgeLabel(String value) {
    const int maxLength = 40;
    return value.length <= maxLength
        ? value
        : '${value.substring(0, maxLength - 1)}…';
  }

  @override
  Widget build(BuildContext context) {
    final c = context.calm;
    final m = context.calmMetrics;
    final String initial = record.name.trim().isNotEmpty
        ? record.name.trim().characters.first.toUpperCase()
        : '';

    final String versionLine = record.hasUpdate
        ? '${_tr('本地', 'Local')} v${record.version}  ·  ${_tr('可更新', 'Update')} v${record.availableUpdateVersion}'
        : '${_tr('版本', 'Version')} v${record.version}  ·  ${record.id}';

    return AnimatedOpacity(
      duration: const Duration(milliseconds: 160),
      opacity: record.enabled ? 1.0 : 0.72,
      child: CalmCard(
        padding: const EdgeInsets.fromLTRB(12, 12, 12, 10),
        radius: 16,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                ClipRRect(
                  borderRadius: BorderRadius.circular(12),
                  child: Container(
                    width: m.isMobile ? 44 : 40,
                    height: m.isMobile ? 44 : 40,
                    color: record.enabled ? c.accentSoft : c.surface2,
                    alignment: Alignment.center,
                    child: initial.isNotEmpty
                        ? Text(
                            initial,
                            textHeightBehavior: kCalmTextHeightBehavior,
                            style: TextStyle(
                              fontSize: m.titleMedium,
                              fontWeight: FontWeight.w700,
                              color: record.enabled ? c.accent : c.text3,
                            ),
                          )
                        : GlyphIcon(
                            AppGlyphs.puzzle,
                            size: m.isMobile ? 22 : 19,
                            color: c.text3,
                          ),
                  ),
                ),
                const SizedBox(width: 11),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Expanded(
                            child: Text(
                              record.name,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              textHeightBehavior: kCalmTextHeightBehavior,
                              style: TextStyle(
                                fontSize: m.sectionTitle,
                                fontWeight: FontWeight.w600,
                                color: c.text,
                                height: 1.25,
                              ),
                            ),
                          ),
                          const SizedBox(width: 8),
                          if (record.hasUpdate)
                            CalmBadge(
                              label: _tr('有更新', 'Update'),
                              tone: CalmBadgeTone.accent,
                              dot: true,
                            )
                          else
                            CalmBadge(
                              label: record.enabled
                                  ? _tr('已启用', 'Enabled')
                                  : _tr('已停用', 'Disabled'),
                              tone: record.enabled
                                  ? CalmBadgeTone.success
                                  : CalmBadgeTone.neutral,
                              dot: true,
                            ),
                        ],
                      ),
                      const SizedBox(height: 3),
                      Text(
                        versionLine,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: m.caption,
                          color: c.text3,
                          height: 1.3,
                          fontFeatures: const [FontFeature.tabularFigures()],
                        ),
                      ),
                      if (record.description.isNotEmpty) ...[
                        const SizedBox(height: 5),
                        Text(
                          record.description,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: m.label,
                            color: c.text2,
                            height: 1.4,
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                Switch(
                  value: record.enabled,
                  onChanged: busy ? null : onToggleEnabled,
                ),
              ],
            ),
            if (record.matches.isNotEmpty) ...[
              const SizedBox(height: 10),
              Wrap(
                spacing: 6,
                runSpacing: 6,
                children: [
                  for (final String match in record.matches.take(4))
                    CalmBadge(
                      label: _shortenBadgeLabel(match),
                      tone: CalmBadgeTone.neutral,
                    ),
                  if (record.matches.length > 4)
                    CalmBadge(
                      label: '+${record.matches.length - 4}',
                      tone: CalmBadgeTone.neutral,
                    ),
                ],
              ),
            ],
            const SizedBox(height: 9),
            Align(
              alignment: Alignment.centerRight,
              child: Wrap(
                alignment: WrapAlignment.end,
                crossAxisAlignment: WrapCrossAlignment.center,
                spacing: 8,
                runSpacing: 8,
                children: [
                  if (record.hasUpdateUrl)
                    CalmButton(
                      label: record.hasUpdate
                          ? _tr('立即更新', 'Update Now')
                          : _tr('检查更新', 'Check Update'),
                      icon: Icons.download_rounded,
                      size: CalmButtonSize.xs,
                      variant: record.hasUpdate
                          ? CalmButtonVariant.tonal
                          : CalmButtonVariant.secondary,
                      loading: busy,
                      onPressed: busy ? null : onCheckOrUpdate,
                    ),
                  CalmButton(
                    label: _tr('清存储', 'Clear Data'),
                    icon: Icons.cleaning_services_outlined,
                    size: CalmButtonSize.xs,
                    variant: CalmButtonVariant.ghost,
                    onPressed: busy ? null : onClearStorage,
                  ),
                  CalmButton(
                    label: _tr('卸载', 'Uninstall'),
                    icon: Icons.delete_outline_rounded,
                    size: CalmButtonSize.xs,
                    variant: CalmButtonVariant.ghost,
                    onPressed: busy ? null : onUninstall,
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _ExtensionStatusBanner extends StatelessWidget {
  const _ExtensionStatusBanner({required this.message});

  final String message;

  @override
  Widget build(BuildContext context) {
    final c = context.calm;
    return CalmCard(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      radius: 12,
      child: Row(
        children: [
          const SizedBox(
            width: 24,
            height: 24,
            child: M3ELoadingIndicator(size: 24),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              message,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(fontSize: 13, color: c.text2),
            ),
          ),
        ],
      ),
    );
  }
}
