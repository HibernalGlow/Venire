import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:ptilo_jvm/ptilo_jvm.dart';

import 'ptilo_async_image.dart';
import 'ptilo_workspace_controller.dart';

/// 数据统计与性能监控中心（对齐原版 `StatsScreen` 与 `性能监控中心`）。
class PtiloStatsView extends StatelessWidget {
  const PtiloStatsView({super.key, required this.controller});

  final PtiloWorkspaceController controller;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final cap = controller.capabilities;
    final isLive = controller.isLiveBackend;

    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 96),
      children: [
        Row(
          children: [
            Icon(Icons.query_stats_rounded, color: scheme.primary),
            const SizedBox(width: 8),
            Text(
              '数据统计与性能监控中心',
              style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                fontWeight: FontWeight.w700,
              ),
            ),
          ],
        ),
        const SizedBox(height: 14),
        Wrap(
          spacing: 12,
          runSpacing: 12,
          children: [
            _MetricCard(
              title: '运行内核',
              value: isLive ? 'Kotlin 守护进程' : '协议回环',
              subtitle: cap?.backendEngine ?? 'ptilo-pure-kotlin-cmp',
            ),
            _MetricCard(
              title: '已载入作品',
              value: '${controller.knownArtworksPool.length}',
              subtitle: '推荐 ${controller.recommendItems.length} · 榜单 ${controller.rankingItems.length}',
            ),
            _MetricCard(
              title: '本地留存 Keep',
              value: '${controller.keptIds.length}',
              subtitle: '收藏 ${controller.bookmarkedIds.length} · 稍后再看 ${controller.watchLaterItems.length}',
            ),
            _MetricCard(
              title: '按需标签池',
              value: '${controller.localPools.length}',
              subtitle: '纯血 Kotlin 5 表倒排索引',
            ),
            _MetricCard(
              title: 'MCP / 手势模板',
              value:
                  '${cap?.mcpToolCount ?? 32} / ${cap?.gestureTemplateCount ?? 16}',
              subtitle: '支持方法 ${cap?.supportedMethods.length ?? 0} 项',
            ),
          ],
        ),
        const SizedBox(height: 14),
        Card(
          child: ListTile(
            leading: Icon(
              isLive ? Icons.verified_rounded : Icons.science_outlined,
              color: isLive ? scheme.primary : scheme.tertiary,
            ),
            title: Text(
              isLive
                  ? '纯血 Kotlin 后端直连已就绪（ADR-0011）'
                  : '当前处于协议回环模式（离线测试/无守护进程）',
            ),
            subtitle: Text(
              '传输通道：${controller.client.transport.transportName} · '
              '已登录账号：${controller.authStatus?.activeUserName ?? '未登录（浏览导览流）'}',
            ),
          ),
        ),
      ],
    );
  }
}

class _MetricCard extends StatelessWidget {
  const _MetricCard({
    required this.title,
    required this.value,
    required this.subtitle,
  });

