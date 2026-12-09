import 'package:material_ui/material_ui.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'package:module_prisma/src/prisma_port/artists/domain/pawchive_accounts_store.dart';
import 'package:module_prisma/src/prisma_port/artists/domain/pawchive_sync_service.dart';
import 'package:module_prisma/src/prisma_port/artists/models/pawchive_account.dart';
import 'package:module_prisma/src/prisma_port/shim/app_settings.dart';

/// 打开 Pawchive 账号与收藏同步面板（Venire 风格底部面板）。
///
/// 业务逻辑全部复用 [PawchiveAccountsStore] / [PawchiveSyncService]；
/// 设置读写由宿主注入，面板本身不依赖 Riverpod。
Future<void> showPawchiveAccountsSheet(
  BuildContext context, {
  required Future<AppSettings> Function() loadSettings,
  required Future<void> Function(AppSettings settings) saveSettings,
  required PawchiveAccountsStore accountsStore,
  required PawchiveSyncService syncService,
  VoidCallback? onSynced,
}) {
  return showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    showDragHandle: true,
    useSafeArea: true,
    builder: (_) => PawchiveAccountsSheet(
      loadSettings: loadSettings,
      saveSettings: saveSettings,
      accountsStore: accountsStore,
      syncService: syncService,
      onSynced: onSynced,
    ),
  );
}

class PawchiveAccountsSheet extends StatefulWidget {
  const PawchiveAccountsSheet({
    super.key,
    required this.loadSettings,
    required this.saveSettings,
    required this.accountsStore,
    required this.syncService,
    this.onSynced,
  });

  final Future<AppSettings> Function() loadSettings;
  final Future<void> Function(AppSettings settings) saveSettings;
  final PawchiveAccountsStore accountsStore;
  final PawchiveSyncService syncService;
  final VoidCallback? onSynced;

  @override
  State<PawchiveAccountsSheet> createState() => _PawchiveAccountsSheetState();
}

class _PawchiveAccountsSheetState extends State<PawchiveAccountsSheet> {
  final _userController = TextEditingController();
  final _cookieController = TextEditingController();

  AppSettings? _settings;
  List<PawchiveAccount> _accounts = const [];
  bool _busy = false;
  bool _addOpen = false;
  bool _pushLocal = true;
  String? _message;
  bool _messageIsError = false;

  @override
  void initState() {
    super.initState();
    _reload();
  }

  @override
  void dispose() {
    _userController.dispose();
    _cookieController.dispose();
    super.dispose();
  }

  Future<void> _reload() async {
    final s = await widget.loadSettings();
    final accounts = await widget.accountsStore.load(s);
    if (!mounted) return;
    setState(() {
      _settings = s;
      _accounts = accounts;
    });
  }

  void _say(String text, {bool error = false}) {
    if (!mounted) return;
    setState(() {
      _message = text;
      _messageIsError = error;
    });
  }

  /// 只暴露错误类型，避免把 session / 请求细节带进界面或日志。
  String _safeError(Object e) =>
      e is ArgumentError ? '${e.message}' : e.runtimeType.toString();

  Future<void> _persist(List<PawchiveAccount> next) async {
    final s = _settings;
    if (s == null) return;
    final updated = await widget.accountsStore.persist(s, next);
    await widget.saveSettings(updated);
    await _reload();
  }

