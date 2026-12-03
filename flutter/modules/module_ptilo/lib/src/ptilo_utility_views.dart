import 'package:flutter/material.dart';
import 'package:venire_bento_detail/venire_bento_detail.dart';
import 'package:venire_network_direct/venire_network_direct.dart';

import 'ptilo_navigation_shell.dart';
import 'ptilo_workspace_controller.dart';

/// 数据统计与性能监控中心（对齐 Ptilo Stats + 性能监控中心）。
class PtiloStatsView extends StatelessWidget {
  const PtiloStatsView({super.key, required this.controller});

  final PtiloWorkspaceController controller;

  @override
  Widget build(BuildContext context) {
    final caps = controller.capabilities;
    final routePlan = const DirectRouteResolver().resolve(
      host: 'app-api.pixiv.net',
      config: controller.directNetworkConfig,
    );

    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 96),
      children: [
        Text(
          '数据统计与性能监控中心',
          style: Theme.of(context).textTheme.headlineSmall?.copyWith(
            fontWeight: FontWeight.w700,
          ),
        ),
        const SizedBox(height: 12),
        Wrap(
          spacing: 12,
          runSpacing: 12,
          children: [
            _MetricCard(label: 'Pixiv 收藏', value: '${controller.bookmarkedIds.length}'),
            _MetricCard(label: '本地留存 Keep', value: '${controller.keptIds.length}'),
            _MetricCard(label: '稍后再看', value: '${controller.watchLaterItems.length}'),
            _MetricCard(label: '按需标签池', value: '${controller.localPools.length}'),
            _MetricCard(label: 'MCP 原子工具', value: '${caps?.mcpToolCount ?? 31}'),
            _MetricCard(label: '手势模板数', value: '${caps?.gestureTemplateCount ?? 14}'),
          ],
        ),
        const SizedBox(height: 14),
        Card(
          child: ListTile(
            leading: const Icon(Icons.memory_rounded),
            title: const Text('纯血 Kotlin 后端与直连通道状态'),
            subtitle: Text(
              '后端引擎: ${caps?.backendEngine ?? 'ptilo-pure-kotlin-cmp'}\n'
              '传输通道: ${controller.client.transport.transportName}\n'
              '直连策略: ${routePlan.effectiveMode.label} (SNI=${routePlan.sendSni}, ECH=${routePlan.useEch})',
            ),
          ),
        ),
      ],
    );
  }
}

class _MetricCard extends StatelessWidget {
  const _MetricCard({required this.label, required this.value});
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: 156,
      child: Card(
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(label, style: Theme.of(context).textTheme.labelMedium),
              const SizedBox(height: 6),
              Text(
                value,
                style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                  fontWeight: FontWeight.w800,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// 我的：多账号切换（含 Booru Cookie）、阅读进度自动恢复、云同步快照。
class PtiloMeView extends StatelessWidget {
  const PtiloMeView({super.key, required this.controller});

  final PtiloWorkspaceController controller;

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 96),
      children: [
        Text(
          '我的 · 多账号与云同步',
          style: Theme.of(context).textTheme.headlineSmall?.copyWith(
            fontWeight: FontWeight.w700,
          ),
        ),
        const SizedBox(height: 12),
        Card(
          child: Column(
            children: [
              for (final acc in controller.accounts)
                ListTile(
                  leading: CircleAvatar(child: Text(acc.source.substring(0, 1).toUpperCase())),
                  title: Text(acc.userName),
                  subtitle: Text('${acc.source} · @${acc.userAccount} · UID ${acc.userId}'),
                  trailing: acc.isActive
                      ? const Chip(label: Text('当前账号'))
                      : TextButton(
                          onPressed: () => controller.switchAccount(acc.userId),
                          child: const Text('切换'),
                        ),
                ),
            ],
          ),
        ),
        const SizedBox(height: 10),
        SwitchListTile(
          title: const Text('阅读进度静默自动恢复（每次自动恢复）'),
          subtitle: const Text('进入漫画/小说或气泡工作区时自动恢复上次位置'),
          value: controller.silentAutoRestoreProgress,
          onChanged: controller.setSilentAutoRestore,
        ),
        const SizedBox(height: 10),
        Card(
          child: ListTile(
            leading: const Icon(Icons.cloud_sync_rounded),
            title: const Text('统一压缩云同步快照（WebDAV / S3 / fushi_p2p）'),
            subtitle: Text(
              controller.lastSyncStatus ?? '包含收藏、Keep、标签池、手势绑定与 Booru 账号',
            ),
            trailing: FilledButton(
              onPressed: controller.triggerCloudSync,
              child: const Text('立即同步'),
            ),
          ),
        ),
      ],
    );
  }
}

