import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:ptilo_jvm/ptilo_jvm.dart';

import 'ptilo_async_image.dart';
import 'ptilo_workspace_controller.dart';

/// 1:1 对齐原版 `PtiloAuthManageDialog.kt`：多账号切换、Refresh Token 登录、PKCE OAuth 登录与云同步。
Future<void> showPtiloAuthManageDialog(
  BuildContext context,
  PtiloWorkspaceController controller,
) {
  return showDialog<void>(
    context: context,
    builder: (_) => _PtiloAuthManageDialog(controller: controller),
  );
}

/// 1:1 对齐原版 `PtiloPersonalProfileDialog.kt`：个人资料卡、资产概览与快捷跳转。
Future<void> showPtiloPersonalProfileDialog(
  BuildContext context,
  PtiloWorkspaceController controller, {
  required VoidCallback onOpenLibrary,
  required VoidCallback onOpenFollowing,
}) {
  return showDialog<void>(
    context: context,
    builder: (_) => _PtiloPersonalProfileDialog(
      controller: controller,
      onOpenLibrary: onOpenLibrary,
      onOpenFollowing: onOpenFollowing,
    ),
  );
}

/// 1:1 对齐原版 `PtiloFollowingUsersDialog.kt`：公开/私密关注画师管理与一键打开画师工作区气泡。
Future<void> showPtiloFollowingUsersDialog(
  BuildContext context,
  PtiloWorkspaceController controller,
) {
  return showDialog<void>(
    context: context,
    builder: (_) => _PtiloFollowingUsersDialog(controller: controller),
  );
}

class _PtiloAuthManageDialog extends StatefulWidget {
  const _PtiloAuthManageDialog({required this.controller});

  final PtiloWorkspaceController controller;

  @override
  State<_PtiloAuthManageDialog> createState() => _PtiloAuthManageDialogState();
}

class _PtiloAuthManageDialogState extends State<_PtiloAuthManageDialog> {
  final TextEditingController _refreshTokenController = TextEditingController();
  final TextEditingController _pkceCodeController = TextEditingController();
  PtiloPkceLoginStart? _pkceSession;
  String? _statusMessage;
  bool _submitting = false;

  @override
  void dispose() {
    _refreshTokenController.dispose();
    _pkceCodeController.dispose();
    super.dispose();
  }

  Future<void> _submitRefreshToken() async {
    final token = _refreshTokenController.text.trim();
    if (token.isEmpty || _submitting) return;
    setState(() {
      _submitting = true;
      _statusMessage = null;
    });
    final err = await widget.controller.loginWithRefreshToken(token);
    if (!mounted) return;
    setState(() {
      _submitting = false;
      _statusMessage = err == null ? 'Refresh Token 登录成功，已刷新全部实时数据流' : '登录失败：$err';
    });
    if (err == null) _refreshTokenController.clear();
  }

  Future<void> _startPkce() async {
    final session = await widget.controller.startPkceLogin();
    if (!mounted) return;
    setState(() {
      _pkceSession = session;
      _statusMessage = session == null
          ? '无法生成 PKCE 登录链接'
          : '已生成 Pixiv OAuth 链接，请在浏览器完成登录后粘贴回调 URL 或 code';
    });
  }

