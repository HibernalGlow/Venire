import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'package:module_ptilo/i18n/strings.g.dart';

import 'package:flutter/services.dart';
import 'package:ptilo_jvm/ptilo_jvm.dart';

import 'ptilo_async_image.dart';
import 'ptilo_extra_pages_and_panes.dart';
import 'ptilo_novel_reader_view.dart';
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
              t.ptilo.data_statistics_performance_monitoring_center,
              style: Theme.of(context).textTheme.headlineSmall
                  ?.copyWith(fontWeight: FontWeight.w700),
            ),
          ],
        ),
        const SizedBox(height: 14),
        Wrap(
          spacing: 12,
          runSpacing: 12,
          children: [
            _MetricCard(
              title: t.ptilo.runtime_engine,
              value: isLive ? t.ptilo.kotlin_daemon : t.ptilo.protocol_loopback,
              subtitle: cap?.backendEngine ?? 'ptilo-pure-kotlin-cmp',
            ),
            _MetricCard(
              title: t.ptilo.artworks_loaded,
              value: '${controller.knownArtworksPool.length}',
              subtitle: t.ptilo
                  .recommended_controller_recommenditems_length_ranking_controller_rankingitems_length(
                    ph1: controller.recommendItems.length,
                    ph2: controller.rankingItems.length,
                  ),
            ),
            _MetricCard(
              title: t.ptilo.local_keep,
              value: '${controller.keptIds.length}',
              subtitle: t.ptilo
                  .bookmarked_controller_bookmarkedids_length_watch_later_controller_watchlateritems_length(
                    ph1: controller.bookmarkedIds.length,
                    ph2: controller.watchLaterItems.length,
                  ),
            ),
            _MetricCard(
              title: t.ptilo.on_demand_tag_pool,
              value: '${controller.localPools.length}',
              subtitle: t.ptilo.pure_kotlin_5_table_inverted_index,
            ),
            _MetricCard(
              title: t.ptilo.mcp_gesture_templates,
              value:
                  '${cap?.mcpToolCount ?? 32} / ${cap?.gestureTemplateCount ?? 16}',
              subtitle: t.ptilo.supported_methods_cap_supportedmethods_length_0(
                ph1: cap?.supportedMethods.length ?? 0,
              ),
            ),
          ],
        ),
        const SizedBox(height: 14),
        PtiloStatsSummaryWidgets(controller: controller),
        const SizedBox(height: 14),
        Card(
          child: ListTile(
            leading: Icon(
              isLive ? Icons.verified_rounded : Icons.science_outlined,
              color: isLive ? scheme.primary : scheme.tertiary,
            ),
            title: Text(
              isLive
                  ? t.ptilo.pure_kotlin_backend_direct_connection_ready_adr_0011
                  : t
                        .ptilo
                        .currently_in_protocol_loopback_mode_offline_test_no_daemon,
            ),
            subtitle: Text(
              'Transport: ${controller.client.transport.transportName} · '
              "Signed-in account: ${controller.authStatus?.activeUserName ?? 'Not signed in (browsing tour feed)'}",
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
                style: Theme.of(context).textTheme.labelMedium
                    ?.copyWith(color: scheme.onSurfaceVariant),
              ),
              const SizedBox(height: 6),
              Text(
                value,
                style: Theme.of(context).textTheme.titleLarge
                    ?.copyWith(fontWeight: FontWeight.w800),
              ),
              const SizedBox(height: 4),
              Text(
                subtitle,
                style: Theme.of(context).textTheme.labelSmall
                    ?.copyWith(color: scheme.onSurfaceVariant),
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
      _loginMessage = err == null
          ? t
                .ptilo
                .refresh_token_sign_in_succeeded_all_realtime_data_streams_refreshed
          : t.ptilo.sign_in_failed_err(ph1: err);
    });
    if (err == null) _refreshTokenController.clear();
  }

  Future<void> _startPkce() async {
    final session = await widget.controller.startPkceLogin();
    if (!mounted) return;
    setState(() {
      _pkceSession = session;
      _loginMessage = session == null
          ? t.ptilo.unable_to_generate_the_pkce_sign_in_link
          : t
                .ptilo
                .pixiv_oauth_link_generated_sign_in_in_the_browser_and_paste_the_callback_code;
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
      _loginMessage = err == null
          ? t.ptilo.oauth_sign_in_succeeded_account_activated
          : t.ptilo.authorization_code_exchange_failed_err(ph1: err);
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
              t.ptilo.me_multi_account_cloud_sync,
              style: Theme.of(context).textTheme.headlineSmall
                  ?.copyWith(fontWeight: FontWeight.w700),
            ),
          ],
        ),
        const SizedBox(height: 12),
        Card(
          child: ListTile(
            leading: PtiloAvatarImage(
              url: auth?.activeAvatarUrl ?? '',
              name: auth?.activeUserName ?? t.ptilo.guest,
              client: c.client,
              size: 44,
            ),
            title: Text(
              auth?.authenticated == true
                  ? '${auth!.activeUserName} (@${auth.activeUserAccount})'
                  : t
                        .ptilo
                        .not_signed_in_to_pixiv_browsing_the_public_tour_feed,
            ),
            subtitle: Text(
              t.ptilo
                  .local_accounts_c_accounts_length_backend_c_client_transport_transportname(
                    ph1: c.accounts.length,
                    ph2: c.client.transport.transportName,
                  ),
            ),
            trailing: FilledButton.tonalIcon(
              onPressed: c.triggerCloudSync,
              icon: const Icon(Icons.cloud_sync_rounded, size: 16),
              label: Text(t.ptilo.cloud_sync),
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
            t.ptilo.account_saved_direct_kotlin_accountrepository,
            style: Theme.of(context).textTheme.titleSmall
                ?.copyWith(fontWeight: FontWeight.w700),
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
                        label: Text(t.ptilo.currently_active),
                        backgroundColor: scheme.primaryContainer,
                      )
                    : FilledButton.tonal(
                        onPressed: () => c.switchAccount(acc.userId),
                        child: Text(t.ptilo.s_switch),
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
                  t
                      .ptilo
                      .sign_in_to_a_new_pixiv_account_pure_kotlin_authusecases,
                  style: Theme.of(context).textTheme.titleSmall
                      ?.copyWith(fontWeight: FontWeight.w700),
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: _refreshTokenController,
                        obscureText: true,
                        decoration: InputDecoration(
                          isDense: true,
                          hintText: t
                              .ptilo
                              .paste_a_pixiv_refresh_token_for_quick_sign_in,
                          border: OutlineInputBorder(),
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    FilledButton(
                      onPressed: _submitting ? null : _submitRefreshToken,
                      child: Text(t.ptilo.token_sign_in),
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
                      label: Text(
                        t.ptilo.generate_pkce_oauth_sign_in_link,
                      ),
                    ),
                    if (_pkceSession != null)
                      OutlinedButton.icon(
                        onPressed: () => Clipboard.setData(
                          ClipboardData(text: _pkceSession!.loginUrl),
                        ),
                        icon: const Icon(Icons.copy_rounded, size: 16),
                        label: Text(t.ptilo.copy_sign_in_link),
                      ),
                  ],
                ),
                if (_pkceSession != null) ...[
                  const SizedBox(height: 10),
                  SelectableText(
                    _pkceSession!.loginUrl,
                    style: Theme.of(context).textTheme.labelSmall
                        ?.copyWith(color: scheme.primary),
                  ),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: _pkceCodeController,
                          decoration: InputDecoration(
                            isDense: true,
                            hintText: t
                                .ptilo
                                .paste_the_browser_callback_url_or_authorization_code,
                            border: OutlineInputBorder(),
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      FilledButton.tonal(
                        onPressed: _submitting ? null : _completePkce,
                        child: Text(t.ptilo.finish_sign_in),
                      ),
                    ],
                  ),
                ],
                if (_loginMessage != null) ...[
                  const SizedBox(height: 10),
                  Text(
                    _loginMessage!,
                    style: Theme.of(context).textTheme.bodySmall
                        ?.copyWith(color: scheme.primary),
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
  final Set<String> _selectedTaskIds = <String>{};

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
            Expanded(
              child: Text(
                t.ptilo.download_center_reversible_template_migration,
                style: Theme.of(context).textTheme.headlineSmall
                    ?.copyWith(fontWeight: FontWeight.w700),
              ),
            ),
            FilledButton.tonalIcon(
              key: const ValueKey('downloads_batch_novel_merge_btn'),
              onPressed: () {
                final selectedTasks = _selectedTaskIds.isEmpty
                    ? c.downloadTasks
                    : c.downloadTasks
                          .where((t) => _selectedTaskIds.contains(t.taskId))
                          .toList(growable: false);
                final items = selectedTasks.isNotEmpty
                    ? [
                        for (final task in selectedTasks)
                          PtiloNovelMergeItem(
                            id: '${task.workId}',
                            title: task.title,
                            authorName: t.ptilo.unknown_author,
                            content: task.outputPath,
                          ),
                      ]
                    : [
                        for (final n
                            in c.knownArtworksPool.where(
                              (a) => a.mediaType == PtiloMediaLens.novel,
                            ))
                          PtiloNovelMergeItem(
                            id: n.id,
                            title: n.title,
                            authorName: n.artistName,
                            content: n.caption,
                          ),
                      ];
                showPtiloNovelMergeStudioSheet(
                  context,
                  items: items,
                  client: c.client,
                );
              },
              icon: const Icon(Icons.merge_type_rounded, size: 16),
              label: Text(
                _selectedTaskIds.isEmpty
                    ? '小说合并工作台'
                    : '合并已选 (${_selectedTaskIds.length})',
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
                  t.ptilo.downloadpathplanner_path_template,
                  style: Theme.of(context).textTheme.titleSmall
                      ?.copyWith(fontWeight: FontWeight.w700),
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
                      child: Text(t.ptilo.apply_template),
                    ),
                    if (c.previousPathTemplate != null) ...[
                      const SizedBox(width: 6),
                      OutlinedButton(
                        onPressed: () {
                          c.rollbackDownloadPathTemplate();
                          _templateController.text = c.downloadPathTemplate;
                        },
                        child: Text(t.ptilo.rollback),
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
          Card(
            child: Padding(
              padding: EdgeInsets.all(24),
              child: Center(
                child: Text(
                  t
                      .ptilo
                      .no_download_tasks_yet_tap_download_original_on_an_artwork_card_or_detail_page,
                ),
              ),
            ),
          ),
        for (final task in c.downloadTasks)
          Card(
            margin: const EdgeInsets.only(bottom: 8),
            child: ListTile(
              leading: Checkbox(
                value: _selectedTaskIds.contains(task.taskId),
                onChanged: (checked) => setState(() {
                  if (checked == true) {
                    _selectedTaskIds.add(task.taskId);
                  } else {
                    _selectedTaskIds.remove(task.taskId);
                  }
                }),
              ),
              title: Text(task.title),
              subtitle: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    '${task.status} · ${task.outputPath.isEmpty ? 'ID ${task.workId}' : task.outputPath}',
                  ),
                  const SizedBox(height: 6),
                  M3EProgressIndicator.linear(value: task.progress),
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