/// 下载中心（断点续传队列 + `DownloadPathPlanner` 可逆路径迁移）。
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
    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 96),
      children: [
        Text(
          '下载中心 · 可逆模板迁移',
          style: Theme.of(context).textTheme.headlineSmall?.copyWith(
            fontWeight: FontWeight.w700,
          ),
        ),
        const SizedBox(height: 12),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                TextField(
                  controller: _templateController,
                  decoration: const InputDecoration(
                    labelText: 'DownloadPathPlanner 命名模板',
                    border: OutlineInputBorder(),
                  ),
                ),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  children: [
                    FilledButton(
                      onPressed: () =>
                          c.updateDownloadPathTemplate(_templateController.text),
                      child: const Text('应用新模板'),
                    ),
                    if (c.previousPathTemplate != null)
                      OutlinedButton(
                        onPressed: () {
                          c.rollbackDownloadPathTemplate();
                          _templateController.text = c.downloadPathTemplate;
                        },
                        child: const Text('回滚历史模板'),
                      ),
                  ],
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),
        for (final task in c.downloadTasks)
          Card(
            margin: const EdgeInsets.only(bottom: 8),
            child: ListTile(
              title: Text(task.title),
              subtitle: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('${task.status} · ${task.outputPath}'),
                  const SizedBox(height: 4),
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

/// 声明式设置中心：侧栏三形态、直连多通道、端侧翻译风格、弹幕过滤与纯血 Kotlin 手势命令测试区。
class PtiloSettingsView extends StatelessWidget {
  const PtiloSettingsView({
    super.key,
    required this.controller,
    required this.sidebarStyle,
    required this.onChangeSidebarStyle,
  });

  final PtiloWorkspaceController controller;
  final PtiloSidebarStyle sidebarStyle;
  final ValueChanged<PtiloSidebarStyle> onChangeSidebarStyle;

  @override
  Widget build(BuildContext context) {
    final rec = controller.lastGestureResult;
    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 96),
      children: [
        Text(
          '设置中心（ADR-0009 / 0010 / 0011）',
          style: Theme.of(context).textTheme.headlineSmall?.copyWith(
            fontWeight: FontWeight.w700,
          ),
        ),
        const SizedBox(height: 12),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('桌面/平板三形态侧栏', style: TextStyle(fontWeight: FontWeight.w700)),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  children: [
                    for (final style in PtiloSidebarStyle.values)
                      ChoiceChip(
                        label: Text(style.label),
                        selected: sidebarStyle == style,
                        onSelected: (_) => onChangeSidebarStyle(style),
                      ),
                  ],
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 10),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('免代理直连多通道（venire_network_direct）', style: TextStyle(fontWeight: FontWeight.w700)),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    for (final mode in DirectTransportMode.values)
                      ChoiceChip(
                        label: Text(mode.label),
                        selected: controller.directNetworkConfig.mode == mode,
                        onSelected: (_) => controller.setDirectNetworkConfig(
                          DirectTransportConfig(
                            mode: mode,
                            dohPreset: controller.directNetworkConfig.dohPreset,
                          ),
                        ),
                      ),
                  ],
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 10),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                SwitchListTile(
                  contentPadding: EdgeInsets.zero,
                  title: const Text('端侧轻量翻译（标题/画师名/标签/评论）'),
                  value: controller.translationEnabled,
                  onChanged: controller.toggleTranslationEnabled,
                ),
                Wrap(
                  spacing: 8,
                  children: [
                    for (final style in PtiloTranslationDisplayStyle.values)
                      ChoiceChip(
                        label: Text(style.label),
                        selected: controller.translationStyle == style,
                        onSelected: (_) => controller.setTranslationStyle(style),
                      ),
                  ],
                ),
                const Divider(),
                SwitchListTile(
                  contentPadding: EdgeInsets.zero,
                  title: const Text('弹幕 Shaft 垃圾评论与非文字评论过滤'),
                  value: controller.danmakuSpamFilterEnabled,
                  onChanged: controller.toggleDanmakuSpamFilter,
                ),
                Wrap(
                  spacing: 6,
                  children: [
                    for (final src in DanmakuSource.values)
                      FilterChip(
                        label: Text(src.label),
                        selected: controller.danmakuSources.contains(src),
                        onSelected: (v) => controller.toggleDanmakuSource(src, v),
                      ),
                  ],
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 10),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('单笔手势命令（直连纯血 Kotlin :gesture-engine:core）', style: TextStyle(fontWeight: FontWeight.w700)),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    for (final entry in controller.gestureBindings.entries)
                      Chip(label: Text('${entry.key} → ${entry.value}')),
                  ],
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    FilledButton.tonal(
                      key: const ValueKey('ptilo_gesture_test_btn'),
                      onPressed: controller.testSampleCircleGesture,
                      child: const Text('测试 ○ 手势识别'),
                    ),
                    const SizedBox(width: 12),
                    if (rec != null)
                      Text(
                        rec.matched
                            ? '识别命中：${rec.symbol} (${rec.displayName}) · 置信度 ${(rec.score * 100).toStringAsFixed(0)}%'
                            : '未命中：${rec.rejectionReason}',
                      ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