  Future<void> _addAccount() async {
    final cookie = _cookieController.text.trim();
    if (cookie.isEmpty) {
      _say('请粘贴 session cookie', error: true);
      return;
    }
    setState(() => _busy = true);
    try {
      final account = await widget.syncService.loginWithSession(
        sessionCookie: cookie,
        username: _userController.text,
      );
      await _persist([
        ..._accounts.where((a) => a.id != account.id),
        account,
      ]);
      _userController.clear();
      _cookieController.clear();
      setState(() => _addOpen = false);
      _say('已添加账号 ${account.username}');
    } catch (e) {
      _say('登录失败：${_safeError(e)}', error: true);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _removeAccount(PawchiveAccount account) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('移除账号？'),
        content: Text('将删除 ${account.username} 的本地会话，不影响站点上的收藏。'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('取消'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text('移除'),
          ),
        ],
      ),
    );
    if (ok != true) return;
    await _persist(_accounts.where((a) => a.id != account.id).toList());
    _say('已移除 ${account.username}');
  }

  Future<void> _sync({PawchiveAccount? only}) async {
    final s = _settings;
    if (s == null) return;
    setState(() => _busy = true);
    try {
      final result = only == null
          ? await widget.syncService.syncAllAccounts(
              settings: s,
              pushLocalArtists: _pushLocal,
            )
          : await widget.syncService.syncAccountFavorites(
              account: only,
              settings: s,
              pushLocalPawchiveArtists: _pushLocal,
            );
      if (!result.isSuccess) {
        _say('同步失败：${result.errorMessage}', error: true);
        return;
      }
      await widget.saveSettings(result.updatedSettings);
      await _reload();
      widget.onSynced?.call();
      _say(
        '同步完成：拉取新增 ${result.newlyAddedToLocal}，'
        '推送 ${result.pushedToRemoteCount}，共 ${result.totalSyncedCount} 位画师',
      );
    } catch (e) {
      _say('同步失败：${_safeError(e)}', error: true);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  static String _formatTime(DateTime? d) {
    if (d == null) return '从未同步';
    String two(int v) => v.toString().padLeft(2, '0');
    final l = d.toLocal();
    return '上次同步 ${l.year}-${two(l.month)}-${two(l.day)} '
        '${two(l.hour)}:${two(l.minute)}';
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final bottom = MediaQuery.viewInsetsOf(context).bottom +
        MediaQuery.paddingOf(context).bottom;
    return Padding(
      padding: EdgeInsets.fromLTRB(16, 0, 16, bottom + 24),
      child: SingleChildScrollView(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          spacing: 12,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    'Pawchive 账号与同步',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: theme.textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
                if (_busy)
                  const SizedBox(
                    width: 20,
                    height: 20,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  ),
              ],
            ),
            if (_message != null)
              VenireStatusBanner(
                title: _message!,
                icon: _messageIsError
                    ? Icons.error_outline_rounded
                    : Icons.check_circle_outline_rounded,
                tone: _messageIsError ? VenireTone.error : VenireTone.success,
                onDismiss: () => setState(() => _message = null),
              ),
            if (_settings == null)
              const Center(child: CircularProgressIndicator())
            else if (_accounts.isEmpty && !_addOpen)
              const VenireStatusBanner(
                title: '还没有绑定账号',
                subtitle: '添加账号后可双向同步收藏的画师',
                icon: Icons.person_add_alt_outlined,
                tone: VenireTone.neutral,
              ),
            for (final a in _accounts)
              Card.filled(
                margin: EdgeInsets.zero,
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(12, 10, 4, 10),
                  child: Row(
                    spacing: 10,
                    children: [
                      VenireCreatorAvatar(name: a.username, size: 36),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          spacing: 2,
                          children: [
                            Text(
                              a.username,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: theme.textTheme.titleSmall,
                            ),
                            Text(
                              '${_formatTime(a.lastSyncedAt)} · '
                              '${a.syncedArtistsCount} 位画师',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: theme.textTheme.bodySmall?.copyWith(
                                color: scheme.onSurfaceVariant,
                              ),
                            ),
                          ],
                        ),
                      ),
                      IconButton(
                        tooltip: '同步此账号',
                        onPressed: _busy ? null : () => _sync(only: a),
                        icon: const Icon(Icons.sync_rounded),
                      ),
                      IconButton(
                        tooltip: '移除',
                        onPressed: _busy ? null : () => _removeAccount(a),
                        icon: const Icon(Icons.delete_outline_rounded),
                      ),
                    ],
                  ),
                ),
              ),
            if (_addOpen)
              Card.outlined(
                margin: EdgeInsets.zero,
                child: Padding(
                  padding: const EdgeInsets.all(12),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    spacing: 10,
                    children: [
                      TextField(
                        controller: _userController,
                        decoration: const InputDecoration(
                          labelText: '显示名（可选）',
                        ),
                      ),
                      TextField(
                        key: const ValueKey('pawchive_cookie_field'),
                        controller: _cookieController,
                        obscureText: true,
                        enableSuggestions: false,
                        autocorrect: false,
                        decoration: const InputDecoration(
                          labelText: 'session cookie',
                          helperText: '只保存在系统钥匙串，不写入设置或备份',
                        ),
                      ),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.end,
                        spacing: 8,
                        children: [
                          TextButton(
                            onPressed: _busy
                                ? null
                                : () => setState(() => _addOpen = false),
                            child: const Text('取消'),
                          ),
                          FilledButton(
                            onPressed: _busy ? null : _addAccount,
                            child: const Text('登录'),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            if (_accounts.isNotEmpty)
              SwitchListTile(
                contentPadding: EdgeInsets.zero,
                title: const Text('同步时推送本地收藏'),
                subtitle: const Text('把本地收藏的画师也加到站点账号'),
                value: _pushLocal,
                onChanged: _busy ? null : (v) => setState(() => _pushLocal = v),
              ),
            Wrap(
              alignment: WrapAlignment.end,
              spacing: 8,
              runSpacing: 8,
              children: [
                if (!_addOpen)
                  FilledButton.tonalIcon(
                    key: const ValueKey('pawchive_add_account_btn'),
                    onPressed: _busy
                        ? null
                        : () => setState(() => _addOpen = true),
                    icon: const Icon(Icons.person_add_alt_rounded),
                    label: const Text('添加账号'),
                  ),
                if (_accounts.isNotEmpty)
                  FilledButton.icon(
                    key: const ValueKey('pawchive_sync_all_btn'),
                    onPressed: _busy ? null : _sync,
                    icon: const Icon(Icons.sync_rounded),
                    label: const Text('全部同步'),
                  ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