  final String title;
  final String value;
  final String subtitle;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return SizedBox(
      width: 210,
      child: Card(
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                title,
                style: Theme.of(context).textTheme.labelMedium?.copyWith(
                  color: scheme.onSurfaceVariant,
                ),
              ),
              const SizedBox(height: 6),
              Text(
                value,
                style: Theme.of(context).textTheme.titleLarge?.copyWith(
                  fontWeight: FontWeight.w800,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                subtitle,
                style: Theme.of(context).textTheme.labelSmall?.copyWith(
                  color: scheme.onSurfaceVariant,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// 我的：真实 Pixiv PKCE / Refresh Token 登录、多账号切换与云同步。
class PtiloMeView extends StatefulWidget {
  const PtiloMeView({super.key, required this.controller});

  final PtiloWorkspaceController controller;

  @override
  State<PtiloMeView> createState() => _PtiloMeViewState();
}

class _PtiloMeViewState extends State<PtiloMeView> {
  final TextEditingController _refreshTokenController = TextEditingController();
  final TextEditingController _pkceCodeController = TextEditingController();
  PtiloPkceLoginStart? _pkceSession;
  String? _loginMessage;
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
      _loginMessage = null;
    });
    final err = await widget.controller.loginWithRefreshToken(token);
    if (!mounted) return;
    setState(() {
      _submitting = false;
      _loginMessage = err == null ? 'Refresh Token 登录成功，已刷新全部实时数据流' : '登录失败：$err';
    });
    if (err == null) _refreshTokenController.clear();
  }

  Future<void> _startPkce() async {
    final session = await widget.controller.startPkceLogin();
    if (!mounted) return;
    setState(() {
      _pkceSession = session;
      _loginMessage = session == null ? '无法生成 PKCE 登录链接' : '已生成 Pixiv OAuth 链接，请在浏览器登录并粘贴回调 code';
    });
  }

  Future<void> _completePkce() async {
    final session = _pkceSession;
    final code = _pkceCodeController.text.trim();
    if (session == null || code.isEmpty || _submitting) return;
    setState(() {
      _submitting = true;
      _loginMessage = null;
    });
    final err = await widget.controller.completePkceLogin(
      codeOrCallbackUrl: code,
      codeVerifier: session.codeVerifier,
    );
    if (!mounted) return;
    setState(() {
      _submitting = false;
      _loginMessage = err == null ? 'OAuth 登录成功，已激活账号' : '授权码交换失败：$err';
    });
    if (err == null) {
      _pkceCodeController.clear();
      _pkceSession = null;
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = widget.controller;
    final scheme = Theme.of(context).colorScheme;
    final auth = c.authStatus;

    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 96),
      children: [
        Row(
          children: [
            Icon(Icons.account_circle_rounded, color: scheme.primary),
            const SizedBox(width: 8),
            Text(
              '我的 · 多账号与云同步',
              style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                fontWeight: FontWeight.w700,
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        Card(
          child: ListTile(
            leading: PtiloAvatarImage(
              url: auth?.activeAvatarUrl ?? '',
              name: auth?.activeUserName ?? '访客',
              client: c.client,
              size: 44,
            ),
            title: Text(
              auth?.authenticated == true
                  ? '${auth!.activeUserName} (@${auth.activeUserAccount})'
                  : '未登录 Pixiv 账号（当前浏览公开导览流）',
            ),
            subtitle: Text(
              '本地已存 ${c.accounts.length} 个账号 · 后端：${c.client.transport.transportName}',
            ),
            trailing: FilledButton.tonalIcon(
              onPressed: c.triggerCloudSync,
              icon: const Icon(Icons.cloud_sync_rounded, size: 16),
              label: const Text('云同步'),
            ),
          ),
        ),
        if (c.lastSyncStatus != null) ...[
          const SizedBox(height: 8),
          Card(
            color: scheme.primaryContainer.withValues(alpha: 0.4),
            child: ListTile(
              dense: true,
              leading: const Icon(Icons.check_circle_outline_rounded),
              title: Text(c.lastSyncStatus!),
            ),
          ),
        ],
        const SizedBox(height: 12),
        // 多账号切换列表
        if (c.accounts.isNotEmpty) ...[
          Text(
            '已保存账号（直连 Kotlin AccountRepository）',
            style: Theme.of(
              context,
            ).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 8),
          for (final acc in c.accounts)
            Card(
              margin: const EdgeInsets.only(bottom: 8),
              child: ListTile(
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
          const SizedBox(height: 12),
        ],
        // 登录卡片（Refresh Token + PKCE OAuth）
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '登录新 Pixiv 账号（纯血 Kotlin AuthUseCases）',
                  style: Theme.of(
                    context,
                  ).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700),
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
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
                const SizedBox(height: 12),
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
                  const SizedBox(height: 10),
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
                if (_loginMessage != null) ...[
                  const SizedBox(height: 10),
                  Text(
                    _loginMessage!,
                    style: Theme.of(context).textTheme.bodySmall?.copyWith(
                      color: scheme.primary,
                    ),
                  ),
                ],
              ],
            ),
          ),
        ),
      ],
    );
  }
}

/// 下载中心：真实 Kotlin 下载任务队列 + 可逆路径模板迁移。
class PtiloDownloadsView extends StatefulWidget {
  const PtiloDownloadsView({super.key, required this.controller});

  final PtiloWorkspaceController controller;

  @override
  State<PtiloDownloadsView> createState() => _PtiloDownloadsViewState();
}

class _PtiloDownloadsViewState extends State<PtiloDownloadsView> {
  late final TextEditingController _templateController;

  @override
  void initState() {
    super.initState();
    _templateController = TextEditingController(
      text: widget.controller.downloadPathTemplate,
    );
  }

  @override
  void dispose() {
    _templateController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = widget.controller;
    final scheme = Theme.of(context).colorScheme;

    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 96),
      children: [
        Row(
          children: [
            Icon(Icons.download_for_offline_rounded, color: scheme.primary),
            const SizedBox(width: 8),
            Text(
              '下载中心 · 可逆模板迁移',
              style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                fontWeight: FontWeight.w700,
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'DownloadPathPlanner 路径模板',
                  style: Theme.of(context).textTheme.titleSmall?.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: _templateController,
                        decoration: const InputDecoration(
                          isDense: true,
                          border: OutlineInputBorder(),
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    FilledButton.tonal(
                      onPressed: () => c.updateDownloadPathTemplate(
                        _templateController.text,
                      ),
                      child: const Text('应用模板'),
                    ),
                    if (c.previousPathTemplate != null) ...[
                      const SizedBox(width: 6),
                      OutlinedButton(
                        onPressed: () {
                          c.rollbackDownloadPathTemplate();
                          _templateController.text = c.downloadPathTemplate;
                        },
                        child: const Text('回滚'),
                      ),
                    ],
                  ],
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),
        if (c.downloadTasks.isEmpty)
          const Card(
            child: Padding(
              padding: EdgeInsets.all(24),
              child: Center(child: Text('暂无下载任务，可在作品卡片或详情页点击下载原图')),
            ),
          ),
        for (final task in c.downloadTasks)
          Card(
            margin: const EdgeInsets.only(bottom: 8),
            child: ListTile(
              title: Text(task.title),
              subtitle: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    '${task.status} · ${task.outputPath.isEmpty ? 'ID ${task.workId}' : task.outputPath}',
                  ),
                  const SizedBox(height: 6),
                  LinearProgressIndicator(value: task.progress),
                ],
              ),
              trailing: Wrap(
                spacing: 4,
                children: [
                  IconButton(
                    icon: Icon(
                      task.status == 'paused'
                          ? Icons.play_arrow_rounded
                          : Icons.pause_rounded,
                    ),
                    onPressed: () => c.togglePauseDownload(task.taskId),
                  ),
                  IconButton(
                    icon: const Icon(Icons.close_rounded),
                    onPressed: () => c.cancelDownload(task.taskId),
                  ),
                ],
              ),
            ),
          ),
      ],
    );
  }
}