  Future<void> _completePkce() async {
    final session = _pkceSession;
    final code = _pkceCodeController.text.trim();
    if (session == null || code.isEmpty || _submitting) return;
    setState(() {
      _submitting = true;
      _statusMessage = null;
    });
    final err = await widget.controller.completePkceLogin(
      codeOrCallbackUrl: code,
      codeVerifier: session.codeVerifier,
    );
    if (!mounted) return;
    setState(() {
      _submitting = false;
      _statusMessage = err == null ? 'OAuth 登录成功，已激活账号' : '授权码交换失败：$err';
    });
    if (err == null) {
      _pkceCodeController.clear();
      _pkceSession = null;
    }
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final c = widget.controller;
    return ListenableBuilder(
      listenable: c,
      builder: (context, _) {
        return AlertDialog(
          key: const ValueKey('ptilo_auth_manage_dialog'),
          title: Row(
            children: [
              Icon(Icons.manage_accounts_rounded, color: scheme.primary),
              const SizedBox(width: 8),
              const Expanded(child: Text('Pixiv 多账号与登录管理')),
              IconButton(
                tooltip: '云同步',
                onPressed: c.triggerCloudSync,
                icon: const Icon(Icons.cloud_sync_rounded),
              ),
            ],
          ),
          content: SizedBox(
            width: 520,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  if (c.accounts.isNotEmpty) ...[
                    Text(
                      '已保存账号（直连 Kotlin AccountRepository）',
                      style: Theme.of(context).textTheme.labelLarge?.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 8),
                    for (final acc in c.accounts)
                      Card(
                        margin: const EdgeInsets.only(bottom: 8),
                        child: ListTile(
                          dense: true,
                          leading: PtiloAvatarImage(
                            url: acc.avatarUrl,
                            name: acc.userName,
                            client: c.client,
                            size: 36,
                          ),
                          title: Text(acc.userName),
                          subtitle: Text('@${acc.userAccount} · UID ${acc.userId}'),
                          trailing: acc.isActive
                              ? Chip(
                                  label: const Text('当前激活'),
                                  backgroundColor: scheme.primaryContainer,
                                )
                              : FilledButton.tonal(
                                  onPressed: () => c.switchAccount(acc.userId),
                                  child: const Text('切换'),
                                ),
                        ),
                      ),
                    const Divider(height: 20),
                  ],
                  Text(
                    '添加新账号（Refresh Token / PKCE OAuth）',
                    style: Theme.of(context).textTheme.labelLarge?.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      Expanded(
                        child: TextField(
                          key: const ValueKey('ptilo_auth_refresh_token_input'),
                          controller: _refreshTokenController,
                          obscureText: true,
                          decoration: const InputDecoration(
                            isDense: true,
                            hintText: '粘贴 Pixiv Refresh Token 快速登录',
                            border: OutlineInputBorder(),
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      FilledButton(
                        onPressed: _submitting ? null : _submitRefreshToken,
                        child: const Text('Token 登录'),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      OutlinedButton.icon(
                        onPressed: _startPkce,
                        icon: const Icon(Icons.key_rounded, size: 16),
                        label: const Text('生成 PKCE OAuth 登录链接'),
                      ),
                      if (_pkceSession != null)
                        OutlinedButton.icon(
                          onPressed: () => Clipboard.setData(
                            ClipboardData(text: _pkceSession!.loginUrl),
                          ),
                          icon: const Icon(Icons.copy_rounded, size: 16),
                          label: const Text('复制登录链接'),
                        ),
                    ],
                  ),
                  if (_pkceSession != null) ...[
                    const SizedBox(height: 8),
                    SelectableText(
                      _pkceSession!.loginUrl,
                      style: Theme.of(context).textTheme.labelSmall?.copyWith(
                        color: scheme.primary,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        Expanded(
                          child: TextField(
                            controller: _pkceCodeController,
                            decoration: const InputDecoration(
                              isDense: true,
                              hintText: '粘贴浏览器回调 URL 或授权 code',
                              border: OutlineInputBorder(),
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        FilledButton.tonal(
                          onPressed: _submitting ? null : _completePkce,
                          child: const Text('完成登录'),
                        ),
                      ],
                    ),
                  ],
                  if (_statusMessage != null) ...[
                    const SizedBox(height: 10),
                    Text(
                      _statusMessage!,
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                        color: scheme.primary,
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(context).pop(),
              child: const Text('关闭'),
            ),
          ],
        );
      },
    );
  }
}

class _PtiloPersonalProfileDialog extends StatelessWidget {
  const _PtiloPersonalProfileDialog({
    required this.controller,
    required this.onOpenLibrary,
    required this.onOpenFollowing,
  });

  final PtiloWorkspaceController controller;
  final VoidCallback onOpenLibrary;
  final VoidCallback onOpenFollowing;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final auth = controller.authStatus;
    return AlertDialog(
      key: const ValueKey('ptilo_personal_profile_dialog'),
      title: Row(
        children: [
          PtiloAvatarImage(
            url: auth?.activeAvatarUrl ?? '',
            name: auth?.activeUserName ?? '访客',
            client: controller.client,
            size: 40,
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(auth?.activeUserName ?? '未登录访客'),
                Text(
                  auth?.authenticated == true
                      ? '@${auth!.activeUserAccount} · UID ${auth.activeUserId}'
                      : '当前浏览公开导览流',
                  style: Theme.of(context).textTheme.bodySmall?.copyWith(
                    color: scheme.onSurfaceVariant,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
      content: SizedBox(
        width: 420,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Row(
              children: [
                Expanded(
                  child: _ProfileStatTile(
                    label: '云端收藏',
                    value: '${controller.activeBookmarkList.length}',
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: _ProfileStatTile(
                    label: '本地留存',
                    value: '${controller.keptIds.length}',
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: _ProfileStatTile(
                    label: '稍后再看',
                    value: '${controller.watchLaterItems.length}',
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: _ProfileStatTile(
                    label: '浏览历史',
                    value: '${controller.browseHistory.length}',
                  ),
                ),
              ],
            ),
            const SizedBox(height: 14),
            Row(
              children: [
                Expanded(
                  child: FilledButton.tonalIcon(
                    onPressed: () {
                      Navigator.of(context).pop();
                      onOpenLibrary();
                    },
                    icon: const Icon(Icons.collections_bookmark_rounded, size: 16),
                    label: const Text('收藏与足迹'),
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: FilledButton.tonalIcon(
                    onPressed: () {
                      Navigator.of(context).pop();
                      onOpenFollowing();
                    },
                    icon: const Icon(Icons.people_alt_rounded, size: 16),
                    label: const Text('关注动态'),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: const Text('关闭'),
        ),
      ],
    );
  }
}

class _ProfileStatTile extends StatelessWidget {
  const _ProfileStatTile({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 8),
      decoration: BoxDecoration(
        color: scheme.surfaceContainerHigh,
        borderRadius: BorderRadius.circular(14),
      ),
      child: Column(
        children: [
          Text(
            value,
            style: Theme.of(context).textTheme.titleMedium?.copyWith(
              fontWeight: FontWeight.w800,
              color: scheme.primary,
            ),
          ),
          const SizedBox(height: 2),
          Text(
            label,
            style: Theme.of(context).textTheme.labelSmall?.copyWith(
              color: scheme.onSurfaceVariant,
            ),
          ),
        ],
      ),
    );
  }
}

class _PtiloFollowingUsersDialog extends StatefulWidget {
  const _PtiloFollowingUsersDialog({required this.controller});

  final PtiloWorkspaceController controller;

  @override
  State<_PtiloFollowingUsersDialog> createState() =>
      _PtiloFollowingUsersDialogState();
}

class _PtiloFollowingUsersDialogState
    extends State<_PtiloFollowingUsersDialog> {
  String _query = '';

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final c = widget.controller;
    final artists = <String, (String name, int worksCount, String cover)>{};
    for (final art in [...c.activeFollowingList, ...c.knownArtworksPool]) {
      final prev = artists[art.artistId];
      if (prev == null) {
        artists[art.artistId] = (art.artistName, 1, art.previewUrl);
      } else {
        artists[art.artistId] = (prev.$1, prev.$2 + 1, prev.$3);
      }
    }
    final filtered = artists.entries.where((e) {
      if (_query.trim().isEmpty) return true;
      return e.value.$1.toLowerCase().contains(_query.trim().toLowerCase()) ||
          e.key.contains(_query.trim());
    }).toList(growable: false);

    return AlertDialog(
      key: const ValueKey('ptilo_following_users_dialog'),
      title: Row(
        children: [
          Icon(Icons.people_alt_rounded, color: scheme.secondary),
          const SizedBox(width: 8),
          Expanded(child: Text('关注画师管理（${filtered.length}）')),
        ],
      ),
      content: SizedBox(
        width: 460,
        height: 360,
        child: Column(
          children: [
            TextField(
              onChanged: (v) => setState(() => _query = v),
              decoration: const InputDecoration(
                isDense: true,
                prefixIcon: Icon(Icons.search_rounded, size: 18),
                hintText: '搜索画师名或 UID',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 10),
            Expanded(
              child: filtered.isEmpty
                  ? Center(
                      child: Text(
                        '暂无关注画师记录',
                        style: TextStyle(color: scheme.onSurfaceVariant),
                      ),
                    )
                  : ListView.separated(
                      itemCount: filtered.length,
                      separatorBuilder: (_, _) => const SizedBox(height: 6),
                      itemBuilder: (context, idx) {
                        final entry = filtered[idx];
                        return ListTile(
                          dense: true,
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(14),
                          ),
                          tileColor: scheme.surfaceContainerLow,
                          leading: PtiloAvatarImage(
                            url: entry.value.$3,
                            name: entry.value.$1,
                            client: c.client,
                            size: 36,
                          ),
                          title: Text(entry.value.$1),
                          subtitle: Text(
                            'UID ${entry.key} · 已载入 ${entry.value.$2} 件作品',
                          ),
                          trailing: FilledButton.tonal(
                            onPressed: () {
                              Navigator.of(context).pop();
                              c.openArtistBubble(entry.key, entry.value.$1);
                            },
                            child: const Text('打开主页'),
                          ),
                        );
                      },
                    ),
            ),
          ],
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: const Text('关闭'),
        ),
      ],
    );
  }
}
